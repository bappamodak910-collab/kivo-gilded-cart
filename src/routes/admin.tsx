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

function

