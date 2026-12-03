"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { messagesApi } from "@/features/app/messages/api/messages.api";
import { FeedbackRequestCard } from "@/features/app/feedback/ui/FeedbackRequestCard";
import { mailbox } from "@/lib/app-url";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqPageLd } from "@/lib/seo/structured-data";

const SUPPORT_EMAIL = mailbox("support");

/** The questions the page prints, in order. The markup below reads the same keys. */
const FAQ_KEYS = ["q1", "q2", "q3", "q4", "q5"] as const;

export default function HelpPage() {
  const t = useTranslations("help");
  const router = useRouter();
  const [isCreatingChat, setIsCreatingChat] = useState(false);

  const handleChatWithSupport = async () => {
    setIsCreatingChat(true);
    try {
      const data = await messagesApi.createSupportChat();
      // Navigate to the chat room
      router.push(`/messages/${data.chatRoomId}`);
    } catch (error) {
      console.error("Error creating support chat:", error);
      toast.error(t("chatFailed"));
    } finally {
      setIsCreatingChat(false);
    }
  };

  return (
    <div className="w-full mx-auto p-0 md:p-6 space-y-8 pb-16 md:pb-6">
      {/* The same five questions the accordion prints, for answer engines. */}
      <JsonLd
        data={faqPageLd(
          FAQ_KEYS.map((key) => ({ question: t(`faq.${key}.question`), answer: t(`faq.${key}.answer`) }))
        )}
      />
      <div className="flex flex-col items-start gap-3">
        <div className="flex items-center gap-3">
          <Link href="/profile">
            <Button variant="ghost" size="icon" className="rounded-lg">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>

          <h1 className="text-xl sm:text-3xl font-bold tracking-tight">{t("title")}</h1>
        </div>
        <p className="text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* « J'ai une demande » moved here from the profile's quick links
            (client_feedback_2026_10_spec.md §6). */}
        <div className="md:col-span-2">
          <FeedbackRequestCard />
        </div>

        {/* There is no support phone line: the card that showed one carried
            a placeholder number (2.95.0). Mail and the in-app chat below are
            the two channels somebody answers. */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              {t("emailSupport.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              {t("emailSupport.description")}
            </p>
            <Button variant="outline" className="w-full" asChild>
              <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
          {t("faq.title")}
        </h2>
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="item-1">
            <AccordionTrigger>{t("faq.q1.question")}</AccordionTrigger>
            <AccordionContent>
              {t("faq.q1.answer")}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>
              {t("faq.q2.question")}
            </AccordionTrigger>
            <AccordionContent>
              {t("faq.q2.answer")}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-3">
            <AccordionTrigger>{t("faq.q3.question")}</AccordionTrigger>
            <AccordionContent>
              {t("faq.q3.answer")}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-4">
            <AccordionTrigger>{t("faq.q4.question")}</AccordionTrigger>
            <AccordionContent>
              {t("faq.q4.answer")}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-5">
            <AccordionTrigger>
              {t("faq.q5.question")}
            </AccordionTrigger>
            <AccordionContent>
              {t("faq.q5.answer")}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      <div className="bg-muted/50 rounded-lg p-6 text-center space-y-4">
        <h3 className="font-semibold">{t("stillNeedHelp.title")}</h3>
        <p className="text-sm text-muted-foreground">
          {t("stillNeedHelp.description")}
        </p>
        <Button onClick={handleChatWithSupport} disabled={isCreatingChat}>
          <MessageCircle className="w-4 h-4 mr-2" />
          {isCreatingChat
            ? t("stillNeedHelp.chatStarting")
            : t("stillNeedHelp.chatButton")}
        </Button>
      </div>
    </div>
  );
}
