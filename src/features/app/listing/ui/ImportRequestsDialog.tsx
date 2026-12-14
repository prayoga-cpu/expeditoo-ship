"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Download, FileUp } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ImportAnalysis, ImportResult } from "../api/listing-import.api";
import {
  downloadCsv,
  importErrorKey,
  useAnalyseImport,
  useConfirmImport,
} from "../hooks/useListingImport";

const PROBLEM_ROWS_SHOWN = 8;

/**
 * « Importer un fichier » on « Mes demandes » (R15, listing_import_spec.md).
 * Pick a CSV from any system: it is read, shown row by row, and returned in our
 * format. Only « Créer les brouillons » writes, and it writes drafts — the
 * requester still opens each one and publishes it.
 */
export function ImportRequestsDialog() {
  const t = useTranslations("myJobs.import");
  const [open, setOpen] = useState(false);
  const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const analyse = useAnalyseImport();
  const confirm = useConfirmImport();

  const reset = () => {
    setAnalysis(null);
    setResult(null);
    setFileName("");
    analyse.reset();
    confirm.reset();
    if (input.current) input.current.value = "";
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setResult(null);
    analyse.mutate(await file.text(), {
      onSuccess: setAnalysis,
      onError: (error) => toast.error(t(importErrorKey(error))),
    });
  };

  const create = () => {
    if (!analysis) return;
    confirm.mutate(analysis.csv, {
      onSuccess: (done) => {
        setResult(done);
        setAnalysis(null);
      },
      onError: (error) => toast.error(t(importErrorKey(error))),
    });
  };

  const problems = analysis?.rows.filter((row) => row.problem) ?? [];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileUp className="size-4" aria-hidden />
          {t("button")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {!result && (
          <div className="space-y-2">
            <input
              ref={input}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="sr-only"
              aria-label={t("pick")}
              onChange={(event) => {
                const file = event.target.files?.[0];
                setFileName(file?.name ?? "");
                void onFile(file);
              }}
            />
            {/* The browser's own file button reads « Choose File » whatever the language. */}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={() => input.current?.click()}>
                <FileUp className="size-4" aria-hidden />
                {t("pick")}
              </Button>
              {fileName && <span className="min-w-0 truncate text-sm">{fileName}</span>}
            </div>
            <p className="text-xs text-muted-foreground">{t("limits")}</p>
            {analyse.isPending && <p className="text-sm">{t("reading")}</p>}
          </div>
        )}

        {analysis && (
          <div className="space-y-3">
            <p className="text-sm" role="status">
              {t("summary", { valid: analysis.valid, invalid: analysis.invalid })}
            </p>
            {analysis.ignoredColumns.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {t("ignored", { columns: analysis.ignoredColumns.join(", ") })}
              </p>
            )}
            {problems.length > 0 && (
              <ul className="space-y-1 text-sm">
                {problems.slice(0, PROBLEM_ROWS_SHOWN).map((row) => (
                  <li key={row.line} className="flex gap-2">
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {t("line", { n: row.line })}
                    </span>
                    <span>{row.title || t("untitled")} — {row.problem}</span>
                  </li>
                ))}
                {problems.length > PROBLEM_ROWS_SHOWN && (
                  <li className="text-xs text-muted-foreground">
                    {t("more", { n: problems.length - PROBLEM_ROWS_SHOWN })}
                  </li>
                )}
              </ul>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" onClick={() => downloadCsv(analysis.csv)}>
                <Download className="size-4" aria-hidden />
                {t("download")}
              </Button>
              <Button onClick={create} disabled={analysis.valid === 0 || confirm.isPending}>
                {t("create", { n: analysis.valid })}
              </Button>
            </div>
            {analysis.invalid > 0 && <p className="text-xs text-muted-foreground">{t("fixHint")}</p>}
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <p className="text-sm" role="status">{t("done", { n: result.created })}</p>
            {result.skipped.length > 0 && (
              <ul className="space-y-1 text-sm">
                {result.skipped.slice(0, PROBLEM_ROWS_SHOWN).map((row) => (
                  <li key={row.line}>{t("line", { n: row.line })} — {row.problem}</li>
                ))}
              </ul>
            )}
            <Button onClick={() => setOpen(false)}>{t("close")}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
