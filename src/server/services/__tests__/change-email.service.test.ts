import { beforeEach, describe, expect, it, vi } from "vitest";

const accounts = vi.hoisted(() => ({ hasCredentialAccount: vi.fn() }));
const sessions = vi.hoisted(() => ({ deleteOtherSessions: vi.fn() }));
const codes = vi.hoisted(() => ({
  replaceCode: vi.fn(),
  findLatestCode: vi.fn(),
  countAttempt: vi.fn(),
  consumeCode: vi.fn(),
}));
const users = vi.hoisted(() => ({ userExistsByEmail: vi.fn(), updateUser: vi.fn() }));
const mail = vi.hoisted(() => ({ sendViaResend: vi.fn(), assertSent: vi.fn() }));

vi.mock("@/server/dal/accounts.dal", () => accounts);
vi.mock("@/server/dal/sessions.dal", () => sessions);
vi.mock("@/server/dal/verification-codes.dal", () => codes);
vi.mock("@/server/dal/users.dal", () => users);
vi.mock("@/lib/email", () => ({ ...mail, EMAIL_FROM: "Expeditop <no-reply@expeditop.fr>" }));
vi.mock("@/server/emails/EmailChangeEmail", () => ({
  EmailChangeEmail: (props: unknown) => ({ props }),
  emailChangeSubject: () => "subject",
}));
vi.mock("@/lib/app-url", () => ({ appUrl: () => "https://www.expeditop.fr" }));

import { ChangeEmailError, changeEmailService, type Actor } from "../change-email.service";

const actor: Actor = { userId: "u1", email: "old@example.test", name: "Ana B", impersonated: false };
const NEW = "new@example.test";

async function codeOf(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (error) {
    if (error instanceof ChangeEmailError) return error.code;
    throw error;
  }
  throw new Error("expected a refusal");
}

/** The six digits the service put in the mail it sent to the new address. */
function sentCode(): string {
  const call = mail.sendViaResend.mock.calls.find(([p]) => p.to === NEW);
  const element = call?.[0].react as { props: { code: string } };
  return element.props.code;
}

/** What `replaceCode` stored, as `findLatestCode` + `countAttempt` would read it back. */
function storeFromLastIssue() {
  const stored = codes.replaceCode.mock.calls.at(-1)![1];
  codes.findLatestCode.mockResolvedValue({ id: stored.id, value: stored.value, expiresAt: stored.expiresAt });
  codes.countAttempt.mockImplementation(async () => {
    const parsed = JSON.parse(stored.value);
    parsed.attempts += 1;
    stored.value = JSON.stringify(parsed);
    return stored.value;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  accounts.hasCredentialAccount.mockResolvedValue(true);
  users.userExistsByEmail.mockResolvedValue(false);
  users.updateUser.mockResolvedValue({});
  codes.findLatestCode.mockResolvedValue(undefined);
  codes.consumeCode.mockResolvedValue(true);
  codes.replaceCode.mockResolvedValue(undefined);
  mail.sendViaResend.mockResolvedValue({ error: null });
});

describe("changeEmailService.request", () => {
  it("sends a six-digit code to the NEW address and a notice to the OLD one", async () => {
    await expect(changeEmailService.request(actor, { newEmail: NEW })).resolves.toEqual({ sentTo: NEW });

    expect(sentCode()).toMatch(/^\d{6}$/);
    const recipients = mail.sendViaResend.mock.calls.map(([p]) => p.to);
    expect(recipients).toEqual([NEW, actor.email]);
    // The code never reaches the old inbox.
    const old = mail.sendViaResend.mock.calls.find(([p]) => p.to === actor.email)![0].react as {
      props: { code?: string; kind: string };
    };
    expect(old.props.kind).toBe("requested");
    expect(old.props.code).toBeUndefined();
  });

  it("stores only a hash of the code", async () => {
    await changeEmailService.request(actor, { newEmail: NEW });
    const stored = codes.replaceCode.mock.calls[0][1].value as string;
    expect(stored).not.toContain(sentCode());
  });

  it("removes the code it just wrote when the mail never leaves and there was none before", async () => {
    mail.sendViaResend.mockRejectedValueOnce(new Error("resend down"));

    expect(await codeOf(() => changeEmailService.request(actor, { newEmail: NEW }))).toBe("SEND_FAILED");
    const writtenId = codes.replaceCode.mock.calls[0][1].id;
    expect(codes.consumeCode).toHaveBeenCalledWith(writtenId);
  });

  it("refuses a borrowed session before anything is written or sent", async () => {
    expect(await codeOf(() => changeEmailService.request({ ...actor, impersonated: true }, { newEmail: NEW }))).toBe(
      "BORROWED_SESSION"
    );
    expect(codes.replaceCode).not.toHaveBeenCalled();
    expect(mail.sendViaResend).not.toHaveBeenCalled();
  });

  it("refuses the address the account already has, in any case", async () => {
    expect(await codeOf(() => changeEmailService.request(actor, { newEmail: "old@example.test" }))).toBe(
      "SAME_EMAIL"
    );
  });

  it("refuses a Google-only account", async () => {
    accounts.hasCredentialAccount.mockResolvedValue(false);
    expect(await codeOf(() => changeEmailService.request(actor, { newEmail: NEW }))).toBe("GOOGLE_ONLY");
  });

  it("refuses an address another account uses", async () => {
    users.userExistsByEmail.mockResolvedValue(true);
    expect(await codeOf(() => changeEmailService.request(actor, { newEmail: NEW }))).toBe("EMAIL_TAKEN");
    expect(mail.sendViaResend).not.toHaveBeenCalled();
  });

  it("puts the earlier code back when the new mail never leaves", async () => {
    const previous = { id: "old", value: "{}", expiresAt: new Date(Date.now() + 60_000) };
    codes.findLatestCode.mockResolvedValue(previous);
    mail.sendViaResend.mockRejectedValueOnce(new Error("resend down"));

    expect(await codeOf(() => changeEmailService.request(actor, { newEmail: NEW }))).toBe("SEND_FAILED");
    expect(codes.replaceCode).toHaveBeenLastCalledWith("email-change-code:u1", previous);
  });
});

describe("changeEmailService.confirm", () => {
  let lastCode = "";
  const issue = async () => {
    await changeEmailService.request(actor, { newEmail: NEW });
    storeFromLastIssue();
    lastCode = sentCode();
    mail.sendViaResend.mockClear();
  };

  it("moves the account, verifies it, signs the other devices out and tells the old address", async () => {
    await issue();
    const result = await changeEmailService.confirm(actor, { newEmail: NEW, code: lastCode }, "tok-1");

    expect(result).toEqual({ email: NEW });
    expect(users.updateUser).toHaveBeenCalledWith("u1", { email: NEW, emailVerified: true });
    expect(sessions.deleteOtherSessions).toHaveBeenCalledWith("u1", "tok-1");
    const kinds = mail.sendViaResend.mock.calls.map(([p]) => [p.to, (p.react as { props: { kind: string } }).props.kind]);
    expect(kinds).toEqual([[actor.email, "changed"]]);
  });

  it("refuses a wrong code and changes nothing", async () => {
    await issue();
    expect(await codeOf(() => changeEmailService.confirm(actor, { newEmail: NEW, code: "000000" === lastCode ? "111111" : "000000" }, "t"))).toBe(
      "INVALID_CODE"
    );
    expect(users.updateUser).not.toHaveBeenCalled();
    expect(sessions.deleteOtherSessions).not.toHaveBeenCalled();
  });

  it("refuses the right code typed against another address", async () => {
    await issue();
    expect(await codeOf(() => changeEmailService.confirm(actor, { newEmail: "other@example.test", code: lastCode }, "t"))).toBe(
      "INVALID_CODE"
    );
    expect(users.updateUser).not.toHaveBeenCalled();
  });

  it("burns the code after too many wrong tries", async () => {
    await issue();
    let last = "";
    for (let i = 0; i < 6; i += 1) {
      last = await codeOf(() => changeEmailService.confirm(actor, { newEmail: NEW, code: lastCode === "123456" ? "654321" : "123456" }, "t"));
    }
    expect(last).toBe("TOO_MANY_ATTEMPTS");
    expect(codes.consumeCode).toHaveBeenCalled();
  });

  it("answers expired when no code is in force", async () => {
    codes.findLatestCode.mockResolvedValue(undefined);
    expect(await codeOf(() => changeEmailService.confirm(actor, { newEmail: NEW, code: "123456" }, "t"))).toBe(
      "CODE_EXPIRED"
    );
  });

  it("refuses a borrowed session", async () => {
    expect(
      await codeOf(() => changeEmailService.confirm({ ...actor, impersonated: true }, { newEmail: NEW, code: "123456" }, "t"))
    ).toBe("BORROWED_SESSION");
  });

  it("answers taken when the address was claimed meanwhile", async () => {
    await issue();
    users.updateUser.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "23505" }));
    expect(await codeOf(() => changeEmailService.confirm(actor, { newEmail: NEW, code: lastCode }, "t"))).toBe("EMAIL_TAKEN");
    expect(sessions.deleteOtherSessions).not.toHaveBeenCalled();
  });
});
