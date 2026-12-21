'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSupabaseStore } from '@/store/useSupabaseStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/Card'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import {
  ArrowLeft,
  Briefcase,
  Calculator,
  Info,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDate } from '@/shared/utils/utils'
import type { Position, PositionInput } from '@/features/positions/types'
import {
  createPosition,
  deletePosition,
  listPositions,
  updatePosition,
} from '@/features/positions/positionStore'
import {
  LIVE_PRICE_NOT_CONNECTED_MESSAGE,
  calculateMargin,
  fetchSafexBoardFromApi,
  type SafexBoard,
} from '@/features/positions/priceSource'

const COMMODITIES = [
  'Yellow Maize',
  'White Maize',
  'Wheat',
  'Sunflower',
  'Soybean Meal',
  'Other',
]

const EMPTY_FORM = {
  commodity: 'Yellow Maize',
  quantityTonnes: '',
  location: '',
  grade: '',
  costPerTonne: '',
  sellPricePerTonne: '',
  priceDate: '',
}

type FormState = typeof EMPTY_FORM

function rand(value: number): string {
  return `R${value.toLocaleString('en-ZA', { maximumFractionDigits: 2 })}`
}

export default function PositionsPage() {
  const { currentUser, getCurrentUser } = useSupabaseStore()
  const [isClient, setIsClient] = useState(false)
  const [positions, setPositions] = useState<Position[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [board, setBoard] = useState<SafexBoard | null>(null)

  useEffect(() => {
    setIsClient(true)
    getCurrentUser()
    setPositions(listPositions())
    let cancelled = false
    fetchSafexBoardFromApi().then((result) => {
      if (!cancelled) setBoard(result)
    })
    return () => {
      cancelled = true
    }
  }, [])

  function marketPriceFor(commodity: string) {
    return board?.prices.find((price) => price.commodity === commodity) ?? null
  }

  const boardConnected = board?.connected === true && board.prices.length > 0

  const totals = useMemo(() => {
    let quantity = 0
    let cost = 0
    let margin = 0
    let priced = 0
    for (const position of positions) {
      const result = calculateMargin(
        position.costPerTonne,
        position.sellPricePerTonne,
        position.quantityTonnes
      )
      quantity += position.quantityTonnes
      cost += result.totalCost
      if (result.totalMargin !== null) {
        margin += result.totalMargin
        priced += 1
      }
    }
    return { quantity, cost, margin, priced, total: positions.length }
  }, [positions])

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormError(null)
  }

  function openNewForm() {
    resetForm()
    setShowForm(true)
  }

  function openEditForm(position: Position) {
    setForm({
      commodity: position.commodity,
      quantityTonnes: String(position.quantityTonnes),
      location: position.location,
      grade: position.grade,
      costPerTonne: String(position.costPerTonne),
      sellPricePerTonne:
        position.sellPricePerTonne === null ? '' : String(position.sellPricePerTonne),
      priceDate: position.priceDate ?? '',
    })
    setEditingId(position.id)
    setFormError(null)
    setShowForm(true)
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const quantity = Number(form.quantityTonnes)
    const cost = Number(form.costPerTonne)
    const sellPrice = form.sellPricePerTonne.trim() === '' ? null : Number(form.sellPricePerTonne)

    if (!form.commodity.trim()) return setFormError('Choose a commodity.')
    if (!form.location.trim()) return setFormError('Add the location of the stock.')
    if (!Number.isFinite(quantity) || quantity <= 0) return setFormError('Quantity must be more than zero tonnes.')
    if (!Number.isFinite(cost) || cost < 0) return setFormError('Cost per tonne must be zero or more.')
    if (sellPrice !== null && (!Number.isFinite(sellPrice) || sellPrice < 0)) {
      return setFormError('Selling price must be zero or more, or leave it empty.')
    }
    if (sellPrice !== null && !form.priceDate) {
      return setFormError('Add the date you typed the selling price.')
    }

    const input: PositionInput = {
      commodity: form.commodity.trim(),
      quantityTonnes: quantity,
      location: form.location.trim(),
      grade: form.grade.trim() || 'Ungraded',
      costPerTonne: cost,
      sellPricePerTonne: sellPrice,
      priceDate: sellPrice === null ? null : form.priceDate,
    }

    if (editingId) {
      const updated = updatePosition(editingId, input)
      if (!updated) {
        setFormError('That position could not be found.')
        return
      }
      toast.success('Position updated')
    } else {
      createPosition(input)
      toast.success('Position added')
    }

    setPositions(listPositions())
    setShowForm(false)
    resetForm()
  }

  function handleDelete(position: Position) {
    const ok = deletePosition(position.id)
    if (ok) {
      setPositions(listPositions())
      toast.success('Position removed')
    } else {
      toast.error('Position could not be removed')
    }
  }

  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl font-semibold text-gray-600">Loading your positions...</div>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Please log in to view your positions</h1>
          <Link href="/login">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link href="/dashboard" className="inline-flex items-center text-sm text-gray-600 hover:text-primary-600">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <Briefcase className="w-7 h-7 mr-3 text-primary-600" />
              Position Board
            </h1>
            <p className="text-gray-600 mt-2">
              What you hold, what it cost, and the margin at the price you type in.
            </p>
          </div>
          <Button onClick={openNewForm}>
            <Plus className="w-4 h-4 mr-2" />
            Add Position
          </Button>
        </div>

        {/* Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-gray-600">Total stock</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {totals.quantity.toLocaleString('en-ZA')} tonnes
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-gray-600">Total cost</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{rand(totals.cost)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-gray-600">Margin on typed prices</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  totals.priced === 0
                    ? 'text-gray-400'
                    : totals.margin >= 0
                    ? 'text-primary-600'
                    : 'text-secondary-600'
                }`}
              >
                {totals.priced === 0 ? 'No prices typed yet' : rand(totals.margin)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {totals.priced} of {totals.total} positions have a typed price
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Form */}
        {showForm && (
          <Card variant="elevated" className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{editingId ? 'Edit position' : 'Add position'}</CardTitle>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    resetForm()
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  aria-label="Close form"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="commodity" className="block text-sm font-medium text-gray-700 mb-1">
                      Commodity
                    </label>
                    <select
                      id="commodity"
                      value={form.commodity}
                      onChange={(event) => setForm({ ...form, commodity: event.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/10 focus:border-primary-500"
                    >
                      {COMMODITIES.map((commodity) => (
                        <option key={commodity} value={commodity}>
                          {commodity}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    id="quantity"
                    name="quantity"
                    label="Quantity (tonnes)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.quantityTonnes}
                    onChange={(event) => setForm({ ...form, quantityTonnes: event.target.value })}
                  />
                  <Input
                    id="location"
                    name="location"
                    label="Location"
                    placeholder="e.g. Bothaville"
                    value={form.location}
                    onChange={(event) => setForm({ ...form, location: event.target.value })}
                  />
                  <Input
                    id="grade"
                    name="grade"
                    label="Grade"
                    placeholder="e.g. Grade 1"
                    value={form.grade}
                    onChange={(event) => setForm({ ...form, grade: event.target.value })}
                  />
                  <Input
                    id="cost"
                    name="cost"
                    label="My cost (R per tonne)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.costPerTonne}
                    onChange={(event) => setForm({ ...form, costPerTonne: event.target.value })}
                  />
                  <Input
                    id="sellPrice"
                    name="sellPrice"
                    label="Selling price I typed (R per tonne)"
                    type="number"
                    min="0"
                    step="0.01"
                    helperText="Leave empty until you have a price."
                    value={form.sellPricePerTonne}
                    onChange={(event) => setForm({ ...form, sellPricePerTonne: event.target.value })}
                  />
                  <Input
                    id="priceDate"
                    name="priceDate"
                    label="Date I typed that price"
                    type="date"
                    value={form.priceDate}
                    onChange={(event) => setForm({ ...form, priceDate: event.target.value })}
                  />
                </div>

                {formError && (
                  <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button type="submit" className="flex-1">
                    {editingId ? 'Save Changes' : 'Add Position'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setShowForm(false)
                      resetForm()
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Live SAFEX prices */}
        {boardConnected && board ? (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Live SAFEX prices</CardTitle>
                <span className="text-xs text-gray-500">{board.source}</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {board.prices.map((price) => (
                  <div
                    key={price.commodity}
                    className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
                  >
                    <p className="text-xs text-gray-500">
                      {price.commodity} · {price.contract}
                    </p>
                    <p className="text-lg font-semibold text-gray-900">
                      {rand(price.pricePerTonne)}/t
                    </p>
                    <p className="text-xs text-gray-500">traded {price.tradedAt}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-3">
                Nearest contract, as published by the public feed with a 15 minute delay. You still
                type your own selling price below. These numbers are for reference and do not
                change your margin.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex items-start bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-6">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-blue-900">
                {board && board.message ? board.message : LIVE_PRICE_NOT_CONNECTED_MESSAGE}
              </p>
              <p className="text-sm text-blue-800 mt-1">
                Margin is worked out only from the price you type in. No market price is shown
                until the feed answers.
              </p>
            </div>
          </div>
        )}

        {/* Positions */}
        {positions.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center">
              <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h2 className="text-lg font-medium text-gray-900 mb-2">No positions yet</h2>
              <p className="text-gray-600 mb-4">
                Add your first load with its cost, then type a selling price to see your margin.
              </p>
              <Button onClick={openNewForm}>
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Position
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {positions.map((position) => {
              const margin = calculateMargin(
                position.costPerTonne,
                position.sellPricePerTonne,
                position.quantityTonnes
              )
              const market = marketPriceFor(position.commodity)
              return (
                <Card key={position.id}>
                  <CardContent className="p-5">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{position.commodity}</h3>
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                            {position.grade}
                          </span>
                          <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded-full text-xs font-medium">
                            {position.location}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                          <div>
                            <p className="text-gray-500">Quantity</p>
                            <p className="font-medium text-gray-900">
                              {position.quantityTonnes.toLocaleString('en-ZA')} t
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">My cost</p>
                            <p className="font-medium text-gray-900">{rand(position.costPerTonne)}/t</p>
                          </div>
                          <div>
                            <p className="text-gray-500">My typed price</p>
                            <p className="font-medium text-gray-900">
                              {position.sellPricePerTonne === null
                                ? 'Not typed yet'
                                : `${rand(position.sellPricePerTonne)}/t`}
                            </p>
                            {position.sellPricePerTonne !== null && (
                              <p className="text-xs text-gray-500">
                                typed {formatDate(position.priceDate)}
                              </p>
                            )}
                          </div>
                          <div>
                            <p className="text-gray-500">Margin</p>
                            {margin.totalMargin === null ? (
                              <p className="font-medium text-gray-400">Needs a price</p>
                            ) : (
                              <>
                                <p
                                  className={`font-semibold ${
                                    margin.totalMargin >= 0 ? 'text-primary-600' : 'text-secondary-600'
                                  }`}
                                >
                                  {rand(margin.totalMargin)}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {rand(margin.marginPerTonne ?? 0)}/t
                                </p>
                              </>
                            )}
                          </div>
                          <div>
                            <p className="text-gray-500">SAFEX now</p>
                            {market ? (
                              <>
                                <p className="font-medium text-gray-900">
                                  {rand(market.pricePerTonne)}/t
                                </p>
                                <p className="text-xs text-gray-500">
                                  {market.contract} · {market.pricePerTonne >= position.costPerTonne
                                    ? `${rand(market.pricePerTonne - position.costPerTonne)}/t above your cost`
                                    : `${rand(position.costPerTonne - market.pricePerTonne)}/t below your cost`}
                                </p>
                              </>
                            ) : (
                              <p className="font-medium text-gray-400">No quote for this one</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex lg:flex-col gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditForm(position)}
                          aria-label={`Edit ${position.commodity}`}
                        >
                          <Pencil className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDelete(position)}
                          aria-label={`Delete ${position.commodity}`}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* How the numbers work */}
        <div className="mt-8 flex items-start bg-gray-100 rounded-xl px-4 py-3">
          <Calculator className="w-5 h-5 text-gray-500 mt-0.5 mr-3 flex-shrink-0" />
          <p className="text-sm text-gray-600">
            Margin = (your typed price minus your cost) times quantity. Positions are saved in
            this browser for now, so they stay on this device.
          </p>
        </div>
      </div>
    </div>
  )
}
