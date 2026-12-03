import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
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

  const goBack = () => {
    if (redirect) {
      router.history.push(redirect);
    } else {
      navigate({ to: "/profile" });
    }
  };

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
    const t = setTimeout(() => setTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const sendOtp = async () => {
    const e = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(e)) {
      toast.error("Enter a valid Gmail address");
      return;
    }

    setBusy(true);
    setErr("");
    setExpired(false);

    const { error } = await supabase.auth.signInWithOtp({
      email: e,
      options: {
        shouldCreateUser: true,
        data: {
          name: name.trim(),
          full_name: name.trim(),
        },
      },
    });

    setBusy(false);

    if (error) {
      const m =
        error.status === 429
          ? "Too many codes requested. Please wait a minute and try again."
          : error.message || "We couldn't send the code. Check your Gmail address and try again.";
      setErr(m);
      toast.error(m);
      return;
    }

    setOtp("");
    setEmail(e);
    setStep("otp");
    setTimer(60);
    toast.success(`Code sent to ${e}`, { description: "Check your inbox (and spam)." });
  };

  const verify = async (code: string) => {
    const cleanCode = code.trim();
    if (cleanCode.length !== 6 || busy) return;

    setBusy(true);
    setErr("");
    setExpired(false);

    // Supabase Email OTP के लिए सीधे type: "email" का उपयोग करें
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: cleanCode,
      type: "email",
    });

    setBusy(false);

    if (error || !data.user) {
      const isExpired =
        /expired/i.test(error?.message ?? "") || error?.code === "otp_expired";
      const m = isExpired
        ? "This code has expired. Send a new code to continue."
        : "That code is wrong. Check the 6 digits in your email and try again.";
      setExpired(isExpired);
      setErr(m);
      setOtp("");
      return;
    }

    const displayName =
      name.trim() ||
      (data.user.user_metadata?.["full_name"] as string | undefined) ||
      (data.user.user_metadata?.["name"] as string | undefined) ||
      email.split("@")[0] ||
      "KIVO Member";

    const phone =
      data.user.phone ||
      (data.user.user_metadata?.["phone"] as string | undefined) ||
      "";

    login(phone, displayName, email);
    toast.success("You're logged in");
    // login() के बाद useEffect अपने आप goBack() ट्रिगर कर देगा
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-0 px-4 py-10 md:grid-cols-2 md:py-16">
      <div className="hidden rounded-l-sm bg-ink p-10 text-ink-foreground md:flex md:flex-col md:justify-end">
        <p className="eyebrow text-gold">Members get more</p>
        <h2 className="mt-3 text-4xl leading-tight">
          Track every parcel. Save your address. Check out in seconds.
        </h2>
      </div>
      <div className="rounded-sm border border-border bg-card p-6 md:rounded-l-none md:p-10">
        {step === "email" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendOtp();
            }}
            className="space-y-5"
          >
            <div>
              <Mail className="size-8 text-gold" />
              <h1 className="mt-4 text-3xl">Log in or sign up</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                We'll email a one-time code to your Gmail. No password.
              </p>
            </div>
            <label className="block">
              <span className="text-xs font-bold">Gmail address</span>
              <Input
                className="mt-1.5 h-11"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                autoComplete="email"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold">Your name (optional)</span>
              <Input
                className="mt-1.5 h-11"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riya Sen"
                autoComplete="name"
              />
            </label>
            {err && (
              <p role="alert" className="text-sm text-destructive">
                {err}
              </p>
            )}
            <Button
              type="submit"
              variant="gold"
              size="xl"
              className="w-full"
              disabled={busy}
            >
              {busy ? "Sending…" : "Get OTP"}
            </Button>
          </form>
        ) : (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setErr("");
              }}
              className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" /> Change Gmail
            </button>
            <div>
              <h1 className="text-3xl">Enter the code</h1>
              <p className="mt-1 text-sm text-muted-foreground">Sent to {email}</p>
            </div>
            <InputOTP
              maxLength={6}
              value={otp}
              onChange={(v) => {
                setOtp(v);
                if (v.length === 6) void verify(v);
              }}
              autoFocus
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} className="size-11 text-base" />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {err && (
              <div
                role="alert"
                className="rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {err}
                {expired && (
                  <Button
                    variant="gold"
                    className="mt-3 w-full"
                    disabled={busy}
                    onClick={() => void sendOtp()}
                  >
                    Send a new code
                  </Button>
                )}
              </div>
            )}
            <Button
              variant="gold"
              size="xl"
              className="w-full"
              onClick={() => void verify(otp)}
              disabled={otp.length !== 6 || busy}
            >
              {busy ? "Verifying…" : "Verify & continue"}
            </Button>
            <button
              type="button"
              disabled={timer > 0 || busy}
              onClick={() => void sendOtp()}
              className="w-full text-center text-xs font-semibold text-muted-foreground disabled:opacity-60"
            >
              {timer > 0 ? `Resend code in ${timer}s` : "Resend code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
