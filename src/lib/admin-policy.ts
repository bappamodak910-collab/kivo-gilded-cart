export const SUPER_ADMIN_EMAIL = 'kivo88720@gmail.com';
export const ORDER_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export function isSuperAdminEmail(email: string | undefined): boolean {
  return email?.toLowerCase() === SUPER_ADMIN_EMAIL;
}
export function payoutCanRelease(eligibleAt: string, returnOpen: boolean, now = Date.now()): boolean {
  return !returnOpen && new Date(eligibleAt).getTime() <= now;
}
export function commissionAmounts(gross: number, percent: number) {
  const commission = Math.round(gross * percent / 100);
  return { commission, net: gross - commission };
}
