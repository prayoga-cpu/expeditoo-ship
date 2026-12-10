"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LottieLoader } from "@/components/ui/lottie-loader";
import Link from "next/link";
import { X } from "lucide-react";
import type { User } from "../types";
import { useTranslations } from "next-intl";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidContactPostalCode } from "@/lib/french-identifiers";
import type { GrantAddress } from "@/server/dto/user.dto";
import {
  DRIVER_FILE_ROLES,
  MANAGEABLE_ROLES,
  chipsHeld,
  type ManageableRole,
} from "../lib/role-groups";

const NO_ADDRESS: GrantAddress = { addressLine: "", city: "", postalCode: "" };

interface RoleManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onUpdateRole: (role: string, address?: GrantAddress) => void;
  /** Omitted keeps the held chips read-only rather than showing a control
   * that would just 403 — same convention as `UsersTable`'s own chips. */
  onRemoveRole?: (
    user: User,
    role: string
  ) => Promise<{ success: boolean; message: string }>;
  isUpdating: boolean;
}

export function RoleManagementDialog({
  open,
  onOpenChange,
  user,
  onUpdateRole,
  onRemoveRole,
  isUpdating,
}: RoleManagementDialogProps) {
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [removing, setRemoving] = useState<string | null>(null);
  const [address, setAddress] = useState<GrantAddress>(NO_ADDRESS);
  const t = useTranslations("admin.roles");
  const tTable = useTranslations("admin.users.table");
  const { toast } = useToast();
  const tMessages = useTranslations("admin.users.messages");

  const held = user ? chipsHeld(user.roles) : [];
  const addable = MANAGEABLE_ROLES.filter((role) => !held.includes(role));
  // « Chauffeur interne » and « Transporteur » come with a driver file: picking
  // one creates or approves it, and the person lands in the Drivers list. Said
  // here because the file is what an admin then completes (driver_types_spec.md §5).
  const picksDriverFile = DRIVER_FILE_ROLES.includes(selectedRole as ManageableRole);

  // The grant creates the driver file when there is none, and a file carries
  // the person's address (C15): asked here, once, instead of left empty.
  const needsAddress = picksDriverFile && !user?.driverApplication;
  const addressReady =
    address.addressLine.trim() !== "" &&
    address.city.trim() !== "" &&
    isValidContactPostalCode(address.postalCode);

  const handleOpenChange = (newOpen: boolean) => {
    if (!isUpdating) {
      onOpenChange(newOpen);
      if (!newOpen) {
        setSelectedRole("");
        setAddress(NO_ADDRESS);
      }
    }
  };

  const handleAssignRole = () => {
    if (selectedRole) {
      onUpdateRole(selectedRole, needsAddress ? address : undefined);
      setSelectedRole("");
      setAddress(NO_ADDRESS);
    }
  };

  const handleRemove = async (role: string) => {
    if (!user || !onRemoveRole) return;
    setRemoving(role);
    try {
      const result = await onRemoveRole(user, role);
      // The catalogue's sentence: `result.message` is the server's English.
      if (!result.success) {
        toast({ description: tMessages("errorDesc"), variant: "destructive" });
      }
    } catch {
      toast({ description: tMessages("errorDesc"), variant: "destructive" });
    } finally {
      setRemoving(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description")} <strong>{user?.name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              {t("currentRoles")}
            </p>
            <div className="flex flex-wrap gap-1">
              {held.length === 0 && (
                <span className="text-xs text-muted-foreground">
                  {t("noRoles")}
                </span>
              )}
              {held.map((role) => {
                const label = t(role);
                return (
                  <Badge
                    key={role}
                    variant="secondary"
                    className="gap-1 text-xs capitalize"
                  >
                    {label}
                    {onRemoveRole && held.length > 1 && (
                      <button
                        type="button"
                        disabled={removing === role || isUpdating}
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
          </div>

          {addable.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                {t("addRole")}
              </p>
              <div className="flex gap-2">
                <Select
                  value={selectedRole}
                  onValueChange={setSelectedRole}
                  disabled={isUpdating}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder={t("selectPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {addable.map((role) => (
                      <SelectItem key={role} value={role}>
                        {t(role)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleAssignRole}
                  disabled={isUpdating || !selectedRole || (needsAddress && !addressReady)}
                >
                  {isUpdating ? (
                    <LottieLoader width={20} height={20} />
                  ) : (
                    t("assignRole")
                  )}
                </Button>
              </div>
            </div>
          )}

          {needsAddress && (
            <fieldset className="space-y-2" disabled={isUpdating}>
              <legend className="text-xs font-medium text-muted-foreground">
                {t("addressLegend")}
              </legend>
              <div>
                <Label htmlFor="grant-address-line">{t("addressLine")}</Label>
                <Input
                  id="grant-address-line"
                  autoComplete="off"
                  value={address.addressLine}
                  onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-[7rem_1fr] gap-2">
                <div>
                  <Label htmlFor="grant-postal-code">{t("postalCode")}</Label>
                  <Input
                    id="grant-postal-code"
                    autoComplete="off"
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="grant-city">{t("city")}</Label>
                  <Input
                    id="grant-city"
                    autoComplete="off"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  />
                </div>
              </div>
            </fieldset>
          )}

          {picksDriverFile && (
            <p className="text-xs text-muted-foreground">
              {t(selectedRole === "driver" ? "inHouseHint" : "carrierHint")}{" "}
              <Link
                href="/admin/drivers?tab=applications"
                className="font-medium text-primary underline-offset-2 hover:underline"
                onClick={() => onOpenChange(false)}
              >
                {t("openApplications")}
              </Link>
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isUpdating}
          >
            {t("cancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
