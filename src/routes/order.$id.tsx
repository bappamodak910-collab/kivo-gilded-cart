
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusTimeline, TrackingMap } from "@/components/kivo/OrderTracker";
import { formatINR } from "@/lib/products";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/order/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Order #${params.id} — KIVO` },
      { name: "description", content: "Track your KIVO order and refund status." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { id } = Route.useParams();
  const { orders, ready } = useStore();
  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        {ready ? (
          <>
            <h1 className="text-3xl">Order not found</h1>
            <Button asChild className="mt-6">
              <Link to="/profile">My orders</Link>
            </Button>
          </>
        ) : (
          <Loader2 className="mx-auto animate-spin text-gold" />
        )}
      </div>
    );
  }

  const refundOrder = order as typeof order & {
    cancellationReason?: string | null;
    cancellation_reason?: string | null;
    cancelledAt?: string | null;
    cancelled_at?: string | null;
    refundStatus?: string;
    refund_status?: string;
    refundAmount?: number | null;
    refund_amount?: number | null;
    refundUpdatedAt?: string | null;
    refund_updated_at?: string | null;
  };

  const reason =
    refundOrder.cancellationReason ??
    refundOrder.cancellation_reason;

  const cancelledAt =
    refundOrder.cancelledAt ??
    refundOrder.cancelled_at;

  const refundStatus =
    refundOrder.refundStatus ??
    refundOrder.refund_status ??
    "not_applicable";

  const refundAmount =
    refundOrder.refundAmount ??
    refundOrder.refund_amount;

  const refundUpdatedAt =
    refundOrder.refundUpdatedAt ??
    refundOrder.refund_updated_at;

  const refundLabels: Record<string, string> = {
    not_applicable: "Not Applicable",
    pending: "Refund Pending",
    processing: "Refund Processing",
    refunded: "Refund Completed",
    failed: "Refund Failed",
  };

  const refundDescriptions: Record<string, string> = {
    not_applicable: "No refund has been initiated.",
    pending: "Your refund request is waiting for processing.",
    processing: "Your refund is being processed by the payment provider.",
    refunded: "Your refund has been successfully completed.",
    failed: "Your refund could not be completed. Please contact support.",
  };

  const isCancelled = Boolean(reason || cancelledAt);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-1 size-7 shrink-0 text-gold" />
        <div>
          <p className="eyebrow text-gold">Order #{order.id}</p>
          <h1 className="mt-1 text-3xl md:text-4xl">
            {isCancelled
              ? "Order Cancelled"
              : `Thank you, ${order.address.name.split(" ")[0]}.`}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.paymentLabel} · {formatINR(order.total)} · placed{" "}
            {new Date(order.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
      </div>

      {isCancelled && (
        <section className="mt-6 rounded-sm border border-border bg-card p-5">
          <h2 className="text-lg font-bold">Cancellation Details</h2>

          <div className="mt-4 space-y-3 text-sm">
            <div>
              <p className="text-muted-foreground">Cancellation Reason</p>
              <p className="mt-1 font-medium">
                {reason || "Reason not available"}
              </p>
            </div>

            <div>
              <p className="text-muted-foreground">Cancellation Date</p>
              <p className="mt-1 font-medium">
                {cancelledAt
                  ? new Date(cancelledAt).toLocaleString("en-IN")
                  : "Not available"}
              </p>
            </div>
          </div>
        </section>
      )}

      {isCancelled && (
        <section className="mt-6 rounded-sm border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <RefreshCw className="size-5 text-gold" />
            <h2 className="text-lg font-bold">Refund Tracking</h2>
          </div>

          <div className="mt-4">
            <p className="text-sm text-muted-foreground">
              Refund Status
            </p>
            <p className="mt-1 text-lg font-bold">
              {refundLabels[refundStatus] ?? refundStatus}
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              {refundDescriptions[refundStatus] ??
                "Please contact support for an update."}
            </p>
          </div>

          <div className="mt-4 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">
              Refund Amount
            </p>
            <p className="mt-1 text-2xl font-bold">
              {refundAmount != null
                ? formatINR(refundAmount)
                : "Awaiting confirmation"}
            </p>
          </div>

          {["pending", "processing"].includes(refundStatus) && (
            <p className="mt-4 rounded-sm bg-muted p-3 text-sm">
              Your payment is being handled for refund.
              Please wait for the payment provider's confirmation.
            </p>
          )}

          {refundUpdatedAt && (
            <p className="mt-4 text-xs text-muted-foreground">
              Last refund update:{" "}
              {new Date(refundUpdatedAt).toLocaleString("en-IN")}
            </p>
          )}
        </section>
      )}

      {!isCancelled && (
        <section className="mt-8 rounded-sm border border-border bg-card p-4">
          <p className="mb-4 text-sm font-bold">Live status</p>
          <StatusTimeline order={order} />
          <div className="mt-5">
            <TrackingMap order={order} />
          </div>
        </section>
      )}

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-sm border border-border bg-card p-4">
          <p className="text-sm font-bold">Items</p>
          <ul className="mt-3 space-y-3">
            {order.items.map((item) => (
              <li
                key={item.productId + item.size}
                className="flex items-center gap-3"
              >
                <img
                  src={item.image}
                  alt=""
                  className="size-12 rounded-sm object-cover"
                />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Size {item.size} × {item.qty}
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {formatINR(item.price * item.qty)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-sm border border-border bg-card p-4 text-sm">
          <p className="font-bold">Delivering to</p>
          <p className="mt-3">
            {order.address.name} · +91 {order.address.phone}
          </p>
          <p className="text-muted-foreground">
            {order.address.line}, {order.address.city}{" "}
            {order.address.pincode}
          </p>

          <dl className="mt-4 space-y-1 border-t border-border pt-3">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatINR(order.subtotal)}</dd>
            </div>

            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">
                  Coupon {order.couponCode}
                </dt>
                <dd>− {formatINR(order.discount)}</dd>
              </div>
            )}

            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd>
                {order.delivery ? formatINR(order.delivery) : "Free"}
              </dd>
            </div>

            <div className="flex justify-between font-bold">
              <dt>Total</dt>
              <dd>{formatINR(order.total)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <Button asChild variant="outline" className="mt-8">
        <Link to="/shop">Continue shopping</Link>
      </Button>
    </div>
  );
}

