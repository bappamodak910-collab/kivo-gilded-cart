import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { orderTotals } from "./pricing";
import type { Coupon } from "./types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const addressSchema = z.object({
  name: z.string().min(1).max(100),
  phone: z.string().min(10).max(15),
  line: z.string().min(1).max(300),
  city: z.string().min(1).max(100),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/),
  lat: z.number().optional(),
  lon: z.number().optional(),
});

const startSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().max(100), size: z.enum(["S", "M", "L", "XL"]), qty: z.number().int().min(1).max(20) }))
    .min(1)
    .max(30),
  couponCode: z.string().max(30).optional(),
  address: addressSchema,
});

/** Saves a pending order with server-computed prices and opens a Razorpay order for it. */
export const startRazorpayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => startSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { razorpay, razorpayEnv } = await import("./razorpay.server");

    const ids = [...new Set(data.items.map((i) => i.productId))];
    const { data: products, error } = await supabaseAdmin.from("products").select("*").in("id", ids).eq("active", true);
    if (error) throw error;
    const items = data.items.map((i) => {
      const p = products.find((x) => x.id === i.productId);
      if (!p) throw new Error("Some items in your bag can't be paid online yet. Please use Cash on Delivery.");
      return { productId: p.id, name: p.name, size: i.size, qty: i.qty, price: p.price, seller: p.seller };
    });
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);

    let coupon: Coupon | null = null;
    if (data.couponCode) {
      const { data: c } = await supabaseAdmin.from("coupons").select("*").eq("code", data.couponCode.toUpperCase()).maybeSingle();
      if (c && c.active && subtotal >= c.min_order) {
        coupon = { code: c.code, type: c.type as Coupon["type"], value: c.value, minOrder: c.min_order, active: c.active };
      }
    }
    const totals = orderTotals(subtotal, coupon);
    const code = "KV" + Math.floor(10300 + Math.random() * 89000) + Date.now().toString().slice(-3);

    const { data: order, error: insErr } = await supabaseAdmin
      .from("orders")
      .insert({ code, items, ...totals, coupon_code: coupon?.code ?? null, address: data.address, payment: "razorpay", user_id: context.userId })
      .select("*")
      .single();
    if (insErr) throw insErr;

    const rzp = await razorpay<{ id: string; amount: number; currency: string }>("orders", {
      method: "POST",
      body: { amount: totals.total * 100, currency: "INR", receipt: code, notes: { orderId: order.id } },
    });
    await supabaseAdmin.from("orders").update({ razorpay_order_id: rzp.id }).eq("id", order.id);

    return {
      orderId: order.id,
      code,
      rzpOrderId: rzp.id,
      amount: rzp.amount,
      currency: rzp.currency,
      keyId: razorpayEnv().keyId,
      items,
      totals,
      couponCode: coupon?.code ?? null,
    };
  });

export const confirmRazorpayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { confirmOrderPaid } = await import("./razorpay.server");
    const order = await confirmOrderPaid(data.orderId, { userId: context.userId, allowCapture: true });
    return { paid: order?.payment_status === "paid", code: order?.code ?? null };
  });
