import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/kivo/ProductCard";
import { CATEGORIES } from "@/lib/products";
import { useStore } from "@/lib/store";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCatalog } from "@/hooks/use-catalog";
import { catalogPage } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

type ShopSearch = { category?: Category; q?: string; page?: number };

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => {
    const out: ShopSearch = {};
    const cat = search["category"];
    if (typeof cat === "string" && CATEGORIES.some((c) => c.id === cat)) out.category = cat as Category;
    const q = search["q"];
    if (typeof q === "string" && q.trim()) out.q = q;
    const page = Number(search["page"]);
    if (Number.isSafeInteger(page) && page > 1) out.page = page;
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
  const { category, q, page = 1 } = Route.useSearch();
  const { products } = useStore();
  const { loading, error, retry } = useCatalog(category);
  const term = q?.toLowerCase() ?? "";
  const list = products.filter((p) => {
    if (category === "new" && !p.isNew) return false;
    if (category && category !== "new" && p.category !== category) return false;
    if (term && !`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(term)) return false;
    return true;
  });
  const title = q ? `Results for “${q}”` : (CATEGORIES.find((c) => c.id === category)?.label ?? "All products");
  const pagination = catalogPage(list, page);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="eyebrow text-gold">Shop</p>
      <h1 className="mt-2 text-4xl">{title}</h1>
      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link to="/shop" search={{ ...(q ? { q } : {}) }} className={chip(!category)}>All</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} to="/shop" search={{ category: c.id, ...(q ? { q } : {}) }} className={chip(category === c.id)}>
            {c.label}
          </Link>
        ))}
      </div>
      {loading ? (
        <div className="mt-16 flex justify-center" role="status" aria-label="Loading products"><Loader2 className="animate-spin text-gold" /></div>
      ) : error ? (
        <div className="mt-16 text-center"><p role="alert" className="text-muted-foreground">{error}</p><Button className="mt-4" onClick={retry}>Try again</Button></div>
      ) : list.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">Nothing matches yet. Try another search.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
          {pagination.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      {!loading && !error && list.length > 0 && (
        <nav aria-label="Product pagination" className="mt-10 flex items-center justify-center gap-4">
          <Button variant="outline" size="icon" aria-label="Previous page" disabled={pagination.page === 1} onClick={() => Route.router.navigate({ to: "/shop", search: { ...(category ? { category } : {}), ...(q ? { q } : {}), page: pagination.page - 1 } })}><ChevronLeft /></Button>
          <span className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.pages} · {pagination.total} products</span>
          <Button variant="outline" size="icon" aria-label="Next page" disabled={pagination.page === pagination.pages} onClick={() => Route.router.navigate({ to: "/shop", search: { ...(category ? { category } : {}), ...(q ? { q } : {}), page: pagination.page + 1 } })}><ChevronRight /></Button>
        </nav>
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
