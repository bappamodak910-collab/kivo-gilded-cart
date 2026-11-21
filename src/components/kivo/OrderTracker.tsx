import { Check } from "lucide-react";
import type { Order } from "@/lib/types";
import { STATUS_STEPS } from "@/lib/store";
import { cn } from "@/lib/utils";

// KIVO dispatch hub (Kolkata) for the preview map.
const HUB = { lat: 22.5726, lon: 88.3639 };

export function StatusTimeline({ order }: { order: Order }) {
  const current = STATUS_STEPS.findIndex((s) => s.id === order.status);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {STATUS_STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step.id} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={cn("h-0.5 flex-1", i === 0 ? "opacity-0" : done ? "bg-gold" : "bg-border")} />
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-xs",
                  done ? "border-gold bg-gold text-gold-foreground" : "border-border bg-card text-muted-foreground",
                  i === current && "ring-4 ring-gold/25",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("h-0.5 flex-1", i === STATUS_STEPS.length - 1 ? "opacity-0" : i < current ? "bg-gold" : "bg-border")} />
            </div>
            <span className={cn("mt-2 text-[0.68rem] leading-tight", done ? "font-semibold" : "text-muted-foreground")}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function TrackingMap({ order }: { order: Order }) {
  const dest = {
    lat: order.address.lat ?? HUB.lat + 0.04,
    lon: order.address.lon ?? HUB.lon + 0.05,
  };
  const progress: Record<Order["status"], number> = {
    placed: 0,
    accepted: 0,
    packed: 0.1,
    out_for_delivery: 0.65,
    delivered: 1,
  };
  const t = progress[order.status];
  const parcel = { lat: HUB.lat + (dest.lat - HUB.lat) * t, lon: HUB.lon + (dest.lon - HUB.lon) * t };
  const pad = Math.max(Math.abs(dest.lat - HUB.lat), Math.abs(dest.lon - HUB.lon), 0.02) * 0.6;
  const bbox = [
    Math.min(HUB.lon, dest.lon) - pad,
    Math.min(HUB.lat, dest.lat) - pad,
    Math.max(HUB.lon, dest.lon) + pad,
    Math.max(HUB.lat, dest.lat) + pad,
  ].join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${parcel.lat},${parcel.lon}`;
  return (
    <div className="overflow-hidden rounded-sm border border-border">
      <iframe title="Parcel location" src={src} className="h-64 w-full" loading="lazy" />
      <div className="flex items-center justify-between bg-secondary px-3 py-2 text-xs">
        <span className="font-semibold">
          {order.status === "delivered"
            ? "Delivered to your address"
            : order.status === "out_for_delivery"
              ? "Your parcel is on the way"
              : "Parcel at KIVO hub, Kolkata"}
        </span>
        <span className="text-muted-foreground">Pin shows parcel</span>
      </div>
    </div>
  );
}
