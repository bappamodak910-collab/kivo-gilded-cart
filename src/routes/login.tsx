import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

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
  component: Login,
});

function Login() {
  const { login, user } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/profile" });
  }, [user, navigate]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const sendOtp = async () => {
    const e = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(e)) { toast.error("Enter a valid Gmail address"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: e,
      options: { shouldCreateUser: true, data: { name: name.trim() } },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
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
    if (error || !data.user) { toast.error("Wrong or expired code"); setOtp(""); return; }
    login("", name.trim() || (data.user.user_metadata?.["name"] as string | undefined) || "", email);
    toast.success("You're logged in");
    navigate({ to: "/profile" });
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
            <Button type="submit" variant="gold" size="xl" className="w-full" disabled={busy}>{busy ? "Sending…" : "Get OTP"}</Button>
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
