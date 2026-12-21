/**
 * Free SAFEX price source, server side only.
 *
 * Source: the public "Live SAFEX Feed" table on perdigon.co.za
 * (https://www.perdigon.co.za/commodity-prices/), which publishes JSE
 * commodity futures with a 15 minute delay. No key, no account.
 *
 * This is the one place that knows where prices come from. If DJ later buys a
 * proper feed (Farmazone, Oanor, JSE), replace fetchSafexBoard and nothing on
 * the position screen has to change.
 */

import type { LivePriceResult, SafexPrice } from './priceSource'

const SOURCE_URL = 'https://www.perdigon.co.za/commodity-prices/'
const SOURCE_NAME = 'JSE / SAFEX via Perdigon (15 min delayed)'

/** Table label on the public page -> our commodity name. */
const ROW_LABELS: Record<string, string> = {
  'WHITE MAIZE FUTURE': 'White Maize',
  'YELLOW MAIZE FUTURE': 'Yellow Maize',
  'BREAD MILLING WHEAT': 'Wheat',
  'SUNFLOWER SEEDS FUTURE': 'Sunflower',
  'SOYA BEANS FUTURE': 'Soybean',
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

interface RawRow {
  description: string
  contract: string
  tradedAt: string
  price: number
}

function stripTags(value: string): string {
  return value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
}

function parseRows(html: string): RawRow[] {
  const rows: RawRow[] = []
  const rowMatches = html.match(/<tr>[\s\S]*?<\/tr>/g) ?? []
  for (const row of rowMatches) {
    const cells = (row.match(/<td[^>]*>[\s\S]*?<\/td>/g) ?? []).map(stripTags)
    if (cells.length !== 4) continue
    const [description, contract, tradedAt, priceText] = cells
    if (!description || !contract || !tradedAt || !priceText) continue
    const price = Number(priceText.replace(/[^0-9.-]/g, ''))
    if (!Number.isFinite(price)) continue
    rows.push({ description, contract, tradedAt, price })
  }
  return rows
}

/** "DEC26" -> 2026-12-01, or null when the label is not a contract month. */
function contractStart(contract: string): Date | null {
  const match = /^([A-Z]{3})(\d{2})$/.exec(contract.trim().toUpperCase())
  if (!match) return null
  const monthIndex = MONTHS.indexOf(match[1]!)
  if (monthIndex === -1) return null
  return new Date(Date.UTC(2000 + Number(match[2]!), monthIndex, 1))
}

/**
 * Nearest contract that has not expired yet, so a trader sees the front month
 * rather than a contract that already settled.
 */
function nearestContract(rows: RawRow[], commodity: string, now: Date): RawRow | null {
  const candidates = rows
    .filter((row) => ROW_LABELS[row.description] === commodity && contractStart(row.contract))
    .sort((a, b) => contractStart(a.contract)!.getTime() - contractStart(b.contract)!.getTime())
  if (candidates.length === 0) return null
  const currentMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  return candidates.find((row) => contractStart(row.contract)! >= currentMonth) ?? candidates[candidates.length - 1]!
}

export async function fetchSafexBoard(): Promise<{
  connected: boolean
  source: string
  prices: SafexPrice[]
  message?: string
}> {
  try {
    const response = await fetch(SOURCE_URL, {
      next: { revalidate: 600 },
      headers: { 'User-Agent': 'FarmFeed/1.0 (positions board)' },
    })
    if (!response.ok) {
      return {
        connected: false,
        source: SOURCE_NAME,
        prices: [],
        message: `Price feed answered with ${response.status}.`,
      }
    }
    const html = await response.text()
    const rows = parseRows(html)
    const now = new Date()
    const prices: SafexPrice[] = []
    for (const commodity of new Set(Object.values(ROW_LABELS))) {
      const row = nearestContract(rows, commodity, now)
      if (!row) continue
      prices.push({
        commodity,
        contract: row.contract,
        pricePerTonne: row.price,
        tradedAt: row.tradedAt,
      })
    }
    if (prices.length === 0) {
      return {
        connected: false,
        source: SOURCE_NAME,
        prices: [],
        message: 'The price page loaded but no grain prices were found on it.',
      }
    }
    return { connected: true, source: SOURCE_NAME, prices }
  } catch (error) {
    return {
      connected: false,
      source: SOURCE_NAME,
      prices: [],
      message: error instanceof Error ? error.message : 'Price feed could not be reached.',
    }
  }
}

/** Kept for completeness when something wants one commodity at a time. */
export async function fetchSafexPrice(commodity: string, grade: string): Promise<LivePriceResult> {
  const board = await fetchSafexBoard()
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
