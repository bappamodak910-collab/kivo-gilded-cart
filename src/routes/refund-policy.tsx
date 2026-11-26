import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, meta } from "@/components/kivo/LegalPage";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/refund-policy")({
  head: () => meta("Refund & Return Policy", "Return KIVO items within 7 days of delivery. How exchanges and refunds work."),
  component: () => (
    <LegalPage eyebrow="Help" title="Refund & Return Policy">
      <h2>7-day returns</h2>
      <p>You can return or exchange an item within 7 days of delivery. It must be unworn, unwashed, with original tags and packaging.</p>
      <h2>Not returnable</h2>
      <ul>
        <li>Items marked "final sale".</li>
        <li>Items that are worn, washed, damaged by use or missing tags.</li>
      </ul>
      <h2>How to return</h2>
      <p>Email {BUSINESS.email} or call {BUSINESS.phone} with your order number. We arrange a pickup from your address.</p>
      <h2>Refunds</h2>
      <ul>
        <li>Online payments are refunded to the original payment method within 5–7 working days after we receive and check the item.</li>
        <li>Cash on delivery orders are refunded by UPI or bank transfer to details you share with us.</li>
        <li>Delivery charges are not refunded unless the item was wrong or damaged.</li>
      </ul>
      <h2>Wrong or damaged item</h2>
      <p>Tell us within 48 hours of delivery with a photo. We send a replacement or a full refund at no cost to you.</p>
      <h2>Cancellations</h2>
      <p>You can cancel before the order is shipped for a full refund.</p>
    </LegalPage>
  ),
});
