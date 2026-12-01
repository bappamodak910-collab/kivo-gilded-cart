import { describe, expect, it } from "vitest";
import tees from "../../public/data/tees.json";
import shirts from "../../public/data/shirts.json";
import { PAGE_SIZE, catalogPage, legacyProductOverrides, mergeCatalog, parseCatalog, rowToProduct } from "@/lib/catalog";
import type { Product } from "@/lib/types";

describe("Catalog", () => {
  it("maps a live product row", () => {
    const p = rowToProduct({ id: "a", name: "A", category: "shirts", price: 500, mrp: 400, images: ["/x.jpg"], description: "", fabric: "", sizes: ["M"], stock: 2, seller: "KIVO", is_new: true, is_trending: false });
    expect(p.mrp).toBe(500);
    expect(p.isNew).toBe(true);
  });

  it("pages results at 40 products and clamps the page", () => {
    const base = parseCatalog(tees)[0] as Product;
    const many = Array.from({ length: 95 }, (_, i) => ({ ...base, id: `p${i}` }));
    expect(PAGE_SIZE).toBe(40);
    expect(catalogPage(many, 1).products).toHaveLength(40);
    const last = catalogPage(many, 9);
    expect(last.page).toBe(3);
    expect(last.pages).toBe(3);
    expect(last.products).toHaveLength(15);
  });

  it("rejects invalid products and duplicate IDs", () => {
    const first = parseCatalog(tees)[0] as Product;
    expect(() => parseCatalog([{ ...first, price: -1 }])).toThrow();
    expect(() => parseCatalog([first, first])).toThrow("duplicate product IDs");
  });

  it("keeps local edits and deletions", () => {
    const products = [...parseCatalog(tees), ...parseCatalog(shirts)];
    const [first, second] = products as [Product, Product];
    const edited = { ...first, name: "Edited locally" };
    const merged = mergeCatalog(products, [edited], [second.id]);
    expect(merged.find((p) => p.id === first.id)?.name).toBe("Edited locally");
    expect(merged.some((p) => p.id === second.id)).toBe(false);
    expect(legacyProductOverrides([edited], products)).toEqual([edited]);
  });
});
