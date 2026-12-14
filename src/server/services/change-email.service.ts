import { createHash, randomInt, randomUUID, timingSafeEqual } from "node:crypto";

import { appUrl } from "@/lib/app-url";
import { EMAIL_CODE_LENGTH, EMAIL_VERIFICATION_TTL_SECONDS } from "@/lib/email-code";
import { EMAIL_FROM, assertSent, sendViaResend } from "@/lib/email";
import { hasCredentialAccount } from "@/server/dal/accounts.dal";
import { deleteOtherSessions } from "@/server/dal/sessions.dal";
import * as codesDAL from "@/server/dal/verification-codes.dal";
import * as usersDAL from "@/server/dal/users.dal";
import {
  EmailChangeEmail,
  emailChangeSubject,
  type EmailChangeKind,
} from "@/server/emails/EmailChangeEmail";
import type {
  ConfirmEmailChangeInput,
  RequestEmailChangeInput,
} from "@/server/dto/change-email.dto";

/**
 * Moving an account to another address (V3, change_email_spec.md).
 *
 * A code goes to the NEW address and the change happens only when it is typed:
 * that proves the new inbox is the asker's. The OLD address is told twice, when
 * the change is asked and when it happens, because the old inbox is the one an
 * attacker holding a stolen session does not control. One pending change per
 * account: asking again replaces the code.
 *
 * Not Better Auth's `changeEmail`: it would mail a link to the old address,
 * and the code screen the app already has (`email-code.service.ts`) is what
 * people were able to finish on a second device.
 */

export const CHANGE_CODE_PREFIX = "email-change-code:";

/** Wrong codes allowed before this one is burnt. */
export const MAX_CHANGE_ATTEMPTS = 5;

export class ChangeEmailError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message?: string
  ) {
    super(message ?? code);
    this.name = "ChangeEmailError";
  }
}

const err = (code: string, status: number) => new ChangeEmailError(code, status);

export interface Actor {
  userId: string;
  email: string;
  name?: string | null;
  /** An admin's borrowed session never changes an address. */
  impersonated: boolean;
}

const identifierFor = (userId: string) => `${CHANGE_CODE_PREFIX}${userId}`;

/** Salted by the account and the address it points at, so a code is for one change only. */
const hashCode = (userId: string, email: string, code: string) =>
  createHash("sha256").update(`${identifierFor(userId)}:${email}:${code}`).digest("hex");

function sameHash(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

interface Stored {
  hash: string;
  attempts: number;
  email: string;
}

function parse(value: string | null): Stored | null {
  if (!value) return null;
  try {
    const p = JSON.parse(value) as Partial<Stored>;
    if (typeof p.hash !== "string" || typeof p.attempts !== "number" || typeof p.email !== "string") {
      return null;
    }
    return { hash: p.hash, attempts: p.attempts, email: p.email };
  } catch {
    return null;
  }
}

const firstName = (name?: string | null) => name?.split(" ")[0] || undefined;

async function send(to: string, kind: EmailChangeKind, actor: Actor, extra: { code?: string; otherEmail?: string }) {
  const sent = await sendViaResend({
    from: EMAIL_FROM,
    to,
    subject: emailChangeSubject(kind),
    react: EmailChangeEmail({
      kind,
      userName: firstName(actor.name),
      resetUrl: `${appUrl()}/forgot-password`,
      ...extra,
    }),
  });
  assertSent(sent, `email-change ${kind} mail`);
}

/** The old address is told on a best-effort basis: its failure never blocks the person. */
async function notifyOld(kind: "requested" | "changed", actor: Actor, otherEmail: string) {
  try {
    await send(actor.email, kind, actor, { otherEmail });
  } catch (error) {
    console.error(`[Change email] Notice to the old address (${kind}) failed:`, error);
  }
}

function assertMayChange(actor: Actor) {
  if (actor.impersonated) throw err("BORROWED_SESSION", 403);
}

export const changeEmailService = {
  async request(actor: Actor, input: RequestEmailChangeInput) {
    assertMayChange(actor);

    const newEmail = input.newEmail;
    if (newEmail === actor.email.toLowerCase()) throw err("SAME_EMAIL", 422);
    // A Google-only account's address is Google's: changing it here would
    // detach the sign-in the person actually uses.
    if (!(await hasCredentialAccount(actor.userId))) throw err("GOOGLE_ONLY", 409);
    // Said plainly: the asker is signed in and the route is rate-limited (§3).
    if (await usersDAL.userExistsByEmail(newEmail)) throw err("EMAIL_TAKEN", 409);

    const identifier = identifierFor(actor.userId);
    const previous = await codesDAL.findLatestCode(identifier);

    const code = String(randomInt(0, 10 ** EMAIL_CODE_LENGTH)).padStart(EMAIL_CODE_LENGTH, "0");
    const stored: Stored = { hash: hashCode(actor.userId, newEmail, code), attempts: 0, email: newEmail };
    const issuedId = randomUUID();
    await codesDAL.replaceCode(identifier, {
      id: issuedId,
      value: JSON.stringify(stored),
      expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_SECONDS * 1000),
    });

    try {
      await send(newEmail, "code", actor, { code });
    } catch (error) {
      console.error("[Change email] Sending the code failed:", error);
      // The mail never left: the code before it keeps working.
      if (previous && previous.expiresAt.getTime() > Date.now()) {
        await codesDAL.replaceCode(identifier, previous).catch(() => undefined);
      } else {
        // Nothing before it: the code just written reached nobody, so it goes.
        await codesDAL.consumeCode(issuedId).catch(() => undefined);
      }
      throw err("SEND_FAILED", 502);
    }

    await notifyOld("requested", actor, newEmail);
    return { sentTo: newEmail };
  },

  async confirm(actor: Actor, input: ConfirmEmailChangeInput, keepSessionToken: string) {
    assertMayChange(actor);

    const identifier = identifierFor(actor.userId);
    const row = await codesDAL.findLatestCode(identifier);
    if (!row) throw err("CODE_EXPIRED", 410);
    if (row.expiresAt.getTime() <= Date.now() || !parse(row.value)) {
      await codesDAL.consumeCode(row.id);
      throw err("CODE_EXPIRED", 410);
    }

    const counted = parse(await codesDAL.countAttempt(row.id));
    if (!counted) throw err("CODE_EXPIRED", 410);
    if (counted.attempts > MAX_CHANGE_ATTEMPTS) {
      await codesDAL.consumeCode(row.id);
      throw err("TOO_MANY_ATTEMPTS", 429);
    }
    // The code names the address it was issued for: typing it against another is a miss.
    const matches =
      counted.email === input.newEmail &&
      sameHash(counted.hash, hashCode(actor.userId, counted.email, input.code));
    if (!matches) throw err("INVALID_CODE", 400);

    // Exactly one of two concurrent right answers gets past here.
    if (!(await codesDAL.consumeCode(row.id))) throw err("CODE_EXPIRED", 410);

    try {
      await usersDAL.updateUser(actor.userId, { email: counted.email, emailVerified: true });
    } catch (error) {
      // The address was taken between the request and now.
      if ((error as { code?: string })?.code === "23505") throw err("EMAIL_TAKEN", 409);
      throw error;
    }

    await deleteOtherSessions(actor.userId, keepSessionToken);
    await notifyOld("changed", actor, counted.email);
    return { email: counted.email };
  },
};
