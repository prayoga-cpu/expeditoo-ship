import { api } from "@/lib/fetcher";

/**
 * Client API for a person's names and phones (client_feedback_2026_10_spec.md
 * §7b). The owner reads and writes their own; staff read anyone's.
 */

export interface ContactDetails {
  name: string;
  firstName: string | null;
  lastName: string | null;
  alias: string | null;
  phone: string | null;
  phone2: string | null;
  relativeName: string | null;
  relativePhone: string | null;
  relativePhone2: string | null;
}

/** What staff read on an account (staff_contact_spec.md §2). */
export interface StaffContactDetails extends ContactDetails {
  email: string;
  driverFile: { status: string; kind: string; phone: string; address: string } | null;
  savedAddress: string | null;
}

/** What the card sends: every field it shows, `""` clearing one. */
export interface ContactDetailsInput {
  firstName: string;
  lastName: string;
  alias: string;
  phone: string;
  phone2: string;
  relativeName: string;
  relativePhone: string;
  relativePhone2: string;
}

export const contactApi = {
  mine: () => api.get<ContactDetails>("/api/users/me/contact"),
  save: (input: ContactDetailsInput) =>
    api.put<ContactDetails>("/api/users/me/contact", input),
  forStaff: (userId: string) =>
    api.get<StaffContactDetails>(`/api/admin/users/${userId}/contact`),
};

/** What an account still owes before it may go on (required_contact_spec.md). */
export interface RequiredContactStatus {
  complete: boolean;
  missing: { phone: boolean; address: boolean };
}

export interface RequiredContactInput {
  phone?: string;
  address?: { street: string; zip: string; city: string; country: string };
}

export const requiredContactApi = {
  status: () => api.get<RequiredContactStatus>("/api/users/me/required-contact"),
  complete: (input: RequiredContactInput) =>
    api.put<RequiredContactStatus>("/api/users/me/required-contact", input),
};
