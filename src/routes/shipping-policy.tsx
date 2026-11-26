import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, meta } from "@/components/kivo/LegalPage";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/shipping-policy")({
  head: () => meta("Shipping Policy", "KIVO delivers across India. Free delivery above ₹999, cash on delivery and delivery times."),
  component: () => (
    <LegalPage eyebrow="Help" title="Shipping Policy">
      <h2>Where we deliver</h2>
      <p>We deliver to most PIN codes across India. Enter your PIN code on the site to check delivery to your area.</p>
      <h2>Delivery charges</h2>
      <p>Delivery is free on orders above ₹999. A small delivery charge, shown at checkout, applies to smaller orders.</p>
      <h2>Delivery time</h2>
      <ul>
        <li>Orders are packed and shipped within 1–2 working days.</li>
        <li>Metro cities: usually 3–5 working days. Other areas: 5–8 working days.</li>
      </ul>
      <p>The expected delivery date is shown on the product page and at checkout.</p>
      <h2>Tracking</h2>
      <p>Once shipped, you can track your order from My orders on your profile.</p>
      <h2>Cash on delivery</h2>
      <p>Cash on delivery is available on eligible PIN codes. Please keep the exact amount ready.</p>
      <h2>Delays</h2>
      <p>Weather, holidays or courier issues can cause delays. If your order is late, contact {BUSINESS.email} or {BUSINESS.phone}.</p>
    </LegalPage>
  ),
});
