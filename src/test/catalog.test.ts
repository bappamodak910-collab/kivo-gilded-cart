import { afterEach, describe, expect, it, vi } from "vitest";
import index from "../../public/data/categories.json";
import tees from "../../public/data/tees.json";
import shirts from "../../public/data/shirts.json";
import oversized from "../../public/data/oversized.json";
import { CATALOG_URL, CatalogClient, PAGE_SIZE, catalogPage, legacyProductOverrides, mergeCatalog, parseCatalog } from "@/lib/catalog";
import type { Product } from "@/lib/types";

afterEach(() => vi.unstubAllGlobals());

const files: Record<string, unknown> = { [CATALOG_URL]: index, "/data/tees.json": tees, "/data/shirts.json": shirts, "/data/oversized.json": oversized };
function stubFetch() {
  const fetchMock = vi.fn(async (url: string) => (url in files ? new Response(JSON.stringify(files[url])) : new Response("Not found", { status: 404 })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const urls = (m: ReturnType<typeof stubFetch>) => m.mock.calls.map((c) => c[0]);

describe("Category catalog", () => {
  it("loads the index and only the opened category file", async () => {
    const fetchMock = stubFetch();
    const products = await new CatalogClient().load("shirts");
    expect(urls(fetchMock)).toEqual([CATALOG_URL, "/data/shirts.json"]);
    expect(products.every((p) => p.category === "shirts")).toBe(true);
  });

  it("loads every category file for a search and caches them", async () => {
    const fetchMock = stubFetch();
    const client = new CatalogClient();
    await client.load();
    await client.load();
    expect(urls(fetchMock).sort()).toEqual([CATALOG_URL, "/data/oversized.json", "/data/shirts.json", "/data/tees.json"].sort());
  });

  it("reports a missing category file", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => (url === CATALOG_URL ? new Response(JSON.stringify(index)) : new Response("x", { status: 404 }))));
    await expect(new CatalogClient().load("shirts")).rejects.toThrow("404");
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
