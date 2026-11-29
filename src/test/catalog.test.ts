import { afterEach, describe, expect, it, vi } from "vitest";
import catalog from "../../public/data/products.json";
import { CATALOG_URL, legacyProductOverrides, loadCatalog, mergeCatalog, parseCatalog } from "@/lib/catalog";

afterEach(() => vi.unstubAllGlobals());

describe("Static product catalog", () => {
  it("loads all six catalog records from public/data", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(catalog)));
    vi.stubGlobal("fetch", fetchMock);
    const products = await loadCatalog();
    expect(fetchMock).toHaveBeenCalledWith("/data/products.json", { cache: "no-cache" });
    expect(CATALOG_URL).toBe("/data/products.json");
    expect(products).toHaveLength(6);
    expect(products[0]?.id).toBe("noir-oversized-tee");
    expect(products[0]?.images[0]).toBe("/data/images/p-oversized-black.jpg");
  });

  it("rejects invalid products and duplicate IDs instead of accepting a partial catalog", () => {
    const first = catalog[0];
    if (!first) throw new Error("Missing catalog fixture");
    expect(() => parseCatalog([{ ...first, price: -1 }])).toThrow();
    expect(() => parseCatalog([first, first])).toThrow("duplicate product IDs");
  });

  it("keeps existing local product edits and deletions when the static catalog refreshes", () => {
    const products = parseCatalog(catalog);
    const first = products[0];
    const second = products[1];
    if (!first || !second) throw new Error("Missing catalog fixture");
    const edited = { ...first, name: "Edited locally" };
    const merged = mergeCatalog(products, [edited], [second.id]);
    expect(merged.find((p) => p.id === first.id)?.name).toBe("Edited locally");
    expect(merged.some((p) => p.id === second.id)).toBe(false);
    expect(merged).toHaveLength(5);
    expect(legacyProductOverrides([edited], products)).toEqual([edited]);
    expect(legacyProductOverrides([{ ...first, images: ["/old-release.jpg"] }], products)).toEqual([]);
  });

  it("reports missing or malformed JSON so the store can retain its fallback", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Not found", { status: 404 })));
    await expect(loadCatalog()).rejects.toThrow("404");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not JSON")));
    await expect(loadCatalog()).rejects.toThrow();
  });
});