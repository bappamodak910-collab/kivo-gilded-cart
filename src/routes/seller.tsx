import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, LogOut, Pencil, Store, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductForm } from "@/components/kivo/ProductForm";
import { useServerFn } from "@tanstack/react-start";
import { getSellerStatus, registerSeller } from "@/lib/product-admin.functions";
import { lovable } from "@/integrations/lovable/index";
import { setPostLoginRedirect, takePostLoginRedirect } from "@/lib/post-login";
import { formatINR, type Product } from "@/lib/products";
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
  const { seller, ready, sellerLogin, sellerLogout } = useStore();
  const status = useServerFn(getSellerStatus);
  const [auth, setAuth] = useState<"checking" | "guest" | { email: string }>("checking");

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) { setAuth("guest"); return; }
    try {
      const s = await status();
      if (s.isSeller) {
        sellerLogin({ name: s.shopName || seller?.name || s.email.split("@")[0]!, phone: s.shopPhone || seller?.phone || "", email: s.email });
      } else {
        if (seller) sellerLogout();
        setAuth({ email: s.email });
      }
    } catch { setAuth("guest"); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => {
    if (!ready) return;
    void refresh();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") void refresh();
    });
    return () => data.subscription.unsubscribe();
  }, [ready, refresh]);

  if (!ready) return null;
  if (seller) return <Portal />;
  if (auth === "checking") return <p className="py-24 text-center text-sm text-muted-foreground">Checking your seller account…</p>;
  return <SellerSignup verifiedEmail={auth === "guest" ? undefined : auth.email} onRegistered={refresh} />;
}

type Step = "details" | "email" | "phone";

function SellerSignup({ verifiedEmail, onRegistered }: { verifiedEmail?: string | undefined; onRegistered: () => Promise<void> }) {
  const { sellerLogin } = useStore();
  const register = useServerFn(registerSeller);
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(verifiedEmail ?? "");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const fail = (m: string) => { setErr(m); setCode(""); setBusy(false); };

  const sendEmail = async () => {
    const e = email.trim().toLowerCase();
    if (name.trim().length < 2) return fail("Add your shop name");
    if (!/^[6-9]\d{9}$/.test(phone)) return fail("Add a valid 10-digit mobile number");
    if (verifiedEmail) {
      setBusy(true); setErr("");
      try { await register({ data: { shopName: name.trim(), phone } }); } catch { return fail("We couldn't open your seller account. Try again."); }
      return sendPhone();
    }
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
    try { await register({ data: { shopName: name.trim(), phone } }); } catch { return fail("We couldn't open your seller account. Try again."); }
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

  const google = async () => {
    setErr("");
    setPostLoginRedirect("/seller");
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) { takePostLoginRedirect(); return fail("Google sign-in didn't finish. Try again."); }
    if (result.redirected) return;
    takePostLoginRedirect();
    await onRegistered();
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
            {verifiedEmail ? (
              <p className="text-xs text-muted-foreground">Signed in as <span className="font-semibold text-foreground">{verifiedEmail}</span></p>
            ) : (
              <label className="block"><span className="text-xs font-bold">Gmail</span><Input className="mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="yourshop@gmail.com" /></label>
            )}
            <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>{busy ? "Sending…" : verifiedEmail ? "Continue" : "Send Gmail code"}</Button>
          </form>
        )}
        {step === "details" && !verifiedEmail && (
          <>
            <p className="text-center text-xs text-muted-foreground">or</p>
            <Button type="button" variant="outline" size="xl" disabled={busy} onClick={() => void google()} className="w-full gap-[10px] rounded-sm border-[#747775] bg-white px-3 font-medium text-[#1F1F1F] hover:bg-white/90">
              <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </Button>
          </>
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
  const [editing, setEditing] = useState<Product | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const sellerLogout = () => { exitLocal(); void supabase.auth.signOut(); };
  if (!seller) return null;

  const mine = products.filter((p) => p.seller === seller.name);
  // सेलर द्वारा लिखी गई सभी यूनिक कैटेगरी निकालें
  const sellerCategories = Array.from(new Set(mine.map((p) => p.category).filter(Boolean)));
  const filteredMine = selectedCategory === "ALL" ? mine : mine.filter((p) => p.category === selectedCategory);

  const sales = orders.flatMap((o) => o.items.filter((i) => i.seller === seller.name).map((i) => ({ ...i, order: o })));
  const earned = sales.reduce((n, s) => n + s.price * s.qty, 0);

  // प्रोडक्ट को List (स्टॉक 10) या Unlist (स्टॉक 0 / छिपाना) करने का फंक्शन
  const toggleListStatus = async (p: Product) => {
    const isListed = p.stock > 0;
    const updatedProduct: Product = {
      ...p,
      stock: isListed ? 0 : 10,
    };
    await upsertProduct(updatedProduct);
    toast.success(isListed ? `"${p.name}" Unlisted (Hidden from store)` : `"${p.name}" Listed (Live on store)`);
  };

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
          <TabsTrigger value="products" className="flex-1">My products ({mine.length})</TabsTrigger>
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
          {editing ? (
            <div className="rounded-sm border border-gold bg-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                <div>
                  <p className="eyebrow text-gold">Editing Product</p>
                  <h3 className="font-display text-xl">{editing.name}</h3>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
                  <X className="size-4" /> Cancel
                </Button>
              </div>
              <ProductForm
                seller={seller.name}
                initial={editing}
                submitLabel="Save Changes"
                onSave={async (updated) => {
                  await upsertProduct({ ...updated, id: editing.id });
                  setEditing(null);
                  toast.success("Product updated successfully!");
                }}
              />
            </div>
          ) : mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing uploaded yet.</p>
          ) : (
            <div className="space-y-4">
              {/* सेलर की खुद की लिखी हुई कैटेगरी फिल्टर चिप्स */}
              {sellerCategories.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("ALL")}
                    className={`rounded-sm border px-3 py-1 text-xs font-semibold ${
                      selectedCategory === "ALL"
                        ? "border-gold bg-gold text-black"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All ({mine.length})
                  </button>
                  {sellerCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-sm border px-3 py-1 text-xs font-semibold ${
                        selectedCategory === cat
                          ? "border-gold bg-gold text-black"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {filteredMine.map((p) => {
                  const isListed = p.stock > 0;
                  return (
                    <li
                      key={p.id}
                      className={`flex flex-col justify-between rounded-sm border bg-card p-2 transition ${
                        isListed ? "border-border hover:border-gold" : "border-destructive/40 opacity-75"
                      }`}
                    >
                      <Link to="/product/$id" params={{ id: p.id }} className="block">
                        <div className="relative">
                          <img src={p.images[0]} alt="" className="aspect-square w-full rounded-sm object-cover" />
                          <span
                            className={`absolute top-2 right-2 rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isListed ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
                            }`}
                          >
                            {isListed ? "Listed" : "Unlisted"}
                          </span>
                        </div>
                        <p className="mt-2 truncate text-sm font-semibold">{p.name}</p>
                        <p className="text-xs font-medium text-gold">{p.category}</p>
                        <p className="text-xs text-muted-foreground">{formatINR(p.price)} · {p.stock} in stock</p>
                      </Link>

                      <div className="mt-3 grid grid-cols-2 gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-gold/50 px-2 text-xs font-semibold hover:bg-gold hover:text-black"
                          onClick={() => setEditing(p)}
                        >
                          <Pencil className="mr-1 size-3" /> Edit
                        </Button>
                        <Button
                          type="button"
                          variant={isListed ? "outline" : "gold"}
                          size="sm"
                          className="px-2 text-xs font-semibold"
                          onClick={() => void toggleListStatus(p)}
                        >
                          {isListed ? (
                            <>
                              <EyeOff className="mr-1 size-3" /> Unlist
                            </>
                          ) : (
                            <>
                              <Eye className="mr-1 size-3" /> List
                            </>
                          )}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
      
