import { afterEach, describe, expect, it, vi } from "vitest";
import { createProductId, encodeProductImage, MAX_PRODUCT_IMAGE_LENGTH } from "@/lib/product-upload";

afterEach(() => vi.restoreAllMocks());

describe("Product upload", () => {
  it("keeps IDs within the save validator's 100-character limit for a 120-character name", () => {
    const id = createProductId("A".repeat(120));
    expect(id.length).toBe(100);
    expect(id).toMatch(/^[a-z0-9-]{1,100}$/);
    expect(createProductId("A".repeat(120))).not.toBe(id);
  });

  it("supports a product name without Latin characters", () => {
    expect(createProductId("শার্ট")).toMatch(/^product-[a-z0-9-]+$/);
  });

  it("re-encodes detailed photos below the existing 400000-character save limit", () => {
    const validPhoto = "data:image/jpeg;base64," + "a".repeat(100);
    const encode = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL")
      .mockReturnValueOnce("data:image/jpeg;base64," + "a".repeat(400_000))
      .mockReturnValue(validPhoto);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
    const image = new Image(); image.width = 800; image.height = 800;
    const result = encodeProductImage(image);
    expect(MAX_PRODUCT_IMAGE_LENGTH).toBe(400_000);
    expect(result).toBe(validPhoto);
    expect(encode).toHaveBeenCalledTimes(2);
  });

  it("never submits a photo that remains oversized", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64," + "a".repeat(400_000));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
    const image = new Image(); image.width = 800; image.height = 800;
    expect(() => encodeProductImage(image)).toThrow("too large to save");
  });
});