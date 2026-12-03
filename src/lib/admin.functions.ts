import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSuperAdmin } from './admin-auth.functions';
import { ORDER_STATUSES, payoutCanRelease } from './admin-policy';

const uuid = z.string().uuid();
export const adminSnapshot = createServerFn({ method: 'GET' }).middleware([requireSuperAdmin]).handler(async () => {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const results = await Promise.all([
    db.from('products').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('sellers').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('coupons').select('*').order('code').limit(200),
    db.from('hero_banners').select('*').order('created_at', { ascending: false }).limit(100),
    db.from('seller_payouts').select('*').order('eligible_at', { ascending: false }).limit(200),
    db.from('return_requests').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('store_settings').select('*').single(),
    db.rpc('admin_kpis'),
  ]);
  if (results.some(r => r.error)) { console.error('Admin read failed', results.filter(r => r.error).map(r => r.error)); throw new Error('Store records could not be loaded'); }
  const [products, orders, sellers, coupons, banners, payouts, returns, settings, kpis] = results;
  if (!products || !orders || !sellers || !coupons || !banners || !payouts || !returns || !settings || !kpis) throw new Error('Incomplete store response');
  return { products: products.data ?? [], orders: orders.data ?? [], sellers: sellers.data ?? [], coupons: coupons.data ?? [], banners: banners.data ?? [], payouts: payouts.data ?? [], returns: returns.data ?? [], settings: settings.data, kpis: kpis.data };
});

const actionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('productApproval'), id: z.string().max(100), approved: z.boolean(), reason: z.string().max(500).default('') }),
  z.object({ kind: z.literal('orderStatus'), id: uuid, status: z.enum(ORDER_STATUSES) }),
  z.object({ kind: z.literal('codCollected'), id: uuid }),
  z.object({ kind: z.literal('seller'), id: uuid, status: z.enum(['pending','approved','suspended','rejected']), kyc_status: z.enum(['unverified','verified','rejected']), bank_status: z.enum(['unverified','verified','rejected']), commission_percent: z.number().min(0).max(100).nullable() }),
  z.object({ kind: z.literal('settings'), commission_percent: z.number().min(0).max(100) }),
  z.object({ kind: z.literal('payout'), id: uuid, status: z.enum(['released','paid']), reference: z.string().max(150).default('') }),
  z.object({ kind: z.literal('return'), id: uuid, status: z.enum(['approved','rejected','received','resolved']), note: z.string().max(1000).default('') }),
  z.object({ kind: z.literal('coupon'), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/), type: z.enum(['percent','flat']), value: z.number().int().positive(), min_order: z.number().int().nonnegative(), active: z.boolean(), expires_at: z.string().datetime().nullable() }).refine(c => c.type !== 'percent' || c.value <= 90, 'Percent must be at most 90'),
  z.object({ kind: z.literal('banner'), id: uuid.optional(), image_url: z.string().max(2000).url().refine(u => u.startsWith('https://')), headline: z.string().trim().min(1).max(150), cta_label: z.string().trim().min(1).max(40), cta_link: z.string().regex(/^\/(shop|product\/[-a-z0-9]+|about|contact)(\?[^\s]*)?$/), active: z.boolean() }),
  z.object({ kind: z.literal('deleteBanner'), id: uuid }),
]);
export const adminAction = createServerFn({ method: 'POST' }).middleware([requireSuperAdmin])
.inputValidator((input: unknown) => actionSchema.parse(input))
.handler(async ({ data }) => {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  let error: { message: string } | null = null;
  if (data.kind === 'productApproval') {
    const { data: product } = await db.from('products').select('owner_id').eq('id', data.id).single();
    if (!product) throw new Error('Product not found');
    if (data.approved && product.owner_id) {
      const { data: seller } = await db.from('sellers').select('status').eq('user_id', product.owner_id).maybeSingle();
      if (seller && seller.status !== 'approved') throw new Error('Approve the seller before publishing their product');
    }
    ({ error } = await db.from('products').update({ approval_status: data.approved ? 'approved' : 'rejected', active: data.approved, rejection_reason: data.reason }).eq('id', data.id));
  } else if (data.kind === 'orderStatus') {
    ({ error } = await db.rpc('admin_set_order_status', { order_uuid: data.id, next_status: data.status }));
  } else if (data.kind === 'codCollected') {
    const { data: order } = await db.from('orders').select('payment,status').eq('id', data.id).single();
    if (!order || order.payment !== 'cod' || order.status !== 'delivered') throw new Error('Only delivered COD orders can be marked collected');
    ({ error } = await db.from('orders').update({ payment_status: 'paid', paid_at: new Date().toISOString() }).eq('id', data.id));
  } else if (data.kind === 'seller') {
    const { id, kind: _kind, ...row } = data;
    if (row.status === 'approved' && (row.kyc_status !== 'verified' || row.bank_status !== 'verified')) throw new Error('Verify KYC and bank details before approving the seller');
    ({ error } = await db.from('sellers').update(row).eq('user_id', id));
    if (!error) ({ error } = await db.from('products').update({ active: row.status === 'approved' }).eq('owner_id', id).eq('approval_status','approved'));
  } else if (data.kind === 'settings') {
    ({ error } = await db.from('store_settings').update({ commission_percent: data.commission_percent }).eq('id', true));
  } else if (data.kind === 'payout') {
    const { data: payout } = await db.from('seller_payouts').select('*').eq('id', data.id).single();
    if (!payout) throw new Error('Payout not found');
    const { data: requests } = await db.from('return_requests').select('status').eq('order_id', payout.order_id);
    const { data: order } = await db.from('orders').select('payment_status,status').eq('id', payout.order_id).single();
    if (!order || order.status !== 'delivered' || order.payment_status !== 'paid') throw new Error('Order must be delivered and payment collected before payout');
    if (!payoutCanRelease(payout.eligible_at, (requests ?? []).some(r => !['rejected','resolved'].includes(r.status)))) throw new Error('Return window or return request is still open');
    if (payout.status === 'paid') throw new Error('Payout is already recorded as paid');
    if (data.status === 'paid' && (payout.status !== 'released' || !data.reference.trim())) throw new Error('Release the payout and add the bank transfer reference first');
    ({ error } = await db.from('seller_payouts').update({ status: data.status, reference: data.reference, ...(data.status === 'paid' ? { paid_at: new Date().toISOString() } : {}) }).eq('id', data.id));
  } else if (data.kind === 'return') {
    ({ error } = await db.from('return_requests').update({ status: data.status, admin_note: data.note }).eq('id', data.id));
  } else if (data.kind === 'coupon') {
    const { kind: _kind, ...row } = data; ({ error } = await db.from('coupons').upsert(row));
  } else if (data.kind === 'banner') {
    const { kind: _kind, ...row } = data; ({ error } = await db.from('hero_banners').upsert(row));
  } else if (data.kind === 'deleteBanner') {
    ({ error } = await db.from('hero_banners').delete().eq('id', data.id));
  }
  if (error) { console.error('Admin update failed', error); throw new Error('Could not save the update'); }
  return { ok: true };
});
