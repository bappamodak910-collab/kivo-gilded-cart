import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { orderTotals } from "./pricing";
import type { Coupon } from "./types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const addressSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().regex(/^[0-9]{10,15}$/),
  line: z.string().trim().min(1).max(300),
  city: z.string().trim().min(1).max(100),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/),
  lat: z.number().optional(),
  lon: z.number().optional(),
});

const startSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().min(1).max(100),
      size: z.enum(["S", "M", "L", "XL"]),
      qty: z.number().int().min(1).max(20),
    })
  ).min(1).max(30),
  couponCode: z.string().trim().max(30).optional(),
  address: addressSchema,
});

/**
 * Create Razorpay payment order securely.
 */
export const startRazorpayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => startSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const { razorpay, razorpayEnv } = await import(
      "./razorpay.server"
    );

    const ids = [...new Set(data.items.map((i) => i.productId))];

    const { data: products, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .in("id", ids)
      .eq("active", true);

    if (error) throw error;
    if (!products) throw new Error("Products unavailable");

    const items = data.items.map((item) => {
      const product = products.find(
        (p) => p.id === item.productId
      );

      if (!product) {
        throw new Error("Product is unavailable");
      }

      if (
        !Number.isFinite(Number(product.price)) ||
        Number(product.price) <= 0
      ) {
        throw new Error("Invalid product price");
      }

      return {
        productId: product.id,
        name: product.name,
        size: item.size,
        qty: item.qty,
        price: Number(product.price),
        seller: product.seller,
      };
    });

    const subtotal = items.reduce(
      (total, item) => total + item.price * item.qty,
      0
    );

    let coupon: Coupon | null = null;

    if (data.couponCode) {
      const { data: foundCoupon, error: couponError } =
        await supabaseAdmin
          .from("coupons")
          .select("*")
          .eq("code", data.couponCode.toUpperCase())
          .maybeSingle();

      if (couponError) throw couponError;

      if (
        foundCoupon &&
        foundCoupon.active &&
        subtotal >= foundCoupon.min_order
      ) {
        coupon = {
          code: foundCoupon.code,
          type: foundCoupon.type as Coupon["type"],
          value: foundCoupon.value,
          minOrder: foundCoupon.min_order,
          active: foundCoupon.active,
        };
      }
    }

    const totals = orderTotals(subtotal, coupon);

    const amountInPaise = Math.round(totals.total * 100);

    if (
      !Number.isSafeInteger(amountInPaise) ||
      amountInPaise <= 0
    ) {
      throw new Error("Invalid payment amount");
    }

    const code =
      "KV" +
      Math.floor(10300 + Math.random() * 89000) +
      Date.now().toString().slice(-3);

    // Create Razorpay order first.
    const rzp = await razorpay<{
      id: string;
      amount: number;
      currency: string;
    }>("orders", {
      method: "POST",
      body: {
        amount: amountInPaise,
        currency: "INR",
        receipt: code,
        notes: {
          order_code: code,
          user_id: context.userId,
        },
      },
    });

    if (
      !rzp.id ||
      rzp.amount !== amountInPaise ||
      rzp.currency !== "INR"
    ) {
      throw new Error("Invalid Razorpay order response");
    }

    // Save pending order in database.
    const { data: order, error: insertError } =
      await supabaseAdmin
        .from("orders")
        .insert({
          code,
          items,
          ...totals,
          coupon_code: coupon?.code ?? null,
          address: data.address,
          payment: "razorpay",
          payment_status: "pending",
          razorpay_order_id: rzp.id,
          user_id: context.userId,
        })
        .select("*")
        .single();

    if (insertError) {
      throw new Error(
        "Payment order created, but saving the order failed. Contact support with receipt: " +
          code
      );
    }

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

/**
 * Verify and confirm Razorpay payment.
 */
export const confirmRazorpayPayment = createServerFn({
  method: "POST",
})
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      orderId: z.string().uuid(),
    }).parse(d)
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );

    const { confirmOrderPaid } = await import(
      "./razorpay.server"
    );

    const { data: existingOrder, error } = await supabaseAdmin
      .from("orders")
      .select("id, user_id, payment_status, code, payment")
      .eq("id", data.orderId)
      .maybeSingle();

    if (error) throw error;

    if (
      !existingOrder ||
      existingOrder.user_id !== context.userId
    ) {
      throw new Error("Order not found");
    }

    if (existingOrder.payment !== "razorpay") {
      throw new Error("Invalid payment method");
    }

    if (existingOrder.payment_status === "paid") {
      return {
        paid: true,
        code: existingOrder.code,
      };
    }

    const order = await confirmOrderPaid(data.orderId, {
      userId: context.userId,
      allowCapture: true,
    });

    return {
      paid: order?.payment_status === "paid",
      code: order?.code ?? null,
    };
  });

