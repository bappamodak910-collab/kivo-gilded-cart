import blackTee from "@/assets/p-oversized-black.jpg";
import linenWhite from "@/assets/p-linen-white.jpg";
import creamTee from "@/assets/p-tee-cream.jpg";
import satinBlack from "@/assets/p-satin-black.jpg";
import oliveGraphic from "@/assets/p-graphic-olive.jpg";
import oxfordNavy from "@/assets/p-oxford-navy.jpg";
import type { Category, Product } from "./types";

export const CATEGORIES: { id: Category; label: string; note: string }[] = [
  { id: "t-shirts", label: "T-Shirts", note: "Everyday cotton" },
  { id: "shirts", label: "Shirts", note: "Sharp & easy" },
  { id: "oversized", label: "Oversized", note: "Drop-shoulder fits" },
  { id: "new", label: "New In", note: "Fresh this week" },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "noir-oversized-tee",
    name: "Noir Oversized Tee",
    category: "oversized",
    price: 899,
    mrp: 1499,
    images: [blackTee, creamTee, oliveGraphic],
    description: "Our signature drop-shoulder tee with a tiny gold monogram on the chest.",
    fabric: "240 GSM combed cotton, bio-washed for a soft hand-feel.",
    sizes: ["S", "M", "L", "XL"],
    stock: 42,
    seller: "KIVO",
    isNew: true,
  },
  {
    id: "ivory-linen-shirt",
    name: "Ivory Linen Shirt",
    category: "shirts",
    price: 1499,
    mrp: 2299,
    images: [linenWhite, oxfordNavy],
    description: "A breathable full-sleeve linen shirt for warm days and late dinners.",
    fabric: "100% pure linen, garment-washed, mother-of-pearl style buttons.",
    sizes: ["S", "M", "L", "XL"],
    stock: 18,
    seller: "KIVO",
  },
  {
    id: "sand-heavyweight-tee",
    name: "Sand Heavyweight Tee",
    category: "t-shirts",
    price: 699,
    mrp: 999,
    images: [creamTee, blackTee],
    description: "A thick, structured crew-neck tee that keeps its shape wash after wash.",
    fabric: "260 GSM cotton jersey, pre-shrunk, ribbed collar.",
    sizes: ["S", "M", "L", "XL"],
    stock: 60,
    seller: "KIVO",
  },
  {
    id: "onyx-satin-shirt",
    name: "Onyx Satin Shirt",
    category: "shirts",
    price: 1799,
    mrp: 2799,
    images: [satinBlack, linenWhite],
    description: "Liquid-smooth black satin with engraved gold buttons. Made for the night.",
    fabric: "Viscose satin blend with a soft sheen, regular fit.",
    sizes: ["M", "L", "XL"],
    stock: 9,
    seller: "KIVO",
    isNew: true,
  },
  {
    id: "higher-ground-tee",
    name: "Higher Ground Graphic Tee",
    category: "oversized",
    price: 999,
    mrp: 1599,
    images: [oliveGraphic, blackTee],
    description: "Olive oversized tee with a fine gold line-art print on the front.",
    fabric: "240 GSM cotton, puff-free soft print that won't crack.",
    sizes: ["S", "M", "L", "XL"],
    stock: 25,
    seller: "Urban Loom, Kolkata",
    isNew: true,
  },
  {
    id: "midnight-oxford-shirt",
    name: "Midnight Oxford Shirt",
    category: "shirts",
    price: 1299,
    mrp: 1999,
    images: [oxfordNavy, linenWhite],
    description: "A button-down oxford in deep navy with a chest pocket. Office to weekend.",
    fabric: "Cotton oxford weave, button-down collar, slim-regular fit.",
    sizes: ["S", "M", "L", "XL"],
    stock: 30,
    seller: "KIVO",
  },
];

export const DEFAULT_PRODUCT_IMAGES: Record<string, string[]> = Object.fromEntries(
  DEFAULT_PRODUCTS.map((p) => [p.id, p.images]),
);

export function formatINR(amount: number) {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

export function discountPercent(price: number, mrp: number) {
  if (mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}
