import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  CheckCircle2,
  CreditCard,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductForm } from "@/components/kivo/ProductForm";
import { claimOwner } from "@/lib/product-admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/products";
import { OWNER_EMAIL, STATUS_STEPS, useStore } from "@/lib/store";
import type { OrderStatus, Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALLOWED_OWNER_EMAIL = "kivo88720@gmail.com";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Super Admin Panel — KIVO" },
      {
        name: "description",
        content:
          "KIVO Super Admin Panel for orders, delivery, products, coupons and payments.",
      },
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
      const safeTeam = Array.isArray(team) ? team : [];
      const isAllowed =
        normalized === ALLOWED_OWNER_EMAIL ||
        normalized === OWNER_EMAIL.toLowerCase() ||
        safeTeam.map((t) => t.toLowerCase()).includes(normalized);

      if (isAllowed) {
        adminLogin(normalized);
        setGoogleUserEmail(normalized);
      } else {
        await supabase.auth.signOut();
        adminLogout();
        setGoogleUserEmail(null);
        toast.error(
          `Access denied: ${normalized} is not authorized for KIVO Admin.`
        );
      }
      setCheckingAuth(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      void verifySession(data.session?.user?.email);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        void verifySession(session?.user?.email);
      }
    );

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
            Ye panel sirf{" "}
            <span className="font-semibold text-gold">
              {ALLOWED_OWNER_EMAIL}
            </span>{" "}
            se Google Sign-In karne ke baad hi open hoga.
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

  return (
    <Panel
      activeEmail={googleUserEmail}
      onSignOut={() => setGoogleUserEmail(null)}
    />
  );
}

function Panel({
  activeEmail,
  onSignOut,
}: {
  activeEmail: string;
  onSignOut: () => void;
}) {
  const { orders, products, adminLogout } = useStore();
  const pending = orders.filter((o) => o.status === "placed").length;
  const inTransit = orders.filter((o) =>
    ["accepted", "packed", "out_for_delivery"].includes(o.status)
  ).length;
  const revenue = orders.reduce((n, o) => n + o.total, 0);

  const lastCount = useRef(orders.length);
  useEffect(() => {
    if (orders.length > lastCount.current) {
      const o = orders[0];
      if (o) {
        toast.success(`New order #${o.id}`, {
          description: `${o.address.name} · ${formatINR(o.total)} · ${o.paymentLabel}`,
        });
      }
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
          <p className="text-xs text-muted-foreground">
            Signed in via Google: {activeEmail}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleFullLogout()}
        >
          <LogOut className="size-4" /> Sign out
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total Orders" value={String(orders.length)} />
        <Stat
          label="New / To Accept"
          value={String(pending)}
          highlight={pending > 0}
        />
        <Stat label="Active Delivery" value={String(inTransit)} />
        <Stat label="Total Sales" value={formatINR(revenue)} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-gold/30 bg-accent p-3 text-xs text-accent-foreground">
        <div className="flex items-center gap-2">
          <Bell className="size-4 shrink-0 text-gold" />
          <span>
            Live Products: <strong>{products.length}</strong> · Every new
            Razorpay or COD order alerts your Gmail.
          </span>
        </div>
      </div>

      <Tabs defaultValue="orders" className="mt-6">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="orders">
            <Truck className="size-4" /> Orders & Delivery ({orders.length})
          </TabsTrigger>
          <TabsTrigger value="products">
            <Shirt className="size-4" /> All Products ({products.length})
          </TabsTrigger>
          <TabsTrigger value="coupons">
            <Tag className="size-4" /> Coupons
          </TabsTrigger>
          <TabsTrigger value="payments">
            <CreditCard className="size-4" /> Payments
          </TabsTrigger>
          <TabsTrigger value="team">
            <Users className="size-4" /> Team & Alerts
          </TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-5">
          <OrdersTab />
        </TabsContent>
        <TabsContent value="products" className="mt-5">
          <ProductsTab />
        </TabsContent>
        <TabsContent value="coupons" className="mt-5">
          <CouponsTab />
        </TabsContent>
        <TabsContent value="payments" className="mt-5">
          <PaymentsTab />
        </TabsContent>
        <TabsContent value="team" className="mt-5">
          <TeamTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-sm border p-3",
        highlight
          ? "border-gold bg-ink text-ink-foreground"
          : "border-border bg-card"
      )}
    >
      <p
        className={cn(
          "text-[0.65rem] font-bold tracking-widest uppercase",
          highlight ? "text-gold" : "text-muted-foreground"
        )}
      >
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-bold md:text-2xl">{value}</p>
    </div>
  );
}

function OrdersTab() {
  const { orders, updateOrderStatus } = useStore();
  const [filter, setFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Manage customer orders and update live delivery stages.
        </p>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Orders ({orders.length})</SelectItem>
            {STATUS_STEPS.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-sm border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No orders found in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="rounded-sm border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-gold">
                      #{order.id}
                    </span>
                    <span className="rounded-sm bg-accent px-2 py-0.5 text-[0.7rem] font-semibold uppercase">
                      {order.paymentLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold">
                    {order.address.name} ·{" "}
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Phone className="size-3" /> {order.address.phone}
                    </span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3 shrink-0" />
                    {order.address.line1}, {order.address.city} -{" "}
                    {order.address.pincode}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <p className="text-lg font-bold">{formatINR(order.total)}</p>
                  <Select
                    value={order.status}
                    onValueChange={(val) => {
                      updateOrderStatus(order.id, val as OrderStatus);
                      toast.success(`Order #${order.id} updated to ${val}`);
                    }}
                  >
                    <SelectTrigger className="h-8 w-44 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_STEPS.map((s) => (
                        <SelectItem key={s.key} value={s.key}>
                          {s.label}
                        </SelectItem>
                      ))}
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-3 space-y-1 text-xs">
                {order.items.map((item, idx) => (
                  <div
                    key={`${order.id}-${idx}`}
                    className="flex items-center justify-between text-muted-foreground"
                  >
                    <span>
                      {item.title} ({item.size}) × {item.qty}
                    </span>
                    <span>{formatINR(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductsTab() {
  const { products, addProduct, updateProduct, removeProduct, refreshProducts } =
    useStore();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, query]);

  const handleClaimOwner = async () => {
    setClaiming(true);
    try {
      await claimOwner();
      await refreshProducts();
      toast.success("Owner access synced for KIVO products!");
    } catch {
      toast.error("Could not claim owner access. Try again.");
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or category..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={claiming}
            onClick={() => void handleClaimOwner()}
          >
            {claiming ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ShieldCheck className="size-4 text-gold" />
            )}
            Claim Owner Access
          </Button>
          <Button
            variant="gold"
            size="sm"
            onClick={() => {
              setEditing(null);
              setAdding((v) => !v);
            }}
          >
            {adding ? <X className="size-4" /> : <Plus className="size-4" />}
            {adding ? "Close Form" : "Add Product"}
          </Button>
        </div>
      </div>

      {adding && (
        <div className="rounded-sm border border-gold/40 bg-card p-4">
          <h3 className="mb-3 text-base font-bold">Add New Product</h3>
          <ProductForm
            onSave={async (data) => {
              await addProduct(data);
              setAdding(false);
              toast.success("Product added to KIVO store!");
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {editing && (
        <div className="rounded-sm border border-gold/40 bg-card p-4">
          <h3 className="mb-3 text-base font-bold">
            Edit Product: {editing.title}
          </h3>
          <ProductForm
            initial={editing}
            onSave={async (data) => {
              await updateProduct(editing.id, data);
              setEditing(null);
              toast.success("Product updated!");
            }}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((product) => (
          <div
            key={product.id}
            className="flex items-center justify-between gap-3 rounded-sm border border-border bg-card p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              {product.images?.[0] ? (
                <img
                  src={product.images[0]}
                  alt={product.title}
                  className="size-14 shrink-0 rounded-sm object-cover"
                />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-muted">
                  <Package className="size-5 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold">{product.title}</p>
                <p className="text-xs text-muted-foreground">
                  {product.category} · {formatINR(product.price)}
                </p>
                <Link
                  to="/product/$slug"
                  params={{ slug: product.slug }}
                  className="text-[0.7rem] text-gold underline"
                >
                  View in store
                </Link>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setAdding(false);
                  setEditing(product);
                }}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive"
                onClick={async () => {
                  await removeProduct(product.id);
                  toast.success("Product deleted");
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CouponsTab() {
  const { coupons, addCoupon, toggleCoupon, removeCoupon } = useStore();
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    const pct = Number(percent);
    if (!clean || pct <= 0 || pct > 90) {
      toast.error("Enter a valid coupon code and discount (1-90%).");
      return;
    }
    addCoupon({ code: clean, percentOff: pct, active: true });
    setCode("");
    setPercent("10");
    toast.success(`Coupon ${clean} created!`);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-3 rounded-sm border border-border bg-card p-4"
      >
        <div>
          <label className="text-xs font-semibold">Coupon Code</label>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. KIVO20"
            className="mt-1 w-44 uppercase"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Discount (%)</label>
          <Input
            type="number"
            min={1}
            max={90}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            className="mt-1 w-28"
          />
        </div>
        <Button type="submit" variant="gold">
          <Plus className="size-4" /> Create Coupon
        </Button>
      </form>

      <div className="space-y-2">
        {coupons.map((c) => (
          <div
            key={c.code}
            className="flex items-center justify-between rounded-sm border border-border bg-card p-3"
          >
            <div>
              <p className="font-mono font-bold text-gold">{c.code}</p>
              <p className="text-xs text-muted-foreground">
                {c.percentOff}% OFF on checkout
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={c.active}
                onCheckedChange={() => toggleCoupon(c.code)}
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive"
                onClick={() => {
                  removeCoupon(c.code);
                  toast.success(`Removed ${c.code}`);
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PaymentsTab() {
  const { paymentConfig, updatePaymentConfig } = useStore();

  return (
    <div className="space-y-4 rounded-sm border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Wallet className="size-5 text-gold" />
        <h3 className="text-lg font-bold">Checkout Payment Gateways</h3>
      </div>

      <div className="flex items-center justify-between border-b border-border py-3">
        <div>
          <p className="font-semibold">Razorpay (UPI / Cards / NetBanking)</p>
          <p className="text-xs text-muted-foreground">
            Accept instant online payments on KIVO checkout.
          </p>
        </div>
        <Switch
          checked={paymentConfig.razorpayEnabled}
          onCheckedChange={(v) => {
            updatePaymentConfig({ razorpayEnabled: v });
            toast.success(`Razorpay ${v ? "enabled" : "disabled"}`);
          }}
        />
      </div>

      <div className="flex items-center justify-between py-3">
        <div>
          <p className="font-semibold">Cash on Delivery (COD)</p>
          <p className="text-xs text-muted-foreground">
            Allow customers to pay cash upon delivery.
          </p>
        </div>
        <Switch
          checked={paymentConfig.codEnabled}
          onCheckedChange={(v) => {
            updatePaymentConfig({ codEnabled: v });
            toast.success(`Cash on Delivery ${v ? "enabled" : "disabled"}`);
          }}
        />
      </div>
    </div>
  );
}

function TeamTab() {
  const { team, addTeamMember, removeTeamMember } = useStore();
  const [email, setEmail] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      toast.error("Enter a valid Gmail address.");
      return;
    }
    addTeamMember(clean);
    setEmail("");
    toast.success(`${clean} added to Admin Team`);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-end gap-3 rounded-sm border border-border bg-card p-4"
      >
        <div className="min-w-[240px] flex-1">
          <label className="text-xs font-semibold">
            Authorize Additional Admin Gmail
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@gmail.com"
            className="mt-1"
          />
        </div>
        <Button type="submit" variant="gold">
          <Plus className="size-4" /> Grant Access
        </Button>
      </form>

      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-sm border border-gold/40 bg-card p-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-gold" />
            <span className="text-sm font-semibold">{ALLOWED_OWNER_EMAIL}</span>
          </div>
          <span className="text-xs font-bold text-gold">SUPER OWNER</span>
        </div>

        {(team || []).map((member) => (
          <div
            key={member}
            className="flex items-center justify-between rounded-sm border border-border bg-card p-3"
          >
            <span className="text-sm">{member}</span>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive"
              onClick={() => {
                removeTeamMember(member);
                toast.success(`Removed ${member}`);
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
