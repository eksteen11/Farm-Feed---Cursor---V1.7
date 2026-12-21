/**
 * Where a live SAFEX price comes from, from the browser's point of view.
 *
 * The browser asks our own /api/safex-prices route, which reads a free public
 * feed (server side, cached 10 minutes). If that feed is down or a commodity is
 * not on it, we say so plainly instead of showing a number that looks real.
 *
 * When DJ buys a proper feed, only the server route (safexFeed.ts) changes.
 */

export type PriceSourceStatus = 'connected' | 'not_connected'

export interface SafexPrice {
  commodity: string
  /** Contract month as the exchange labels it, for example DEC26. */
  contract: string
  pricePerTonne: number
  /** Last traded time from the feed. */
  tradedAt: string
}

export interface SafexBoard {
  connected: boolean
  source: string
  prices: SafexPrice[]
  message?: string
}

export interface LivePriceResult {
  status: PriceSourceStatus
  /** Only set when status is 'connected'. */
  pricePerTonne: number | null
  /** Only set when status is 'connected'. */
  asOf: string | null
  /** Contract month, only set when status is 'connected'. */
  contract: string | null
  /** Where the number came from. */
  source: string
  /** Shown to the trader when there is no live price. */
  message: string
}

export const LIVE_PRICE_NOT_CONNECTED_MESSAGE =
  'Live SAFEX price not connected right now.'

export async function fetchSafexBoardFromApi(): Promise<SafexBoard> {
  try {
    const response = await fetch('/api/safex-prices')
    if (!response.ok) {
      return {
        connected: false,
        source: 'JSE / SAFEX via Perdigon (15 min delayed)',
        prices: [],
        message: `Price feed answered with ${response.status}.`,
      }
    }
    return (await response.json()) as SafexBoard
  } catch (error) {
    return {
      connected: false,
      source: 'JSE / SAFEX via Perdigon (15 min delayed)',
      prices: [],
      message: error instanceof Error ? error.message : 'Price feed could not be reached.',
    }
  }
}

export async function fetchLivePrice(commodity: string, grade: string): Promise<LivePriceResult> {
  const board = await fetchSafexBoardFromApi()
  const found = board.prices.find((price) => price.commodity === commodity)
  if (!found) {
    return {
      status: 'not_connected',
      pricePerTonne: null,
      asOf: null,
      contract: null,
      source: board.source,
      message: board.message ?? `No live SAFEX price for ${commodity}${grade ? ` ${grade}` : ''}.`,
    }
  }
  return {
    status: 'connected',
    pricePerTonne: found.pricePerTonne,
    asOf: found.tradedAt,
    contract: found.contract,
    source: board.source,
    message: '',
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
