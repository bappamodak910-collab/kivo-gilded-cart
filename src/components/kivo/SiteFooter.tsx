import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { BUSINESS } from "@/lib/business";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo className="text-3xl" />
          <p className="mt-4 max-w-sm text-sm text-ink-muted">
            Premium everyday wear, made in India. Black, white and a little bit of gold.
          </p>
          <address className="mt-5 space-y-1 text-xs not-italic text-ink-muted">
            <p className="font-semibold text-ink-foreground">{BUSINESS.legalName}</p>
            <p>{BUSINESS.address}</p>
            <p><a href={`mailto:${BUSINESS.email}`} className="hover:text-ink-foreground">{BUSINESS.email}</a> · {BUSINESS.phone}</p>
            <p>{BUSINESS.gst}</p>
          </address>
        </div>
        <div>
          <p className="eyebrow text-gold">Shop</p>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            <li><Link to="/shop" search={{ category: "t-shirts" }} className="hover:text-ink-foreground">T-Shirts</Link></li>
            <li><Link to="/shop" search={{ category: "shirts" }} className="hover:text-ink-foreground">Shirts</Link></li>
            <li><Link to="/shop" search={{ category: "oversized" }} className="hover:text-ink-foreground">Oversized</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-gold">KIVO</p>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            <li><Link to="/profile" className="hover:text-ink-foreground">My orders</Link></li>
            <li><Link to="/seller" className="hover:text-ink-foreground">Sell on KIVO</Link></li>
            <li><Link to="/admin" className="hover:text-ink-foreground">Team login</Link></li>
            <li><Link to="/about" className="hover:text-ink-foreground">About us</Link></li>
            <li><Link to="/contact" className="hover:text-ink-foreground">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-gold">Policies</p>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            <li><Link to="/privacy" className="hover:text-ink-foreground">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-ink-foreground">Terms & Conditions</Link></li>
            <li><Link to="/refund-policy" className="hover:text-ink-foreground">Refund & Returns</Link></li>
            <li><Link to="/shipping-policy" className="hover:text-ink-foreground">Shipping Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-border py-5 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} KIVO · UPI · Cards · Net banking · Cash on delivery
      </div>
    </footer>
  );
}
