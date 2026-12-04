import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  Tag,
  Trash2,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductForm } from "@/components/kivo/ProductForm";
import { claimOwner } from "@/lib/product-admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/products";
import { OWNER_EMAIL, STATUS_STEPS, useStore } from "@/lib/store";
import type { OrderStatus, PaymentMethod, Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALLOWED_OWNER_EMAIL = "kivo88720@gmail.com";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Super Admin Panel — KIVO" },
      { name: "description", content: "KIVO Super Admin Panel for orders, delivery, products, coupons and payments." },
      { property: "og:title", content: "Super Admin Panel — KIVO" },
      { property: "og:description", content: "KIVO Super Admin Panel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { team, adminLogin, adminLogout, ready } = useStore();
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    let active = true;

    const verifySession = async (email?: string | null) => {
      if (!active) return;
      if (!email) {
        setGoogleUserEmail(null);
        setCheckingAuth(false);
        return;
      }

      const normalized = email.trim().toLowerCase();
      const isAllowed =
        normalized === ALLOWED_OWNER_EMAIL ||
        normalized === OWNER_EMAIL.toLowerCase() ||
        team.map((t) => t.toLowerCase()).includes(normalized);

      if (isAllowed) {
        adminLogin(normalized);
        setGoogleUserEmail(normalized);
      } else {
        await supabase.auth.signOut();
        adminLogout();
        setGoogleUserEmail(null);
        toast.error(`Access denied: ${normalized} is not authorized for KIVO Admin.`);
      }
      setCheckingAuth(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      void verifySession(data.session?.user?.email);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void verifySession(session?.user?.email);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [team, adminLogin, adminLogout]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/admin`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        toast.error(error.message);
        setSigningIn(false);
      }
    } catch {
      toast.error("Google sign-in start nahi ho paya. Dobara try karein.");
      setSigningIn(false);
    }
  };

  if (!ready || checkingAuth) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!googleUserEmail) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-sm border border-gold/40 bg-ink p-8 text-ink-foreground shadow-xl">
          <ShieldCheck className="size-9 text-gold" />
          <h1 className="mt-4 text-3xl font-bold">KIVO Super Admin</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Ye panel sirf <span className="font-semibold text-gold">{ALLOWED_OWNER_EMAIL}</span> se Google Sign-In karne ke baad hi open hoga.
          </p>

          <Button
            type="button"
            variant="gold"
            size="xl"
            disabled={signingIn}
            onClick={() => void handleGoogleSignIn()}
            className="mt-6 flex w-full items-center justify-center gap-3 font-bold"
          >
            {signingIn ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <svg className="size-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1H12v2.98h5.35c-.23 1.48-1.72 4.34-5.35 4.34-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.97 14.55 3 12 3 6.98 3 2.9 7.08 2.9 12.1s4.08 9.1 9.1 9.1c5.25 0 8.73-3.69 8.73-8.89 0-.6-.07-1.05-.18-1.21Z"
                />
              </svg>
            )}
            {signingIn ? "Connecting to Google..." : "Sign in with Google"}
          </Button>

          <p className="mt-4 text-center text-xs text-ink-muted">
            Protected by Supabase Google OAuth
          </p>
        </div>
      </div>
    );
  }

  return <Panel activeEmail={googleUserEmail} onSignOut={() => setGoogleUserEmail(null)} />;
}

function Panel({ activeEmail, onSignOut }: { activeEmail: string; onSignOut: () => void }) {
  const { orders, products, adminLogout } = useStore();
  const pending = orders.filter((o) => o.status === "placed").length;
  const inTransit = orders.filter((o) => ["accepted", "packed", "out_for_delivery"].includes(o.status)).length;
  const revenue = orders.reduce((n, o) => n + o.total, 0);

  const lastCount = useRef(orders.length);
  useEffect(() => {
    if (orders.length > lastCount.current) {
      const o = orders[0];
      if (o) toast.success(`New order #${o.id}`, { description: `${o.address.name} · ${formatINR(o.total)} · ${o.paymentLabel}` });
    }
    lastCount.current = orders.length;
  }, [orders]);

  const handleFullLogout = async () => {
    await supabase.auth.signOut();
    adminLogout();
    onSignOut();
    toast.success("Signed out from Admin Panel");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow text-gold">KIVO Super Admin</p>
          <h1 className="mt-1 text-3xl md:text-4xl">Store Control Center</h1>
          <p className="text-xs text-muted-foreground">Signed in via Google: {activeEmail}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void handleFullLogout()}>
          <LogOut /> Sign out
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total Orders" value={String(orders.length)} />
        <Stat label="New / To Accept" value={String(pending)} highlight={pending > 0} />
        <Stat label="Active Delivery" value={String(inTransit)} />
        <Stat label="Total Sales" value={formatINR(revenue)} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-gold/30 bg-accent p-3 text-xs text-accent-foreground">
        <div className="flex items-center gap-2">
          <Bell className="size-4 shrink-0 text-gold" />
          <span>Live Products: <strong>{products.length}</strong> · Every new Razorpay or COD order alerts your Gmail.</span>
        </div>
      </div>

      <Tabs defaultValue="orders" className="mt-6">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="orders"><Truck /> Orders & Delivery ({orders.length})</TabsTrigger>
          <TabsTrigger value="products"><Shirt /> All Products ({products.length})</TabsTrigger>
          <TabsTrigger value="coupons"><Tag /> Coupons</TabsTrigger>
          <TabsTrigger value="payments"><CreditCard /> Payments</TabsTrigger>
          <TabsTrigger value="team"><Users /> Team & Alerts</TabsTrigger>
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
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = statusFilter === "all" || o.status === statusFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.address.name.toLowerCase().includes(q) ||
        o.address.phone.includes(q) ||
        o.address.city.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, query]);

  if (!orders.length) {
    return (
      <div className="rounded-sm border border-border bg-card p-8 text-center">
        <Package className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-2 text-sm font-semibold">Abhi tak koi order nahi aaya hai.</p>
        <p className="text-xs text-muted-foreground">Jaise hi customer order place karega, yahan delivery details ke saath dikhega.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["all", ...STATUS_STEPS.map((s) => s.id)].map((st) => {
            const label = st === "all" ? "All Orders" : STATUS_STEPS.find((s) => s.id === st)?.label ?? st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "rounded-sm border px-3 py-1.5 text-xs font-bold transition",
                  statusFilter === st ? "border-gold bg-ink text-gold" : "border-border bg-card hover:border-gold/50"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order ID, name, phone, city..."
            className="pl-8"
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <p className="text-sm text-muted-foreground">Is filter mein koi order nahi mila.</p>
      ) : (
        <ul className="space-y-3">
          {filteredOrders.map((o) => (
            <li key={o.id} className="rounded-sm border border-border bg-card p-4 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold">Order #{o.id}</span>
                    <span className="text-sm font-bold text-gold">{formatINR(o.total)}</span>
                    <span
                      className={cn(
                        "rounded-sm px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                        o.payment === "cod" ? "bg-secondary text-secondary-foreground" : "bg-gold text-gold-foreground"
                      )}
                    >
                      {o.paymentLabel}
                    </span>
                  </div>

                  {/* Full Delivery Details Box */}
                  <div className="mt-2 rounded-sm border border-border/80 bg-muted/40 p-2.5 text-xs">
                    <p className="font-semibold text-foreground">
                      Customer: {o.address.name} ·{" "}
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="size-3" /> +91 {o.address.phone}
                      </span>
                    </p>
                    <p className="mt-1 flex items-start gap-1 text-muted-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold" />
                      <span>
                        {[o.address.line1, o.address.line2, o.address.city, o.address.state, o.address.pincode]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </p>
                  </div>

                  {/* Ordered Items */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {o.items.map((i, k) => (
                      <div key={k} className="flex items-center gap-2 rounded-sm border border-border bg-background p-1.5 pr-3">
                        <img src={i.image} alt={i.name} className="size-12 rounded-sm object-cover" />
                        <div className="text-xs">
                          <p className="font-semibold">{i.name}</p>
                          <p className="text-muted-foreground">
                            Size: <strong>{i.size}</strong> · Qty: <strong>{i.qty}</strong> · {formatINR(i.price * i.qty)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Delivery Status Selector */}
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <Select
                      value={o.status}
                      onValueChange={(v) => {
                        setOrderStatus(o.id, v as OrderStatus);
                        toast.success(`Order #${o.id} → ${STATUS_STEPS.find((s) => s.id === v)?.label}`);
                      }}
                    >
                      <SelectTrigger className="w-44 border-gold/40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_STEPS.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/order/$id" params={{ id: o.id }}>
                        Track
                      </Link>
                    </Button>
                  </div>

                  {/* Quick Next Delivery Step Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {o.status === "placed" && (
                      <Button size="sm" variant="gold" onClick={() => setOrderStatus(o.id, "accepted")}>
                        <CheckCircle2 className="size-3.5" /> Accept Order
                      </Button>
                    )}
                    {o.status === "accepted" && (
                      <Button size="sm" onClick={() => setOrderStatus(o.id, "packed")}>
                        <Package className="size-3.5" /> Mark Packed
                      </Button>
                    )}
                    {o.status === "packed" && (
                      <Button size="sm" onClick={() => setOrderStatus(o.id, "out_for_delivery")}>
                        <Truck className="size-3.5" /> Out for Delivery
                      </Button>
                    )}
                    {o.status === "out_for_delivery" && (
                      <Button size="sm" variant="gold" onClick={() => setOrderStatus(o.id, "delivered")}>
                        <CheckCircle2 className="size-3.5" /> Mark Delivered
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProductsTab() {
  const { products, upsertProduct, removeProduct } = useStore();
  const [adding, setAdding] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["all", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = categoryFilter === "all" || p.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.seller && p.seller.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [products, categoryFilter, searchTerm]);

  const claim = async () => {
    setClaiming(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        toast.error("First log in with your Gmail.");
        return;
      }
      const res = await claimOwner();
      if (res.isAdmin) toast.success("Your Gmail can now edit live products");
      else toast.error("Another Gmail already owns this store");
    
