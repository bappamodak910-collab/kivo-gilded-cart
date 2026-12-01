import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

const errText = (e: unknown) => (e instanceof Error && e.message.length < 160 ? e.message : "Couldn't save. Please sign in again and retry.");

/** Edits a live product's name and details; saves to the online catalog. */
export function ProductQuickEdit({ product }: { product: Product }) {
  const { upsertProduct, removeProduct } = useStore();
  const [f, setF] = useState({ name: product.name, description: product.description, price: String(product.price), mrp: String(product.mrp), stock: String(product.stock) });
  const [busy, setBusy] = useState<"" | "save" | "delete">("");
  useEffect(() => setF({ name: product.name, description: product.description, price: String(product.price), mrp: String(product.mrp), stock: String(product.stock) }), [product]);
  const num = (k: "price" | "mrp" | "stock") => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") });

  const save = async () => {
    const price = Number(f.price), mrp = Number(f.mrp || f.price);
    if (!f.name.trim()) { toast.error("Add a product name"); return; }
    if (!(price > 0)) { toast.error("Add a selling price"); return; }
    if (mrp < price) { toast.error("Original price can't be lower than selling price"); return; }
    setBusy("save");
    try {
      await upsertProduct({ ...product, name: f.name.trim(), description: f.description.trim(), price, mrp, stock: Number(f.stock) || 0 });
      toast.success(`${f.name.trim()} saved`);
    } catch (e) { toast.error(errText(e)); } finally { setBusy(""); }
  };
  const remove = async () => {
    setBusy("delete");
    try { await removeProduct(product.id); toast.success("Product removed"); } catch (e) { toast.error(errText(e)); setBusy(""); }
  };

  return (
    <div className="flex gap-3 p-3">
      <img src={product.images[0]} alt={product.name} className="size-16 shrink-0 rounded-sm object-cover" />
      <div className="min-w-0 flex-1 space-y-2">
        <Input aria-label="Product name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="h-9 font-semibold" />
        <Textarea aria-label="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="min-h-14 text-xs" />
        <div className="grid grid-cols-3 gap-2">
          <label><span className="text-[0.6rem] font-bold tracking-widest text-muted-foreground uppercase">Price</span><Input className="h-8" inputMode="numeric" value={f.price} onChange={num("price")} /></label>
          <label><span className="text-[0.6rem] font-bold tracking-widest text-muted-foreground uppercase">MRP</span><Input className="h-8" inputMode="numeric" value={f.mrp} onChange={num("mrp")} /></label>
          <label><span className="text-[0.6rem] font-bold tracking-widest text-muted-foreground uppercase">Stock</span><Input className="h-8" inputMode="numeric" value={f.stock} onChange={num("stock")} /></label>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs text-muted-foreground">{product.seller}</p>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => void remove()} aria-label={`Remove ${product.name}`}>{busy === "delete" ? <Loader2 className="animate-spin" /> : <Trash2 />}</Button>
            <Button size="sm" variant="gold" disabled={!!busy} onClick={() => void save()}>{busy === "save" && <Loader2 className="animate-spin" />} Save</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
