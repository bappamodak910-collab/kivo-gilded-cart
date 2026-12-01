import { z } from "zod";
import type { Category, Product } from "./types";

export const CATALOG_URL = "/data/categories.json";
export const PAGE_SIZE = 40;

const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(["t-shirts", "shirts", "oversized", "new"]),
  price: z.number().finite().nonnegative(),
  mrp: z.number().finite().nonnegative(),
  images: z.array(z.string().refine((url) => (url.startsWith("/") && !url.startsWith("//")) || url.startsWith("data:image/"), "Use a local image path")).min(1),
  description: z.string(),
  fabric: z.string(),
  sizes: z.array(z.enum(["S", "M", "L", "XL"])).min(1),
  stock: z.number().int().nonnegative(),
  seller: z.string().min(1),
  isNew: z.boolean().optional(),
  isTrending: z.boolean().optional(),
});

export function parseCatalog(value: unknown): Product[] {
  const rows = z.array(productSchema).parse(value);
  if (new Set(rows.map((row) => row.id)).size !== rows.length) {
    throw new Error("Catalog contains duplicate product IDs");
  }
  return rows.map(({ isNew, isTrending, ...row }) => ({ ...row, ...(isNew === undefined ? {} : { isNew }), ...(isTrending === undefined ? {} : { isTrending }) }));
}

export const LIVE_LIMIT = 1000;

type ProductRow = {
  id: string; name: string; category: string; price: number; mrp: number; images: unknown; description: string;
  fabric: string; sizes: unknown; stock: number; seller: string; is_new: boolean; is_trending: boolean;
};

export function rowToProduct(r: ProductRow): Product {
  return parseCatalog([{
    id: r.id, name: r.name, category: r.category, price: r.price, mrp: Math.max(r.mrp, r.price), images: r.images,
    description: r.description, fabric: r.fabric, sizes: r.sizes, stock: r.stock, seller: r.seller,
    ...(r.is_new ? { isNew: true } : {}), ...(r.is_trending ? { isTrending: true } : {}),
  }])[0]!;
}

/** Always reads live, active products from Lovable Cloud (no HTTP or in-memory caching). */
export async function loadLiveProducts(category?: Category): Promise<Product[]> {
  const { supabase } = await import("@/integrations/supabase/client");
  let q = supabase.from("products").select("id,name,category,price,mrp,images,description,fabric,sizes,stock,seller,is_new,is_trending")
    .eq("active", true).order("created_at", { ascending: false }).range(0, LIVE_LIMIT - 1);
  if (category === "new") q = q.eq("is_new", true);
  else if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error) throw new Error(`Catalog request failed: ${error.message}`);
  return data.flatMap((r) => { try { return [rowToProduct(r)]; } catch { return []; } });
}

export function catalogPage(products: Product[], requestedPage: number) {
  const pages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1));
  return { page, pages, total: products.length, products: products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

export function mergeCatalog(catalog: Product[], overrides: Product[], deletedIds: string[]): Product[] {
  const deleted = new Set(deletedIds);
  const edits = new Map(overrides.map((product) => [product.id, product]));
  const ids = new Set(catalog.map((product) => product.id));
  return [
    ...overrides.filter((product) => !ids.has(product.id)),
    ...catalog.map((product) => edits.get(product.id) ?? product),
  ].filter((product) => !deleted.has(product.id));
}

// Old browser-only catalogs had no explicit edit list. Ignore release-specific
// bundled image URLs when identifying their existing product edits.
export function legacyProductOverrides(products: Product[], defaults: Product[]): Product[] {
  const comparable = ({ images: _images, ...product }: Product) => JSON.stringify(product);
  return products.filter((product) => {
    const original = defaults.find((row) => row.id === product.id);
    return !original || comparable(product) !== comparable(original);
  });
}