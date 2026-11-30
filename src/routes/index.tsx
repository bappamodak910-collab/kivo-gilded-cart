import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Truck, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/kivo/ProductCard";
import { CATEGORIES } from "@/lib/products";
import { useStore } from "@/lib/store";
import hero from "@/assets/hero.webp";

const OFFER_TEXT = "Up to 40% off";
const FREE_SHIPPING_MIN = 999;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KIVO — Premium T-Shirts, Shirts & Oversized Fits" },
      { name: "description", content: "Black, white and gold essentials. Shop KIVO tees, shirts and oversized fits with UPI or cash on delivery." },
      { property: "og:title", content: "KIVO — Premium T-Shirts, Shirts & Oversized Fits" },
      { property: "og:description", content: "Black, white and gold essentials with fast delivery across India." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { products, ready } = useStore();
  const trending = useMemo(() => {
    const picked = products.filter((p) => p.isTrending).slice(0, 8);
    return picked.length > 0 ? picked : products.slice(0, 8);
  }, [products]);
  const catImages = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    for (const c of CATEGORIES) {
      map[c.id] = products.find((p) => (c.id === "new" ? p.isNew : p.category === c.id))?.images[0];
    }
    return map;
  }, [products]);

  return (
    <div>
      {/* Offer banner */}
      <section className="relative overflow-hidden bg-ink text-ink-foreground">
        <img src={hero} alt="Model in a black KIVO oversized tee" className="absolute inset-0 size-full object-cover object-[70%_center]" fetchPriority="high" decoding="async" />
        <div className="absolute inset-0 bg-ink-fade" />
        <div className="relative mx-auto flex min-h-[32rem] max-w-6xl flex-col justify-end px-4 pb-14 md:min-h-[38rem] md:justify-center md:pb-0">
          <p className="eyebrow animate-rise text-gold">The Noir Edit · {OFFER_TEXT}</p>
          <h1 className="mt-4 max-w-xl animate-rise text-5xl leading-[1.02] font-medium md:text-7xl">
            Dressed in <em className="text-gold-gradient">quiet gold.</em>
          </h1>
          <p className="mt-5 max-w-md animate-rise text-sm text-ink-muted md:text-base">
            Heavyweight tees and sharp shirts in black, white and gold. Made to be worn every day.
          </p>
          <div className="mt-8 flex animate-rise flex-wrap gap-3">
            <Button asChild variant="gold" size="xl">
              <Link to="/shop">Shop Now <ArrowRight /></Link>
            </Button>
            <Button asChild variant="ink-outline" size="xl">
              <Link to="/shop" search={{ category: "new" }}>New In</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-4 py-4 text-center text-[0.7rem] font-semibold md:text-xs">
          <span className="flex items-center justify-center gap-1.5"><Truck className="size-4 text-gold" /> Free over ₹{FREE_SHIPPING_MIN}</span>
          <span className="flex items-center justify-center gap-1.5"><Wallet className="size-4 text-gold" /> UPI & COD</span>
          <span className="flex items-center justify-center gap-1.5"><BadgeCheck className="size-4 text-gold" /> Easy returns</span>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl md:text-4xl">Shop by category</h2>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.id}
              to="/shop"
              search={{ category: c.id }}
              className="group relative aspect-[4/3] overflow-hidden rounded-sm bg-ink md:aspect-[3/4]"
            >
              {catImages[c.id] && (
                <img src={catImages[c.id]} alt={c.label} loading="lazy" className="size-full object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-60" />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-ink/80 p-3 text-ink-foreground">
                <p className="font-display text-lg">{c.label}</p>
                <p className="text-[0.7rem] text-ink-muted">{c.note}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-gold">Trending now</p>
            <h2 className="mt-2 text-3xl md:text-4xl">Most loved this week</h2>
          </div>
          <Link to="/shop" className="shrink-0 text-xs font-bold tracking-[0.18em] uppercase underline-offset-4 hover:underline">
            View all
          </Link>
        </div>
        {!ready ? (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5" role="status" aria-label="Loading products">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] rounded-sm bg-muted" />
                <div className="mt-3 h-3 w-3/4 rounded-sm bg-muted" />
                <div className="mt-2 h-3 w-1/3 rounded-sm bg-muted" />
              </div>
            ))}
          </div>
        ) : trending.length === 0 ? (
          <p className="mt-8 text-center text-muted-foreground">এখনও কোনো প্রোডাক্ট নেই। একটু পরে আবার দেখুন।</p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
            {trending.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
