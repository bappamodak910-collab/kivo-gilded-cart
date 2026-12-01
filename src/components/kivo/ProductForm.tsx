import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES } from "@/lib/products";
import type { Category, Product, Size } from "@/lib/types";
import { cn } from "@/lib/utils";

const SIZES: Size[] = ["S", "M", "L", "XL"];

/** Shrinks a photo so the preview can keep it in the browser. */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that photo"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file isn't a photo"));
      img.onload = () => {
        const scale = Math.min(1, 800 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ProductForm({ seller, onSave, submitLabel = "Publish product" }: { seller: string; onSave: (p: Product) => Promise<void> | void; submitLabel?: string }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("t-shirts");
  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [stock, setStock] = useState("10");
  const [sizes, setSizes] = useState<Size[]>(["S", "M", "L", "XL"]);
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName(""); setPrice(""); setMrp(""); setStock("10"); setDescription(""); setImages([]);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const p = Number(price), m = Number(mrp || price), s = Number(stock);
        if (!name.trim()) { toast.error("Add a product name"); return; }
        if (!images.length) { toast.error("Add at least one photo"); return; }
        if (!(p > 0)) { toast.error("Add a selling price"); return; }
        if (m < p) { toast.error("Original price can't be lower than selling price"); return; }
        if (!sizes.length) { toast.error("Pick at least one size"); return; }
        setSaving(true);
        try {
        await onSave({
          id: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36),
          name: name.trim(),
          category,
          price: p,
          mrp: m,
          stock: Math.max(0, Math.floor(s || 0)),
          sizes,
          images,
          description: description.trim() || "Fresh from " + seller + ".",
          fabric: "See seller description.",
          seller,
          isNew: true,
        });
        reset();
        } catch (err) {
          toast.error(err instanceof Error && err.message.length < 160 ? err.message : "Couldn't save the product. Try again.");
        } finally { setSaving(false); }
      }}
    >
      <div>
        <span className="text-xs font-bold">Photos</span>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {images.map((src, i) => (
            <div key={i} className="relative size-20 overflow-hidden rounded-sm border border-border">
              <img src={src} alt="" className="size-full object-cover" />
              <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute top-1 right-1 rounded-full bg-background/90 p-0.5" aria-label="Remove photo">
                <X className="size-3" />
              </button>
            </div>
          ))}
          <label className="grid size-20 cursor-pointer place-items-center rounded-sm border border-dashed border-gold/70 text-gold hover:bg-accent">
            <ImagePlus className="size-5" />
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []).slice(0, 4);
                try {
                  const urls = await Promise.all(files.map(readImage));
                  setImages((cur) => [...cur, ...urls].slice(0, 4));
                } catch (err) {
                  toast.error((err as Error).message);
                }
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>
      <label className="block">
        <span className="text-xs font-bold">Product name</span>
        <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Black Polo Tee" />
      </label>
      <div>
        <span className="text-xs font-bold">Category</span>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== "new").map((c) => (
            <button key={c.id} type="button" onClick={() => setCategory(c.id)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", category === c.id ? "border-ink bg-ink text-ink-foreground" : "border-border")}>
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <label className="block"><span className="text-xs font-bold">Price ₹</span><Input className="mt-1" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} /></label>
        <label className="block"><span className="text-xs font-bold">Original ₹</span><Input className="mt-1" inputMode="numeric" value={mrp} onChange={(e) => setMrp(e.target.value.replace(/\D/g, ""))} /></label>
        <label className="block"><span className="text-xs font-bold">Stock</span><Input className="mt-1" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} /></label>
      </div>
      <div>
        <span className="text-xs font-bold">Sizes</span>
        <div className="mt-1.5 flex gap-2">
          {SIZES.map((s) => (
            <button key={s} type="button" onClick={() => setSizes(sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s])} className={cn("h-10 w-12 rounded-sm border text-sm font-bold", sizes.includes(s) ? "border-ink bg-ink text-ink-foreground" : "border-border text-muted-foreground")}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="text-xs font-bold">Description</span>
        <Textarea className="mt-1" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Fabric, fit, anything buyers should know" />
      </label>
      <Button type="submit" variant="gold" size="xl" className="w-full" disabled={saving}>{saving && <Loader2 className="animate-spin" />} {submitLabel}</Button>
    </form>
  );
}
