import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in with Gmail OTP — KIVO" },
      { name: "description", content: "Log in to KIVO with your Gmail address and a one-time code. No password needed." },
      { property: "og:title", content: "Log in with Gmail OTP — KIVO" },
      { property: "og:description", content: "Log in to KIVO with your Gmail and a one-time code." },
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
  const goBack = () => (redirect ? router.history.push(redirect) : navigate({ to: "/profile" }));
  const [err, setErr] = useState("");
  const [expired, setExpired] = useState(false);
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) goBack();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  useEffect(() => {
    const finish = (u: { email?: string; user_metadata?: Record<string, unknown> } | null | undefined) => {
      if (!u || user) return;
      login("", (u.user_metadata?.["full_name"] as string | undefined) ?? (u.user_metadata?.["name"] as string | undefined) ?? "", u.email ?? "");
    };
    void supabase.auth.getSession().then(({ data }) => finish(data.session?.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => finish(session?.user));
    return () => sub.subscription.unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const google = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}` });
    setBusy(false);
    if (result.error) {
      const m = "Google sign-in didn't finish. Please try again.";
      setErr(m); toast.error(m);
    }
  };

  const sendOtp = async () => {
    const e = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(e)) { toast.error("Enter a valid Gmail address"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: e,
      options: { shouldCreateUser: true, data: { name: name.trim() } },
    });
    setBusy(false);
    if (error) {
      const m = error.status === 429 ? "Too many codes requested. Please wait a minute and try again." : "We couldn't send the code. Check your Gmail address and try again.";
      setErr(m); toast.error(m); return;
    }
    setErr(""); setExpired(false); setOtp("");
    setEmail(e);
    setStep("otp");
    setTimer(60);
    toast.success(`Code sent to ${e}`, { description: "Check your inbox (and spam)." });
  };

  const verify = async (code: string) => {
    if (code.length !== 6 || busy) return;
    setBusy(true);
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (error || !data.user) {
      const isExpired = /expired/i.test(error?.message ?? "") || error?.code === "otp_expired";
      const m = isExpired ? "This code has expired. Send a new code to continue." : "That code is wrong. Check the 6 digits in your email and try again.";
      setExpired(isExpired); setErr(m); setOtp(""); return;
    }
    login("", name.trim() || (data.user.user_metadata?.["name"] as string | undefined) || "", email);
    toast.success("You're logged in");
    goBack();
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-0 px-4 py-10 md:grid-cols-2 md:py-16">
      <div className="hidden rounded-l-sm bg-ink p-10 text-ink-foreground md:flex md:flex-col md:justify-end">
        <p className="eyebrow text-gold">Members get more</p>
        <h2 className="mt-3 text-4xl leading-tight">Track every parcel. Save your address. Check out in seconds.</h2>
      </div>
      <div className="rounded-sm border border-border bg-card p-6 md:rounded-l-none md:p-10">
        {step === "email" ? (
          <form onSubmit={(e) => { e.preventDefault(); void sendOtp(); }} className="space-y-5">
            <div>
              <Mail className="size-8 text-gold" />
              <h1 className="mt-4 text-3xl">Log in or sign up</h1>
              <p className="mt-1 text-sm text-muted-foreground">We'll email a one-time code to your Gmail. No password.</p>
            </div>
            <label className="block">
              <span className="text-xs font-bold">Gmail address</span>
              <Input className="mt-1.5 h-11" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" autoComplete="email" />
            </label>
            <label className="block">
              <span className="text-xs font-bold">Your name (optional)</span>
              <Input className="mt-1.5 h-11" value={name} onChange={(e) => setName(e.target.value)} placeholder="Riya Sen" autoComplete="name" />
            </label>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>{busy ? "Sending…" : "Get OTP"}</Button>
            <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
            <button type="button" onClick={() => void google()} disabled={busy} className="flex h-11 w-full items-center justify-center gap-2.5 rounded-sm border border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F] disabled:opacity-60">
              <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <button onClick={() => { setStep("email"); setOtp(""); }} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-3.5" /> Change Gmail
            </button>
            <div>
              <h1 className="text-3xl">Enter the code</h1>
              <p className="mt-1 text-sm text-muted-foreground">Sent to {email}</p>
            </div>
            <InputOTP maxLength={6} value={otp} onChange={(v) => { setOtp(v); if (v.length === 6) void verify(v); }} autoFocus>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="size-11 text-base" />)}
              </InputOTPGroup>
            </InputOTP>
            {err && (
              <div role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {err}
                {expired && <Button variant="gold" className="mt-3 w-full" disabled={busy} onClick={() => void sendOtp()}>Send a new code</Button>}
              </div>
            )}
            <Button variant="gold" size="xl" className="w-full" onClick={() => void verify(otp)} disabled={otp.length !== 6 || busy}>Verify & continue</Button>
            <button disabled={timer > 0 || busy} onClick={() => void sendOtp()} className="w-full text-center text-xs font-semibold text-muted-foreground disabled:opacity-60">
              {timer > 0 ? `Resend code in ${timer}s` : "Resend code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
