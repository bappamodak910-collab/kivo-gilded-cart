import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, meta } from "@/components/kivo/LegalPage";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/privacy")({
  head: () => meta("Privacy Policy", "How KIVO collects, uses and protects your personal information."),
  component: () => (
    <LegalPage eyebrow="Legal" title="Privacy Policy">
      <p>This policy explains what information {BUSINESS.legalName} ("KIVO", "we") collects when you use our website and how we use it.</p>
      <h2>Information you give us</h2>
      <ul>
        <li>Your Gmail address and name, when you log in with a one-time code.</li>
        <li>Your delivery address, phone number and order details, when you place an order.</li>
        <li>Messages you send us through email or phone.</li>
      </ul>
      <h2>Payments</h2>
      <p>Online payments are processed by Razorpay. We never see or store your full card, UPI or bank details. Razorpay receives your payment details and order amount and handles them under its own privacy policy.</p>
      <h2>How we use your information</h2>
      <ul>
        <li>To deliver your orders, send order updates and handle returns.</li>
        <li>To log you in and keep your account and saved address.</li>
        <li>To answer your questions and prevent fraud.</li>
      </ul>
      <p>We do not sell your personal information.</p>
      <h2>Where it is stored</h2>
      <p>Account and order records are stored with our secure hosting and database provider. Your cart and some preferences are saved in your own browser.</p>
      <h2>Cookies and site analytics</h2>
      <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
      <p>When you log in, your browser stores a sign-in token so you stay logged in until you log out.</p>
      <p>We use Lovable's visitor analytics to understand how the site is used. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable's privacy policy</a> explains how it handles it.</p>
      <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.</p>
      <p>Our fonts are loaded from Google Fonts, which receives your IP address when the font files load.</p>
      <h2>Your choices</h2>
      <p>You can ask us to see, correct or delete your personal information by writing to <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>. We keep order and tax records as long as Indian law requires.</p>
      <h2>Contact</h2>
      <p>{BUSINESS.legalName}, {BUSINESS.address}. Email {BUSINESS.email}, phone {BUSINESS.phone}.</p>
    </LegalPage>
  ),
});
