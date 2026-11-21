import { Link } from "@tanstack/react-router";
import type { Product } from "@/lib/types";
import { discountPercent, formatINR } from "@/lib/products";

export function Price({ price, mrp, size = "sm" }: { price: number; mrp: number; size?: "sm" | "lg" }) {
  const off = discountPercent(price, mrp);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={size === "lg" ? "text-2xl font-bold" : "font-bold"}>{formatINR(price)}</span>
      {off > 0 && (
        <>
          <span className={(size === "lg" ? "text-base " : "text-xs ") + "text-muted-foreground line-through"}>{formatINR(mrp)}</span>
          <span className={(size === "lg" ? "text-sm " : "text-xs ") + "font-bold text-gold"}>{off}% off</span>
        </>
      )}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link to="/product/$id" params={{ id: product.id }} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-secondary">
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {product.isNew && (
          <span className="eyebrow absolute top-3 left-3 rounded-sm bg-ink px-2 py-1 text-[0.6rem] text-gold">New</span>
        )}
        {product.stock === 0 && (
          <span className="eyebrow absolute inset-x-0 bottom-0 bg-background/85 py-2 text-center text-[0.6rem]">Sold out</span>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <p className="truncate text-sm font-semibold">{product.name}</p>
        <Price price={product.price} mrp={product.mrp} />
      </div>
    </Link>
  );
}
