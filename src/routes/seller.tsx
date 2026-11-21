import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Store, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductForm } from "@/components/kivo/ProductForm";
import { formatINR } from "@/lib/products";
import { STATUS_STEPS, useStore } from "@/lib/store";

export const Route = createFileRoute("/seller")({
  head: () => ({
    meta: [
      { title: "Seller Portal — Sell on KIVO" },
      { name: "description", content: "Local shops can upload products to KIVO in one click and track every sale." },
      { property: "og:title", content: "Seller Portal — Sell on KIVO" },
      { property: "og:description", content: "Upload your shop's products to KIVO and track sales." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellerPage,
});

function SellerPage() {
  const { seller, sellerLogin, ready } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  if (!ready) return null;

  if (!seller) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Store className="size-8 text-gold" />
        <h1 className="mt-4 text-4xl">Sell on KIVO</h1>
        <p className="mt-2 text-sm text-muted-foreground">Upload your shop's clothes and they appear on the KIVO home page instantly.</p>
        <form
          className="mt-6 space-y-3 rounded-sm border border-border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) { toast.error("Add your shop name"); return; }
            if (!/^[6-9]\d{9}$/.test(phone)) { toast.error("Add a valid 10-digit phone number"); return; }
            if (!/^[^@\s]+@gmail\.com$/i.test(email.trim())) { toast.error("Use your Gmail address"); return; }
            sellerLogin({ name: name.trim(), phone, email: email.trim().toLowerCase() });
            toast.success(`Welcome, ${name.trim()}`);
          }}
        >
          <label className="block"><span className="text-xs font-bold">Shop name</span><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Urban Loom, Kolkata" /></label>
          <label className="block"><span className="text-xs font-bold">Phone</span><Input className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" placeholder="98XXXXXXXX" /></label>
          <label className="block"><span className="text-xs font-bold">Gmail</span><Input className="mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="yourshop@gmail.com" /></label>
          <Button type="submit" variant="gold" size="xl" className="w-full">Enter seller portal</Button>
        </form>
      </div>
    );
  }
  return <Portal />;
}

function Portal() {
  const { seller, sellerLogout, products, orders, upsertProduct } = useStore();
  if (!seller) return null;
  const mine = products.filter((p) => p.seller === seller.name);
  const sales = orders.flatMap((o) => o.items.filter((i) => i.seller === seller.name).map((i) => ({ ...i, order: o })));
  const earned = sales.reduce((n, s) => n + s.price * s.qty, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between gap-3 rounded-sm bg-ink p-5 text-ink-foreground">
        <div className="min-w-0">
          <p className="eyebrow text-gold">Seller portal</p>
          <p className="mt-1 truncate font-display text-2xl">{seller.name}</p>
          <p className="truncate text-xs text-ink-muted">{seller.email} · +91 {seller.phone}</p>
        </div>
        <Button variant="ink-outline" size="sm" onClick={sellerLogout}><LogOut /> Exit</Button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-sm border border-border bg-card p-3"><p className="text-[0.65rem] font-bold tracking-widest text-muted-foreground uppercase">Products</p><p className="text-xl font-bold">{mine.length}</p></div>
        <div className="rounded-sm border border-border bg-card p-3"><p className="text-[0.65rem] font-bold tracking-widest text-muted-foreground uppercase">Sold</p><p className="text-xl font-bold">{sales.reduce((n, s) => n + s.qty, 0)}</p></div>
        <div className="rounded-sm border border-border bg-card p-3"><p className="text-[0.65rem] font-bold tracking-widest text-muted-foreground uppercase">Earned</p><p className="truncate text-xl font-bold">{formatINR(earned)}</p></div>
      </div>

      <Tabs defaultValue="upload" className="mt-6">
        <TabsList className="w-full">
          <TabsTrigger value="upload" className="flex-1"><Upload /> Upload</TabsTrigger>
          <TabsTrigger value="products" className="flex-1">My products</TabsTrigger>
          <TabsTrigger value="sales" className="flex-1">Sales</TabsTrigger>
        </TabsList>
        <TabsContent value="upload" className="mt-5">
          <div className="rounded-sm border border-border bg-card p-5">
            <ProductForm
              seller={seller.name}
              submitLabel="Upload to KIVO"
              onSave={(p) => {
                upsertProduct(p);
                toast.success("Live on the KIVO home page", { action: { label: "View", onClick: () => window.location.assign(`/product/${p.id}`) } });
              }}
            />
          </div>
        </TabsContent>
        <TabsContent value="products" className="mt-5">
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing uploaded yet.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {mine.map((p) => (
                <li key={p.id}>
                  <Link to="/product/$id" params={{ id: p.id }} className="block rounded-sm border border-border bg-card p-2 hover:border-gold">
                    <img src={p.images[0]} alt="" className="aspect-square w-full rounded-sm object-cover" />
                    <p className="mt-2 truncate text-sm font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{formatINR(p.price)} · {p.stock} in stock</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="sales" className="mt-5">
          {sales.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales yet. They'll show up here the moment someone orders.</p>
          ) : (
            <ul className="divide-y divide-border rounded-sm border border-border bg-card">
              {sales.map((s) => (
                <li key={s.order.id + s.productId + s.size} className="flex items-center gap-3 p-3">
                  <img src={s.image} alt="" className="size-12 rounded-sm object-cover" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold">{s.name} · {s.size} × {s.qty}</p>
                    <p className="text-xs text-muted-foreground">#{s.order.id} · {s.order.address.city} · {STATUS_STEPS.find((x) => x.id === s.order.status)?.label}</p>
                  </div>
                  <span className="text-sm font-bold">{formatINR(s.price * s.qty)}</span>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
