import * as React from "react";
import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";

/**
 * The two mails of a change of address (change_email_spec.md §4).
 *
 * `code` goes to the NEW address: the proof that its owner is the person asking.
 * `requested` and `changed` go to the OLD one, so a takeover is seen while it can
 * still be stopped and again once it happened. French, like the other account
 * mails.
 */
export type EmailChangeKind = "code" | "requested" | "changed";

interface EmailChangeEmailProps {
  kind: EmailChangeKind;
  userName?: string;
  productName?: string;
  /** The six digits, for `code`. */
  code?: string;
  /** The address the change points at, for `requested` and `changed`. */
  otherEmail?: string;
  /** Where to reset the password when « ce n'est pas vous ». */
  resetUrl?: string;
}

const grouped = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

const HEADLINES: Record<EmailChangeKind, string> = {
  code: "Confirmez votre nouvelle adresse e-mail",
  requested: "Changement d'adresse e-mail demandé",
  changed: "Votre adresse e-mail a changé",
};

export function emailChangeSubject(kind: EmailChangeKind, productName = "EXPEDITOP") {
  return `${HEADLINES[kind]} — ${productName}`;
}

export function EmailChangeEmail({
  kind,
  userName,
  productName = "EXPEDITOP",
  code,
  otherEmail,
  resetUrl,
}: EmailChangeEmailProps) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>
        {kind === "code" && code ? `Votre code : ${grouped(code)}` : HEADLINES[kind]}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>{HEADLINES[kind]}</Heading>
          <Text style={text}>{userName ? `Bonjour ${userName},` : "Bonjour,"}</Text>

          {kind === "code" && (
            <>
              <Text style={text}>
                Vous avez demandé à utiliser cette adresse pour votre compte {productName}. Saisissez ce
                code dans l&apos;application pour confirmer.
              </Text>
              <Section style={codeContainer}>
                <Text style={codeStyle}>{code}</Text>
              </Section>
              <Text style={footer}>Ce code expire dans 1 heure. Si ce n&apos;est pas vous, ignorez cet e-mail.</Text>
            </>
          )}

          {kind === "requested" && (
            <>
              <Text style={text}>
                Quelqu&apos;un a demandé à remplacer l&apos;adresse de votre compte {productName} par{" "}
                <strong>{otherEmail}</strong>. Rien n&apos;a changé tant que le code envoyé à cette nouvelle
                adresse n&apos;est pas saisi.
              </Text>
              <Text style={text}>
                Si c&apos;est vous, il n&apos;y a rien à faire. Si ce n&apos;est pas vous, changez votre mot de
                passe tout de suite{resetUrl ? ` : ${resetUrl}` : "."}
              </Text>
            </>
          )}

          {kind === "changed" && (
            <>
              <Text style={text}>
                L&apos;adresse de votre compte {productName} est maintenant <strong>{otherEmail}</strong>. Vos
                autres appareils ont été déconnectés.
              </Text>
              <Text style={text}>
                Si ce n&apos;est pas vous, écrivez-nous sans attendre depuis la page d&apos;aide du site : nous
                bloquerons le compte{resetUrl ? `. Mot de passe : ${resetUrl}` : "."}
              </Text>
            </>
          )}
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};
const container = { backgroundColor: "#ffffff", margin: "0 auto", padding: "20px 0 48px", marginBottom: "64px", maxWidth: "600px" };
const h1 = { color: "#333", fontSize: "24px", fontWeight: "bold", margin: "40px 0", padding: "0 48px" };
const text = { color: "#333", fontSize: "16px", lineHeight: "26px", padding: "0 48px" };
const codeContainer = { margin: "8px 48px 0", padding: "20px 16px", backgroundColor: "#f4f4f5", borderRadius: "8px", textAlign: "center" as const };
const codeStyle = {
  color: "#111",
  fontFamily: '"SFMono-Regular",Menlo,Consolas,"Liberation Mono",monospace',
  fontSize: "32px",
  fontWeight: "bold",
  letterSpacing: "8px",
  lineHeight: "40px",
  margin: "0",
};
const footer = { color: "#666", fontSize: "14px", lineHeight: "24px", padding: "0 48px" };
