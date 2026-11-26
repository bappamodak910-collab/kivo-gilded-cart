import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, meta } from "@/components/kivo/LegalPage";

export const Route = createFileRoute("/about")({
  head: () => meta("About KIVO", "KIVO makes premium everyday tees and shirts in India — black, white and a little bit of gold."),
  component: () => (
    <LegalPage eyebrow="Our story" title="About KIVO">
      <p>KIVO is an Indian clothing label for people who like to keep it simple and sharp. We make heavyweight tees, crisp shirts and oversized fits in black, white and a touch of gold.</p>
      <p>Every piece is made in India from fabric chosen to last through daily wear and many washes. We keep our range small so we can get the fit right.</p>
      <p>We deliver across India with UPI, card and cash on delivery, and easy 7-day returns.</p>
      <p><Link to="/shop">Shop the collection</Link> · <Link to="/contact">Contact us</Link></p>
    </LegalPage>
  ),
});
