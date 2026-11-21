import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusTimeline, TrackingMap } from "@/components/kivo/OrderTracker";
import { formatINR } from "@/lib/products";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/order/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Order #${params.id} — KIVO` },
      { name: "description", content: "Track your KIVO order live." },
      { property: "og:title", content: `Order #${params.id} — KIVO` },
      { property: "og:description", content: "Track your KIVO order live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
            <Button asChild className="mt-6"><Link to="/profile">My orders</Link></Button>
          </>
        ) : (
          <Loader2 className="mx-auto animate-spin text-gold" />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-1 size-7 shrink-0 text-gold" />
        <div>
          <p className="eyebrow text-gold">Order #{order.id}</p>
          <h1 className="mt-1 text-3xl md:text-4xl">Thank you, {order.address.name.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.paymentLabel} · {formatINR(order.total)} · placed {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </div>
      </div>

      <section className="mt-8 rounded-sm border border-border bg-card p-4">
        <p className="mb-4 text-sm font-bold">Live status</p>
        <StatusTimeline order={order} />
        <div className="mt-5"><TrackingMap order={order} /></div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-sm border border-border bg-card p-4">
          <p className="text-sm font-bold">Items</p>
          <ul className="mt-3 space-y-3">
            {order.items.map((i) => (
              <li key={i.productId + i.size} className="flex items-center gap-3">
                <img src={i.image} alt="" className="size-12 rounded-sm object-cover" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{i.name}</p>
                  <p className="text-xs text-muted-foreground">Size {i.size} × {i.qty}</p>
                </div>
                <span className="text-sm font-semibold">{formatINR(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-sm border border-border bg-card p-4 text-sm">
          <p className="font-bold">Delivering to</p>
          <p className="mt-3">{order.address.name} · +91 {order.address.phone}</p>
          <p className="text-muted-foreground">{order.address.line}, {order.address.city} {order.address.pincode}</p>
          <dl className="mt-4 space-y-1 border-t border-border pt-3">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Coupon {order.couponCode}</dt><dd>− {formatINR(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>{order.delivery ? formatINR(order.delivery) : "Free"}</dd></div>
            <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatINR(order.total)}</dd></div>
          </dl>
        </div>
      </section>
      <Button asChild variant="outline" className="mt-8"><Link to="/shop">Continue shopping</Link></Button>
    </div>
  );
}
