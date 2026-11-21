import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in with OTP — KIVO" },
      { name: "description", content: "Log in to KIVO with your mobile number and a one-time code. No password needed." },
      { property: "og:title", content: "Log in with OTP — KIVO" },
      { property: "og:description", content: "Log in to KIVO with your mobile number and a one-time code." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const { login, user } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (user) navigate({ to: "/profile" });
  }, [user, navigate]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const sendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(phone)) { toast.error("Enter a valid 10-digit mobile number"); return; }
    setStep("otp");
    setTimer(30);
    toast.success(`OTP sent to +91 ${phone}`, { description: "Preview: type any 6 digits." });
  };

  const verify = (code: string) => {
    if (code.length !== 6) return;
    login(phone, name.trim());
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
        {step === "phone" ? (
          <form onSubmit={(e) => { e.preventDefault(); sendOtp(); }} className="space-y-5">
            <div>
              <Smartphone className="size-8 text-gold" />
              <h1 className="mt-4 text-3xl">Log in or sign up</h1>
              <p className="mt-1 text-sm text-muted-foreground">We'll text you a one-time code. No password.</p>
            </div>
            <label className="block">
              <span className="text-xs font-bold">Mobile number</span>
              <div className="mt-1.5 flex items-center rounded-md border border-input bg-background focus-within:border-gold">
                <span className="border-r border-input px-3 text-sm font-semibold">+91</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98XXXXXXXX"
                  className="h-11 w-full bg-transparent px-3 text-sm outline-none"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-bold">Your name (optional)</span>
              <Input className="mt-1.5 h-11" value={name} onChange={(e) => setName(e.target.value)} placeholder="Riya Sen" autoComplete="name" />
            </label>
            <Button type="submit" variant="gold" size="xl" className="w-full">Get OTP</Button>
          </form>
        ) : (
          <div className="space-y-5">
            <button onClick={() => setStep("phone")} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-3.5" /> Change number
            </button>
            <div>
              <h1 className="text-3xl">Enter the code</h1>
              <p className="mt-1 text-sm text-muted-foreground">Sent to +91 {phone}</p>
            </div>
            <InputOTP maxLength={6} value={otp} onChange={(v) => { setOtp(v); if (v.length === 6) verify(v); }} autoFocus>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="size-11 text-base" />)}
              </InputOTPGroup>
            </InputOTP>
            <p className="rounded-sm bg-accent px-3 py-2 text-xs text-accent-foreground">Preview mode: any 6 digits will log you in.</p>
            <Button variant="gold" size="xl" className="w-full" onClick={() => verify(otp)} disabled={otp.length !== 6}>Verify & continue</Button>
            <button
              disabled={timer > 0}
              onClick={sendOtp}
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
