import { describe, expect, it, vi } from "vitest";
import { shareMessage, shareRequest, shareUrl, whatsappHref } from "../share";

const request = { id: "job-1", title: "Canapé 3 places", pickupCity: "Lyon", dropoffCity: "Nantes" };

describe("share a request", () => {
  it("links the request's own page and names only title and towns", () => {
    const url = shareUrl("https://www.expeditop.fr", "job-1");
    expect(url).toBe("https://www.expeditop.fr/listing/job-1");
    const text = shareMessage(request, url);
    expect(text).toContain("Canapé 3 places, de Lyon à Nantes");
    expect(text).toContain(url);
  });

  it("escapes the message for WhatsApp", () => {
    expect(whatsappHref("a b&c")).toBe("https://wa.me/?text=a%20b%26c");
  });

  it("uses the share sheet when the device has one", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const open = vi.fn();
    expect(await shareRequest(request, { origin: "https://x.test", nav: { share }, open })).toBe("shared");
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: "https://x.test/listing/job-1" }));
    expect(open).not.toHaveBeenCalled();
  });

  it("says nothing when the sheet is dismissed", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("dismissed", "AbortError"));
    const open = vi.fn();
    expect(await shareRequest(request, { origin: "https://x.test", nav: { share }, open })).toBe("cancelled");
    expect(open).not.toHaveBeenCalled();
  });

  it("falls back to WhatsApp with no sheet, or when the sheet refuses", async () => {
    const open = vi.fn();
    expect(await shareRequest(request, { origin: "https://x.test", nav: {} as never, open })).toBe("opened");
    expect(open).toHaveBeenLastCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/\?text=/));

    const refuse = vi.fn().mockRejectedValue(new Error("NotAllowedError"));
    expect(await shareRequest(request, { origin: "https://x.test", nav: { share: refuse }, open })).toBe("opened");
    expect(open).toHaveBeenCalledTimes(2);
  });
});
