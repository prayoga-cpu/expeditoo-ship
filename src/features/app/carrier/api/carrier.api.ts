import { api } from "@/lib/fetcher";

export type CarrierStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "suspended"
  | "deregistered";

export interface Vehicle {
  id: string;
  type: string;
  make: string | null;
  model: string | null;
  year: number | null;
  plateNumber: string;
  maxWeightKg: number;
  maxLengthCm: number | null;
  maxWidthCm: number | null;
  maxHeightCm: number | null;
  features: string[];
  isActive: boolean;
}

export interface CarrierDocument {
  id: string;
  kind: string;
  status: "pending" | "accepted" | "rejected";
  expiresAt: string | null;
  rejectionReason: string | null;
}

export interface CarrierApplication {
  id: string;
  /** `private` is the in-house Expeditop driver; `professional` the outside carrier. */
  kind: "professional" | "private";
  companyName: string;
  /** Null for an in-house driver. */
  siret: string | null;
  vatNumber: string | null;
  legalForm: string | null;
  contactPhone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  /** « À propos » — the applicant's own words; read back into the form. */
  bio?: string | null;
  /** I1: optional extras the reviewer reads (0062). */
  languages?: string[];
  areasServed?: string | null;
  experienceYears?: number | null;
  insured?: boolean | null;
  insuranceAmountEur?: number | null;
  status: CarrierStatus;
  ibanLast4: string | null;
  bicLast4: string | null;
  rejectionReason: string | null;
  suspensionReason: string | null;
  /** « Absent » — client_feedback_2026_10_29_spec.md §REQ-02. */
  absentSince: string | null;
  absentUntil: string | null;
  absenceReason: string | null;
  deregisteredAt: string | null;
  deregistrationReason: string | null;
  documents: CarrierDocument[];
  vehicles: Vehicle[];
}

/** Mirrors `upsertCarrierSchema` (src/server/dto/carrier.dto.ts). */
export type CarrierProfileInput =
  | {
      kind: "professional";
      companyName: string;
      siret: string;
      vatNumber?: string;
      legalForm?: string;
      contactPhone: string;
      addressLine: string;
      city: string;
      postalCode: string;
      bio?: string;
    } & CarrierExtrasInput
  | {
      kind: "private";
      contactPhone: string;
      addressLine: string;
      city: string;
      postalCode: string;
      bio?: string;
    } & CarrierExtrasInput;

/** I1: the optional extras; `null` or `[]` clears one, absent leaves it. */
export interface CarrierExtrasInput {
  languages?: string[];
  areasServed?: string | null;
  experienceYears?: number | null;
  insured?: boolean | null;
  insuranceAmountEur?: number | null;
}

export interface VehicleInput {
  type: string;
  make?: string;
  model?: string;
  year?: number;
  plateNumber: string;
  maxWeightKg: number;
  maxLengthCm?: number;
  maxWidthCm?: number;
  maxHeightCm?: number;
  features?: string[];
}

export const carrierApi = {
  getApplication: () =>
    api.get<CarrierApplication | null>("/api/carrier/application"),

  saveProfile: (input: CarrierProfileInput) =>
    api.post<CarrierApplication>("/api/carrier/application", input),

  submit: () => api.post<CarrierApplication>("/api/carrier/application/submit"),

  withdraw: () =>
    api.post<CarrierApplication>("/api/carrier/application/withdraw"),

  /** « Je m'absente » / « Je suis de retour » (§REQ-02). */
  setAvailability: (
    input:
      | { absent: true; until: string | null; reason: string | null }
      | { absent: false }
  ) => api.put<CarrierApplication>("/api/carrier/availability", input),

  /** « Me désinscrire » (§REQ-02). */
  deregister: (reason: string | null) =>
    api.post<CarrierApplication>("/api/carrier/deregister", { reason }),

  setBanking: (accountHolder: string, iban: string, bic: string) =>
    api.post<CarrierApplication>("/api/carrier/banking", { accountHolder, iban, bic }),

  /**
   * Sends the file itself rather than a URL: KYC documents must never transit
   * the public upload path (docs/specs/carrier_kyc_spec.md §4).
   */
  uploadDocument: (kind: string, file: File, expiresAt?: string) => {
    const form = new FormData();
    form.set("kind", kind);
    form.set("file", file);
    if (expiresAt) form.set("expiresAt", expiresAt);
    return api.post<CarrierDocument>("/api/carrier/documents", form);
  },

  /** Documents are only ever reachable through a short-lived signed URL. */
  viewDocument: (id: string) =>
    api.get<{ url: string; expiresInSeconds: number }>(
      `/api/carrier/documents/${id}`
    ),

  listVehicles: () => api.get<Vehicle[]>("/api/carrier/vehicles"),

  addVehicle: (input: VehicleInput) =>
    api.post<Vehicle>("/api/carrier/vehicles", input),

  updateVehicle: (id: string, input: Partial<VehicleInput> & { isActive?: boolean }) =>
    api.patch<Vehicle>(`/api/carrier/vehicles/${id}`, input),

  deleteVehicle: (id: string) =>
    api.delete<{ deleted: boolean }>(`/api/carrier/vehicles/${id}`),
};
