const GATEWAY_URL = "https://connector-gateway.lovable.dev/razorpay";

export function razorpayEnv() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["RAZORPAY_CONNECTION_KEY"];
  const keyId = process.env["RAZORPAY_CONNECTION_KEY_ID"];
  if (!lovableKey || !connectionKey || !keyId) throw new Error("Razorpay is not connected");
  return { lovableKey, connectionKey, keyId };
}

export async function razorpay<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const { lovableKey, connectionKey } = razorpayEnv();
  const res = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!res.ok) throw new Error(`Razorpay ${path} failed [${res.status}]: ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** The only code that marks an order paid: reads Razorpay's own record of the order. */
export async function confirmOrderPaid(orderId: string, opts: { userId?: string; allowCapture?: boolean } = {}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order, error } = await supabaseAdmin.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error) throw error;
  if (!order) return null;
  if (opts.userId !== undefined && order.user_id !== opts.userId) return null;
  if (order.payment_status === "paid" || !order.razorpay_order_id) return order;

  const rzp = await razorpay<{ status: string; amount_paid: number }>(`orders/${order.razorpay_order_id}`);
  const expected = order.total * 100;
  let paid = rzp.status === "paid" && rzp.amount_paid === expected;
  let paymentId: string | null = null;

  const payments = await razorpay<{ items: { id: string; status: string; amount: number }[] }>(
    `orders/${order.razorpay_order_id}/payments`,
  );
  paymentId = payments.items.find((p) => p.status === "captured")?.id ?? null;

  if (!paid && opts.allowCapture && rzp.status === "attempted") {
    const auth = payments.items.find((p) => p.status === "authorized");
    if (auth) {
      const cap = await razorpay<{ status: string; amount: number }>(`payments/${auth.id}/capture`, {
        method: "POST",
        body: { amount: expected, currency: "INR" },
      });
      paid = cap.status === "captured" && cap.amount === expected;
      paymentId = auth.id;
    }
  }
  if (!paid) return order;

  const { data: updated, error: upErr } = await supabaseAdmin
    .from("orders")
    .update({ payment_status: "paid", paid_at: new Date().toISOString(), razorpay_payment_id: paymentId })
    .eq("id", order.id)
    .eq("payment_status", "pending")
    .select("*")
    .maybeSingle();
  if (upErr) throw upErr;
  return updated ?? { ...order, payment_status: "paid" };
}
