import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, LogOut, MapPin, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressFields, useAddressDraft, validateAddress } from "@/components/kivo/AddressForm";
import { StatusTimeline } from "@/components/kivo/OrderTracker";
import { formatINR } from "@/lib/products";
import { STATUS_STEPS, useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My Account — KIVO" },
      { name: "description", content: "Your KIVO orders, live parcel tracking and saved address." },
      { property: "og:title", content: "My Account — KIVO" },
      { property: "og:description", content: "Your KIVO orders, live parcel tracking and saved address." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { user, ready, orders, logout, saveAddress } = useStore();
  const navigate = useNavigate();
  const [draft, setDraft] = useAddressDraft();
  const [authUser, setAuthUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      setAuthUser(session?.user ?? null);
      setCheckingAuth(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAuthUser(session?.user ?? null);
      setCheckingAuth(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!ready || checkingAuth) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-sm text-muted-foreground">
        Loading your KIVO account...
      </div>
    );
  }

  const activeUser = user || (authUser ? {
    id: authUser.id,
    email: authUser.email,
    name: authUser.user_metadata?.full_name || authUser.email?.split("@")[0] || "KIVO member",
    phone: authUser.phone || authUser.user_metadata?.phone || "",
  } : null);

  if (!activeUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl">Your KIVO account</h1>
        <p className="mt-2 text-sm text-muted-foreground">Log in with your email or mobile number to see orders and track parcels.</p>
        <Button asChild variant="gold" size="xl" className="mt-6">
          <Link to="/login" search={{ redirect: "/profile" }}>Log in with OTP</Link>
        </Button>
      </div>
    );
  }

  const mine = activeUser.phone
    ? orders.filter((o) => o.address.phone === activeUser.phone)
    : orders;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-4 rounded-sm bg-ink p-5 text-ink-foreground">
        <div className="grid size-14 place-items-center rounded-full bg-gold-gradient font-display text-2xl text-gold-foreground">
          {(activeUser.name || "K").charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-2xl">{activeUser.name || "KIVO member"}</p>
          <p className="text-sm text-ink-muted">{activeUser.email ?? `+91 ${activeUser.phone}`}</p>
        </div>
      </div>

      <Tabs defaultValue="orders" className="mt-8">
        <TabsList className="w-full">
          <TabsTrigger value="orders" className="flex-1"><Package /> My Orders</TabsTrigger>
          <TabsTrigger value="address" className="flex-1"><MapPin /> Saved Address</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="mt-6 space-y-4">
          {mine.length === 0 ? (
            <div className="rounded-sm border border-dashed border-border p-10 text-center">
              <p className="font-semibold">No orders yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Orders placed from this account show up here.</p>
              <Button asChild className="mt-4"><Link to="/shop">Start shopping</Link></Button>
            </div>
          ) : (
            mine.map((o) => (
              <Link key={o.id} to="/order/$id" params={{ id: o.id }} className="block rounded-sm border border-border bg-card p-4 transition-colors hover:border-gold">
                <div className="flex items-center gap-3">
                  <img src={o.items[0]?.image} alt="" className="size-14 rounded-sm object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">#{o.id} · {formatINR(o.total)}</p>
                    <p className="truncate text-xs text-muted-foreground">{o.items.map((i) => i.name).join(", ")}</p>
                    <p className="mt-1 text-xs font-semibold text-gold">{STATUS_STEPS.find((s) => s.id === o.status)?.label} · Track parcel</p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </div>
                <div className="mt-4"><StatusTimeline order={o} /></div>
              </Link>
            ))
          )}
        </TabsContent>

        <TabsContent value="address" className="mt-6">
          <form
            className="space-y-4 rounded-sm border border-border bg-card p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const err = validateAddress(draft);
              if (err) { toast.error(err); return; }
              saveAddress(draft);
              toast.success("Address saved");
            }}
          >
            <AddressFields value={draft} onChange={setDraft} />
            <Button type="submit" className="w-full">Save address</Button>
          </form>
        </TabsContent>
      </Tabs>

      <Button
        variant="ghost"
        className="mt-10 w-full text-destructive hover:text-destructive"
        onClick={async () => {
          logout();
          await supabase.auth.signOut();
          toast.success("Logged out");
          navigate({ to: "/" });
        }}
      >
        <LogOut /> Logout
      </Button>
    </div>
  );
}
