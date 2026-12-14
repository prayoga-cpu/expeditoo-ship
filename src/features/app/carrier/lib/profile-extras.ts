/** What the application's optional extras read as, one `[label, value]` per answered one (I1). */
export interface ExtrasSource {
  languages?: string[] | null;
  areasServed?: string | null;
  experienceYears?: number | null;
  insured?: boolean | null;
  insuranceAmountEur?: number | null;
}

interface ExtrasCopy {
  /** `extras.<key>` */
  t: (key: string, values?: Record<string, string | number>) => string;
  /** `extras.languageNames.<code>` */
  languageName: (code: string) => string;
  formatEuros: (euros: number) => string;
}

export function profileExtraRows(source: ExtrasSource, copy: ExtrasCopy): [string, string][] {
  const rows: [string, string][] = [];
  if (source.languages?.length) {
    rows.push([copy.t("languages"), source.languages.map(copy.languageName).join(", ")]);
  }
  if (source.areasServed) rows.push([copy.t("areasServed"), source.areasServed]);
  if (source.experienceYears != null) {
    rows.push([copy.t("experienceYears"), copy.t("yearsValue", { count: source.experienceYears })]);
  }
  if (source.insured != null) {
    rows.push([
      copy.t("insured"),
      source.insured
        ? source.insuranceAmountEur != null
          ? copy.t("insuredAmount", { amount: copy.formatEuros(source.insuranceAmountEur) })
          : copy.t("insuredOptions.yes")
        : copy.t("insuredOptions.no"),
    ]);
  }
  return rows;
}
