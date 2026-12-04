import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Pencil, Store, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import type { Product } from "@/lib/types";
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
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const apply = (u: { email?: string; user_metadata?: Record<string, unknown> } | undefined) => {
      if (!u?.email) return;
      setGoogleEmail(u.email.toLowerCase());
      setEmail(u.email.toLowerCase());
    };
    void supabase.auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => apply(session?.user));
    return () => sub.subscription.unsubscribe();
  }, []);

  const google = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/seller` });
    if (result.error) { toast.error("Google sign-in didn't work. Please try again."); setBusy(false); return; }
    if (result.redirected) return;
    setBusy(false);
  };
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
            if (!googleEmail && !/^[^@\s]+@gmail\.com$/i.test(email.trim())) { toast.error("Use your Gmail address"); return; }
            sellerLogin({ name: name.trim(), phone, email: email.trim().toLowerCase() });
            toast.success(`Welcome, ${name.trim()}`);
          }}
        >
          <label className="block"><span className="text-xs font-bold">Shop name</span><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Urban Loom, Kolkata" /></label>
          <label className="block"><span className="text-xs font-bold">Phone</span><Input className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" placeholder="98XXXXXXXX" /></label>
          <label className="block"><span className="text-xs font-bold">Gmail</span><Input className="mt-1" type="email" value={email} readOnly={!!googleEmail} onChange={(e) => setEmail(e.target.value)} placeholder="yourshop@gmail.com" /></label>
          {googleEmail && <p className="text-xs text-muted-foreground">Signed in with Google. Add your shop name and phone to continue.</p>}
          <Button type="submit" variant="gold" size="xl" className="w-full">Enter seller portal</Button>
        </form>
        {!googleEmail && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
            <button type="button" onClick={() => void google()} disabled={busy} className="flex h-11 w-full items-center justify-center gap-2.5 rounded-sm border border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F] disabled:opacity-60">
              <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.730-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.910l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.420C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </button>
          </>
        )}
      </div>
    );
  }
  return <Portal />;
}

function Portal() {
  const { seller, sellerLogout, products, orders, upsertProduct } = useStore();
  const [editing, setEditing] = useState<Product | null>(null);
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
        <Button variant="ink-outline" size="sm" onClick={() => { sellerLogout(); void supabase.auth.signOut(); }}><LogOut /> Exit</Button>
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
                <li key={p.id} className="space-y-2">
                  <Link to="/product/$id" params={{ id: p.id }} className="block rounded-sm border border-border bg-card p-2 hover:border-gold">
                    <img src={p.images[0]} alt="" className="aspect-square w-full rounded-sm object-cover" />
                    <p className="mt-2 truncate text-sm font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{formatINR(p.price)} · {p.stock} in stock</p>
                  </Link>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => setEditing(p)}><Pencil /> Edit</Button>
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
      <EditProductDialog
        product={editing}
        onClose={() => setEditing(null)}
        onSave={(p) => {
          // Sellers may only change products from their own shop.
          if (p.seller !== seller.name) { toast.error("You can only edit your own products"); return; }
          upsertProduct(p);
          setEditing(null);
          toast.success("Product updated");
        }}
      />
    </div>
  );
}

function EditProductDialog({ product, onClose, onSave }: { product: Product | null; onClose: () => void; onSave: (p: Product) => void }) {
  const [form, setForm] = useState({ name: "", description: "", price: "", mrp: "", stock: "" });
  useEffect(() => {
    if (product) setForm({ name: product.name, description: product.description, price: String(product.price), mrp: String(product.mrp), stock: String(product.stock) });
  }, [product]);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Dialog open={!!product} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit product</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!product) return;
            const price = Number(form.price), mrp = Number(form.mrp), stock = Number(form.stock);
            if (form.name.trim().length < 2) { toast.error("Add a product name"); return; }
            if (!(price > 0)) { toast.error("Add a valid price"); return; }
            if (!(mrp >= price)) { toast.error("MRP must be at least the price"); return; }
            if (!Number.isInteger(stock) || stock < 0) { toast.error("Stock must be 0 or more"); return; }
            onSave({ ...product, name: form.name.trim(), description: form.description.trim(), price, mrp, stock });
          }}
        >
          <label className="block"><span className="text-xs font-bold">Name</span><Input className="mt-1" value={form.name} onChange={set("name")} /></label>
          <label className="block"><span className="text-xs font-bold">Description</span><Textarea className="mt-1" value={form.description} onChange={set("description")} /></label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block"><span className="text-xs font-bold">Price (₹)</span><Input className="mt-1" inputMode="numeric" value={form.price} onChange={set("price")} /></label>
            <label className="block"><span className="text-xs font-bold">MRP (₹)</span><Input className="mt-1" inputMode="numeric" value={form.mrp} onChange={set("mrp")} /></label>
            <label className="block"><span className="text-xs font-bold">Stock</span><Input className="mt-1" inputMode="numeric" value={form.stock} onChange={set("stock")} /></label>
          </div>
          <Button type="submit" variant="gold" className="w-full">Save changes</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
