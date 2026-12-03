import { createServerFn, createMiddleware } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isSuperAdminEmail } from './admin-policy';

export const requireSuperAdmin = createMiddleware({ type: 'function' })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const { data, error } = await context.supabase.auth.getUser();
    if (error || !data.user || !isSuperAdminEmail(data.user.email) || !data.user.email_confirmed_at || !data.user.identities?.some(i => i.provider === 'google')) throw new Error('Forbidden');
    const { data: allowed, error: roleError } = await context.supabase.rpc('is_super_admin');
    if (roleError || !allowed) throw new Error('Forbidden');
    return next();
  });

// Provision only the server-verified, Google-authenticated allowlisted identity.
export const authorizeAdmin = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.auth.getUser();
    if (error || !data.user || !isSuperAdminEmail(data.user.email) || !data.user.email_confirmed_at || !data.user.identities?.some(i => i.provider === 'google')) return { allowed: false };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error: saveError } = await supabaseAdmin.from('user_roles').upsert({ user_id: context.userId, role: 'admin' }, { onConflict: 'user_id,role' });
    if (saveError) throw new Error('Admin access could not be verified');
    return { allowed: true };
  });
