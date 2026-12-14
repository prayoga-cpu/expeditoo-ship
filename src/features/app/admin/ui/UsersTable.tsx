"use client";

import { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MoreVertical,
  Ban,
  CheckCircle,
  Trash2,
  Eye,
  Shield,
  UserMinus,
  LogIn,
  KeyRound,
  LogOut,
  Copy,
  X,
  MessagesSquare,
} from "lucide-react";
import { LottieLoader } from "@/components/ui/lottie-loader";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useDeleteUser,
  useImpersonateUser,
  useRevokeUserSessions,
  useSendPasswordReset,
  useUpdateUserStatus,
} from "../hooks/useUserModeration";
import { useToast } from "@/hooks/use-toast";
import type { User } from "../types";
import { useLocale, useTranslations } from "next-intl";
import { kindChip } from "@/lib/carrier-kind";
import { format, formatDistanceToNow } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import { DataTable, DataTableColumnHeader, dateRangeFilterFn } from "./data-table";
import { DeleteUserDialog } from "./DeleteUserDialog";
import { chipsHeld } from "../lib/role-groups";

type ConfirmAction =
  | "suspend"
  | "activate"
  | "remove_driver"
  | "revoke_sessions"
  | "password_reset"
  | "impersonate";

interface UsersTableProps {
  users: User[];
  onManageRole?: (user: User) => void;
  onRemoveDriver?: (user: User) => void;
  onUserUpdated?: (user: User) => void;
  onViewProfile?: (user: User) => void;
  /** Additive assignment goes through `onManageRole`'s dialog; this is the
   * inverse, one role at a time, from a chip's own dismiss control. Omitted
   * entirely keeps the chips read-only rather than showing a control that
   * would just 403. */
  onRemoveRole?: (
    user: User,
    role: string
  ) => Promise<{ success: boolean; message: string }>;
  viewMode?: "users" | "drivers";
  className?: string;
  tableMinHeight?: string;
  /** Seeds the search box — see `DataTable.initialSearch`. */
  initialSearch?: string;
}

/**
 * The manageable roles the account holds, not every raw `user_roles` row —
 * `carrier` and `driver` collapse to one "Driver" chip (role-groups.ts: the
 * two are granted only as a pair and mean one person in this product) and
 * `shipper` is left out entirely, since it is granted to every signup
 * automatically and gates nothing. Showing all seven raw values, as this
 * used to, is what let a support or finance account read "Shipper" here in
 * the first place (map-api-user.ts) — collapsing to the roles that actually
 * mean something avoids reintroducing that noise. Each chip can remove
 * itself once there is more than one; the server refuses to take the last
 * role either way (user.service.ts `removeRole`), this just avoids offering
 * a control that would only ever answer with that refusal.
 */
function RoleBadges({
  user,
  onRemoveRole,
}: {
  user: User;
  onRemoveRole?: UsersTableProps["onRemoveRole"];
}) {
  const t = useTranslations("admin.roles");
  const tTable = useTranslations("admin.users.table");
  const tMessages = useTranslations("admin.users.messages");
  const { toast } = useToast();
  const [removing, setRemoving] = useState<string | null>(null);

  const handleRemove = async (role: string) => {
    if (!onRemoveRole) return;
    setRemoving(role);
    try {
      const result = await onRemoveRole(user, role);
      // The catalogue's sentence: `result.message` and a thrown error's
      // message are the server's English.
      if (!result.success) {
        toast({ description: tMessages("errorDesc"), variant: "destructive" });
      }
    } catch {
      toast({ description: tMessages("errorDesc"), variant: "destructive" });
    } finally {
      setRemoving(null);
    }
  };

  const roles = chipsHeld(user.roles);
  const locale = useLocale();
  // V12 (13 Dec): « all askers and particular drivers and professional drivers »
  // in the role column. `driver` is the in-house (particulier) driver and
  // `carrier` the outside (professionnel) one, so the chip takes that name.
  const chipLabel = (role: string) => {
    if (role === "driver") return kindChip("private", locale);
    if (role === "carrier") return kindChip("professional", locale);
    return t.has(role) ? t(role) : role;
  };
  const isRequester = user.roles.includes("shipper");

  return (
    <div className="flex flex-wrap gap-1">
      <ApplicationChip user={user} />
      {isRequester && (
        <Badge variant="outline" className="text-xs">
          {kindChip("requester", locale)}
        </Badge>
      )}
      {roles.map((role) => {
        const label = chipLabel(role);
        return (
          <Badge key={role} variant="secondary" className="gap-1 text-xs capitalize">
            {label}
            {onRemoveRole && roles.length > 1 && (
              <button
                type="button"
                disabled={removing === role}
                onClick={() => handleRemove(role)}
                className="rounded-full hover:bg-muted-foreground/20 disabled:opacity-50"
                aria-label={tTable("removeRole", { role: label })}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </Badge>
        );
      })}
    </div>
  );
}

/** The application states in which a file is on its way to a decision. */
const OPEN_APPLICATION = ["draft", "submitted", "under_review"] as const;

/**
 * « Candidature chauffeur — à examiner », for an account that applied.
 *
 * An applicant holds no driver role until approval, so the role column of
 * someone waiting on staff used to be blank and the only trace was a tab on
 * another page (client feedback 2026-11-16). The chip names the state and
 * opens the applications list. A draft is shown too, in a quieter tone: the
 * person started a file and has not sent it, which is also something an admin
 * may want to chase.
 */
function ApplicationChip({ user }: { user: User }) {
  const t = useTranslations("admin.users.table.application");
  const status = user.driverApplication;
  if (!status || !OPEN_APPLICATION.includes(status as (typeof OPEN_APPLICATION)[number])) {
    return null;
  }
  const waiting = status !== "draft";

  return (
    <Link
      href="/admin/drivers?tab=applications"
      title={t("open")}
      className="inline-flex"
    >
      <Badge
        variant="outline"
        className={
          waiting
            ? "tone-warning text-xs"
            : "text-xs text-muted-foreground"
        }
      >
        {t(status as (typeof OPEN_APPLICATION)[number])}
      </Badge>
    </Link>
  );
}

function StatusBadge({ status }: { status: User["status"] }) {
  const t = useTranslations("admin.users.status");

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
        status === "active"
          ? "tone-success"
          : status === "suspended"
            ? "tone-warning"
            : status === "deleted"
              ? "tone-danger"
              : "bg-muted text-muted-foreground"
      }`}
    >
      {t(status)}
    </span>
  );
}

/**
 * Which product the account signs in to.
 *
 * Both apps share this user table, so without saying it the list mixes drivers
 * and Expedion clients with nothing to tell them apart.
 */
function OriginBadge({ origin }: { origin: User["origin"] }) {
  const t = useTranslations("admin.users.origin");

  return (
    <Badge
      variant="outline"
      className={
        // Told apart by more than the label: Expedion wears the info tone,
        // our own accounts stay a plain outline.
        origin === "expedion" ? "tone-info" : "text-muted-foreground"
      }
    >
      {t(origin)}
    </Badge>
  );
}

/** Relative for scanning a column, absolute in the tooltip for precision. */
function LastLoginCell({ value }: { value: string | null }) {
  const locale = useLocale();
  const t = useTranslations("admin.users.table");
  const dateLocale = locale === "fr" ? fr : enUS;

  if (!value) {
    return <span className="text-muted-foreground/60">{t("never")}</span>;
  }

  const date = new Date(value);

  return (
    <span
      className="text-muted-foreground"
      title={format(date, "dd MMM yyyy HH:mm", { locale: dateLocale })}
    >
      {formatDistanceToNow(date, { addSuffix: true, locale: dateLocale })}
    </span>
  );
}

/**
 * A menu item the server may refuse for this row.
 *
 * `blocked` is a refusal code from account-policy.ts. When set, the item is
 * still drawn — disabled, with the reason under it — so the admin can see that
 * the action exists and why it is unavailable here.
 */
function BlockableItem({
  blocked,
  onSelect,
  className,
  children,
}: {
  blocked: string | null;
  onSelect: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("admin.users.blocked");

  if (!blocked) {
    return (
      <DropdownMenuItem className={className} onClick={onSelect}>
        {children}
      </DropdownMenuItem>
    );
  }

  return (
    <DropdownMenuItem disabled className="flex-col items-start gap-0.5">
      <span className="flex items-center">{children}</span>
      <span className="pl-6 text-xs text-muted-foreground whitespace-normal">
        {/* A code the client has no copy for is shown raw rather than crashing
            the row: the server can add refusals faster than the messages. */}
        {t.has(blocked) ? t(blocked) : blocked}
      </span>
    </DropdownMenuItem>
  );
}

function UserActions({
  user,
  viewMode,
  onManageRole,
  onViewProfile,
  onCopyId,
  onRemoveDriverClick,
  onDeleteClick,
  onConfirmAction,
}: {
  user: User;
  viewMode: "users" | "drivers";
  onManageRole?: (user: User) => void;
  onViewProfile?: (user: User) => void;
  onCopyId: (user: User) => void;
  onRemoveDriverClick: (user: User) => void;
  onDeleteClick: (user: User) => void;
  onConfirmAction: (user: User, action: ConfirmAction) => void;
}) {
  const isSuspended = user.status === "suspended";
  const t = useTranslations("admin.users.actions");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => onViewProfile?.(user)}>
          <Eye className="w-4 h-4 mr-2" />
          {t("viewProfile")}
        </DropdownMenuItem>

        {/* A link, not a callback: the view is a route of its own, so it
            works from both tables without either page wiring anything, and
            Back returns here (admin_user_management_spec.md §7). */}
        <DropdownMenuItem asChild>
          <Link href={`/admin/users/${user.id}/activity`}>
            <MessagesSquare className="w-4 h-4 mr-2" />
            {t("activity")}
          </Link>
        </DropdownMenuItem>

        {viewMode === "users" && onManageRole && (
          <DropdownMenuItem onClick={() => onManageRole(user)}>
            <Shield className="w-4 h-4 mr-2" />
            {t("manageRoles")}
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={() => onCopyId(user)}>
          <Copy className="w-4 h-4 mr-2" />
          {t("copyId")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Blocked actions stay on the menu, disabled, with the server's
            reason. Hiding them made the item vanish with no explanation, which
            reads as a bug; offering them and letting the endpoint 403 is no
            better. */}
        <BlockableItem
          blocked={user.impersonateBlocked}
          onSelect={() => onConfirmAction(user, "impersonate")}
        >
          <LogIn className="w-4 h-4 mr-2" />
          {t("impersonate")}
        </BlockableItem>

        <DropdownMenuItem
          onClick={() => onConfirmAction(user, "password_reset")}
        >
          <KeyRound className="w-4 h-4 mr-2" />
          {t("passwordReset")}
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => onConfirmAction(user, "revoke_sessions")}
        >
          <LogOut className="w-4 h-4 mr-2" />
          {t("revokeSessions")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {viewMode === "drivers" && (
          <DropdownMenuItem
            className="text-danger-ink"
            onClick={() => onRemoveDriverClick(user)}
          >
            <UserMinus className="w-4 h-4 mr-2" />
            {t("removeDriver")}
          </DropdownMenuItem>
        )}

        <BlockableItem
          blocked={user.suspendBlocked}
          className={isSuspended ? "text-success-ink" : "text-warning-ink"}
          onSelect={() =>
            onConfirmAction(user, isSuspended ? "activate" : "suspend")
          }
        >
          {isSuspended ? (
            <>
              <CheckCircle className="w-4 h-4 mr-2" />
              {t("activate")}
            </>
          ) : (
            <>
              <Ban className="w-4 h-4 mr-2" />
              {t("suspend")}
            </>
          )}
        </BlockableItem>

        {viewMode === "users" && (
          <BlockableItem
            blocked={user.deleteBlocked}
            className="text-danger-ink"
            onSelect={() => onDeleteClick(user)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {t("delete")}
          </BlockableItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UsersTable({
  users,
  onManageRole,
  onRemoveDriver,
  onUserUpdated,
  onViewProfile,
  onRemoveRole,
  viewMode = "users",
  className,
  tableMinHeight,
  initialSearch,
}: UsersTableProps) {
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    user: User | null;
    action: ConfirmAction;
  }>({ open: false, user: null, action: "suspend" });
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const { toast } = useToast();
  const updateStatus = useUpdateUserStatus();
  const revokeSessions = useRevokeUserSessions();
  const sendPasswordReset = useSendPasswordReset();
  const impersonate = useImpersonateUser();
  const deleteUser = useDeleteUser();

  const tTable = useTranslations("admin.users.table");
  const tDialogs = useTranslations("admin.users.dialogs");
  const tMessages = useTranslations("admin.users.messages");
  const tUsers = useTranslations("admin.users");

  const isPending =
    updateStatus.isPending ||
    revokeSessions.isPending ||
    sendPasswordReset.isPending ||
    impersonate.isPending;

  const closeConfirm = () =>
    setConfirmDialog({ open: false, user: null, action: "suspend" });

  // Never `error.message`: the API layer always supplies one, in English.
  const notifyError = () =>
    toast({
      title: tMessages("error"),
      description: tMessages("errorDesc"),
      variant: "destructive",
    });

  const handleCopyId = async (user: User) => {
    await navigator.clipboard.writeText(user.id);
    toast({ title: tMessages("idCopied"), description: user.id });
  };

  /** Toast, tell the page, close the dialog. */
  const settle = (user: User, title: string, description: string) => {
    toast({ title, description });
    onUserUpdated?.(user);
    closeConfirm();
  };

  const runStatusChange = (user: User, banned: boolean) =>
    updateStatus.mutate(
      { userId: user.id, banned },
      {
        onSuccess: () =>
          settle(
            user,
            banned ? tMessages("suspended") : tMessages("activated"),
            banned
              ? tMessages("suspendedDesc", { name: user.name })
              : tMessages("activatedDesc", { name: user.name })
          ),
        onError: notifyError,
      }
    );

  const runRevokeSessions = (user: User) =>
    revokeSessions.mutate(user.id, {
      onSuccess: (result) =>
        settle(
          user,
          tMessages("sessionsRevoked"),
          tMessages("sessionsRevokedDesc", {
            name: user.name,
            count: result.revoked,
          })
        ),
      onError: notifyError,
    });

  const runPasswordReset = (user: User) =>
    sendPasswordReset.mutate(user.id, {
      onSuccess: () =>
        settle(
          user,
          tMessages("resetSent"),
          tMessages("resetSentDesc", { email: user.email })
        ),
      onError: notifyError,
    });

  const runImpersonate = (user: User) =>
    impersonate.mutate(user.id, {
      // A full reload, not a router push: the session cookie now belongs to
      // somebody else, so every cached query and every server component on
      // screen was rendered for the wrong identity.
      onSuccess: () => window.location.assign("/home"),
      onError: notifyError,
    });

  const handleConfirmAction = () => {
    const user = confirmDialog.user;
    if (!user) return;

    switch (confirmDialog.action) {
      case "remove_driver":
        onRemoveDriver?.(user);
        closeConfirm();
        return;
      case "suspend":
        return runStatusChange(user, true);
      case "activate":
        return runStatusChange(user, false);
      case "revoke_sessions":
        return runRevokeSessions(user);
      case "password_reset":
        return runPasswordReset(user);
      case "impersonate":
        return runImpersonate(user);
    }
  };

  const handleDelete = () => {
    const user = deleteTarget;
    if (!user) return;

    deleteUser.mutate(user.id, {
      onSuccess: () => {
        toast({
          title: tMessages("deleted"),
          description: tMessages("deletedDesc", { name: user.name }),
        });
        onUserUpdated?.(user);
        setDeleteTarget(null);
      },
      // The one refusal an admin can act on: finish or cancel the runs first.
      onError: (error) =>
        error instanceof Error && error.message === "ACCOUNT_HAS_LIVE_RUNS"
          ? toast({
              title: tMessages("error"),
              description: tMessages("deleteHasLiveRuns"),
              variant: "destructive",
            })
          : notifyError(),
    });
  };

  const columns: ColumnDef<User>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={tTable("name")} />
        ),
        cell: ({ row }) => (
          <div>
            <div className="flex items-center gap-2">
              <div>
              <p className="font-medium text-foreground">
                {/* A nameless account carries its e-mail as its name
                    (`mapApiUser`); the line below already prints that. */}
                {row.original.name === row.original.email
                  ? tUsers("noName")
                  : row.original.name}
              </p>
              {row.original.alias ? (
                <p className="text-xs text-muted-foreground">@{row.original.alias}</p>
              ) : null}
            </div>
              <OriginBadge origin={row.original.origin} />
            </div>
            {row.original.phone?.trim() ? (
              <p className="text-xs text-muted-foreground">{row.original.phone}</p>
            ) : null}
            <p className="text-sm text-muted-foreground">
              {row.original.email}
            </p>
          </div>
        ),
        filterFn: (row, id, filterValue) => {
          const value = (filterValue as string).toLowerCase();
          return (
            row.original.name.toLowerCase().includes(value) ||
          (row.original.alias ?? "").toLowerCase().includes(value) ||
            row.original.email.toLowerCase().includes(value)
          );
        },
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={tTable("status")} />
        ),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "lastLoginAt",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={tTable("lastLogin")} />
        ),
        cell: ({ row }) => <LastLoginCell value={row.original.lastLoginAt} />,
      },
      {
        accessorKey: "joinDate",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={tTable("joinDate")} />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.joinDate}</span>
        ),
        filterFn: dateRangeFilterFn<User>(),
      },
      {
        accessorKey: "role",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={tTable("role")} />
        ),
        cell: ({ row }) => (
          <RoleBadges user={row.original} onRemoveRole={onRemoveRole} />
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{tTable("actions")}</span>,
        cell: ({ row }) => (
          <div className="text-right">
            <UserActions
              user={row.original}
              viewMode={viewMode}
              onManageRole={onManageRole}
              onViewProfile={onViewProfile}
              onCopyId={handleCopyId}
              onRemoveDriverClick={(user) =>
                setConfirmDialog({ open: true, user, action: "remove_driver" })
              }
              onDeleteClick={setDeleteTarget}
              onConfirmAction={(user, action) =>
                setConfirmDialog({ open: true, user, action })
              }
            />
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewMode]
  );

  const sortFields = [
    { id: "name", label: tTable("name") },
    { id: "status", label: tTable("status") },
    { id: "lastLoginAt", label: tTable("lastLogin") },
    { id: "joinDate", label: tTable("joinDate") },
    { id: "role", label: tTable("role") },
  ];

  const action = confirmDialog.action;
  const name = confirmDialog.user?.name ?? "";
  const destructive =
    action === "suspend" ||
    action === "remove_driver" ||
    action === "revoke_sessions";

  return (
    <>
      <DataTable
        columns={columns}
        data={users}
        searchKey="name"
        searchPlaceholder={tTable("searchPlaceholder")}
        className={className}
        tableMinHeight={tableMinHeight}
        dateFilterKey="joinDate"
        sortFields={sortFields}
        initialSearch={initialSearch}
      />

      <AlertDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tDialogs(`${action}.title`)}</AlertDialogTitle>
            <AlertDialogDescription>
              {tDialogs(`${action}.description`, { name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>
              {tDialogs("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleConfirmAction();
              }}
              disabled={isPending}
              className={
                destructive
                  ? "bg-destructive hover:bg-destructive/90"
                  : "bg-success hover:bg-success/90 text-success-foreground"
              }
            >
              {isPending ? (
                <>
                  <LottieLoader width={20} height={20} className="mr-2" />
                  {tDialogs("processing")}
                </>
              ) : (
                tDialogs(`${action}.confirm`)
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DeleteUserDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        user={deleteTarget}
        onConfirm={handleDelete}
        isDeleting={deleteUser.isPending}
      />
    </>
  );
}
