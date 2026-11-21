import { useEffect, useState } from "react";
import { Crosshair, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { isValidPincode } from "@/lib/pricing";
import type { Address } from "@/lib/types";

const empty: Address = { name: "", phone: "", line: "", city: "", pincode: "" };

export function validateAddress(a: Address) {
  if (!a.name.trim()) return "Add the receiver's name";
  if (!/^[6-9]\d{9}$/.test(a.phone)) return "Add a valid 10-digit phone number";
  if (!a.line.trim()) return "Add house / street details";
  if (!a.city.trim()) return "Add your city";
  if (!isValidPincode(a.pincode)) return "Add a valid 6-digit pin code";
  return null;
}

export function useAddressDraft() {
  const { savedAddress, user, ready } = useStore();
  const [draft, setDraft] = useState<Address>(empty);
  useEffect(() => {
    if (!ready) return;
    setDraft({
      ...empty,
      ...savedAddress,
      name: savedAddress?.name || user?.name || "",
      phone: savedAddress?.phone || user?.phone || "",
    });
  }, [ready, savedAddress, user]);
  return [draft, setDraft] as const;
}

export function AddressFields({ value, onChange }: { value: Address; onChange: (a: Address) => void }) {
  const { locate, locating } = useStore();
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value;
    if (k === "phone") v = v.replace(/\D/g, "").slice(0, 10);
    if (k === "pincode") v = v.replace(/\D/g, "").slice(0, 6);
    onChange({ ...value, [k]: v });
  };
  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={locating}
        onClick={() => locate().then(() => toast.success("Address filled from your location")).catch((e: Error) => toast.error(e.message))}
      >
        {locating ? <Loader2 className="animate-spin" /> : <Crosshair className="text-gold" />} Use my current location
      </Button>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Full name"><Input value={value.name} onChange={set("name")} autoComplete="name" /></Field>
        <Field label="Phone"><Input value={value.phone} onChange={set("phone")} inputMode="numeric" autoComplete="tel-national" /></Field>
      </div>
      <Field label="House, street, area"><Input value={value.line} onChange={set("line")} autoComplete="street-address" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="City"><Input value={value.city} onChange={set("city")} autoComplete="address-level2" /></Field>
        <Field label="Pin code"><Input value={value.pincode} onChange={set("pincode")} inputMode="numeric" autoComplete="postal-code" /></Field>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
