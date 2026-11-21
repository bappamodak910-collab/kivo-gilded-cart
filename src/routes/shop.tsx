import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/kivo/ProductCard";
import { CATEGORIES } from "@/lib/products";
import { useStore } from "@/lib/store";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type ShopSearch = { category?: Category; q?: string };

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => {
    const out: ShopSearch = {};
    const cat = search["category"];
    if (typeof cat === "string" && CATEGORIES.some((c) => c.id === cat)) out.category = cat as Category;
    const q = search["q"];
    if (typeof q === "string" && q.trim()) out.q = q;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Shop All — KIVO" },
      { name: "description", content: "Browse every KIVO tee, shirt and oversized fit." },
      { property: "og:title", content: "Shop All — KIVO" },
      { property: "og:description", content: "Browse every KIVO tee, shirt and oversized fit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Shop,
});

function Shop() {
  const { category, q } = Route.useSearch();
  const { products } = useStore();
  const term = q?.toLowerCase() ?? "";
  const list = products.filter((p) => {
    if (category === "new" && !p.isNew) return false;
    if (category && category !== "new" && p.category !== category) return false;
    if (term && !`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(term)) return false;
    return true;
  });
  const title = q ? `Results for “${q}”` : (CATEGORIES.find((c) => c.id === category)?.label ?? "All products");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="eyebrow text-gold">Shop</p>
      <h1 className="mt-2 text-4xl">{title}</h1>
      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link to="/shop" className={chip(!category)}>All</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} to="/shop" search={{ category: c.id }} className={chip(category === c.id)}>
            {c.label}
          </Link>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">Nothing matches yet. Try another search.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function chip(active: boolean) {
  return cn(
    "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
    active ? "border-ink bg-ink text-ink-foreground" : "border-border hover:border-gold",
  );
}
