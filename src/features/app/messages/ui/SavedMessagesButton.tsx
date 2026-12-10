"use client";

import { useState } from "react";
import { BookmarkPlus, MessageSquareQuote, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { LoadErrorState } from "@/components/ui/load-error-state";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/fetcher";
import { useSavedMessages } from "../hooks/useSavedMessages";

const MAX_LENGTH = 1000;

interface SavedMessagesButtonProps {
  /** What is in the message box now, offered for saving. */
  draft: string;
  /** Puts a saved text in the box. It never sends (saved_messages_spec.md §1). */
  onPick: (text: string) => void;
}

/** A row being written: a new one, or the id of the one being changed. */
type Editing = { id: string | null; text: string } | null;

/**
 * The person's own reusable messages, opened from the composer.
 *
 * A tap on a message fills the box and closes the list; sending stays the
 * person's own gesture. A bottom sheet at every width: on a phone it is where
 * the thumb already is, and on a desktop it stays next to the box it fills.
 */
export function SavedMessagesButton({ draft, onPick }: SavedMessagesButtonProps) {
  const t = useTranslations("messages.saved");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const { list, create, update, remove } = useSavedMessages(open);
  const busy = create.isPending || update.isPending || remove.isPending;
  const messages = list.data ?? [];

  const failed = (error: unknown) =>
    toast.error(
      error instanceof ApiError && error.code === "SAVED_MESSAGE_LIMIT"
        ? t("limit")
        : t("failed")
    );

  const pick = (text: string) => {
    onPick(text);
    setOpen(false);
  };

  const save = () => {
    const text = editing?.text.trim() ?? "";
    if (!editing || !text) return;
    const done = { onSuccess: () => setEditing(null), onError: failed };
    if (editing.id) update.mutate({ id: editing.id, body: text }, done);
    else create.mutate(text, done);
  };

  const saveDraft = () =>
    create.mutate(draft.trim(), { onSuccess: () => toast.success(t("saved")), onError: failed });

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="shrink-0 rounded-full"
        aria-label={t("button")}
        title={t("button")}
        onClick={() => setOpen(true)}
      >
        <MessageSquareQuote className="h-5 w-5" />
      </Button>

      <Sheet
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setEditing(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[80dvh] gap-0 rounded-t-xl pb-[env(safe-area-inset-bottom)] sm:max-w-lg"
        >
          <SheetHeader className="p-3 pr-10 sm:p-4 sm:pr-12">
            <SheetTitle className="text-base">{t("title")}</SheetTitle>
            <SheetDescription className="text-xs">{t("hint")}</SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3 sm:px-4 sm:pb-4">
            {list.isError ? (
              <LoadErrorState variant="inline" onRetry={() => list.refetch()} />
            ) : list.isLoading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t("loading")}</p>
            ) : (
              <>
                {messages.length === 0 && !editing && (
                  <p className="py-4 text-center text-sm text-muted-foreground">{t("empty")}</p>
                )}

                <ul className="space-y-2">
                  {messages.map((message) =>
                    editing?.id === message.id ? (
                      <li key={message.id}>
                        <Editor
                          text={editing.text}
                          busy={busy}
                          onChange={(text) => setEditing({ id: message.id, text })}
                          onCancel={() => setEditing(null)}
                          onSave={save}
                        />
                      </li>
                    ) : (
                      <li key={message.id} className="flex items-stretch gap-1 rounded-lg border">
                        <button
                          type="button"
                          className="min-h-11 flex-1 px-3 py-2 text-left text-sm whitespace-pre-wrap hover:bg-muted/50"
                          onClick={() => pick(message.body)}
                        >
                          {message.body}
                        </button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="shrink-0 self-center"
                          disabled={busy}
                          aria-label={t("edit")}
                          onClick={() => setEditing({ id: message.id, text: message.body })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mr-1 shrink-0 self-center"
                          disabled={busy}
                          aria-label={t("delete")}
                          onClick={() => remove.mutate(message.id, { onError: failed })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    )
                  )}
                </ul>

                {editing && editing.id === null ? (
                  <Editor
                    text={editing.text}
                    busy={busy}
                    onChange={(text) => setEditing({ id: null, text })}
                    onCancel={() => setEditing(null)}
                    onSave={save}
                  />
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      disabled={busy}
                      onClick={() => setEditing({ id: null, text: "" })}
                    >
                      <Plus className="h-4 w-4" />
                      {t("add")}
                    </Button>
                    {draft.trim() !== "" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="gap-1.5"
                        disabled={busy}
                        onClick={saveDraft}
                      >
                        <BookmarkPlus className="h-4 w-4" />
                        {t("saveDraft")}
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Editor({
  text,
  busy,
  onChange,
  onCancel,
  onSave,
}: {
  text: string;
  busy: boolean;
  onChange: (text: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const t = useTranslations("messages.saved");
  return (
    <div className="space-y-2 rounded-lg border p-2">
      {/* 16 px at every width: iOS zooms the page on a smaller field. */}
      <Textarea
        autoFocus
        rows={3}
        maxLength={MAX_LENGTH}
        aria-label={t("field")}
        placeholder={t("placeholder")}
        className="text-base md:text-base"
        value={text}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button type="button" size="sm" disabled={busy || text.trim() === ""} onClick={onSave}>
          {t("save")}
        </Button>
      </div>
    </div>
  );
}
