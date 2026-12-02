import { serializeLd, type JsonLd as JsonLdData } from "@/lib/seo/structured-data";

/** Structured data for crawlers, answer engines and assistants (server-rendered). */
export function JsonLd({ data }: { data: JsonLdData | JsonLdData[] }) {
  return (
    <script
      type="application/ld+json"
      // The body is JSON built by `structured-data.ts`, `<` escaped.
      dangerouslySetInnerHTML={{ __html: serializeLd(data) }}
    />
  );
}
