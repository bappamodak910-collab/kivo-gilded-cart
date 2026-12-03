// Match the existing product-save validator's photo and ID limits.
export const MAX_PRODUCT_IMAGE_LENGTH = 400_000;

export function createProductId(name: string): string {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 63) || "product";
  return `${slug}-${crypto.randomUUID()}`;
}

export function encodeProductImage(image: HTMLImageElement): string {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Couldn't prepare that photo. Please try another photo.");
  let longestSide = Math.min(800, Math.max(image.width, image.height));
  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = longestSide / Math.max(image.width, image.height);
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.65, 0.5]) {
      const result = canvas.toDataURL("image/jpeg", quality);
      if (result.startsWith("data:image/jpeg;base64,") && result.length <= MAX_PRODUCT_IMAGE_LENGTH) return result;
    }
    longestSide *= 0.75;
  }
  throw new Error("That photo is too large to save. Please choose a smaller photo.");
}

export function readProductImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that photo"));
    reader.onload = () => {
      if (typeof reader.result !== "string") { reject(new Error("Couldn't read that photo")); return; }
      const image = new Image();
      image.onerror = () => reject(new Error("That file isn't a photo"));
      image.onload = () => {
        try { resolve(encodeProductImage(image)); } catch (error) { reject(error); }
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}