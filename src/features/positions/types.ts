// A trader's physical position in one commodity.
export interface Position {
  id: string
  commodity: string
  quantityTonnes: number
  location: string
  grade: string
  /** What the trader paid, in rand per tonne. */
  costPerTonne: number
  /** What the trader typed in as the selling price, in rand per tonne. */
  sellPricePerTonne: number | null
  /** The day the trader typed that price, as YYYY-MM-DD. */
  priceDate: string | null
  createdAt: string
  updatedAt: string
}

export interface PositionInput {
  commodity: string
  quantityTonnes: number
  location: string
  grade: string
  costPerTonne: number
  sellPricePerTonne: number | null
  priceDate: string | null
}
