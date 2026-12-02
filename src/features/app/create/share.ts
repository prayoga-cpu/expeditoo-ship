/**
 * Sharing a just-posted request (docs/specs/seo_aeo_geo_spec.md §7.2): the
 * requester sends it to a transporter they know, or to a group, and the link
 * opens the request's own page. That page answers by audience
 * (`listing_privacy_spec.md`): someone with no session is sent to sign in, a
 * transporter reads it at the precision they are entitled to. So the link
 * itself carries nothing private, and the text carries only what the requester
 * typed as the title and the two towns — what the public board shows anyway.
 */
export interface ShareableRequest {
  id: string;
  title: string;
  pickupCity: string;
  dropoffCity: string;
}

export const shareUrl = (origin: string, id: string) => `${origin}/listing/${id}`;

export function shareMessage(request: ShareableRequest, url: string): string {
  return `Besoin d'un transporteur : ${request.title}, de ${request.pickupCity} à ${request.dropoffCity}. Faites-moi une offre sur EXPEDITOP : ${url}`;
}

export const whatsappHref = (message: string) => `https://wa.me/?text=${encodeURIComponent(message)}`;

export type ShareOutcome = "shared" | "cancelled" | "opened";

/**
 * The phone's share sheet when there is one; WhatsApp in a new tab otherwise
 * (a desktop browser has no sheet, and WhatsApp is where requests get passed
 * on). A dismissed sheet is not a failure and says nothing.
 */
export async function shareRequest(
  request: ShareableRequest,
  env: { origin: string; nav: Pick<Navigator, "share"> & Partial<Pick<Navigator, "canShare">>; open: (url: string) => void }
): Promise<ShareOutcome> {
  const url = shareUrl(env.origin, request.id);
  const text = shareMessage(request, url);
  if (typeof env.nav.share === "function") {
    try {
      await env.nav.share({ title: request.title, text, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
      // Any other refusal: fall through to the link, so the button still works.
    }
  }
  env.open(whatsappHref(text));
  return "opened";
}
