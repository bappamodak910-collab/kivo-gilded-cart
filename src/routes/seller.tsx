import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Store, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductForm } from "@/components/kivo/ProductForm";
import { ProductQuickEdit } from "@/components/kivo/ProductQuickEdit";
import { registerSeller } from "@/lib/product-admin.functions";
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
  const { seller, ready } = useStore();
  if (!ready) return null;
  return seller ? <Portal /> : <SellerSignup />;
}

type Step = "details" | "email" | "phone";

function SellerSignup() {
  const { sellerLogin } = useStore();
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const fail = (m: string) => { setErr(m); setCode(""); setBusy(false); };

  const sendEmail = async () => {
    const e = email.trim().toLowerCase();
    if (name.trim().length < 2) return fail("Add your shop name");
    if (!/^[6-9]\d{9}$/.test(phone)) return fail("Add a valid 10-digit mobile number");
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(e)) return fail("Use your Gmail address");
    setBusy(true); setErr("");
    const { error } = await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true, data: { name: name.trim() } } });
    if (error) return fail(error.status === 429 ? "Too many codes requested. Please wait a minute." : "We couldn't send the Gmail code. Try again.");
    setEmail(e); setCode(""); setBusy(false); setStep("email");
    toast.success(`Code sent to ${e}`);
  };

  const verifyEmail = async (c: string) => {
    if (c.length !== 6 || busy) return;
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: c, type: "email" });
    if (error) return fail(/expired/i.test(error.message) ? "This code has expired. Send a new code." : "That Gmail code is wrong. Try again.");
    try { await registerSeller(); } catch { return fail("We couldn't open your seller account. Try again."); }
    await sendPhone();
  };

  const sendPhone = async () => {
    setBusy(true); setErr("");
    const { error } = await supabase.auth.updateUser({ phone: "+91" + phone });
    setStep("phone"); setCode("");
    if (error) return fail("We couldn't send the SMS code to your mobile right now. Please try again later.");
    setBusy(false);
    toast.success(`SMS code sent to +91 ${phone}`);
  };

  const verifyPhone = async (c: string) => {
    if (c.length !== 6 || busy) return;
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: "+91" + phone, token: c, type: "phone_change" });
    if (error) return fail(/expired/i.test(error.message) ? "This code has expired. Send a new code." : "That SMS code is wrong. Try again.");
    sellerLogin({ name: name.trim(), phone, email });
    toast.success(`Welcome, ${name.trim()}`);
  };

  const otpBox = (onDone: (c: string) => void, resend: () => void, label: string) => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <InputOTP maxLength={6} value={code} onChange={(v) => { setCode(v); if (v.length === 6) onDone(v); }} autoFocus>
        <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="size-11 text-base" />)}</InputOTPGroup>
      </InputOTP>
      <Button variant="gold" size="xl" className="w-full" disabled={code.length !== 6 || busy} onClick={() => onDone(code)}>{busy ? "Checking…" : "Verify"}</Button>
      <button type="button" disabled={busy} onClick={resend} className="w-full text-center text-xs font-semibold text-muted-foreground disabled:opacity-60">Send a new code</button>
    </div>
  );

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Store className="size-8 text-gold" />
      <h1 className="mt-4 text-4xl">Sell on KIVO</h1>
      <p className="mt-2 text-sm text-muted-foreground">Verify your Gmail and mobile number to open your seller portal.</p>
      <ol className="mt-4 flex gap-2 text-[0.65rem] font-bold tracking-widest uppercase">
        {(["details", "email", "phone"] as Step[]).map((s, i) => (
          <li key={s} className={`flex-1 border-t-2 pt-1 ${s === step ? "border-gold text-foreground" : "border-border text-muted-foreground"}`}>{i + 1}. {s === "details" ? "Shop" : s === "email" ? "Gmail" : "Mobile"}</li>
        ))}
      </ol>
      <div className="mt-4 space-y-3 rounded-sm border border-border bg-card p-5">
        {step === "details" && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void sendEmail(); }}>
            <label className="block"><span className="text-xs font-bold">Shop name</span><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Urban Loom, Kolkata" /></label>
            <label className="block"><span className="text-xs font-bold">Mobile number</span><Input className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" placeholder="98XXXXXXXX" /></label>
            <label className="block"><span className="text-xs font-bold">Gmail</span><Input className="mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="yourshop@gmail.com" /></label>
            <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>{busy ? "Sending…" : "Send Gmail code"}</Button>
          </form>
        )}
        {step === "email" && otpBox(verifyEmail, () => void sendEmail(), `Enter the 6-digit code sent to ${email}`)}
        {step === "phone" && otpBox(verifyPhone, () => void sendPhone(), `Enter the 6-digit SMS code sent to +91 ${phone}`)}
        {err && <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{err}</p>}
        {step !== "details" && <button type="button" onClick={() => { setStep("details"); setErr(""); setCode(""); }} className="text-xs font-semibold text-muted-foreground">← Change details</button>}
      </div>
    </div>
  );
}

function Portal() {
  const { seller, sellerLogout: exitLocal, products, orders, upsertProduct } = useStore();
  const sellerLogout = () => { exitLocal(); void supabase.auth.signOut(); };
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
              onSave={async (p) => {
                await upsertProduct(p);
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
