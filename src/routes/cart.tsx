import { supabase } from "@/integrations/supabase/client";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CreditCard, Lock, Minus, Plus, Tag, Trash2, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AddressFields, useAddressDraft, validateAddress } from "@/components/kivo/AddressForm";
import { formatINR } from "@/lib/products";
import { checkCoupon, FREE_DELIVERY_ABOVE, orderTotals } from "@/lib/pricing";
import { useStore } from "@/lib/store";
import type { Coupon } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { confirmRazorpayPayment, startRazorpayPayment } from "@/lib/payments.functions";

declare global {
  interface Window { Razorpay?: any }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Cart & Checkout — KIVO" },
      { name: "description", content: "Review your KIVO bag, apply a coupon and pay by UPI, card or cash on delivery." },
      { property: "og:title", content: "Cart & Checkout — KIVO" },
      { property: "og:description", content: "Review your bag and check out securely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { cart, products, coupons, paymentMethods, updateQty, placeOrder, saveAddress, user, ready } = useStore();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [address, setAddress] = useAddressDraft();
  const enabledMethods = paymentMethods.filter((m) => m.enabled);
  const [methodId, setMethodId] = useState<string>("");
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const startPay = useServerFn(startRazorpayPayment);
  const confirmPay = useServerFn(confirmRazorpayPayment);

  useEffect(() => {
    if (!enabledMethods.some((m) => m.id === methodId)) setMethodId(enabledMethods[0]?.id ?? "");
  }, [enabledMethods, methodId]);

  const lines = useMemo(
    () =>
      cart.flatMap((item) => {
        const product = products.find((p) => p.id === item.productId);
        return product ? [{ ...item, product }] : [];
      }),
    [cart, products],
  );
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
  const totals = orderTotals(subtotal, coupon);
  const method = enabledMethods.find((m) => m.id === methodId);

  // Drop a coupon the bag no longer qualifies for.
  useEffect(() => {
    if (coupon && subtotal < coupon.minOrder) setCoupon(null);
  }, [coupon, subtotal]);

  if (!ready) return null;

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl">Your bag is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">Pick something you'll wear on repeat.</p>
        <Button asChild variant="gold" size="xl" className="mt-6"><Link to="/shop">Shop Now</Link></Button>
      </div>
    );
  }

  const submit = () => {
    const err = validateAddress(address);
    if (err) { toast.error(err); return; }
    if (!method) { toast.error("No payment option is available right now"); return; }
    saveAddress(address);
    if (method.id === "razorpay") {
      void payWithRazorpay();
      return;
    }
    if (method.kind === "online") {
      setGatewayOpen(true);
      return;
    }
    const order = placeOrder({
      items: lines.map((l) => ({
        productId: l.productId,
        name: l.product.name,
        image: l.product.images[0] ?? "",
        size: l.size,
        qty: l.qty,
        price: l.product.price,
        seller: l.product.seller,
      })),
      ...totals,
      ...(coupon ? { couponCode: coupon.code } : {}),
      payment: method.id,
      paymentLabel: method.name,
      address,
    });
    toast.success("Order placed!", { description: `Order #${order.id}` });
    navigate({ to: "/order/$id", params: { id: order.id } });
  };

  async function payWithRazorpay() {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) {
      toast.error("Please log in with your Gmail to pay online");
      navigate({ to: "/login", search: { redirect: "/cart" } });
      return;
    }
    setPaying(true);
    try {
      const ok = await loadRazorpay();
      if (!ok || !window.Razorpay) throw new Error("Couldn't open Razorpay. Check your internet and try again.");
      const p = await startPay({
        data: {
          items: lines.map((l) => ({ productId: l.productId, size: l.size, qty: l.qty })),
          ...(coupon ? { couponCode: coupon.code } : {}),
          address: { ...address, phone: address.phone.replace(/\D/g, "") },
        },
      });
      let done = false;
      const finish = async () => {
        if (done) return;
        const r = await confirmPay({ data: { orderId: p.orderId } });
        if (!r.paid) { setPaying(false); return; }
        done = true;
        const order = placeOrder({
          items: p.items.map((i) => ({
            ...i,
            image: products.find((x) => x.id === i.productId)?.images[0] ?? "",
          })),
          ...p.totals,
          ...(p.couponCode ? { couponCode: p.couponCode } : {}),
          payment: "razorpay",
          paymentLabel: `Razorpay · paid (${p.code})`,
          address,
        });
        toast.success("Payment received!", { description: `Order #${p.code}` });
        navigate({ to: "/order/$id", params: { id: order.id } });
      };
      const rzp = new window.Razorpay({
        key: p.keyId,
        order_id: p.rzpOrderId,
        amount: p.amount,
        currency: p.currency,
        name: "KIVO",
        prefill: { name: address.name, contact: address.phone },
        theme: { color: "#C9A24B" },
        handler: () => { void finish(); },
        modal: { ondismiss: () => { void finish(); } },
      });
      rzp.on("payment.failed", (res: any) => toast.error(res?.error?.description ?? "Payment failed"));
      rzp.open();
    } catch (e) {
      setPaying(false);
      toast.error(e instanceof Error ? e.message : "Payment could not start");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl">Checkout</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {/* Items */}
          <section>
            <p className="eyebrow text-gold">Your bag</p>
            <ul className="mt-3 divide-y divide-border rounded-sm border border-border bg-card">
              {lines.map((l) => (
                <li key={l.productId + l.size} className="flex gap-3 p-3">
                  <Link to="/product/$id" params={{ id: l.productId }}>
                    <img src={l.product.images[0]} alt="" className="h-24 w-20 rounded-sm object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate text-sm font-semibold">{l.product.name}</p>
                    <p className="text-xs text-muted-foreground">Size {l.size}</p>
                    <p className="mt-1 text-sm font-bold">{formatINR(l.product.price * l.qty)}</p>
                    <div className="mt-auto flex items-center gap-2">
                      <div className="flex items-center rounded-full border border-border">
                        <button className="grid size-8 place-items-center" onClick={() => updateQty(l.productId, l.size, l.qty - 1)} aria-label="Less"><Minus className="size-3.5" /></button>
                        <span className="w-6 text-center text-sm font-semibold">{l.qty}</span>
                        <button className="grid size-8 place-items-center" onClick={() => updateQty(l.productId, l.size, l.qty + 1)} aria-label="More"><Plus className="size-3.5" /></button>
                      </div>
                      <button className="ml-auto text-muted-foreground hover:text-destructive" onClick={() => updateQty(l.productId, l.size, 0)} aria-label="Remove"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Address */}
          <section>
            <div className="flex items-baseline justify-between">
              <p className="eyebrow text-gold">Delivery address</p>
              {!user && <Link to="/login" search={{ redirect: "/cart" }} className="text-xs font-semibold underline underline-offset-4">Log in (optional)</Link>}
            </div>
            {!user && <p className="mt-1 text-xs text-muted-foreground">Checking out as guest — no account needed.</p>}
            <div className="mt-3 rounded-sm border border-border bg-card p-4">
              <AddressFields value={address} onChange={setAddress} />
            </div>
          </section>

          {/* Payment */}
          <section>
            <p className="eyebrow text-gold">Payment</p>
            {enabledMethods.length === 0 ? (
              <p className="mt-3 rounded-sm border border-dashed border-border p-4 text-sm text-muted-foreground">Payments are paused right now. Please try again soon.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {enabledMethods.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMethodId(m.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-sm border bg-card p-4 text-left transition-colors",
                      methodId === m.id ? "border-gold ring-2 ring-gold/25" : "border-border hover:border-gold/60",
                    )}
                  >
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", methodId === m.id ? "border-gold" : "border-border")}>
                      {methodId === m.id && <span className="size-2.5 rounded-full bg-gold" />}
                    </span>
                    {m.kind === "online" ? <CreditCard className="size-5 text-gold" /> : <Wallet className="size-5 text-gold" />}
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{m.name}</span>
                      <span className="block text-xs text-muted-foreground">{m.description}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit space-y-4 lg:sticky lg:top-36">
          <div className="rounded-sm border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-bold"><Tag className="size-4 text-gold" /> Coupon</p>
            {coupon ? (
              <div className="mt-3 flex items-center justify-between rounded-sm bg-accent px-3 py-2 text-sm">
                <span><span className="font-bold">{coupon.code}</span> applied</span>
                <button onClick={() => setCoupon(null)} aria-label="Remove coupon"><X className="size-4" /></button>
              </div>
            ) : (
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const r = checkCoupon(code, coupons, subtotal);
                  if (!r.ok) { toast.error(r.error); return; }
                  setCoupon(r.coupon);
                  setCode("");
                  toast.success(`${r.coupon.code} applied`);
                }}
              >
                <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Try KIVO10" />
                <Button type="submit" variant="outline">Apply</Button>
              </form>
            )}
          </div>

          <div className="rounded-sm bg-ink p-5 text-ink-foreground">
            <p className="font-display text-xl">Order summary</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label={`Items (${lines.reduce((n, l) => n + l.qty, 0)})`} value={formatINR(totals.subtotal)} />
              {totals.discount > 0 && <Row label="Coupon discount" value={`− ${formatINR(totals.discount)}`} gold />}
              <Row label="Delivery" value={totals.delivery === 0 ? "Free" : formatINR(totals.delivery)} />
              {totals.delivery > 0 && <p className="text-xs text-ink-muted">Add {formatINR(FREE_DELIVERY_ABOVE - subtotal)} more for free delivery</p>}
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t border-ink-border pt-4">
              <span className="text-sm">Total</span>
              <span className="text-2xl font-bold">{formatINR(totals.total)}</span>
            </div>
            <Button variant="gold" size="xl" className="mt-5 w-full" onClick={submit} disabled={!method || paying}>
              <Lock /> {paying ? "Opening payment…" : method?.kind === "cod" ? "Place Order" : "Pay Now"}
            </Button>
            <p className="mt-3 text-center text-[0.7rem] text-ink-muted">Secure checkout · {enabledMethods.map((m) => m.name).join(" · ")}</p>
          </div>
        </aside>
      </div>

      <Dialog open={gatewayOpen} onOpenChange={setGatewayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{method?.name} checkout</DialogTitle>
            <DialogDescription>
              When the store goes live, this button opens the {method?.name} payment window for {formatINR(totals.total)}. In this preview no money is taken and no order is created.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setGatewayOpen(false)}>Close</Button>
            {enabledMethods.some((m) => m.kind === "cod") && (
              <Button
                variant="gold"
                onClick={() => {
                  setMethodId(enabledMethods.find((m) => m.kind === "cod")!.id);
                  setGatewayOpen(false);
                  toast("Switched to Cash on Delivery — tap Place Order");
                }}
              >
                Use Cash on Delivery
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className={cn("flex justify-between", gold && "text-gold")}>
      <dt className={gold ? "" : "text-ink-muted"}>{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
