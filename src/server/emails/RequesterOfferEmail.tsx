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
 * The requester is told something happened to an offer on their request: a new
 * offer arrived, Expeditop recommends one, or a driver answered their price.
 * Names the job and says what happened; the negotiation itself stays in the app.
 */

export interface RequesterOfferEmailProps {
  kind: "received" | "proposed" | "counter_answered";
  recipientName?: string | null;
  jobTitle: string;
  url: string;
  /** What happened, in a sentence, e.g. « a accepté votre prix de 120,00 € ». */
  detail?: string;
}

const TITLES = {
  received: (jobTitle: string) => `Nouvelle offre pour « ${jobTitle} »`,
  proposed: () => "Expeditop vous recommande un transporteur",
  counter_answered: () => "Le transporteur a répondu à votre prix",
} as const;

const BODIES = {
  received: (jobTitle: string, detail?: string) =>
    `Un transporteur ${detail ?? "a fait une offre"} pour « ${jobTitle} ». Comparez les offres et choisissez depuis votre demande.`,
  proposed: (jobTitle: string, detail?: string) =>
    `Nous avons retenu une offre ${detail ? `${detail} ` : ""}pour « ${jobTitle} ». Vous restez libre de la confirmer ou d'en choisir une autre.`,
  counter_answered: (jobTitle: string, detail?: string) =>
    `Le transporteur ${detail ?? "a répondu"} pour « ${jobTitle} ». Vous pouvez maintenant accepter son offre ou continuer à négocier.`,
} as const;

const BUTTONS = {
  received: "Voir les offres",
  proposed: "Voir la recommandation",
  counter_answered: "Voir la réponse",
} as const;

export const RequesterOfferEmail = ({
  kind,
  recipientName,
  jobTitle,
  url,
  detail,
}: RequesterOfferEmailProps) => {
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
              {BODIES[kind](jobTitle, detail)}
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

export default RequesterOfferEmail;
