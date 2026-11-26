import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone, Receipt } from "lucide-react";
import { LegalPage, meta } from "@/components/kivo/LegalPage";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/contact")({
  head: () => meta("Contact Us", "Contact KIVO for orders, returns and questions. Email, phone and business address."),
  component: () => (
    <LegalPage eyebrow="Help" title="Contact Us">
      <p>Questions about an order, size or return? We usually reply within one working day ({BUSINESS.hours}).</p>
      <ul className="!mt-8 grid gap-4 [&>li]:ml-0 [&>li]:list-none">
        <li className="flex gap-3"><Mail className="size-5 shrink-0 text-gold" /><a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></li>
        <li className="flex gap-3"><Phone className="size-5 shrink-0 text-gold" />{BUSINESS.phone}</li>
        <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-gold" />{BUSINESS.legalName}, {BUSINESS.address}</li>
        <li className="flex gap-3"><Receipt className="size-5 shrink-0 text-gold" />{BUSINESS.gst}</li>
      </ul>
    </LegalPage>
  ),
});
