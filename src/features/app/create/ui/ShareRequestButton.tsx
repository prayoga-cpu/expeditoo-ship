"use client";

import { Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { shareRequest, type ShareableRequest } from "../share";

/** « Partager la demande » — see `share.ts`. Reads `window` only on press. */
export function ShareRequestButton({ request }: { request: ShareableRequest }) {
  const t = useTranslations("create.success.share");
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() =>
        void shareRequest(request, {
          origin: window.location.origin,
          nav: navigator,
          open: (url) => window.open(url, "_blank", "noopener,noreferrer"),
        })
      }
    >
      <Share2 className="h-4 w-4" aria-hidden />
      {t("button")}
    </Button>
  );
}
