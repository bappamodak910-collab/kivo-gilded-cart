import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, MapPin, Ruler, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Price, ProductCard } from "@/components/kivo/ProductCard";
import { DEFAULT_PRODUCTS } from "@/lib/products";
import { deliveryEstimate, isValidPincode } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import type { Size } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCatalog } from "@/hooks/use-catalog";

const ALL_SIZES: Size[] = ["S", "M", "L", "XL"];

export const Route = createFileRoute("/product/$id")({
  head: ({ params }) => {
    const p = DEFAULT_PRODUCTS.find((x) => x.id === params.id);
    const title = p ? `${p.name} — KIVO` : "Product — KIVO";
    const description = p ? p.description : "Premium clothing from KIVO.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { products, ready, addToCart, savedAddress, setPincode, locate, locating } = useStore();
  const { loading, error, retry } = useCatalog(undefined, id);
  const navigate = useNavigate();
  const product = products.find((p) => p.id === id);
  const [active, setActive] = useState(0);
  const [size, setSize] = useState<Size | null>(null);
  const [pin, setPin] = useState("");

  if (!product || loading || error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        {error ? <><p role="alert">{error}</p><Button className="mt-4" onClick={retry}>Try again</Button></> : ready && !loading ? (
          <>
            <h1 className="text-3xl">This piece isn't here</h1>
            <p className="mt-2 text-sm text-muted-foreground">It may have sold out or been removed.</p>
            <Button asChild className="mt-6"><Link to="/shop">Browse the shop</Link></Button>
          </>
        ) : (
          <Loader2 className="mx-auto animate-spin text-gold" />
        )}
      </div>
    );
  }

  const pincode = savedAddress?.pincode ?? "";
  const eta = deliveryEstimate(pincode);
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);

  const requireSize = () => {
    if (!size) {
      toast.error("Please pick a size first");
      return false;
    }
    return true;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-12">
      <nav className="mb-5 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link> / <Link to="/shop" search={{ category: product.category }} className="capitalize hover:text-foreground">{product.category}</Link>
      </nav>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Gallery */}
        <div>
          <div className="aspect-[4/5] overflow-hidden rounded-sm bg-secondary">
            <img src={product.images[active]} alt={product.name} className="size-full object-cover" />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className={cn("size-16 overflow-hidden rounded-sm border-2", i === active ? "border-gold" : "border-transparent")}
                  aria-label={`Photo ${i + 1}`}
                >
                  <img src={img} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="eyebrow text-gold">{product.seller}</p>
          <h1 className="mt-2 text-4xl leading-tight">{product.name}</h1>
          <div className="mt-4 rounded-sm border border-border bg-card p-4">
            <Price price={product.price} mrp={product.mrp} size="lg" />
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>
            {product.stock > 0 && product.stock < 10 && (
              <p className="mt-2 text-xs font-bold text-destructive">Only {product.stock} left</p>
            )}
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Select size</p>
              <span className="flex items-center gap-1 text-xs text-muted-foreground"><Ruler className="size-3.5" /> True to size</span>
            </div>
            <div className="mt-3 flex gap-2">
              {ALL_SIZES.map((s) => {
                const available = product.sizes.includes(s);
                return (
                  <button
                    key={s}
                    disabled={!available}
                    onClick={() => setSize(s)}
                    className={cn(
                      "h-12 w-14 rounded-sm border text-sm font-bold transition-colors",
                      size === s ? "border-ink bg-ink text-ink-foreground" : "border-border hover:border-gold",
                      !available && "cursor-not-allowed text-muted-foreground line-through opacity-50",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Delivery check */}
          <div className="mt-6 rounded-sm border border-border p-4">
            <p className="flex items-center gap-2 text-sm font-bold"><Truck className="size-4 text-gold" /> Delivery</p>
            {eta ? (
              <p className="mt-2 text-sm">
                Get it by <span className="font-bold">{eta.label}</span> at <span className="font-semibold">{pincode}</span>
                {savedAddress?.city ? `, ${savedAddress.city}` : ""}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Enter your pin code to see the delivery date.</p>
            )}
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isValidPincode(pin)) { toast.error("Enter a valid 6-digit pin code"); return; }
                setPincode(pin);
                setPin("");
              }}
            >
              <Input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder={pincode ? "Change pin code" : "Pin code"} inputMode="numeric" />
              <Button type="submit" variant="outline">Check</Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Use my location"
                disabled={locating}
                onClick={() => locate().catch((e: Error) => toast.error(e.message))}
              >
                {locating ? <Loader2 className="animate-spin" /> : <MapPin />}
              </Button>
            </form>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="xl"
              disabled={product.stock === 0}
              onClick={() => {
                if (!requireSize()) return;
                addToCart(product.id, size!);
                toast.success("Added to cart", { action: { label: "View cart", onClick: () => navigate({ to: "/cart" }) } });
              }}
            >
              Add to Cart
            </Button>
            <Button
              variant="gold"
              size="xl"
              disabled={product.stock === 0}
              onClick={() => {
                if (!requireSize()) return;
                addToCart(product.id, size!);
                navigate({ to: "/cart" });
              }}
            >
              Buy Now
            </Button>
          </div>

          <div className="mt-8 space-y-4 text-sm">
            <div>
              <p className="font-bold">About this piece</p>
              <p className="mt-1 text-muted-foreground">{product.description}</p>
            </div>
            <div>
              <p className="font-bold">Fabric & care</p>
              <p className="mt-1 text-muted-foreground">{product.fabric}</p>
            </div>
            <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-gold" /> 7-day easy returns · Cash on delivery available</p>
          </div>
        </div>
      </div>

      <section className="mt-20">
        <h2 className="text-3xl">You may also like</h2>
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
          {related.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
