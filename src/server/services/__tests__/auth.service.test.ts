import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authService from '../auth.service';
import * as usersDAL from '@/server/dal/users.dal';

const mocks = vi.hoisted(() => {
  return {
    send: vi.fn().mockResolvedValue({ id: 'email-id' }),
    execute: vi.fn().mockResolvedValue([]),
    welcome: vi.fn().mockResolvedValue(true),
    issueCode: vi.fn().mockResolvedValue('482913'),
    snapshot: vi.fn().mockResolvedValue({ id: 'old', value: '{}', expiresAt: new Date(Date.now() + 60_000) }),
    restore: vi.fn().mockResolvedValue(undefined),
  }
})

// Issuing a code is email-code.service's business (its own tests); what is
// tested here is which mails carry one, and that a failed issue costs only
// the code, never the mail.
vi.mock('@/server/services/email-code.service', () => ({
  issueVerificationCode: mocks.issueCode,
  snapshotVerificationCode: mocks.snapshot,
  restoreVerificationCode: mocks.restore,
}));

// The welcome's own rendering and send are email.service's business; what is
// tested here is when auth.service asks for one, and that it survives a no.
vi.mock('@/server/services/email.service', () => ({
  emailService: { sendWelcomeEmail: mocks.welcome },
}));

// Mock dependencies
vi.mock('@/lib/email', async () => ({
  // sendViaResend normally redirects outside production; the mock bypasses
  // that so this file can test authService's own subject/template logic.
  sendViaResend: mocks.send,
  EMAIL_FROM: 'test@example.com',
  // The real check: a refusal Resend *returns* must reach the log (§C4).
  assertSent: (await vi.importActual<typeof import('@/lib/email')>('@/lib/email'))
    .assertSent,
}));

vi.mock('@/server/dal/users.dal', () => ({
  assignDefaultRole: vi.fn(),
  getUserByEmail: vi.fn(),
  // The claim reads `emailVerified` back off the row Better Auth just wrote,
  // so the signup path needs this one too.
  getUserById: vi.fn(),
  verifyUserEmail: vi.fn(),
}));

// The quote claim is one raw statement rather than a DAL call, so the only
// seam is `db.execute` itself. Asserting on the SQL it is handed is the point:
// the guard that stops a claim taking a row off a live account lives in that
// text and nowhere else.
vi.mock('@/db', () => ({
  db: { execute: mocks.execute },
}));

/**
 * A drizzle template splits into `queryChunks`: StringChunks carrying the
 * literal SQL in a `value` array, interleaved with the interpolated values
 * themselves. `isLiteral` is what separates the two, and the halves are what
 * these tests assert on -- the query text for the ownership guard, the values
 * for the address it was given.
 */
const isLiteral = (chunk: unknown) =>
    Array.isArray((chunk as { value?: unknown })?.value);

const chunksOf = (statement: unknown) =>
    (statement as { queryChunks?: unknown[] })?.queryChunks ?? [];

/** The literal SQL of a drizzle template, whitespace collapsed. */
function sqlTextOf(statement: unknown): string {
    return chunksOf(statement)
        .filter(isLiteral)
        .map((chunk) => ((chunk as { value: unknown[] }).value ?? []).join(''))
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
}

/** The interpolated values of a drizzle template, in order. */
function sqlParamsOf(statement: unknown): unknown[] {
    return chunksOf(statement).filter((chunk) => !isLiteral(chunk));
}

/**
 * The services hand Resend a rendered React Email element, so assertions read
 * the strings that element actually carries (hrefs and text) rather than
 * component props - `Template({...})` returns the tree, not a `<Template>` node.
 */
function textOf(node: unknown, out: string[] = []): string[] {
    if (node == null) return out;
    if (typeof node === 'string') {
        out.push(node);
        return out;
    }
    if (Array.isArray(node)) {
        node.forEach((child) => textOf(child, out));
        return out;
    }
    if (typeof node !== 'object' || !('props' in node)) return out;

    const props = (node as { props?: Record<string, unknown> }).props ?? {};
    for (const [key, value] of Object.entries(props)) {
        if (key === 'children') textOf(value, out);
        else if (typeof value === 'string') out.push(value);
    }
    return out;
}

const sentEmail = () => mocks.send.mock.calls[0][0];

/** Only the name and the origin are read here; the rest of the row is irrelevant. */
type UserRow = Awaited<ReturnType<typeof usersDAL.getUserByEmail>>;
const namedUser = (name: string, origin: 'expeditoo' | 'expedion' = 'expeditoo') =>
    ({ name, origin }) as unknown as UserRow;

/** A row for the signup path, which only reads `emailVerified`. */
const verifiedUser = (emailVerified: boolean) =>
    ({ emailVerified }) as unknown as UserRow;

/**
 * The Expedion app's base URL is read from EXPEDION_APP_ORIGINS at call time,
 * so every test states what that variable holds rather than inheriting it.
 */
const EXPEDION_ORIGIN = 'https://expedion.test';

describe('authService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        delete process.env.EXPEDION_APP_ORIGINS;
        vi.mocked(usersDAL.getUserById).mockResolvedValue(verifiedUser(false));
        mocks.execute.mockResolvedValue([]);
        mocks.welcome.mockResolvedValue(true);
        mocks.issueCode.mockResolvedValue('482913');
    });

    describe('handlePostSignup', () => {
        it('should assign default role', async () => {
            await authService.handlePostSignup('user-1', 'test@mail.com');
            expect(usersDAL.assignDefaultRole).toHaveBeenCalledWith('user-1');
        });

        // Under `requireEmailVerification` this is the ordinary signup: the
        // address is still just a claim, so nothing may be handed over on it.
        it('should claim nothing for a signup whose address is unverified', async () => {
            vi.mocked(usersDAL.getUserById).mockResolvedValue(verifiedUser(false));

            await authService.handlePostSignup('user-1', 'test@mail.com');

            expect(mocks.execute).not.toHaveBeenCalled();
        });

        // A Google signup arrives verified because Google vouched for the
        // address, so there is nothing left to wait for.
        it('should claim quotes for a signup that arrives already verified', async () => {
            vi.mocked(usersDAL.getUserById).mockResolvedValue(verifiedUser(true));

            await authService.handlePostSignup('user-1', 'Test@Mail.com ');

            expect(mocks.execute).toHaveBeenCalledTimes(1);
            expect(sqlParamsOf(mocks.execute.mock.calls[0][0])).toContain(
                'test@mail.com'
            );
        });

        // The welcome follows the same fact. A password signup is greeted when
        // its link is clicked, so greeting it here too would be a second mail.
        it('should not welcome a signup whose address is unverified', async () => {
            vi.mocked(usersDAL.getUserById).mockResolvedValue(verifiedUser(false));

            await authService.handlePostSignup('user-1', 'test@mail.com');

            expect(mocks.welcome).not.toHaveBeenCalled();
        });

        it('should welcome, once, a signup that arrives already verified', async () => {
            vi.mocked(usersDAL.getUserById).mockResolvedValue(verifiedUser(true));
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jeanne Martin'));

            await authService.handlePostSignup('user-1', 'jeanne@mail.com');

            expect(mocks.welcome).toHaveBeenCalledTimes(1);
            expect(mocks.welcome).toHaveBeenCalledWith('jeanne@mail.com', 'Jeanne');
        });

        it('should finish the signup when the welcome cannot be sent', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserById).mockResolvedValue(verifiedUser(true));
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jeanne Martin'));
            mocks.welcome.mockRejectedValueOnce(new Error('Resend is down'));

            await expect(
                authService.handlePostSignup('user-1', 'jeanne@mail.com')
            ).resolves.toMatchObject({ success: true });
            consoleError.mockRestore();
        });
    });

    describe('sendWelcomeEmail', () => {
        it('should greet by first name and say a mail was handed over', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('  Jean  Dupont'));

            await expect(authService.sendWelcomeEmail('jean@mail.com')).resolves.toBe(true);

            expect(mocks.welcome).toHaveBeenCalledWith('jean@mail.com', 'Jean');
        });

        // The mail describes EXPEDITOP to somebody who signed up in another app.
        it('should not greet an Expedion account', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(
                namedUser('Test User', 'expedion')
            );

            await expect(authService.sendWelcomeEmail('test@mail.com')).resolves.toBe(false);

            expect(mocks.welcome).not.toHaveBeenCalled();
        });

        it('should send nothing for an address with no account', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(undefined as unknown as UserRow);

            await expect(authService.sendWelcomeEmail('ghost@mail.com')).resolves.toBe(false);

            expect(mocks.welcome).not.toHaveBeenCalled();
        });

        // Called from `afterEmailVerification`: a throw here would fail a
        // verification that has already been written.
        it('should contain a send that fails', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));
            mocks.welcome.mockRejectedValueOnce(new Error('Resend refused'));

            await expect(authService.sendWelcomeEmail('jean@mail.com')).resolves.toBe(false);

            expect(consoleError).toHaveBeenCalledTimes(1);
            consoleError.mockRestore();
        });

        it('should contain a lookup that fails', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockRejectedValueOnce(new Error('db down'));

            await expect(authService.sendWelcomeEmail('jean@mail.com')).resolves.toBe(false);
            consoleError.mockRestore();
        });
    });

    describe('claimExpedionQuotesForUser', () => {
        it('should refuse to match on an unverified address', async () => {
            const claimed = await authService.claimExpedionQuotesForUser(
                'user-1',
                'test@mail.com',
                false
            );

            expect(claimed).toBe(0);
            expect(mocks.execute).not.toHaveBeenCalled();
        });

        it('should not run at all without an address to match', async () => {
            const claimed = await authService.claimExpedionQuotesForUser(
                'user-1',
                '   ',
                true
            );

            expect(claimed).toBe(0);
            expect(mocks.execute).not.toHaveBeenCalled();
        });

        // The whole safety of widening past `airtable:%` rests on this clause:
        // a row already owned by a live Better Auth account is out of reach
        // whatever address it carries.
        it('should skip rows whose owner is already a Better Auth user', async () => {
            await authService.claimExpedionQuotesForUser(
                'user-1',
                'test@mail.com',
                true
            );

            const text = sqlTextOf(mocks.execute.mock.calls[0][0]);
            expect(text).toContain(
                'not exists ( select 1 from "user" where "user".id = expedion_quotes.firebase_uid )'
            );
            // Both columns move together, so the forward-looking `user_id` is
            // never left pointing at the previous owner.
            expect(text).toContain('set firebase_uid =');
            expect(text).toContain('user_id =');
        });

        it('should report how many quotes changed hands', async () => {
            mocks.execute.mockResolvedValue([{ id: 'q1' }, { id: 'q2' }]);

            const claimed = await authService.claimExpedionQuotesForUser(
                'user-1',
                'test@mail.com',
                true
            );

            expect(claimed).toBe(2);
        });

        // It now runs on every session creation, so a failure here would break
        // sign-in rather than merely lose a nicety.
        it('should swallow a database failure and report nothing claimed', async () => {
            mocks.execute.mockRejectedValue(new Error('connection lost'));

            await expect(
                authService.claimExpedionQuotesForUser('user-1', 'test@mail.com', true)
            ).resolves.toBe(0);
        });
    });

    describe('sendVerificationEmail', () => {
        it('should send email using Resend', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Test User'));

            const sent = await authService.sendVerificationEmail(
                'test@mail.com',
                'https://app.test/api/auth/verify-email?token=abc'
            );

            expect(sent).toBe(true);
            expect(usersDAL.getUserByEmail).toHaveBeenCalledWith('test@mail.com');
            expect(mocks.send).toHaveBeenCalled();
        });

        it('should be written in French and greet by first name', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));

            await authService.sendVerificationEmail(
                'test@mail.com',
                'https://app.test/api/auth/verify-email?token=abc'
            );

            const body = textOf(sentEmail().react).join(' ');
            expect(body).toContain('Bonjour Jean,');
            expect(body).toContain('Confirmer mon adresse e-mail');
            expect(body).not.toMatch(/Verify|Welcome|Hi /);
        });

        // The whole point of the return value: Resend *returns* its refusal,
        // and the screen used to say « envoyé » whatever came back.
        it('should answer false, and never throw, when Resend refuses', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Test User'));
            mocks.send.mockResolvedValueOnce({
                data: null,
                error: { name: 'validation_error', message: 'The domain is not verified.' },
            });

            await expect(
                authService.sendVerificationEmail(
                    'test@mail.com',
                    'https://app.test/api/auth/verify-email?token=abc'
                )
            ).resolves.toBe(false);

            expect(String(consoleError.mock.calls[0][1])).toContain(
                'Resend refused the verification email'
            );
            consoleError.mockRestore();
        });

        it('should answer false when the send itself throws', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Test User'));
            mocks.send.mockRejectedValueOnce(new Error('RESEND_API_KEY is not set'));

            await expect(
                authService.sendVerificationEmail(
                    'test@mail.com',
                    'https://app.test/api/auth/verify-email?token=abc'
                )
            ).resolves.toBe(false);
            consoleError.mockRestore();
        });

        it('should point the callback at signin, so a verified user lands there', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Test User'));

            await authService.sendVerificationEmail(
                'test@mail.com',
                'https://app.test/api/auth/verify-email?token=abc&callbackURL=%2Fdashboard'
            );

            const sent = sentEmail();
            expect(sent.subject).toBe('Confirmez votre adresse e-mail EXPEDITOP');
            expect(textOf(sent.react).join(' ')).toContain(
                'callbackURL=%2Fsignin%3Fverified%3Dtrue'
            );
        });

        // An Expedion buyer who verifies must not land on a carrier login form
        // for a product they have no account relationship with.
        it('should send an Expedion signup back to the Expedion app', async () => {
            process.env.EXPEDION_APP_ORIGINS = `${EXPEDION_ORIGIN},https://preview.test`;
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(
                namedUser('Test User', 'expedion')
            );

            await authService.sendVerificationEmail(
                'test@mail.com',
                'https://app.test/api/auth/verify-email?token=abc&callbackURL=%2Fdashboard'
            );

            const sent = sentEmail();
            expect(sent.subject).toBe('Confirmez votre adresse e-mail Expedion');
            const body = textOf(sent.react).join(' ');
            expect(body).toContain(
                `callbackURL=${encodeURIComponent(`${EXPEDION_ORIGIN}/seConnecter?verified=true`)}`
            );
            expect(body).toContain('Expedion');
            expect(body).not.toContain('EXPEDITOP');
        });

        // Without the variable there is no Expedion app to send anyone to, so
        // the mail must read exactly as it did before the branch existed.
        it('should fall back to EXPEDITOP when no Expedion origin is configured', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(
                namedUser('Test User', 'expedion')
            );

            await authService.sendVerificationEmail(
                'test@mail.com',
                'https://app.test/api/auth/verify-email?token=abc'
            );

            const sent = sentEmail();
            expect(sent.subject).toBe('Confirmez votre adresse e-mail EXPEDITOP');
            expect(textOf(sent.react).join(' ')).toContain(
                'callbackURL=%2Fsignin%3Fverified%3Dtrue'
            );
        });
    });

    // The access code beside the link (email_access_code_spec.md §4).
    describe('sendVerificationEmail — the access code', () => {
        const link = 'https://app.test/api/auth/verify-email?token=abc';

        it('should issue a code and print it in an EXPEDITOP mail', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));

            await expect(authService.sendVerificationEmail('jean@mail.com', link)).resolves.toBe(true);

            expect(mocks.issueCode).toHaveBeenCalledWith('jean@mail.com');
            const body = textOf(sentEmail().react).join(' ');
            expect(body).toContain('482913');
            expect(body).toContain('Votre code de confirmation');
        });

        // Their app has no screen to type a code into.
        it('should keep an Expedion mail to the link alone', async () => {
            process.env.EXPEDION_APP_ORIGINS = EXPEDION_ORIGIN;
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(
                namedUser('Jean Dupont', 'expedion')
            );

            await authService.sendVerificationEmail('jean@mail.com', link);

            expect(mocks.issueCode).not.toHaveBeenCalled();
            const body = textOf(sentEmail().react).join(' ');
            expect(body).not.toContain('Votre code de confirmation');
            expect(body).toContain('Confirmer mon adresse e-mail');
        });

        it('should still send the link when no code could be issued', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));
            mocks.issueCode.mockRejectedValueOnce(new Error('db down'));

            await expect(authService.sendVerificationEmail('jean@mail.com', link)).resolves.toBe(true);

            const body = textOf(sentEmail().react).join(' ');
            expect(body).toContain(link.split('?')[0]);
            expect(body).not.toContain('Votre code de confirmation');
            consoleError.mockRestore();
        });

        // A mail that never left must not kill the code in the last one that did.
        it('should put the previous code back when the mail does not leave', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));
            mocks.send.mockRejectedValueOnce(new Error('Resend is down'));

            await expect(authService.sendVerificationEmail('jean@mail.com', link)).resolves.toBe(false);

            expect(mocks.restore).toHaveBeenCalledWith('jean@mail.com', expect.objectContaining({ id: 'old' }));
            consoleError.mockRestore();
        });

        it('should leave the codes alone when the mail left', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));
            mocks.restore.mockClear();

            await expect(authService.sendVerificationEmail('jean@mail.com', link)).resolves.toBe(true);

            expect(mocks.restore).not.toHaveBeenCalled();
        });

        // The sign-in form is filled in, and a link that failed reaches a
        // resend that already knows the address.
        it('should send the address along with the link callback', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));

            await authService.sendVerificationEmail('Jean@Mail.com', link);

            expect(textOf(sentEmail().react).join(' ')).toContain(
                `callbackURL=${encodeURIComponent('/signin?verified=true&email=jean%40mail.com')}`
            );
        });
    });

    describe('confirmAddress', () => {
        it('should verify and welcome an address the first time', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));

            await expect(
                authService.confirmAddress({ id: 'u1', email: 'jean@mail.com', emailVerified: false })
            ).resolves.toBe(true);

            expect(usersDAL.verifyUserEmail).toHaveBeenCalledWith('u1');
            expect(mocks.welcome).toHaveBeenCalledTimes(1);
        });

        it('should leave an already verified address alone, and greet nobody', async () => {
            await expect(
                authService.confirmAddress({ id: 'u1', email: 'jean@mail.com', emailVerified: true })
            ).resolves.toBe(false);

            expect(usersDAL.verifyUserEmail).not.toHaveBeenCalled();
            expect(mocks.welcome).not.toHaveBeenCalled();
        });

        it('should not let a welcome that fails undo the verification', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));
            mocks.welcome.mockRejectedValueOnce(new Error('Resend is down'));

            await expect(
                authService.confirmAddress({ id: 'u1', email: 'jean@mail.com', emailVerified: false })
            ).resolves.toBe(true);
            consoleError.mockRestore();
        });
    });

    // A reset link reached the inbox: the same proof the verification asks for.
    describe('confirmAddressAfterReset', () => {
        it('should verify an address that was still unconfirmed', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jean Dupont'));

            await authService.confirmAddressAfterReset({
                id: 'u1',
                email: 'jean@mail.com',
                emailVerified: false,
            });

            expect(usersDAL.verifyUserEmail).toHaveBeenCalledWith('u1');
        });

        it('should never throw: the password has already changed', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.mocked(usersDAL.verifyUserEmail).mockRejectedValueOnce(new Error('db down'));

            await expect(
                authService.confirmAddressAfterReset({ id: 'u1', email: 'jean@mail.com' })
            ).resolves.toBeUndefined();
            expect(consoleError).toHaveBeenCalled();
            consoleError.mockRestore();
        });
    });

    // Only an explicit resend may fail on a mail that did not leave: sign-up
    // and sign-in call the same callback with other things riding on them.
    describe('isVerificationResend', () => {
        it('should recognise the resend endpoint', () => {
            expect(
                authService.isVerificationResend({
                    url: 'https://app.test/api/auth/send-verification-email',
                })
            ).toBe(true);
        });

        it.each([
            'https://app.test/api/auth/sign-up/email',
            'https://app.test/api/auth/sign-in/email',
            'https://app.test/api/auth/verify-email?token=abc',
            'not a url',
        ])('should not take %s for one', (url) => {
            expect(authService.isVerificationResend({ url })).toBe(false);
        });

        // `auth.api.signUpEmail` (in-house driver onboarding) hands no request.
        it('should not take a server-side call for one', () => {
            expect(authService.isVerificationResend(undefined)).toBe(false);
        });
    });

    describe('sendPasswordResetEmail', () => {
        // The reset link must survive untouched: rewriting its callbackURL (as
        // the verification path does) strands the user on a page with no token.
        const resetUrl =
            'https://app.test/api/auth/reset-password/tok-1?callbackURL=%2Freset-password';

        it('should send the reset template with its own subject', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Test User'));

            await authService.sendPasswordResetEmail('test@mail.com', resetUrl);

            const sent = sentEmail();
            expect(sent.subject).toBe('Réinitialisez votre mot de passe EXPEDITOP');
            expect(textOf(sent.react).join(' ')).toContain('Bonjour Test,');
            expect(textOf(sent.react).join(' ')).not.toContain('verify');
        });

        it('should keep the reset URL verbatim, callbackURL included', async () => {
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Test User'));

            await authService.sendPasswordResetEmail('test@mail.com', resetUrl);

            const strings = textOf(sentEmail().react);
            expect(strings).toContain(resetUrl);
            expect(strings.join(' ')).not.toContain('signin');
        });

        // Only the branding moves for Expedion. The link keeps both its base
        // and its destination on this app: the token endpoint is mounted here
        // and so is the reset form, which Expedion's own client asks for by
        // name because its router has no reset screen to land on.
        it('should brand an Expedion reset without moving the link', async () => {
            process.env.EXPEDION_APP_ORIGINS = EXPEDION_ORIGIN;
            vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(
                namedUser('Test User', 'expedion')
            );

            await authService.sendPasswordResetEmail('test@mail.com', resetUrl);

            const sent = sentEmail();
            expect(sent.subject).toBe('Réinitialisez votre mot de passe Expedion');
            const strings = textOf(sent.react);
            expect(strings).toContain(resetUrl);
            expect(strings.join(' ')).not.toContain('EXPEDITOP');
        });
    });
});

describe('a send Resend refuses (client_feedback_2026_10_21_spec.md §C4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('logs the refusal instead of treating it as sent', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.send.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'validation_error',
        message:
          'You can only send testing emails to your own email address (owner@example.com).',
      },
    });

    await authService.sendPasswordResetEmail('client@example.com', 'https://x/reset');

    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = String(consoleError.mock.calls[0][1]);
    expect(logged).toContain('Resend refused the password reset email');
    expect(logged).toContain('verify one in Resend and set EMAIL_FROM');
    consoleError.mockRestore();
  });

  it('logs nothing when the send went through', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.send.mockResolvedValueOnce({ data: { id: 'e1' }, error: null });

    await authService.sendPasswordResetEmail('client@example.com', 'https://x/reset');

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe('driver invitation (driver_types_spec.md §4)', () => {
  it('recognises a reset link issued as an invitation', () => {
    expect(
      authService.isDriverInvitation(
        'https://app.test/api/auth/reset-password/tok?callbackURL=%2Freset-password%3Finvite%3Ddriver'
      )
    ).toBe(true);
  });

  it('does not take an ordinary reset link for one', () => {
    expect(
      authService.isDriverInvitation(
        'https://app.test/api/auth/reset-password/tok?callbackURL=%2Freset-password'
      )
    ).toBe(false);
    expect(authService.isDriverInvitation('https://app.test/reset')).toBe(false);
    expect(authService.isDriverInvitation('not a url')).toBe(false);
  });

  it('sends the invitation, with the set-password link, in French', async () => {
    mocks.send.mockClear();
    vi.mocked(usersDAL.getUserByEmail).mockResolvedValue(namedUser('Jane Driver'));

    await authService.sendDriverInvitationEmail('jane@example.com', 'https://app.test/set?x=1');

    const sent = mocks.send.mock.calls[0][0];
    expect(sent.to).toBe('jane@example.com');
    expect(sent.subject).toBe('Vous êtes invité à rejoindre les chauffeurs EXPEDITOP');
    expect(textOf(sent.react).join(' ')).toContain('https://app.test/set?x=1');
  });
});
