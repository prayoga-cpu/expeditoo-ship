"use client";

import { useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { ChevronLeft, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NumericInput } from "@/components/ui/numeric-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Stepper } from "@/components/Stepper";
import { InlineLoader } from "@/components/ui/page-loader";
import { NUMERIC_RULES } from "@/lib/numeric-input";
import { PinnedActions } from "@/components/ui/pinned-actions";
import { cn } from "@/lib/utils";
import { postalCodeExample, type JobCountry } from "@/lib/countries";
import { floorRequired, hasFloors } from "@/lib/location-types";
import { PhotoDropzone } from "./PhotoDropzone";
import { FieldError } from "./FieldError";
import { SizeField } from "./SizeField";
import { ItemField } from "./ItemField";
import { WeightBracketField } from "./WeightBracketField";
import { TimingField } from "./TimingField";
import { PublishTimingField } from "./PublishTimingField";
import { PickupPublicationNotice } from "./PublicationNotice";
import { SavedAddressPicker } from "./SavedAddressPicker";
import { CountrySelect } from "./CountrySelect";
import { AddressLabelField } from "@/features/app/profile/ui/AddressLabelField";
import { PackagingField } from "./PackagingField";
import { IllustrationField } from "./IllustrationField";
import { ToggleRow } from "./ToggleRow";
import { DetailsToggle, Folded, folded, useDetails, type Details } from "./MoreDetails";
import { FloorFields } from "./FloorFields";
import { JobKindLink, MovingFields } from "./MovingFields";
import { EstimateCard, HowItWorks } from "./EstimateCard";
import { RequestAssistant } from "./RequestAssistant";
import { LOCATION_TYPES, sameEndpoint, type LocationType } from "../schemas";
import { useAddressBook, type Address } from "../hooks/useAddressBook";
import { applySavedAddress, matchSavedAddress, type Side } from "../address-book";
import type { JobFormApi } from "../hooks/useJobForm";
import type { SnappedTime } from "../from-listing";

// `maplibre-gl` + `react-map-gl` are only needed once someone reaches the
// "Where" step, but a static import puts them in the same chunk as "What" —
// every /create visit paid for the map before picking a single address.
// Split the same way `LazyAblyProvider` already splits Ably.
const LocationPickerField = dynamic(
  () =>
    import("@/components/ui/location-picker-field").then(
      (mod) => mod.LocationPickerField
    ),
  { ssr: false, loading: () => <InlineLoader size="md" className="h-64" /> }
);

/**
 * Requesting transport: what moves, from where to where, when, and what the
 * requester expects to pay. Four steps, each validated on its own so nobody is
 * blocked by a field on a screen they have not reached yet.
 *
 * Carriers bid; the requester picks the offer. That is why the last step asks
 * for an expectation rather than a price — see `BudgetStep`.
 */
export function JobForm(props: JobFormApi) {
  const t = useTranslations("create");
  const {
    form,
    formTopRef,
    photos,
    isResuming,
    isGuest,
    snappedTimes,
    timing,
    pickupClampedFrom,
    publication,
    goToStep,
    handleTimingChange,
    currentStep,
    steps,
    isFirstStep,
    isLastStep,
    isSubmitting,
    handlePhotosChange,
    handleNext,
    handlePrev,
    prefillAddresses,
    applyAssistant,
    assistantFills,
    cargoChoices,
    requesterPhone,
    setJobKind,
    publish,
    saveDraft,
  } = props;
  const isMoving = form.watch("jobKind") === "moving";

  return (
    <div
      ref={formTopRef}
      className="mx-auto w-full max-w-2xl space-y-3 p-0 sm:space-y-6 sm:p-6 xl:max-w-3xl 2xl:max-w-4xl"
    >
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
          {t(isResuming ? "resume.title" : isMoving ? "moving.pageTitle" : "title")}
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          {t(isMoving ? "moving.subtitle" : "subtitle")}
        </p>
      </header>

      <Stepper
        steps={steps.map((step) => t(`steps.${step}`))}
        currentStep={currentStep}
        onStepClick={goToStep}
      />
      {/* The step in words, on a phone: four circles do not say where one is
          to a screen reader or at a glance (create_redesign_spec.md §3.4). */}
      <p data-step-progress className="-mt-1 text-xs text-muted-foreground sm:hidden" aria-live="polite">
        {t("progress", {
          current: currentStep + 1,
          total: steps.length,
          name: t(`steps.${steps[currentStep]}`),
        })}
      </p>

      {/* A shortcut onto a blank items request, never onto one being finished:
          a saved draft is the requester's own words already. */}
      {/* Before the first field, folded (R13): what posting leads to is a
          question people have before they start typing, not after the price. */}
      {currentStep === 0 && <HowItWorks />}

      {currentStep === 0 && !isResuming && !isMoving && !isGuest && (
        <RequestAssistant onApply={applyAssistant} />
      )}

      {/* `data-step` is what `scripts/measure-create.mjs` measures. */}
      <Card className="p-3 sm:p-6" data-step={steps[currentStep]}>
        {currentStep === 0 && (
          <WhatStep
            // Remounted when the assistant fills the form (`applyAssistant`).
            key={assistantFills}
            form={form}
            photos={photos}
            onPhotosChange={handlePhotosChange}
            onKindChange={setJobKind}
            cargoChoices={cargoChoices}
            guest={isGuest}
          />
        )}
        {currentStep === 1 && (
          <WhenStep
            form={form}
            timing={timing}
            onTimingChange={handleTimingChange}
            pickupClampedFrom={pickupClampedFrom}
            publication={publication}
            snappedTimes={snappedTimes}
          />
        )}
        {currentStep === 2 && (
          <WhereStep form={form} onAddressesLoaded={prefillAddresses} guest={isGuest} />
        )}
        {currentStep === 3 && (
          <BudgetStep
            form={form}
            publication={publication}
            requesterPhone={requesterPhone}
            onEditDates={() => goToStep(1)}
          />
        )}
      </Card>

      {/* Pinned above the bottom navigation wherever that bar shows (below
          `lg`), so « Suivant » never has to be scrolled to and never sits
          under the bar (create_redesign_spec.md §3.3). It was pinned on a
          phone only: on a tablet the bar came back over « Retour » and
          « Suivant » on the first scroll up (STATUS K2, 2026-12-10). On a
          phone it is one compact row, the way back as an arrow and the draft
          under a short name; from `lg` it is the row under the form. */}
      <PinnedActions
        surface="page"
        className="flex items-center justify-between gap-2 sm:flex-wrap sm:gap-3 max-sm:-mx-2 max-sm:px-2"
      >
        <Button
          type="button"
          variant="ghost"
          onClick={handlePrev}
          disabled={isFirstStep || isSubmitting}
          aria-label={t("buttons.back")}
          className="max-sm:size-9 max-sm:shrink-0 max-sm:p-0"
        >
          <ChevronLeft className="h-5 w-5 sm:hidden" aria-hidden />
          <span className="max-sm:hidden">{t("buttons.back")}</span>
        </Button>

        {/* Each action in its own box, the same size, across the bottom
            (Nicolas, 2026-12-15): on a phone the two share the row's width. */}
        <div className="flex min-w-0 justify-end gap-2 max-sm:flex-1 max-sm:[&>button]:flex-1 sm:flex-wrap sm:[&>button]:min-w-48">
          {/* A draft lives in an account; a guest has one button, at the end. */}
          {!isGuest && (
            <Button
              type="button"
              variant="outline"
              onClick={saveDraft}
              disabled={isSubmitting}
              aria-label={t("buttons.saveDraft")}
            >
              <span className="sm:hidden" aria-hidden>
                {t("buttons.saveDraftShort")}
              </span>
              <span className="max-sm:hidden">{t("buttons.saveDraft")}</span>
            </Button>
          )}
          {isLastStep ? (
            <Button type="button" data-primary-action onClick={publish} disabled={isSubmitting} className="min-w-0">
              <span className="truncate">
              {isGuest
                ? t("guest.publish")
                : isSubmitting
                ? t("buttons.posting")
                : form.watch("publishMode") === "schedule"
                  ? t("buttons.schedule")
                  : t("buttons.post")}
              </span>
            </Button>
          ) : (
            <Button type="button" data-primary-action onClick={handleNext} disabled={isSubmitting}>
              {t("buttons.next")}
            </Button>
          )}
        </div>
      </PinnedActions>
      {isGuest && isLastStep && (
        <p className="text-right text-xs text-muted-foreground">{t("guest.publishHint")}</p>
      )}
    </div>
  );
}

/**
 * `JobFormApi` is taken from the hook rather than written as
 * `UseFormReturn<JobFormValues>`: a resolver adds a third generic for the
 * transformed output, so the spelled-out version is a different type from the
 * one `useJobForm` actually returns.
 */
interface StepProps {
  form: JobFormApi["form"];
}

function WhatStep({
  form,
  photos,
  onPhotosChange,
  onKindChange,
  cargoChoices,
  guest,
}: StepProps & {
  guest: boolean;
  photos: string[];
  onPhotosChange: (p: string[]) => void;
  onKindChange: JobFormApi["setJobKind"];
  cargoChoices: JobFormApi["cargoChoices"];
}) {
  const t = useTranslations("create.what");
  const { register, formState, setValue, watch } = form;
  const errors = formState.errors;
  const kind = watch("jobKind") ?? "items";
  // What the step folds on a phone; anything already answered there, or
  // refused, opens it (create_redesign_spec.md §3.2).
  const details = useDetails(
    Boolean(
      watch("description") ||
        watch("isFragile") ||
        watch("needsHelp") ||
        watch("packagingLevel") ||
        watch("needsProtection") ||
        watch("needsPackaging") ||
        watch("illustration") ||
        errors.description ||
        errors.fragileNote
    )
  );

  if (kind === "moving") {
    return (
      <div className="space-y-3 sm:space-y-5">
        <JobKindLink kind={kind} onChange={onKindChange} />
        <MovingFields form={form} photos={photos} onPhotosChange={onPhotosChange} />
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-5">
      <JobKindLink kind={kind} onChange={onKindChange} />
      <ItemField form={form} choices={cargoChoices} />

      <div className={folded(details)}>
        <Label htmlFor="description">
          {t("descriptionLabel")}
        </Label>
        <Textarea
          id="description"
          rows={4}
          placeholder={t("descriptionPlaceholder")}
          {...register("description")}
        />
        <FieldError message={errors.description?.message} />
      </div>

      <WeightBracketField form={form} onChosen={() => cargoChoices.mark("weight")} />

      <SizeField form={form} onChosen={() => cargoChoices.mark("size")} />

      <div className={cn("space-y-2 sm:space-y-3", folded(details))}>
        <ToggleRow
          id="isFragile"
          label={t("fragile")}
          description={t("fragileHint")}
          checked={Boolean(watch("isFragile"))}
          onChange={(v) => setValue("isFragile", v)}
        />
        {watch("isFragile") && (
          <div className="pl-3">
            <Label htmlFor="fragileNote">{t("fragileNoteLabel")}</Label>
            <Input
              id="fragileNote"
              placeholder={t("fragileNotePlaceholder")}
              {...register("fragileNote")}
            />
            <FieldError message={errors.fragileNote?.message} />
          </div>
        )}
        <ToggleRow
          id="needsHelp"
          label={t("help")}
          description={t("helpHint")}
          checked={Boolean(watch("needsHelp"))}
          onChange={(v) => setValue("needsHelp", v)}
        />
      </div>

      <Folded details={details}>
        <PackagingField form={form} />
      </Folded>

      <div>
        <Label>{t("photos")}</Label>
        <p className="mb-2 mt-1 text-xs text-muted-foreground">
          {t("photosHint")}
        </p>
        {guest ? (
          // A photo is stored against an account: asked once there is one.
          <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
            {t("photosGuest")}
          </p>
        ) : (
          <>
            <PhotoDropzone photos={photos} onPhotosChange={onPhotosChange} />
            <Folded details={details} className="mt-3">
              <IllustrationField form={form} photos={photos} />
            </Folded>
          </>
        )}
      </div>

      <DetailsToggle details={details} hint={t("detailsHint")} />
    </div>
  );
}

/** The one message the two ends raise together (saved_addresses_spec.md §3.3). */
const SAME_ADDRESS = "create.validation.sameAddress";

/**
 * The lowest clearance on the way in, asked last on « Où » (R4): it describes
 * the places, not the goods, so a move is asked it too.
 */
function AccessHeightField({ form }: StepProps) {
  const t = useTranslations("create.what");
  const { register, formState } = form;
  return (
    <div>
      <Label htmlFor="accessHeightCm">{t("accessHeight")}</Label>
      <NumericInput
        id="accessHeightCm"
        rules={NUMERIC_RULES.CM}
        placeholder={t("accessHeightPlaceholder")}
        {...register("accessHeightCm")}
      />
      <p className="mt-1 text-xs text-muted-foreground">{t("accessHeightHint")}</p>
      <FieldError message={formState.errors.accessHeightCm?.message} />
    </div>
  );
}

function WhereStep({
  form,
  onAddressesLoaded,
  guest,
}: StepProps & { onAddressesLoaded: (addresses: Address[]) => void; guest: boolean }) {
  const t = useTranslations("create.where");
  // Every saved address, with a pin or not: one typed by hand — a foreign one
  // always is — is still an address, and a request needs no pin to be posted
  // (client_feedback_2026_10_31_spec.md §1.2).
  const { data: savedAddresses } = useAddressBook(!guest);

  // Both ends are filled together, so they can never be filled with the same
  // address; the hook makes sure it happens once per request.
  useEffect(() => {
    if (savedAddresses) onAddressesLoaded(savedAddresses);
  }, [savedAddresses, onAddressesLoaded]);

  // One fold for the step, both ends: the note, the contact on site, keeping
  // the address and the clearance. A link's note is required, so a link
  // opens it (create_redesign_spec.md §3.2).
  const { watch, formState } = form;
  const [pickup, dropoff] = [watch("pickup"), watch("dropoff")];
  const answered = (end: typeof pickup) =>
    Boolean(
      end?.note ||
        end?.contactName ||
        end?.contactPhone ||
        end?.saveAddress ||
        end?.locationEntry === "link" ||
        typeof end?.floor === "number" ||
        (end?.country ?? "FR") !== "FR"
    );
  const refused = (side: Side) => {
    const error = formState.errors[side];
    return Boolean(error?.note || error?.contactName || error?.contactPhone || error?.floor);
  };
  const details = useDetails(
    answered(pickup) ||
      answered(dropoff) ||
      refused("pickup") ||
      refused("dropoff") ||
      Boolean(watch("accessHeightCm") || formState.errors.accessHeightCm)
  );

  return (
    <div className="space-y-5 sm:space-y-8">
      <EndpointFields
        form={form}
        side="pickup"
        title={t("pickup")}
        addresses={savedAddresses}
        details={details}
      />
      <EndpointFields
        form={form}
        side="dropoff"
        title={t("dropoff")}
        addresses={savedAddresses}
        details={details}
      />
      <Folded details={details}>
        <AccessHeightField form={form} />
      </Folded>
      <DetailsToggle details={details} hint={t("detailsHint")} />
    </div>
  );
}

function EndpointFields({
  form,
  side,
  title,
  addresses,
  details,
}: StepProps & {
  side: Side;
  title: string;
  /** The step's fold (`WhereStep`). */
  details: Details;
  /** Undefined while the address book loads: nothing is said about it yet. */
  addresses: Address[] | undefined;
}) {
  const t = useTranslations("create.where");
  const tTypes = useTranslations("create.locationTypes");
  const { setValue, watch, formState, clearErrors } = form;
  const endpoint = watch(side);
  const other = watch(side === "pickup" ? "dropoff" : "pickup");
  const error = formState.errors[side];
  const locationType = endpoint?.locationType;

  const switchToNewAddress = useCallback(() => {
    setValue(`${side}.address`, "");
    setValue(`${side}.city`, "");
    setValue(`${side}.postalCode`, "");
    // Not `blankToUndefined`-backed like `floor` — `lat`/`lng` are required
    // numbers in the schema, so clearing them for a fresh custom entry is a
    // deliberate cast.
    setValue(`${side}.lat`, undefined as unknown as number);
    setValue(`${side}.lng`, undefined as unknown as number);
    setValue(`${side}.locationEntry`, undefined);
  }, [setValue, side]);

  const book = addresses ?? [];
  const selectedAddress = matchSavedAddress(book, endpoint);
  const usingSavedAddress = selectedAddress !== undefined;
  const country = endpoint?.country ?? "FR";
  const example = postalCodeExample(country);

  // Another country is another address: the one there was typed or found in
  // the old one, and its postal code no longer has the right shape.
  const changeCountry = (next: JobCountry) => {
    if (next === country) return;
    setValue(`${side}.country`, next);
    switchToNewAddress();
    clearErrors([`${side}.address`, `${side}.postalCode`, `${side}.city`]);
  };

  // A place without floors keeps none: a port answered « 3ᵉ étage » while it
  // was an apartment would otherwise reach the carrier.
  const changeLocationType = (next: LocationType) => {
    setValue(`${side}.locationType`, next);
    if (!hasFloors(next)) {
      setValue(`${side}.floor`, undefined);
      setValue(`${side}.hasLift`, undefined);
      clearErrors([`${side}.floor`, `${side}.hasLift`]);
    }
  };

  // Said under the delivery the moment the two ends are the same, not only
  // after « Suivant »; and a refusal the ends no longer earn is not repeated.
  let addressError = error?.address?.message;
  if (side === "dropoff") {
    const same = sameEndpoint(other, endpoint);
    if (same) addressError = SAME_ADDRESS;
    else if (addressError === SAME_ADDRESS) addressError = undefined;
  }

  const floorOnPhone =
    details.open || floorRequired(locationType, watch("jobKind") === "moving");
  const linkEntry = endpoint?.locationEntry === "link";
  // Before a link resolves, "address/city/postal required" describe fields
  // this mode has not shown yet; the one thing missing is the link itself.
  const awaitingLink = linkEntry && endpoint?.lat === undefined;

  return (
    <section className="space-y-3 sm:space-y-4">
      <h2 className="text-base sm:text-lg font-semibold">{title}</h2>

      {addresses && (
        <SavedAddressPicker
          id={`${side}-saved-address`}
          side={side}
          addresses={book}
          selectedId={selectedAddress?.id}
          otherSideId={matchSavedAddress(book, other)?.id}
          onSelect={(address) =>
            address
              ? applySavedAddress(setValue, side, address)
              : switchToNewAddress()
          }
        />
      )}

      {/* France unless said otherwise: the country is in the step's fold. */}
      <div className={folded(details)}>
        <Label htmlFor={`${side}-country`} required>
          {t(`country.${side}`)}
        </Label>
        <CountrySelect id={`${side}-country`} value={country} onChange={changeCountry} />
      </div>

      {/* The delivery's refusal belongs to the address, whichever way it was
          given — a saved one included, where it was never shown and
          « Suivant » refused in silence. */}
      {usingSavedAddress && <FieldError message={addressError} />}

      {!usingSavedAddress && (
        <>
          {/* The shared picker rather than a private map: it already searches
              Nominatim, drags a pin, reverse-geocodes and refuses anywhere
              outside the end's country, in both languages and both themes. */}
          <LocationPickerField
            // Remounted per country: the map opens on, and is held to, it.
            key={country}
            id={`${side}-location`}
            allowManualOnly
            countryCode={country}
            addressLabel={t(`addressLabel.${side}`)}
            requiredTown
            requiredPostalCode={Boolean(example)}
            searchPlaceholder={t(`searchPlaceholder.${side}`)}
            // A country whose format is not known asks for none: the code
            // is optional there (postal_codes_abroad_spec.md §5).
            postalCodePlaceholder={
              example ? t("postalCodeExample", { example }) : t("postalCodeOptional")
            }
            mode={endpoint?.locationEntry}
            onModeChange={(mode) => {
              setValue(`${side}.locationEntry`, mode);
              // Both rules belong to the link mode; the next "Next" asks
              // again under whichever mode is chosen now.
              clearErrors([`${side}.lat`, `${side}.note`]);
            }}
            value={{
              address: endpoint?.address ?? "",
              city: endpoint?.city ?? "",
              postalCode: endpoint?.postalCode ?? "",
              lat: endpoint?.lat ?? null,
              lng: endpoint?.lng ?? null,
            }}
            onChange={(next) => {
              setValue(`${side}.address`, next.address, {
                shouldValidate: true,
              });
              // Re-checked only while an error is showing: a pin or a link
              // that fills these in must clear what an earlier "Next" said
              // about them, but opening a mode must not raise anything new.
              setValue(`${side}.city`, next.city, {
                shouldValidate: Boolean(error?.city),
              });
              setValue(`${side}.postalCode`, next.postalCode, {
                shouldValidate: Boolean(error?.postalCode),
              });
              // `null` is a real answer here — switching to manual mode (or
              // back to the map for a fresh pin) clears whatever coordinates
              // were there, and the schema now accepts an endpoint with none.
              // Validated only when a pin arrives, so it clears the link
              // mode's "paste the link" error without raising it the moment
              // someone opens that mode.
              const pinned = next.lat !== null;
              setValue(`${side}.lat`, next.lat ?? undefined, {
                shouldValidate: pinned,
              });
              setValue(`${side}.lng`, next.lng ?? undefined, {
                shouldValidate: pinned,
              });
            }}
          />
          {awaitingLink ? (
            <FieldError message={error?.lat?.message} />
          ) : (
            <>
              <FieldError message={addressError} />
              <FieldError message={error?.city?.message} />
              <FieldError message={error?.postalCode?.message} />
            </>
          )}

          <div className={cn("flex items-center gap-2", folded(details))}>
            <Checkbox
              id={`${side}-save-address`}
              checked={Boolean(endpoint?.saveAddress)}
              onCheckedChange={(checked) =>
                setValue(`${side}.saveAddress`, checked === true)
              }
            />
            <Label
              htmlFor={`${side}-save-address`}
              className="cursor-pointer font-normal"
            >
              {t("saveAddress")}
            </Label>
          </div>
          {endpoint?.saveAddress && (
            <AddressLabelField
              id={`${side}-address-label`}
              label={t("addressLabelField")}
              value={endpoint?.addressLabel ?? ""}
              onChange={(label) => setValue(`${side}.addressLabel`, label)}
            />
          )}
        </>
      )}

      {/* Directly under the address, so the floor it asks for follows it
          (client_feedback_2026_10_31_spec.md §3). One grid with the floor:
          side by side on a phone, the kind of place on its own row from `sm`
          (mobile_density_spec.md §9). */}
      <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:gap-x-3 sm:gap-y-4">
        <div
          className={
            hasFloors(locationType)
              ? // Beside the floor on a phone — unless the floor is folded.
                cn("min-w-0 sm:col-span-2", !floorOnPhone && "max-sm:col-span-2")
              : "col-span-2"
          }
        >
          <Label htmlFor={`${side}-location-type`} required>
            {t("locationType")}
          </Label>
          <Select
            value={locationType}
            onValueChange={(v) => changeLocationType(v as LocationType)}
          >
            <SelectTrigger id={`${side}-location-type`} className="max-sm:w-full">
              <SelectValue placeholder={t("select")} />
            </SelectTrigger>
            <SelectContent>
              {LOCATION_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {tTypes(type)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={error?.locationType?.message} />
        </div>

        <FloorFields form={form} side={side} optionalClassName={folded(details)} />
      </div>

      <div className={folded(details)}>
        {/* Beside a link the note is the only description the carrier gets
            of the spot, so it stops being optional (`endpointSchema`). */}
        <Label htmlFor={`${side}-note`} required={linkEntry}>
          {linkEntry ? t("linkNoteLabel") : t("noteLabel")}
        </Label>
        <Textarea
          id={`${side}-note`}
          rows={2}
          placeholder={linkEntry ? t("linkNotePlaceholder") : t("notePlaceholder")}
          value={endpoint?.note ?? ""}
          onChange={(e) =>
            setValue(`${side}.note`, e.target.value, {
              shouldValidate: Boolean(error?.note),
            })
          }
        />
        <FieldError message={error?.note?.message} />
      </div>

      <div className={cn("grid gap-3 sm:grid-cols-2", folded(details))}>
        <div>
          <Label htmlFor={`${side}-contact-name`}>{t("contactName")}</Label>
          <Input
            id={`${side}-contact-name`}
            placeholder={t("contactNamePlaceholder")}
            value={endpoint?.contactName ?? ""}
            onChange={(e) => setValue(`${side}.contactName`, e.target.value)}
          />
          <FieldError message={error?.contactName?.message} />
        </div>
        <div>
          <Label htmlFor={`${side}-contact-phone`}>
            {t("contactPhone")}
          </Label>
          <PhoneInput
            id={`${side}-contact-phone`}
            placeholder={t("contactPhonePlaceholder")}
            value={endpoint?.contactPhone ?? ""}
            onChange={(next) =>
              setValue(`${side}.contactPhone`, next, { shouldValidate: true })
            }
          />
          <FieldError message={error?.contactPhone?.message} />
        </div>
      </div>

    </section>
  );
}

function WhenStep({
  form,
  timing,
  onTimingChange,
  pickupClampedFrom,
  publication,
  snappedTimes,
}: StepProps & {
  timing: JobFormApi["timing"];
  onTimingChange: JobFormApi["handleTimingChange"];
  pickupClampedFrom: JobFormApi["pickupClampedFrom"];
  publication: JobFormApi["publication"];
  snappedTimes: JobFormApi["snappedTimes"];
}) {
  const errors = form.formState.errors;

  return (
    <div className="space-y-3 sm:space-y-5">
      <SnappedTimesNotice times={snappedTimes} />
      <TimingField
        timing={timing}
        onChange={onTimingChange}
        pickupError={errors.pickupFrom?.message ?? errors.pickupUntil?.message}
        dropoffError={errors.dropoffFrom?.message ?? errors.dropoffUntil?.message}
        pickupDaysError={errors.pickupDays?.message}
        dropoffDaysError={errors.dropoffDays?.message}
        pickupClampedFrom={pickupClampedFrom}
        publication={publication}
        hours={{
          pickup: {
            from: (form.watch("pickupTimeFrom") as string | undefined) ?? "",
            to: (form.watch("pickupTimeTo") as string | undefined) ?? "",
          },
          dropoff: {
            from: (form.watch("dropoffTimeFrom") as string | undefined) ?? "",
            to: (form.watch("dropoffTimeTo") as string | undefined) ?? "",
          },
        }}
        onHoursChange={(side, next) => {
          form.setValue(`${side}TimeFrom`, next.from, { shouldValidate: true });
          form.setValue(`${side}TimeTo`, next.to, { shouldValidate: true });
        }}
        hoursError={{
          pickup: errors.pickupTimeFrom?.message ?? errors.pickupTimeTo?.message,
          dropoff: errors.dropoffTimeFrom?.message ?? errors.dropoffTimeTo?.message,
        }}
      />
    </div>
  );
}

/**
 * A resumed request's exact time that the half-hour list could not show, and
 * the one selected instead (draft_requests_spec.md §2). A warning, not an
 * error: it blocks nothing. Amber is carried by the icon and the tint, as in
 * `PickupPublicationNotice` — amber text measured under 4.5:1.
 */
function SnappedTimesNotice({ times }: { times: SnappedTime[] }) {
  const t = useTranslations("create.resume.snappedTime");
  if (times.length === 0) return null;

  return (
    <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
      <div className="space-y-1">
        {times.map((time) => (
          <p key={time.side}>
            {t(time.side, { saved: time.saved, selected: time.selected })}
          </p>
        ))}
      </div>
    </div>
  );
}

function BudgetStep({
  form,
  publication,
  onEditDates,
  requesterPhone,
}: StepProps & {
  publication: JobFormApi["publication"];
  onEditDates: () => void;
  requesterPhone: JobFormApi["requesterPhone"];
}) {
  const t = useTranslations("create.budget");
  const { register, formState } = form;

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* « Estimation du prix » first, as the client's reference has it: the
          figure the budget below is most often typed from (spec §4). */}
      <EstimateCard form={form} />

      <div>
        <Label htmlFor="budgetEuros" required>
          {t("label")}
        </Label>
        <div className="relative mt-1">
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl font-semibold text-muted-foreground">
            €
          </span>
          {/* Text, not a number box: « 040 » reads « 40 » as it is typed,
              and cents take the language's separator
              (numeric_input_spec.md §1). The form holds the text. */}
          <NumericInput
            id="budgetEuros"
            rules={NUMERIC_RULES.MONEY}
            className="h-14 pl-10 text-2xl font-semibold"
            {...register("budgetEuros")}
          />
        </div>
        <FieldError message={formState.errors.budgetEuros?.message} />
        <p className="mt-1.5 text-xs text-muted-foreground sm:mt-2 sm:text-sm">
          {form.watch("isFixedPrice") ? t("fixedPrice.budgetHint") : t("hint")}
        </p>
      </div>

      {/* The budget becomes the price: transporters accept it or pass, and
          nobody sends a counter-price (fixed_price_spec.md §2). */}
      <ToggleRow
        id="isFixedPrice"
        label={t("fixedPrice.label")}
        description={t("fixedPrice.hint")}
        checked={Boolean(form.watch("isFixedPrice"))}
        onChange={(v) => form.setValue("isFixedPrice", v, { shouldDirty: true })}
      />

      <PublishTimingField form={form} scheduleIssue={publication.schedule} />

      {/* Asked once, at the first publication: the carrier who is chosen and
          paid must be able to reach the requester (phones_spec.md §1). */}
      {requesterPhone.needed && (
        <div>
          <Label htmlFor="requesterPhone" required>
            {t("phone.label")}
          </Label>
          <PhoneInput
            id="requesterPhone"
            className="mt-1"
            value={requesterPhone.phone}
            onChange={requesterPhone.change}
            placeholder={t("phone.placeholder")}
            aria-invalid={Boolean(requesterPhone.error)}
          />
          <FieldError
            message={requesterPhone.error ? t(`phone.${requesterPhone.error}`) : undefined}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">{t("phone.hint")}</p>
        </div>
      )}

      {/* The pickup was chosen on the step before, but publication is decided
          here — so is the warning the client asked for, and a way back to the
          dates when they no longer leave carriers time to bid
          (publication_timing_spec.md §3.3). */}
      <PickupPublicationNotice publication={publication} onEditDates={onEditDates} />

    </div>
  );
}
