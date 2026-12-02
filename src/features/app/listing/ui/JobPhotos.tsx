"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/**
 * The photos the requester attached, on the job page. They were returned by
 * the API and never drawn (2.101.0, client 1 Dec: « impossible de cliquer sur
 * la photo pour zoomer »). A thumbnail opens the picture full size; arrows move
 * between them, and Escape or the close button leaves.
 *
 * Plain `<img>`: the URLs are the requester's own uploads on a public bucket,
 * and a zoomed view wants the original, not a resized one.
 */
export function JobPhotos({ photos }: { photos: { id: string; url: string }[] }) {
  const t = useTranslations("myJobs.detail.photos");
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length === 0) return null;

  const step = (by: number) =>
    setOpen((current) =>
      current === null ? null : (current + by + photos.length) % photos.length
    );

  return (
    <div className="space-y-2" data-testid="job-photos">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label={t("open", { index: index + 1, count: photos.length })}
              className="block cursor-zoom-in overflow-hidden rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <img src={photo.url} alt="" className="h-24 w-24 object-cover sm:h-28 sm:w-28" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent
          className="max-w-3xl"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") step(1);
            if (event.key === "ArrowLeft") step(-1);
          }}
        >
          <DialogTitle>
            {open !== null && t("title", { index: open + 1, count: photos.length })}
          </DialogTitle>
          {open !== null && (
            <img
              src={photos[open].url}
              alt={t("alt", { index: open + 1 })}
              className="max-h-[75vh] w-full rounded-lg object-contain"
            />
          )}
          {photos.length > 1 && (
            <div className="flex justify-between gap-2">
              <button
                type="button"
                className="rounded-md border px-3 py-1.5 text-sm"
                onClick={() => step(-1)}
              >
                {t("previous")}
              </button>
              <button
                type="button"
                className="rounded-md border px-3 py-1.5 text-sm"
                onClick={() => step(1)}
              >
                {t("next")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
