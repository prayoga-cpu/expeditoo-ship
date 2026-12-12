import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Tailwind,
  Text,
} from "@react-email/components";
import * as React from "react";

/**
 * The last mail an account gets: it was deleted, by its owner or by the team
 * (account_deletion_spec.md §4). French, like the rest of the platform's mail.
 */

export interface AccountDeletedEmailProps {
  recipientName?: string | null;
  by: "self" | "admin";
  supportEmail: string;
}

export const AccountDeletedEmail = ({ recipientName, by, supportEmail }: AccountDeletedEmailProps) => {
  const title = "Votre compte Expeditop a été supprimé";

  return (
    <Html>
      <Head />
      <Preview>{title}</Preview>
      <Tailwind>
        <Body className="bg-white my-auto mx-auto font-sans px-2">
          <Container className="border border-solid border-[#eaeaea] rounded my-[40px] mx-auto p-[20px] max-w-[465px]">
            <Heading className="text-black text-[24px] font-normal text-center p-0 my-[30px] mx-0">
              {title}
            </Heading>
            <Text className="text-black text-[14px] leading-[24px]">
              {recipientName ? `Bonjour ${recipientName},` : "Bonjour,"}
            </Text>
            <Text className="text-black text-[14px] leading-[24px]">
              {by === "self"
                ? "Nous confirmons la suppression de votre compte Expeditop, à votre demande."
                : "Nous vous informons que votre compte Expeditop a été supprimé par notre équipe."}
            </Text>
            <Text className="text-black text-[14px] leading-[24px]">
              Vous ne pouvez plus vous y connecter. Votre nom, votre téléphone, vos adresses et vos
              moyens de connexion ont été effacés ; vos demandes encore ouvertes ont été annulées et
              vos offres en attente retirées. Les personnes avec qui vous avez échangé voient
              désormais « Compte supprimé » à la place de votre nom.
            </Text>
            <Text className="text-black text-[14px] leading-[24px]">
              Les transports déjà réalisés, leurs paiements et leurs factures sont conservés, sans
              votre nom dans l&apos;application, pour respecter nos obligations légales et celles
              des autres parties.
            </Text>
            <Text className="text-[#666666] text-[13px] leading-[22px]">
              {by === "self"
                ? "Si vous n'êtes pas à l'origine de cette demande, écrivez-nous sans attendre à "
                : "Pour toute question, écrivez-nous à "}
              {supportEmail}. Vous pouvez créer un nouveau compte à tout moment avec la même
              adresse.
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default AccountDeletedEmail;
