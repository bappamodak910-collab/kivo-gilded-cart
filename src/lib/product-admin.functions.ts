import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const image = z.string().max(400_000).refine((u) => (u.startsWith("/") && !u.startsWith("//")) || /^data:image\/(jpeg|png|webp);base64,/.test(u), "Invalid photo");
const productInput = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,100}$/),
  name: z.string().trim().min(1).max(120),
  category: z.enum(["t-shirts", "shirts", "oversized"]),
  price: z.number().int().min(1).max(1_000_000),
  mrp: z.number().int().min(1).max(1_000_000),
  images: z.array(image).min(1).max(4),
  description: z.string().max(2000),
  fabric: z.string().max(500),
  sizes: z.array(z.enum(["S", "M", "L", "XL"])).min(1),
  stock: z.number().int().min(0).max(100_000),
  seller: z.string().trim().min(1).max(100),
  isNew: z.boolean().optional(),
  isTrending: z.boolean().optional(),
}).refine((p) => p.mrp >= p.price, "Original price can't be lower than selling price");

async function rolesOf(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  return new Set(data.map((r) => r.role));
}

/** Admin edits any product; a seller edits only products they own. */
export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => productInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await rolesOf(context.userId);
    const isAdmin = roles.has("admin");
    if (!isAdmin && !roles.has("seller")) throw new Error("Sign in with an admin or seller Gmail to save products.");
    const { data: existing, error: readError } = await supabaseAdmin.from("products").select("owner_id").eq("id", data.id).maybeSingle();
    if (readError) throw readError;
    if (existing && !isAdmin && existing.owner_id !== context.userId) throw new Error("You can only edit your own products.");
    const row = {
      id: data.id, name: data.name, category: data.category, price: data.price, mrp: data.mrp, images: data.images,
      description: data.description, fabric: data.fabric, sizes: data.sizes, stock: data.stock, seller: data.seller,
      is_new: data.isNew ?? false, is_trending: data.isTrending ?? false, active: true, updated_at: new Date().toISOString(),
      ...(existing ? {} : { owner_id: context.userId }),
    };
    const { error } = await supabaseAdmin.from("products").upsert(row);
    if (error) throw error;
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await rolesOf(context.userId);
    let q = supabaseAdmin.from("products").update({ active: false, updated_at: new Date().toISOString() }).eq("id", data.id);
    if (!roles.has("admin")) {
      if (!roles.has("seller")) throw new Error("Not allowed");
      q = q.eq("owner_id", context.userId);
    }
    const { error } = await q;
    if (error) throw error;
    return { ok: true };
  });

/** Gives a verified Gmail user the seller role. */
export const registerSeller = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ shopName: z.string().trim().min(2).max(100), phone: z.string().regex(/^[6-9]\d{9}$/) }).optional().parse(d))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data) {
      const { error: metaError } = await supabaseAdmin.auth.admin.updateUserById(context.userId, { user_metadata: { shop_name: data.shopName, shop_phone: data.phone } });
      if (metaError) throw metaError;
    }
    const { error } = await supabaseAdmin.from("user_roles").upsert({ user_id: context.userId, role: "seller" }, { onConflict: "user_id,role" });
    if (error) throw error;
    return { ok: true };
  });

/** The first signed-in user to claim it becomes the store owner; afterwards nobody else can. */
export const claimOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count, error } = await supabaseAdmin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if (error) throw error;
    if ((count ?? 0) > 0) {
      const roles = await rolesOf(context.userId);
      return { isAdmin: roles.has("admin") };
    }
    const { error: insertError } = await supabaseAdmin.from("user_roles").insert({ user_id: context.userId, role: "admin" });
    if (insertError) throw insertError;
    return { isAdmin: true };
  });

/** Tells the seller portal whether the signed-in user already has the seller role. */
export const getSellerStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await rolesOf(context.userId);
    const { data } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    return {
      isSeller: roles.has("seller"),
      email: data.user?.email ?? "",
      shopName: str(meta["shop_name"]),
      shopPhone: str(meta["shop_phone"]),
    };
  });
