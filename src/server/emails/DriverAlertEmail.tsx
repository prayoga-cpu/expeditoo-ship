import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";
import * as React from "react";

/**
 * The email twin of the driver's texts (client_feedback_2026_10_29_spec.md §N7,
 * decision of 30 October: « email now, flip the SMS env vars later »). Names
 * the job and links to it — never the client's message itself.
 */

export interface DriverAlertEmailProps {
  kind: "message" | "accepted" | "counter";
  recipientName?: string | null;
  jobTitle: string;
  url: string;
  /** The price the client proposes: set for « counter » only. */
  amountLabel?: string;
}

const TITLES = {
  message: (jobTitle: string) => `Nouveau message au sujet de « ${jobTitle} »`,
  accepted: (jobTitle: string) => `Votre offre pour « ${jobTitle} » est acceptée`,
  counter: () => "Le client vous propose un prix",
} as const;

const BODIES = {
  message: () => "Votre client vous a écrit. Répondez-lui depuis la conversation.",
  accepted: () =>
    "Le client a retenu votre offre. Retrouvez les détails de la mission et préparez le retrait.",
  counter: (jobTitle: string, amountLabel?: string) =>
    `Le client vous propose ${amountLabel ?? "un autre prix"} pour « ${jobTitle} ». Acceptez, gardez votre prix ou faites une contre-proposition depuis la mission.`,
} as const;

const BUTTONS = {
  message: "Ouvrir la conversation",
  accepted: "Voir la mission",
  counter: "Répondre à la proposition",
} as const;

export const DriverAlertEmail = ({
  kind,
  recipientName,
  jobTitle,
  url,
  amountLabel,
}: DriverAlertEmailProps) => {
  const title = TITLES[kind](jobTitle);

  return (
    <Html>
      <Head />
      <Preview>{title}</Preview>
      <Tailwind>
        <Body className="bg-white my-auto mx-auto font-sans px-2">
          <Container className="border border-solid border-[#eaeaea] rounded my-[40px] mx-auto p-[20px] max-w-[465px]">
            <Heading className="text-black text-[22px] font-normal text-center p-0 my-[30px] mx-0">
              {title}
            </Heading>
            <Text className="text-black text-[14px] leading-[24px]">
              {recipientName ? `Bonjour ${recipientName},` : "Bonjour,"}
            </Text>
            <Text className="text-black text-[14px] leading-[24px]">
              {BODIES[kind](jobTitle, amountLabel)}
            </Text>
            <Section className="text-center mt-[32px] mb-[32px]">
              <Link
                href={url}
                className="bg-[#000000] rounded text-white text-[12px] font-semibold no-underline text-center px-5 py-3"
              >
                {BUTTONS[kind]}
              </Link>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default DriverAlertEmail;
