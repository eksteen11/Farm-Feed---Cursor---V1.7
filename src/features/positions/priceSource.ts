/**
 * Where a live market price would come from.
 *
 * No live SAFEX feed is connected yet: every provider needs a paid key
 * (Farmazone, Oanor) or a signed data agreement (JSE). Rather than show a
 * number that looks real, this returns "not connected" and the screen
 * prints a plain sentence instead.
 *
 * When a key is bought, replace the body of fetchLivePrice with a real call
 * and nothing else on the position screen has to change.
 */

export type PriceSourceStatus = 'connected' | 'not_connected'

export interface LivePriceResult {
  status: PriceSourceStatus
  /** Only set when status is 'connected'. */
  pricePerTonne: number | null
  /** Only set when status is 'connected'. */
  asOf: string | null
  /** Shown to the trader when there is no live price. */
  message: string
}

export const LIVE_PRICE_NOT_CONNECTED_MESSAGE =
  'Live SAFEX price not connected yet.'

export async function fetchLivePrice(
  _commodity: string,
  _grade: string
): Promise<LivePriceResult> {
  // Intentionally no network call and no placeholder value.
  return {
    status: 'not_connected',
    pricePerTonne: null,
    asOf: null,
    message: LIVE_PRICE_NOT_CONNECTED_MESSAGE,
  }
}

export interface MarginResult {
  /** Rand per tonne, or null when there is no typed price yet. */
  marginPerTonne: number | null
  /** Rand, or null when there is no typed price yet. */
  totalMargin: number | null
  /** What the whole position cost, in rand. */
  totalCost: number
}

/**
 * Margin is typed selling price minus cost, times quantity.
 * No market data involved, so this always works.
 */
export function calculateMargin(
  costPerTonne: number,
  sellPricePerTonne: number | null,
  quantityTonnes: number
): MarginResult {
  const totalCost = costPerTonne * quantityTonnes
  if (sellPricePerTonne === null || Number.isNaN(sellPricePerTonne)) {
    return { marginPerTonne: null, totalMargin: null, totalCost }
  }
  const marginPerTonne = sellPricePerTonne - costPerTonne
  return {
    marginPerTonne,
    totalMargin: marginPerTonne * quantityTonnes,
    totalCost,
  }
}
