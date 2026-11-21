import { describe, expect, it } from "vitest";
import { checkCoupon, deliveryEstimate, orderTotals, DEFAULT_COUPONS } from "@/lib/pricing";

describe("checkout pricing", () => {
  it("gives free delivery from ₹999 and charges ₹79 below it", () => {
    expect(orderTotals(999, null).delivery).toBe(0);
    expect(orderTotals(998, null).delivery).toBe(79);
  });

  it("KIVO10 takes 10% off the items", () => {
    const r = checkCoupon("kivo10", DEFAULT_COUPONS, 1798);
    expect(r.ok).toBe(true);
    if (r.ok) expect(orderTotals(1798, r.coupon)).toMatchObject({ discount: 180, total: 1618 });
  });

  it("rejects a coupon below its minimum order", () => {
    expect(checkCoupon("WELCOME200", DEFAULT_COUPONS, 1000).ok).toBe(false);
  });

  it("rejects a coupon the admin switched off", () => {
    expect(checkCoupon("GOLD25", DEFAULT_COUPONS, 5000).ok).toBe(false);
  });

  it("needs a valid 6-digit pin code for a delivery date", () => {
    expect(deliveryEstimate("12345")).toBeNull();
    expect(deliveryEstimate("700029")?.maxDays).toBe(3);
  });
});
