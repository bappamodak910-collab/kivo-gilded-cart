import type { Coupon } from "./types";

export const FREE_DELIVERY_ABOVE = 999;
export const DELIVERY_FEE = 79;

export const DEFAULT_COUPONS: Coupon[] = [
  { code: "KIVO10", type: "percent", value: 10, minOrder: 0, active: true },
  { code: "WELCOME200", type: "flat", value: 200, minOrder: 1499, active: true },
  { code: "GOLD25", type: "percent", value: 25, minOrder: 2999, active: false },
];

export type CouponResult = { ok: true; coupon: Coupon } | { ok: false; error: string };

export function checkCoupon(code: string, coupons: Coupon[], subtotal: number): CouponResult {
  const clean = code.trim().toUpperCase();
  if (!clean) return { ok: false, error: "Enter a coupon code" };
  const coupon = coupons.find((c) => c.code === clean);
  if (!coupon) return { ok: false, error: "This code doesn't exist" };
  if (!coupon.active) return { ok: false, error: "This code has expired" };
  if (subtotal < coupon.minOrder) {
    return { ok: false, error: `Add ₹${coupon.minOrder - subtotal} more to use this code` };
  }
  return { ok: true, coupon };
}

export function couponDiscount(coupon: Coupon | null, subtotal: number) {
  if (!coupon || subtotal < coupon.minOrder) return 0;
  const raw = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  return Math.min(Math.round(raw), subtotal);
}

export function orderTotals(subtotal: number, coupon: Coupon | null) {
  const discount = couponDiscount(coupon, subtotal);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}

export function isValidPincode(pin: string) {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

/** Preview rule: West Bengal pin codes (starting with 7) arrive faster. */
export function deliveryEstimate(pin: string, from: Date = new Date()) {
  if (!isValidPincode(pin)) return null;
  const [minDays, maxDays] = pin.startsWith("7") ? [2, 3] : [4, 6];
  const fmt = (d: number) => {
    const date = new Date(from);
    date.setDate(date.getDate() + d);
    return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  };
  return { minDays, maxDays, label: `${fmt(minDays)} – ${fmt(maxDays)}` };
}
