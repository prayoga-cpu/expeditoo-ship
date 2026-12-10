"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MessageSquarePlus, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FeedbackDialog } from "./FeedbackDialog";

/**
 * « J'ai une demande », on the help pages.
 *
 * It used to be a quick link of its own on `/profile`; the client asked for it
 * under « Contact & Aide » (client_feedback_2026_10_spec.md §6), which is the
 * page that link opens. A dialog rather than a page, as before: the request
 * reaches the same feedback queue the header launcher feeds.
 */
export function FeedbackRequestCard() {
  const t = useTranslations("feedback.helpCard");
  // Which kind the dialog opens on: a request, or a review of the app (W1).
  const [open, setOpen] = useState<"bug" | "general" | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquarePlus className="h-5 w-5 text-primary" />
          {t("title")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">{t("description")}</p>
        <div className="space-y-2">
          <Button variant="outline" className="w-full" onClick={() => setOpen("bug")}>
            {t("button")}
          </Button>
          <Button variant="ghost" className="w-full gap-2" onClick={() => setOpen("general")}>
            <Star className="h-4 w-4" />
            {t("rate")}
          </Button>
        </div>
      </CardContent>
      <FeedbackDialog
        open={open !== null}
        onOpenChange={(next) => !next && setOpen(null)}
        initialType={open ?? "bug"}
      />
    </Card>
  );
}
