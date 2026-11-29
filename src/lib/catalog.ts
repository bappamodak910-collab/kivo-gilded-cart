import { z } from "zod";
import type { Product } from "./types";

export const CATALOG_URL = "/data/products.json";

const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(["t-shirts", "shirts", "oversized", "new"]),
  price: z.number().finite().nonnegative(),
  mrp: z.number().finite().nonnegative(),
  images: z.array(z.string().refine((url) => url.startsWith("/") && !url.startsWith("//"), "Use a local image path")).min(1),
  description: z.string(),
  fabric: z.string(),
  sizes: z.array(z.enum(["S", "M", "L", "XL"])).min(1),
  stock: z.number().int().nonnegative(),
  seller: z.string().min(1),
  isNew: z.boolean().optional(),
});

export function parseCatalog(value: unknown): Product[] {
  const rows = z.array(productSchema).parse(value);
  if (new Set(rows.map((row) => row.id)).size !== rows.length) {
    throw new Error("Catalog contains duplicate product IDs");
  }
  return rows.map(({ isNew, ...row }) => ({ ...row, ...(isNew === undefined ? {} : { isNew }) }));
}

export async function loadCatalog(signal?: AbortSignal): Promise<Product[]> {
  const response = await fetch(CATALOG_URL, { cache: "no-cache", ...(signal ? { signal } : {}) });
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
  return parseCatalog(await response.json());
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