import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in with Google — KIVO" },
      { name: "description", content: "Log in to KIVO instantly using your Google account." },
      { property: "og:title", content: "Log in with Google — KIVO" },
      { property: "og:description", content: "Log in to KIVO instantly with Google." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => {
    const r = typeof s["redirect"] === "string" ? s["redirect"] : "";
    return r.startsWith("/") && !r.startsWith("//") && !r.startsWith("/login") ? { redirect: r } : {};
  },
  component: Login,
});

function Login() {
  const { login, user } = useStore();
  const navigate = useNavigate();
  const router = useRouter();
  const { redirect } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const goBack = () => {
    if (redirect) {
      router.history.push(redirect);
    } else {
      navigate({ to: "/profile" });
    }
  };

  // जब Google से लॉगिन होकर यूज़र वापस आए, तो डेटा स्टोर में सेव करें
  useEffect(() => {
    const syncGoogleUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user && !user) {
        const gUser = session.user;
        const email = gUser.email || "";
        const displayName =
          (gUser.user_metadata?.["full_name"] as string | undefined) ||
          (gUser.user_metadata?.["name"] as string | undefined) ||
          email.split("@")[0] ||
          "KIVO Member";
        const phone = gUser.phone || "";

        login(phone, displayName, email);
        toast.success(`Welcome, ${displayName}!`);
        goBack();
      } else if (user) {
        goBack();
      }
    };

    void syncGoogleUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const gUser = session.user;
        const email = gUser.email || "";
        const displayName =
          (gUser.user_metadata?.["full_name"] as string | undefined) ||
          (gUser.user_metadata?.["name"] as string | undefined) ||
          email.split("@")[0] ||
          "KIVO Member";
        const phone = gUser.phone || "";

        login(phone, displayName, email);
        goBack();
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setErr("");

    const redirectTo = `${window.location.origin}/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
      },
    });

    if (error) {
      setBusy(false);
      const m = error.message || "Google sign-in could not start. Please try again.";
      setErr(m);
      toast.error(m);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-0 px-4 py-10 md:grid-cols-2 md:py-16">
      <div className="hidden rounded-l-sm bg-ink p-10 text-ink-foreground md:flex md:flex-col md:justify-end">
        <p className="eyebrow text-gold">Members get more</p>
        <h2 className="mt-3 text-4xl leading-tight">
          Track every parcel. Save your address. Check out in seconds.
        </h2>
      </div>
      <div className="flex flex-col justify-center rounded-sm border border-border bg-card p-6 md:rounded-l-none md:p-10">
        <div className="space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gold">KIVO Account</p>
            <h1 className="mt-2 text-3xl">Log in or sign up</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              One-click instant access with your Google account. No OTP or password required.
            </p>
          </div>

          {err && (
            <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {err}
            </p>
          )}

          <Button
            type="button"
            variant="gold"
            size="xl"
            className="flex w-full items-center justify-center gap-3 font-semibold"
            onClick={() => void handleGoogleLogin()}
            disabled={busy}
          >
            <svg className="size-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {busy ? "Connecting to Google…" : "Continue with Google"}
          </Button>
        </div>
      </div>
    </div>
  );
}
