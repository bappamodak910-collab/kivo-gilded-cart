import type { ReactNode } from "react";
import { BUSINESS } from "@/lib/business";

export function LegalPage({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:py-16">
      <p className="eyebrow text-gold">{eyebrow}</p>
      <h1 className="mt-3 text-4xl md:text-5xl">{title}</h1>
      <p className="mt-2 text-xs text-muted-foreground">Last updated: {BUSINESS.updated}</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground/90 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </div>
    </article>
  );
}

export function meta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — KIVO` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — KIVO` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
