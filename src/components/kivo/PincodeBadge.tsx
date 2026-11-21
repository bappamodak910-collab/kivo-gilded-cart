import { useState } from "react";
import { Crosshair, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { isValidPincode } from "@/lib/pricing";

export function PincodeBadge() {
  const { savedAddress, setPincode, locate, locating } = useStore();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const current = savedAddress?.pincode;

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); setPin(current ?? ""); }}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:border-gold">
          {locating ? <Loader2 className="size-3.5 animate-spin text-gold" /> : <MapPin className="size-3.5 text-gold" />}
          <span className="max-w-[7rem] truncate">{current ? current : "Set pin"}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <p className="eyebrow text-muted-foreground">Deliver to</p>
        <p className="mt-1 text-sm">
          {savedAddress?.city ? `${savedAddress.city} · ${savedAddress.pincode}` : "Add your pin code to see delivery dates"}
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isValidPincode(pin)) { toast.error("Enter a valid 6-digit pin code"); return; }
            setPincode(pin.trim());
            setOpen(false);
          }}
        >
          <Input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit pin code" inputMode="numeric" />
          <Button type="submit">Apply</Button>
        </form>
        <Button
          variant="ghost"
          className="mt-2 w-full justify-start"
          disabled={locating}
          onClick={() =>
            locate()
              .then(() => { toast.success("Location found"); setOpen(false); })
              .catch((e: Error) => toast.error(e.message))
          }
        >
          <Crosshair /> Use my current location
        </Button>
      </PopoverContent>
    </Popover>
  );
}
