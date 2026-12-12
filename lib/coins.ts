import { supabase } from './supabase';

/**
 * Noor Coins — the site's reward currency. Customers earn them when an order
 * is confirmed Paid (coins per product are set by the admin), and can redeem
 * them as a discount at checkout. Named "Noor" (light) rather than "Hadia"
 * (the existing term for a voluntary spiritual-service gift) to avoid
 * confusion between the two.
 */
export const COIN_NAME = 'Noor Coins';
export const COIN_NAME_SINGULAR = 'Noor Coin';

/** 1 coin = this many units of a given currency, until the admin sets a real rate. */
export const DEFAULT_COIN_VALUE = 1;

/** currency code (e.g. "USD", "PKR") -> value of 1 coin in that currency. */
export type CoinSettings = Record<string, number>;

/** Reads every configured conversion rate from `coin_settings`, as a currency->value map. */
export async function fetchCoinSettings(): Promise<CoinSettings> {
  try {
    const { data, error } = await supabase.from('coin_settings').select('currency, coin_value');
    if (error || !data) return {};
    const map: CoinSettings = {};
    data.forEach((row: any) => {
      if (row.currency) map[row.currency] = Number(row.coin_value) || DEFAULT_COIN_VALUE;
    });
    return map;
  } catch (e) {
    console.warn('Failed to load Noor Coins settings:', e);
    return {};
  }
}

/** The configured (or default) value of 1 coin in `currency`. */
export function coinValueFor(settings: CoinSettings, currency?: string): number {
  const code = currency || 'USD';
  return settings[code] || DEFAULT_COIN_VALUE;
}

/** How much `coins` of this currency's coins are worth, in that currency. */
export function coinsToAmount(coins: number, settings: CoinSettings, currency?: string): number {
  return Math.max(0, coins) * coinValueFor(settings, currency);
}

/** The most coins that can be applied toward a given monetary amount, rounded down. */
export function maxRedeemableCoins(amount: number, settings: CoinSettings, currency?: string): number {
  const value = coinValueFor(settings, currency);
  if (value <= 0) return 0;
  return Math.max(0, Math.floor(amount / value));
}

export function formatCoins(n: number): string {
  return `${Math.max(0, Math.round(n)).toLocaleString()} ${Math.abs(n) === 1 ? COIN_NAME_SINGULAR : COIN_NAME}`;
}

/** Sums a user's full Noor Coins ledger into a spendable balance. */
export async function fetchCoinBalance(userId: string): Promise<number> {
  try {
    const { data, error } = await supabase
      .from('noor_coin_ledger')
      .select('amount')
      .eq('user_id', userId);
    if (error || !data) return 0;
    return data.reduce((sum: number, row: any) => sum + (Number(row.amount) || 0), 0);
  } catch (e) {
    console.warn('Failed to load Noor Coins balance:', e);
    return 0;
  }
}

/** One row of the ledger — a single earn, redeem, or manual admin adjustment. */
export interface CoinLedgerEntry {
  id: string;
  created_at: string;
  order_id: string | null;
  type: 'earn' | 'redeem' | 'adjust';
  amount: number;
  note: string | null;
}

export async function fetchCoinHistory(userId: string, limit = 25): Promise<CoinLedgerEntry[]> {
  try {
    const { data, error } = await supabase
      .from('noor_coin_ledger')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data as CoinLedgerEntry[];
  } catch (e) {
    console.warn('Failed to load Noor Coins history:', e);
    return [];
  }
}

/** Whether a product's limited-time bonus-coins promo is still running. */
export function isCoinsPromoActive(product: { coinsPromoEnd?: string | null }): boolean {
  if (!product.coinsPromoEnd) return false;
  const end = new Date(product.coinsPromoEnd).getTime();
  return !isNaN(end) && end > Date.now();
}

/** Coins earned per unit right now: the base reward, plus the bonus while its promo is still active. */
export function effectiveCoinsReward(product: {
  coinsReward?: number;
  coinsPromoBonus?: number;
  coinsPromoEnd?: string | null;
}): number {
  const base = Number(product.coinsReward) || 0;
  const bonus = isCoinsPromoActive(product) ? Number(product.coinsPromoBonus) || 0 : 0;
  return base + bonus;
}

/** Coins earned for one order's line items (each a Product-shaped object with `coinsReward` and `quantity`). */
export function computeCoinsEarned(
  items: Array<{ coinsReward?: number; coinsPromoBonus?: number; coinsPromoEnd?: string | null; quantity?: number; isMeta?: boolean }>,
): number {
  return items.reduce((sum, item) => {
    if (item.isMeta) return sum;
    const perUnit = effectiveCoinsReward(item);
    const qty = Number(item.quantity) || 1;
    return sum + perUnit * qty;
  }, 0);
}

/**
 * Credits coins for a now-Paid order, guarded against double-crediting (checks
 * for an existing 'earn' ledger row for this order first) since an order can
 * be viewed/saved multiple times after being marked Paid.
 */
export async function creditCoinsForOrder(orderId: string, userId: string, items: any[]): Promise<void> {
  const coins = computeCoinsEarned(items);
  if (coins <= 0 || !userId) return;

  try {
    const { data: existing } = await supabase
      .from('noor_coin_ledger')
      .select('id')
      .eq('order_id', orderId)
      .eq('type', 'earn')
      .maybeSingle();
    if (existing) return; // already credited

    await supabase.from('noor_coin_ledger').insert([
      {
        user_id: userId,
        order_id: orderId,
        type: 'earn',
        amount: coins,
        note: `Earned on order ${orderId}`,
      },
    ]);
  } catch (e) {
    console.warn('Failed to credit Noor Coins for order:', e);
  }
}

/**
 * Same as creditCoinsForOrder, but for the admin panel crediting a DIFFERENT
 * customer's ledger (e.g. marking a JazzCash order "Paid") — noor_coin_ledger's
 * RLS only lets a user touch rows where auth.uid() === that row's user_id, so
 * this has to go through the server's secret-key route instead.
 */
export async function creditCoinsForOrderAsAdmin(
  orderId: string,
  userId: string,
  items: any[],
  adminToken: string,
): Promise<void> {
  const coins = computeCoinsEarned(items);
  if (coins <= 0 || !userId) return;
  try {
    const res = await fetch('/api/admin/credit-order-coins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ orderId, userId, coins }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      console.warn('Failed to credit Noor Coins for order:', data?.error);
    }
  } catch (e) {
    console.warn('Failed to credit Noor Coins for order:', e);
  }
}
