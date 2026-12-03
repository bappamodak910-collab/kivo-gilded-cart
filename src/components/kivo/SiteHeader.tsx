import { useState } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Search, ShoppingBag, User } from "lucide-react";
import { Logo } from "./Logo";
import { PincodeBadge } from "./PincodeBadge";
import { useStore } from "@/lib/store";

function SearchBox({ className }: { className?: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/shop", search: q.trim() ? { q: q.trim() } : {} });
      }}
    >
      <label className="flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 focus-within:border-gold">
        <Search className="size-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search tees, shirts, oversized…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          aria-label="Search products"
        />
      </label>
    </form>
  );
}

export function SiteHeader() {
  const { cartCount, user, ready } = useStore();
  const here = useLocation({ select: (l) => l.href });
  const isLoggedIn = Boolean(user);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="bg-ink py-1.5 text-center text-[0.7rem] font-semibold tracking-[0.16em] text-ink-foreground uppercase">
        Free delivery above ₹999 <span className="text-gold">·</span> Cash on delivery<span className="hidden sm:inline"> available</span>
      </div>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:gap-6">
        <Logo />
        <SearchBox className="hidden flex-1 md:block" />
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <PincodeBadge />
          <Link to="/cart" className="relative grid size-10 place-items-center rounded-full hover:bg-secondary" aria-label="Cart">
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.65rem] font-bold text-gold-foreground">
                {cartCount}
              </span>
            )}
          </Link>

          {isLoggedIn ? (
            <Link
              to="/profile"
              className="relative grid size-10 place-items-center rounded-full border border-gold/40 bg-secondary/50 hover:bg-secondary"
              aria-label="My profile"
              title={`Profile (${user?.name || user?.email})`}
            >
              <User className="size-5 text-gold" />
              {ready && (
                <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
              )}
            </Link>
          ) : (
            <Link
              to="/login"
              search={{ redirect: here.startsWith("/login") ? undefined : here }}
              className="rounded-full bg-gold px-4 py-2 text-xs font-bold tracking-wide text-gold-foreground hover:opacity-90"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchBox />
      </div>
    </header>
  );
}
