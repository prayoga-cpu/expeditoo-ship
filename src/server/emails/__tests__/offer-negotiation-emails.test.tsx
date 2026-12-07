import { render } from "@react-email/components";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DriverAlertEmail } from "../DriverAlertEmail";
import { RequesterOfferEmail } from "../RequesterOfferEmail";
import { emailService } from "@/server/services/email.service";

/** The mails of the negotiation (client feedback of December, U13 / U14 / X8). */

describe("DriverAlertEmail, counter-price", () => {
  const props = {
    kind: "counter" as const,
    recipientName: "Paul",
    jobTitle: "Armoire",
    amountLabel: "160,00 €",
    url: "https://app.test/listing/job-1",
  };

  it("says the client proposes a price, with the amount, the job and a link", async () => {
    const text = await render(DriverAlertEmail(props), { plainText: true });
    const html = await render(DriverAlertEmail(props));

    // Plain text upper-cases headings; the heading is checked without case.
    expect(text.toLowerCase()).toContain("le client vous propose un prix");
    expect(text).toContain("Bonjour Paul,");
    expect(text).toContain("160,00 €");
    expect(text).toContain("« Armoire »");
    expect(html).toContain('href="https://app.test/listing/job-1"');
  });

  it("leaves the other two kinds as they were", async () => {
    const message = await render(DriverAlertEmail({ ...props, kind: "message" }), { plainText: true });
    const accepted = await render(DriverAlertEmail({ ...props, kind: "accepted" }), { plainText: true });
    expect(message.toLowerCase()).toContain("nouveau message au sujet de « armoire »");
    expect(accepted.toLowerCase()).toContain("votre offre pour « armoire » est acceptée");
  });
});

describe("RequesterOfferEmail", () => {
  const base = { recipientName: "Nicolas", jobTitle: "Canapé", url: "https://app.test/listing/job-1" };

  it.each([
    ["received", "propose 180,00 €", "Nouvelle offre pour « Canapé »"],
    ["proposed", "de 180,00 €", "Expeditop vous recommande un transporteur"],
    ["counter_answered", "a accepté votre prix de 160,00 €", "Le transporteur a répondu à votre prix"],
  ] as const)("a %s mail names the job, the outcome and links to the job", async (kind, detail, heading) => {
    const text = await render(RequesterOfferEmail({ ...base, kind, detail }), { plainText: true });
    const html = await render(RequesterOfferEmail({ ...base, kind, detail }));

    expect(text.toLowerCase()).toContain(heading.toLowerCase());
    expect(text).toContain("Bonjour Nicolas,");
    expect(text).toContain(detail);
    expect(text).toContain("« Canapé »");
    expect(html).toContain('href="https://app.test/listing/job-1"');
  });
});

describe("the negotiation's subjects", () => {
  const sendEmail = vi.spyOn(emailService, "sendEmail");

  beforeEach(() => {
    sendEmail.mockReset().mockResolvedValue(true);
  });

  it("titles the driver's mail « Le client vous propose un prix »", async () => {
    await emailService.sendDriverAlertEmail("paul@example.com", {
      kind: "counter",
      jobTitle: "Armoire",
      amountLabel: "160,00 €",
      url: "https://app.test/listing/job-1",
    });
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "paul@example.com",
        subject: "Le client vous propose un prix : « Armoire »",
      })
    );
  });

  it("titles the requester's mail by what happened", async () => {
    await emailService.sendRequesterOfferEmail("n@example.com", {
      kind: "counter_answered",
      jobTitle: "Canapé",
      url: "https://app.test/listing/job-1",
    });
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Le transporteur a répondu à votre prix : « Canapé »" })
    );
  });
});
