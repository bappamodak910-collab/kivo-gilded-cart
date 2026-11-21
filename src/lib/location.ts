import type { Address } from "./types";

export type DetectedLocation = Pick<Address, "line" | "city" | "pincode" | "lat" | "lon">;

export function detectLocation(): Promise<DetectedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location isn't available on this device"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1`,
            { headers: { Accept: "application/json" } },
          );
          const data = (await res.json()) as {
            display_name?: string;
            address?: Record<string, string | undefined>;
          };
          const a = data.address ?? {};
          const city = a["city"] ?? a["town"] ?? a["village"] ?? a["state_district"] ?? "";
          const line = [a["house_number"], a["road"], a["suburb"] ?? a["neighbourhood"]]
            .filter(Boolean)
            .join(", ");
          resolve({ lat, lon, city, pincode: (a["postcode"] ?? "").replace(/\s/g, ""), line });
        } catch {
          resolve({ lat, lon, city: "", pincode: "", line: "" });
        }
      },
      (err) => reject(new Error(err.code === 1 ? "Location permission was denied" : "Couldn't find your location")),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  });
}
