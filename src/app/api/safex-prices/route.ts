import { NextResponse } from 'next/server'
import { fetchSafexBoard } from '@/features/positions/safexFeed'

// Prices are delayed 15 minutes upstream, so caching for 10 minutes is plenty
// and keeps the friendly third-party page from being hammered.
export const revalidate = 600

export async function GET() {
  const board = await fetchSafexBoard()
  return NextResponse.json(board, {
    headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' },
  })
}
