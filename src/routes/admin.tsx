import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CreditCard, Loader2, LogOut, Package, Plus, ShieldCheck, Shirt, Tag, Trash2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductForm } from "@/components/kivo/ProductForm";
import { ProductQuickEdit } from "@/components/kivo/ProductQuickEdit";
import { claimOwner } from "@/lib/product-admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/products";
import { OWNER_EMAIL, STATUS_STEPS, useStore } from "@/lib/store";
import type { OrderStatus, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Panel — KIVO" },
      { name: "description", content: "KIVO team panel for orders, products, coupons and payments." },
      { property: "og:title", content: "Admin Panel — KIVO" },
      { property: "og:description", content: "KIVO team panel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { adminEmail, adminLogin, ready } = useStore();
  const [email, setEmail] = useState("");
  if (!ready) return null;
  if (!adminEmail) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-sm bg-ink p-8 text-ink-foreground">
          <ShieldCheck className="size-8 text-gold" />
          <h1 className="mt-4 text-3xl">Team login</h1>
          <p className="mt-1 text-sm text-ink-muted">Only people you've invited can open the admin panel.</p>
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!adminLogin(email)) toast.error("This email isn't on the KIVO team");
            }}
          >
            <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@gmail.com" className="border-ink-border bg-transparent text-ink-foreground" />
            <Button type="submit" variant="gold" size="xl" className="w-full">Enter panel</Button>
          </form>
          <p className="mt-4 text-xs text-ink-muted">Preview: use <span className="font-semibold text-gold">{OWNER_EMAIL}</span></p>
        </div>
      </div>
    );
  }
  return <Panel />;
}

function Panel() {
  const { orders, adminEmail, adminLogout } = useStore();
  const pending = orders.filter((o) => o.status === "placed").length;
  const revenue = orders.reduce((n, o) => n + o.total, 0);

  // Alert the team when a new order lands (another tab or a customer in this browser).
  const lastCount = useRef(orders.length);
  useEffect(() => {
    if (orders.length > lastCount.current) {
      const o = orders[0];
      if (o) toast.success(`New order #${o.id}`, { description: `${o.address.name} · ${formatINR(o.total)} · ${o.paymentLabel}` });
    }
    lastCount.current = orders.length;
  }, [orders]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow text-gold">Admin panel</p>
          <h1 className="mt-1 text-3xl md:text-4xl">Good evening.</h1>
          <p className="text-xs text-muted-foreground">Signed in as {adminEmail}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={adminLogout}><LogOut /> Sign out</Button>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="Orders" value={String(orders.length)} />
        <Stat label="To accept" value={String(pending)} highlight={pending > 0} />
        <Stat label="Sales" value={formatINR(revenue)} />
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-sm bg-accent p-3 text-xs text-accent-foreground">
        <Bell className="mt-0.5 size-4 shrink-0" />
        <span>When the store goes live, every new Razorpay or COD order also sends an alert to your Gmail and phone.</span>
      </div>

      <Tabs defaultValue="orders" className="mt-6">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="orders"><Package /> Orders</TabsTrigger>
          <TabsTrigger value="products"><Shirt /> Products</TabsTrigger>
          <TabsTrigger value="coupons"><Tag /> Coupons</TabsTrigger>
          <TabsTrigger value="payments"><CreditCard /> Payments</TabsTrigger>
          <TabsTrigger value="team"><Users /> Team</TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-5"><OrdersTab /></TabsContent>
        <TabsContent value="products" className="mt-5"><ProductsTab /></TabsContent>
        <TabsContent value="coupons" className="mt-5"><CouponsTab /></TabsContent>
        <TabsContent value="payments" className="mt-5"><PaymentsTab /></TabsContent>
        <TabsContent value="team" className="mt-5"><TeamTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-sm border p-3", highlight ? "border-gold bg-ink text-ink-foreground" : "border-border bg-card")}>
      <p className={cn("text-[0.65rem] font-bold tracking-widest uppercase", highlight ? "text-gold" : "text-muted-foreground")}>{label}</p>
      <p className="mt-1 truncate text-lg font-bold md:text-2xl">{value}</p>
    </div>
  );
}

function OrdersTab() {
  const { orders, setOrderStatus } = useStore();
  if (!orders.length) return <p className="text-sm text-muted-foreground">No orders yet.</p>;
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.id} className="rounded-sm border border-border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold">
                #{o.id} · {formatINR(o.total)}
                <span className={cn("ml-2 rounded-sm px-1.5 py-0.5 text-[0.65rem] font-bold uppercase", o.payment === "cod" ? "bg-secondary" : "bg-gold text-gold-foreground")}>{o.paymentLabel}</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {o.address.name} · +91 {o.address.phone} · {o.address.city} {o.address.pincode}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {o.items.map((i, k) => (
                  <div key={k} className="flex items-center gap-2 rounded-sm border border-border p-1 pr-2">
                    <img src={i.image} alt={i.name} className="size-12 rounded-sm object-cover" />
                    <span className="text-xs">{i.name} ({i.size}) ×{i.qty}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select value={o.status} onValueChange={(v) => { setOrderStatus(o.id, v as OrderStatus); toast.success(`#${o.id} → ${STATUS_STEPS.find((s) => s.id === v)?.label}`); }}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_STEPS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button asChild variant="ghost" size="sm"><Link to="/order/$id" params={{ id: o.id }}>View</Link></Button>
            </div>
          </div>
          {o.status === "placed" && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="gold" onClick={() => setOrderStatus(o.id, "accepted")}>Accept</Button>
            </div>
          )}
          {o.status === "accepted" && <Button size="sm" className="mt-3" onClick={() => setOrderStatus(o.id, "packed")}>Mark packed</Button>}
          {o.status === "packed" && <Button size="sm" className="mt-3" onClick={() => setOrderStatus(o.id, "out_for_delivery")}>Out for delivery</Button>}
        </li>
      ))}
    </ul>
  );
}

function ProductsTab() {
  const { products, upsertProduct } = useStore();
  const [adding, setAdding] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const claim = async () => {
    setClaiming(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { toast.error("First log in with your Gmail on the Login page."); return; }
      const res = await claimOwner();
      if (res.isAdmin) toast.success("Your Gmail can now edit live products");
      else toast.error("Another Gmail already owns this store");
    } catch { toast.error("Couldn't check owner access. Try again."); } finally { setClaiming(false); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant={adding ? "outline" : "gold"} onClick={() => setAdding(!adding)}><Plus /> {adding ? "Close" : "Add product"}</Button>
        <Button variant="outline" disabled={claiming} onClick={() => void claim()}>{claiming && <Loader2 className="animate-spin" />} Owner access</Button>
      </div>
      {adding && (
        <div className="rounded-sm border border-border bg-card p-4">
          <ProductForm seller="KIVO" onSave={async (p) => { await upsertProduct(p); setAdding(false); toast.success("Product is live on the store"); }} />
        </div>
      )}
      <ul className="divide-y divide-border rounded-sm border border-border bg-card">
        {products.map((p) => <li key={p.id}><ProductQuickEdit product={p} /></li>)}
      </ul>
    </div>
  );
}

function NumField({ label, value, onSave }: { label: string; value: number; onSave: (v: number) => void }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <label className="w-20">
      <span className="text-[0.6rem] font-bold tracking-widest text-muted-foreground uppercase">{label}</span>
      <Input
        className="h-8"
        inputMode="numeric"
        value={v}
        onChange={(e) => setV(e.target.value.replace(/\D/g, ""))}
        onBlur={() => { const n = Number(v); if (n !== value) { onSave(n); toast.success(`${label} updated`); } }}
      />
    </label>
  );
}

function CouponsTab() {
  const { coupons, upsertCoupon } = useStore();
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "flat">("percent");
  const [value, setValue] = useState("");
  const [min, setMin] = useState("");
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        className="space-y-3 rounded-sm border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          const v = Number(value);
          if (!/^[A-Z0-9]{3,15}$/.test(c)) { toast.error("Code: 3–15 letters or numbers"); return; }
          if (!(v > 0) || (type === "percent" && v > 90)) { toast.error(type === "percent" ? "Percent must be 1–90" : "Add an amount"); return; }
          upsertCoupon({ code: c, type, value: v, minOrder: Number(min) || 0, active: true });
          toast.success(`${c} is live`);
          setCode(""); setValue(""); setMin("");
        }}
      >
        <p className="font-bold">New coupon</p>
        <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE e.g. DIWALI15" />
        <div className="flex gap-2">
          {(["percent", "flat"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setType(t)} className={cn("flex-1 rounded-sm border py-2 text-xs font-bold", type === t ? "border-ink bg-ink text-ink-foreground" : "border-border")}>
              {t === "percent" ? "% off" : "₹ off"}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder={type === "percent" ? "Percent" : "Amount ₹"} />
          <Input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Min order ₹" />
        </div>
        <Button type="submit" variant="gold" className="w-full">Create coupon</Button>
      </form>
      <ul className="space-y-2">
        {coupons.map((c) => (
          <li key={c.code} className="flex items-center justify-between rounded-sm border border-border bg-card p-3">
            <div>
              <p className="font-mono text-sm font-bold">{c.code}</p>
              <p className="text-xs text-muted-foreground">
                {c.type === "percent" ? `${c.value}% off` : `${formatINR(c.value)} off`}{c.minOrder ? ` · min ${formatINR(c.minOrder)}` : ""}
              </p>
            </div>
            <Switch checked={c.active} onCheckedChange={(on) => upsertCoupon({ ...c, active: on })} aria-label={`Turn ${c.code} on or off`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PaymentsTab() {
  const { paymentMethods, upsertPaymentMethod, removePaymentMethod } = useStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<PaymentMethod["kind"]>("online");
  const onCount = paymentMethods.filter((m) => m.enabled).length;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Switch on the payment options customers should see at checkout. {onCount} on right now.</p>
        {paymentMethods.map((m) => (
          <div key={m.id} className={cn("flex items-center gap-3 rounded-sm border bg-card p-4", m.enabled ? "border-gold" : "border-border")}>
            {m.kind === "online" ? <CreditCard className="size-5 shrink-0 text-gold" /> : <Wallet className="size-5 shrink-0 text-gold" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{m.name}</p>
              <p className="truncate text-xs text-muted-foreground">{m.description}</p>
            </div>
            {!m.builtIn && (
              <button onClick={() => removePaymentMethod(m.id)} className="text-muted-foreground hover:text-destructive" aria-label={`Remove ${m.name}`}>
                <Trash2 className="size-4" />
              </button>
            )}
            <Switch
              checked={m.enabled}
              onCheckedChange={(on) => {
                upsertPaymentMethod({ ...m, enabled: on });
                toast.success(`${m.name} ${on ? "is now on at checkout" : "is hidden from checkout"}`);
              }}
              aria-label={`Turn ${m.name} on or off`}
            />
          </div>
        ))}
        <p className="pt-2 text-xs text-muted-foreground">
          Preview: options show at checkout right away. Real money starts flowing once each provider is linked to your account when the store goes live.
        </p>
      </div>

      <form
        className="h-fit space-y-3 rounded-sm border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (n.length < 2) { toast.error("Add the payment app's name"); return; }
          const id = n.toLowerCase().replace(/[^a-z0-9]+/g, "-");
          if (paymentMethods.some((m) => m.id === id)) { toast.error(`${n} is already in the list`); return; }
          upsertPaymentMethod({ id, name: n, description: description.trim() || (kind === "cod" ? "Pay on delivery" : "Pay online"), kind, enabled: true, builtIn: false });
          toast.success(`${n} added and switched on`);
          setName(""); setDescription("");
        }}
      >
        <p className="font-bold">Add another payment app</p>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Paytm, Stripe, PayU" />
        <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What customers see (optional)" />
        <div className="flex gap-2">
          {(["online", "cod"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} className={cn("flex-1 rounded-sm border py-2 text-xs font-bold", kind === k ? "border-ink bg-ink text-ink-foreground" : "border-border")}>
              {k === "online" ? "Pay online" : "Pay on delivery"}
            </button>
          ))}
        </div>
        <Button type="submit" variant="gold" className="w-full"><Plus /> Add payment option</Button>
      </form>
    </div>
  );
}

function TeamTab() {
  const { team, inviteTeam, removeTeam } = useStore();
  const [email, setEmail] = useState("");
  return (
    <div className="max-w-lg space-y-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = email.trim().toLowerCase();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { toast.error("Enter a valid email"); return; }
          inviteTeam(v);
          toast.success(`${v} can now open the admin panel`);
          setEmail("");
        }}
      >
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@gmail.com" />
        <Button type="submit">Invite</Button>
      </form>
      <ul className="divide-y divide-border rounded-sm border border-border bg-card">
        {team.map((t) => (
          <li key={t} className="flex items-center justify-between p-3 text-sm">
            <span>{t} {t === OWNER_EMAIL && <span className="ml-1 text-xs font-bold text-gold">Owner</span>}</span>
            {t !== OWNER_EMAIL && (
              <button onClick={() => removeTeam(t)} className="text-muted-foreground hover:text-destructive" aria-label={`Remove ${t}`}><Trash2 className="size-4" /></button>
            )}
          </li>
        ))}
      </ul>
      <AlertEmails />
    </div>
  );
}

function AlertEmails() {
  const { team, alertEmails, addAlertEmail, removeAlertEmail } = useStore();
  const [email, setEmail] = useState("");
  const add = (v: string) => {
    const e = v.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { toast.error("Enter a valid email"); return; }
    addAlertEmail(e); toast.success(`${e} will get new order emails`); setEmail("");
  };
  const suggestions = team.filter((t) => !alertEmails.includes(t));
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <div>
        <h3 className="text-lg font-semibold">New order email alerts</h3>
        <p className="text-xs text-muted-foreground">These addresses get an email for every new order.</p>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(email); }}>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alerts@gmail.com" aria-label="Alert email" />
        <Button type="submit">Add</Button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((t) => <Button key={t} size="sm" variant="outline" onClick={() => add(t)}>+ {t}</Button>)}
        </div>
      )}
      {alertEmails.length === 0 ? <p className="text-sm text-muted-foreground">No one gets order emails right now.</p> : (
        <ul className="divide-y divide-border rounded-sm border border-border bg-card">
          {alertEmails.map((t) => (
            <li key={t} className="flex items-center justify-between p-3 text-sm">
              <span className="min-w-0 truncate">{t}</span>
              <button onClick={() => removeAlertEmail(t)} className="text-muted-foreground hover:text-destructive" aria-label={`Stop alerts to ${t}`}><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
