"use client";

import { useState } from "react";
import { AlertTriangle, Route, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageLoader } from "@/components/ui/page-loader";
import { RowList } from "@/components/ui/row-list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TRIP_VEHICLE_TYPES, type TripVehicleType } from "@/lib/trip-vehicle";
import { CarrierMatchCard } from "@/features/app/listing/ui/CarrierMatchCard";
import type { CarrierSearchQuery } from "../api/carrier-search.api";
import { searchErrorKey, useCarrierSearch, useContactFromSearch } from "../hooks/useCarrierSearch";

/**
 * « Trouver un transporteur » (V21): two towns and, if wanted, a day. Only
 * drivers who opted their trajet in are found, and a card shows the nine
 * public fields, so this is a way to ask — never a list to browse
 * (docs/specs/carrier_search_spec.md). Nothing is searched until « Rechercher ».
 */
export function CarrierSearchScreen() {
  const t = useTranslations("carrierSearch");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [vehicleType, setVehicleType] = useState<TripVehicleType | "any">("any");
  const [tailLift, setTailLift] = useState(false);
  const types = useTranslations("carrier.trips.vehicleTypes");
  const [query, setQuery] = useState<CarrierSearchQuery | null>(null);

  const search = useCarrierSearch(query);
  const contact = useContactFromSearch(query);
  const items = search.data?.items ?? [];
  const ready = from.trim().length >= 2 && to.trim().length >= 2;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    setQuery({
      from: from.trim(),
      to: to.trim(),
      ...(date ? { date } : {}),
      ...(vehicleType !== "any" ? { vehicleType } : {}),
      ...(tailLift ? { tailLift: "1" as const } : {}),
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-0 sm:p-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="cs-from" className="text-xs text-muted-foreground">
            {t("from")}
          </Label>
          <Input
            id="cs-from"
            className="text-base"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder={t("fromPlaceholder")}
            autoComplete="off"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cs-to" className="text-xs text-muted-foreground">
            {t("to")}
          </Label>
          <Input
            id="cs-to"
            className="text-base"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder={t("toPlaceholder")}
            autoComplete="off"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cs-date" className="text-xs text-muted-foreground">
            {t("date")}
          </Label>
          <Input
            id="cs-date"
            type="date"
            className="text-base"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="cs-vehicle" className="text-xs text-muted-foreground">
            {t("vehicleType")}
          </Label>
          <Select value={vehicleType} onValueChange={(v) => setVehicleType(v as TripVehicleType | "any")}>
            <SelectTrigger id="cs-vehicle" className="text-base">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">{t("anyVehicle")}</SelectItem>
              {TRIP_VEHICLE_TYPES.map((id) => (
                <SelectItem key={id} value={id}>
                  {types(id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end justify-between gap-3 rounded-lg border border-border px-3 py-2">
          <Label htmlFor="cs-tail-lift" className="text-sm">
            {t("tailLift")}
          </Label>
          <Switch id="cs-tail-lift" checked={tailLift} onCheckedChange={setTailLift} />
        </div>
        <Button type="submit" disabled={!ready || search.isFetching} className="sm:col-span-3">
          <Search className="mr-2 h-4 w-4" aria-hidden />
          {t("submit")}
        </Button>
      </form>

      {query === null ? null : search.isError ? (
        <CenteredEmptyState
          icon={AlertTriangle}
          title={t("loadError.title")}
          description={t(searchErrorKey(search.error, "loadError.description"))}
        >
          <Button variant="outline" onClick={() => void search.refetch()}>
            {t("loadError.retry")}
          </Button>
        </CenteredEmptyState>
      ) : search.isLoading ? (
        <PageLoader className="xl:min-h-[40vh]" />
      ) : items.length === 0 ? (
        <CenteredEmptyState icon={Route} title={t("empty.title")} description={t("empty.description")}>
          <Button asChild variant="outline">
            <a href="/create">{t("empty.create")}</a>
          </Button>
        </CenteredEmptyState>
      ) : (
        <div className="grid gap-3">
          {search.data !== undefined && search.data.total > items.length && (
            <p className="text-sm text-muted-foreground">
              {t("truncated", { shown: items.length, total: search.data.total })}
            </p>
          )}
          <RowList className="grid gap-4">
            {items.map((match) => (
              <CarrierMatchCard
                key={match.matchId}
                match={match}
                isContacting={contact.isPending && contact.variables === match.matchId}
                disabled={contact.isPending}
                onContact={(matchId) => contact.mutate(matchId)}
              />
            ))}
          </RowList>
        </div>
      )}
    </div>
  );
}
