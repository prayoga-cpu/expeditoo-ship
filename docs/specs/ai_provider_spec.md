# AI provider — the request assistant on Groq

Decided 2026-12-10 (owner: « research any other AI … go ahead with your chosen »).
Production's OpenAI account ran out of credit on 5 December 2026
(STATUS 2.114.2), which took down the `/create` assistant, typed and dictated.

## 1. What was compared

| Provider | Free tier | Fits | Does not fit |
|---|---|---|---|
| **Groq** (chosen for the assistant) | Yes, no card | OpenAI wire format (same SDK, another base URL); strict JSON schema on `openai/gpt-oss-120b`; Whisper (`whisper-large-v3-turbo`) takes webm and ogg with `language`; inputs and outputs not retained by default, zero-retention switch for everyone | No production vision model; US-hosted; free limits are per organisation (Whisper: 20 requests/min, 2,000/day) |
| Mistral | « Experiment » plan | French, EU-hosted; text, vision and audio under one key | The free plan's requests **may be used for training**; a dictated request carries a person's towns and goods. Its paid plan is the EU option if one is wanted later |
| Google Gemini | Yes | Text, vision, audio | Its terms allow **only paid services** for apps offered to users in the EEA, so the free tier is not usable here |
| OpenAI (current) | No | Everything the code already does | Needs credit; out since 5 Dec |

## 2. Behaviour

- `GROQ_API_KEY` set → the request assistant (`requestAssistantService.understand`
  and `.transcribe`) calls Groq at `https://api.groq.com/openai/v1` with
  `openai/gpt-oss-120b` and `whisper-large-v3-turbo`.
- Not set → OpenAI with `gpt-4o-mini` and `gpt-4o-mini-transcribe`, as before.
- Neither key → no assistant box (`isAvailable()` false), as before.
- Models are pinned in `src/lib/ai/openai.ts`, never read from the
  environment: the reading relies on a strict schema only some Groq models honour.
- **Only the assistant moves.** Slip reading (`expedion-extraction.service.ts`),
  the AI price suggestion (`expedion-price-suggestion.service.ts`) and image
  analysis (`ai.service.ts`) send pictures and stay on `getOpenAIClient`; they
  keep their existing fallbacks while OpenAI has no credit.
- Nothing else in `request_assistant_spec.md` changes: it fills the form and
  never posts; a budget only when the person stated one.

## 3. Operator steps

1. console.groq.com → sign in → API Keys → Create. Settings → Data Controls →
   turn on Zero Data Retention.
2. Vercel → expeditoo-ship → Settings → Environment Variables: add
   `GROQ_API_KEY` (Sensitive) for **Production**, and again for **Preview**
   (branch `dev`). Redeploy each.
3. `.env.local`: `GROQ_API_KEY=…` for a laptop.
4. Type one sentence on `/create` → « Analyser », then dictate one.

## 4. Test coverage required

- `src/lib/ai/__tests__/assistant-provider.test.ts`: no key → no client;
  OpenAI only → OpenAI models; Groq key → Groq base URL and models, whatever
  the OpenAI key; Groq alone leaves the picture readers without a client.
- `request-assistant.service.test.ts` passes unchanged in behaviour.

## 5. Known limits

- No live call was made when this was written: there was no Groq key. The
  model ids and the strict-schema support were read from Groq's docs on
  2026-12-10. `openai/gpt-oss-120b` reading French dates is unproven until
  step 4 above (and is N18's check).
- Groq documents `temperature: 0` as converted to `1e-8`.
