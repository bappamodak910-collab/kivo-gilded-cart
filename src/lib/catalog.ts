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
  images: z.array(z.string().refine((url) => url.startsWith("/") && !url.startsWith("//"), "Use a local image path")).min(1),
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

async function readJson(url: string): Promise<unknown> {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
  return response.json();
}

const indexSchema = z.array(z.object({
  id: z.enum(["t-shirts", "shirts", "oversized"]),
  label: z.string().min(1),
  file: z.string().regex(/^\/data\/[a-z0-9-]+\.json$/),
  count: z.number().int().nonnegative(),
  preview: z.array(productSchema).max(2),
}));
export type CatalogIndex = z.infer<typeof indexSchema>;

export class CatalogClient {
  private indexRequest: Promise<CatalogIndex> | undefined;
  private files = new Map<string, Promise<Product[]>>();

  index(): Promise<CatalogIndex> {
    this.indexRequest ??= readJson(CATALOG_URL).then((data) => {
      const index = indexSchema.parse(data);
      if (new Set(index.map((entry) => entry.id)).size !== index.length) throw new Error("Duplicate categories");
      for (const entry of index) {
        if (entry.preview.some((p) => p.category !== entry.id)) throw new Error("Invalid category preview");
      }
      return index;
    }).catch((error: unknown) => { this.indexRequest = undefined; throw error; });
    return this.indexRequest;
  }

  async load(category?: Category, productId?: string): Promise<Product[]> {
    const index = await this.index();
    const hinted = productId ? index.find((entry) => entry.preview.some((p) => p.id === productId))?.id : undefined;
    const selected = index.filter((entry) => !category || category === "new" || entry.id === category);
    const ordered = hinted ? [...selected.filter((e) => e.id === hinted), ...selected.filter((e) => e.id !== hinted)] : selected;
    const results: Product[] = [];
    for (const entry of ordered) {
      let request = this.files.get(entry.file);
      if (!request) {
        request = readJson(entry.file).then((data) => {
          const rows = parseCatalog(data);
          if (rows.some((p) => p.category !== entry.id)) throw new Error("Product category does not match its file");
          return rows;
        }).catch((error: unknown) => { this.files.delete(entry.file); throw error; });
        this.files.set(entry.file, request);
      }
      const rows = await request;
      results.push(...rows);
      if (productId && rows.some((p) => p.id === productId)) break;
    }
    return results;
  }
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