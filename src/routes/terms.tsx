import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, meta } from "@/components/kivo/LegalPage";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/terms")({
  head: () => meta("Terms & Conditions", "The terms for shopping on KIVO: orders, pricing, payments and use of the site."),
  component: () => (
    <LegalPage eyebrow="Legal" title="Terms & Conditions">
      <p>By using this website or placing an order with {BUSINESS.legalName}, you agree to these terms.</p>
      <h2>Orders</h2>
      <p>An order is confirmed when you receive an order number. We may cancel an order if an item is out of stock, the price was shown wrongly, or we suspect fraud. If you already paid, we refund the full amount.</p>
      <h2>Prices and payment</h2>
      <p>All prices are in Indian Rupees and include GST. You can pay by UPI, card, net banking through Razorpay, or cash on delivery where available. Coupons cannot be exchanged for cash.</p>
      <h2>Products</h2>
      <p>We try to show colours and sizes accurately, but screens differ. Please check the size guide before you order.</p>
      <h2>Your account</h2>
      <p>You log in with a one-time code sent to your Gmail. Keep access to your email safe; you are responsible for orders placed from your account.</p>
      <h2>Returns, refunds and shipping</h2>
      <p>See our <Link to="/refund-policy">Refund & Return Policy</Link> and <Link to="/shipping-policy">Shipping Policy</Link>.</p>
      <h2>Liability</h2>
      <p>Our responsibility for any order is limited to the amount you paid for it.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Questions? Write to {BUSINESS.email}.</p>
    </LegalPage>
  ),
});
