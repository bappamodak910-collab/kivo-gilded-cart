
const GATEWAY_URL = "https://connector-gateway.lovable.dev/razorpay";

type RazorpayRequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

export function razorpayEnv() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["RAZORPAY_CONNECTION_KEY"];
  const keyId = process.env["RAZORPAY_CONNECTION_KEY_ID"];

  if (!lovableKey || !connectionKey || !keyId) {
    throw new Error("Razorpay is not connected");
  }

  return { lovableKey, connectionKey, keyId };
}

/**
 * Server-side Razorpay API helper.
 * Never call this function directly from browser/client code.
 */
export async function razorpay<T = any>(
  path: string,
  init: RazorpayRequestOptions = {},
): Promise<T> {
  const { lovableKey, connectionKey } = razorpayEnv();

  const safePath = path.replace(/^\/+/, "");

  const res = await fetch(`${GATEWAY_URL}/${safePath}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
      ...init.headers,
    },
    ...(init.body !== undefined
      ? { body: JSON.stringify(init.body) }
      : {}),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(
      `Razorpay ${safePath} failed [${res.status}]: ${errorText}`,
    );
  }

  return (await res.json()) as T;
}

type RazorpayPayment = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
};

type RazorpayRefund = {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  payment_id: string;
  status: string;
  receipt?: string | null;
  created_at?: number;
};

type RazorpayRefundList = {
  items: RazorpayRefund[];
  count?: number;
};

/**
 * Creates a refund for a captured Razorpay payment.
 *
 * amountInPaise must be in paise:
 * ₹100 = 10000 paise.
 *
 * receipt must remain the same when retrying the same refund.
 * idempotencyKey must also remain the same for that refund operation.
 *
 * This function does not update the KIVO database.
 * The calling server route must save the returned refund ID and status.
 */
export async function createRazorpayRefund(input: {
  paymentId: string;
  amountInPaise: number;
  receipt: string;
  idempotencyKey: string;
  orderId: string;
}) {
  const {
    paymentId,
    amountInPaise,
    receipt,
    idempotencyKey,
    orderId,
  } = input;

  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
    throw new Error("Invalid Razorpay payment ID");
  }

  if (
    !Number.isSafeInteger(amountInPaise) ||
    amountInPaise <= 0
  ) {
    throw new Error("Refund amount must be a positive integer in paise");
  }

  if (!receipt.trim() || receipt.length > 40) {
    throw new Error("A valid refund receipt is required");
  }

  if (!/^[A-Za-z0-9_-]{10,}$/.test(idempotencyKey)) {
    throw new Error("Invalid refund idempotency key");
  }

  if (!orderId.trim()) {
    throw new Error("Order ID is required");
  }

  // Verify the payment directly with Razorpay.
  const payment = await razorpay<RazorpayPayment>(
    `payments/${encodeURIComponent(paymentId)}`,
  );

  if (payment.status !== "captured") {
    throw new Error(
      "Refund cannot be created because the payment is not captured",
    );
  }

  if (payment.currency !== "INR") {
    throw new Error("This refund function currently supports INR only");
  }

  if (amountInPaise > payment.amount) {
    throw new Error("Refund amount cannot exceed the captured payment");
  }

  // Check whether this exact refund operation already exists.
  const refundList = await razorpay<RazorpayRefundList>(
    `payments/${encodeURIComponent(paymentId)}/refunds`,
  );

  const existingRefund = refundList.items?.find(
    (refund) => refund.receipt === receipt,
  );

  if (existingRefund) {
    return existingRefund;
  }

  // Create the refund using Razorpay's idempotency support.
  const refund = await razorpay<RazorpayRefund>(
    `payments/${encodeURIComponent(paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        "X-Refund-Idempotency": idempotencyKey,
      },
      body: {
        amount: amountInPaise,
        receipt,
        notes: {
          order_id: orderId,
          source: "KIVO_ORDER_CANCELLATION",
        },
      },
    },
  );

  if (
    refund.payment_id !== paymentId ||
    refund.amount !== amountInPaise
  ) {
    throw new Error("Razorpay returned an unexpected refund response");
  }

  return refund;
}

/**
 * The only function that marks an order as paid.
 * It checks Razorpay's own order and payment records.
 */
export async function confirmOrderPaid(
  orderId: string,
  opts: {
    userId?: string;
    allowCapture?: boolean;
  } = {},
) {
  const { supabaseAdmin } = await import(
    "@/integrations/supabase/client.server"
  );

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (error) throw error;
  if (!order) return null;

  if (opts.userId && order.user_id !== opts.userId) {
    return null;
  }

  if (order.payment_status === "paid" || !order.razorpay_order_id) {
    return order;
  }

  const expectedAmount = Math.round(Number(order.total) * 100);

  if (!Number.isSafeInteger(expectedAmount) || expectedAmount <= 0) {
    throw new Error("Invalid order amount");
  }

  const razorpayOrder = await razorpay<{
    status: string;
    amount_paid: number;
  }>(`orders/${encodeURIComponent(order.razorpay_order_id)}`);

  const payments = await razorpay<{
    items: RazorpayPayment[];
  }>(
    `orders/${encodeURIComponent(order.razorpay_order_id)}/payments`,
  );

  const capturedPayment = payments.items?.find(
    (payment) =>
      payment.status === "captured" &&
      payment.amount === expectedAmount &&
      payment.currency === "INR",
  );

  let paid =
    razorpayOrder.status === "paid" &&
    razorpayOrder.amount_paid === expectedAmount &&
    Boolean(capturedPayment);

  let paymentId: string | null = capturedPayment?.id ?? null;

  // Capture an authorized payment only when explicitly allowed.
  if (
    !paid &&
    opts.allowCapture &&
    razorpayOrder.status === "attempted"
  ) {
    const authorizedPayment = payments.items?.find(
      (payment) =>
        payment.status === "authorized" &&
        payment.amount === expectedAmount &&
        payment.currency === "INR",
    );

    if (authorizedPayment) {
      const captured = await razorpay<{
        id?: string;
        status: string;
        amount: number;
      }>(
        `payments/${encodeURIComponent(authorizedPayment.id)}/capture`,
        {
          method: "POST",
          body: {
            amount: expectedAmount,
            currency: "INR",
          },
        },
      );

      paid =
        captured.status === "captured" &&
        captured.amount === expectedAmount;

      if (paid) {
        paymentId = authorizedPayment.id;
      }
    }
  }

  if (!paid || !paymentId) {
    return order;
  }

  // Update only while the database still says payment is pending.
  const { data: updated, error: updateError } = await supabaseAdmin
    .from("orders")
    .update({
      payment_status: "paid",
      paid_at: new Date().toISOString(),
      razorpay_payment_id: paymentId,
    })
    .eq("id", order.id)
    .eq("payment_status", "pending")
    .select("*")
    .maybeSingle();

  if (updateError) throw updateError;

  return updated ?? order;
}
