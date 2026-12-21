'use client'

import React, { useState } from 'react'
import { useSupabaseStore } from '@/store/useSupabaseStore'
import { SUBSCRIPTION_PLANS } from '@/features/subscription/services/subscriptionService'
import { Check, X } from 'lucide-react'
import { formatDate } from '@/shared/utils/utils'

interface SubscriptionPlansProps {
  onSubscribe?: (plan: keyof typeof SUBSCRIPTION_PLANS) => void
  showCurrentPlan?: boolean
}

const FEATURE_ROWS: {
  key: keyof (typeof SUBSCRIPTION_PLANS)[keyof typeof SUBSCRIPTION_PLANS]['features']
  label: string
  format: (value: number | boolean) => string
}[] = [
  {
    key: 'listings',
    label: 'Listing slots',
    format: (v) => (v === -1 ? 'Unlimited listings' : v === 1 ? '1 listing at a time' : `${v} listings`),
  },
  {
    key: 'offers',
    label: 'Offers',
    format: (v) => (v === -1 ? 'Unlimited offers' : `${v} offers per month`),
  },
  {
    key: 'transportRequests',
    label: 'Transport requests',
    format: (v) => (v === -1 ? 'Unlimited transport requests' : `${v} transport request per month`),
  },
  { key: 'chatAccess', label: 'Chat', format: () => 'Chat access' },
  { key: 'analytics', label: 'Analytics', format: () => 'Analytics dashboard' },
  { key: 'prioritySupport', label: 'Priority support', format: () => 'Priority support' },
  { key: 'documentGeneration', label: 'Document generation', format: () => 'Document generation' },
  { key: 'advancedRouting', label: 'Advanced routing', format: () => 'Advanced routing' },
  { key: 'backloadMatching', label: 'Backload matching', format: () => 'Backload matching' },
]

const SubscriptionPlans: React.FC<SubscriptionPlansProps> = ({ 
  onSubscribe, 
  showCurrentPlan = true 
}) => {
  const { currentUser } = useSupabaseStore()
  const [selectedPlan, setSelectedPlan] = useState<keyof typeof SUBSCRIPTION_PLANS | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const handleSubscribe = async (plan: keyof typeof SUBSCRIPTION_PLANS) => {
    if (!onSubscribe) return

    setIsProcessing(true)
    try {
      await onSubscribe(plan)
      setSelectedPlan(plan)
    } catch (error) {
      console.error('Subscription error:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const getCurrentPlan = (): keyof typeof SUBSCRIPTION_PLANS | null => {
    if (!currentUser) return null
    // Farmers use Farm Feed free; an active subscription means the Trader plan.
    return currentUser.subscriptionStatus === 'active' ? 'trader' : 'farmer'
  }

  const currentPlan = getCurrentPlan()

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
          Choose Your Plan
        </h2>
        <p className="mt-4 text-lg text-gray-600">
          Unlock the full potential of Farm Feed with our subscription plans
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-12">
        {Object.entries(SUBSCRIPTION_PLANS).map(([planKey, plan]) => {
          const isCurrentPlan = currentPlan === planKey
          const isSelected = selectedPlan === planKey
          
          return (
            <div
              key={planKey}
              className={`relative rounded-2xl border-2 p-8 transition-all duration-200 ${
                isCurrentPlan
                  ? 'border-green-500 bg-green-50'
                  : isSelected
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-lg'
              }`}
            >
              {isCurrentPlan && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    Current Plan
                  </span>
                </div>
              )}

              <div className="text-center">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {plan.name}
                </h3>
                <div className="mb-6">
                  {plan.price === 0 ? (
                    <span className="text-4xl font-bold text-gray-900">Free</span>
                  ) : (
                    <>
                      <span className="text-4xl font-bold text-gray-900">
                        R{plan.price}
                      </span>
                      <span className="text-gray-600">/month</span>
                    </>
                  )}
                </div>

                <ul className="space-y-4 mb-8 text-left">
                  {FEATURE_ROWS.map(({ key, label, format }) => {
                    const value = plan.features[key]
                    const included = typeof value === 'boolean' ? value : value === -1 || value > 0
                    return (
                      <li key={key} className="flex items-start">
                        {included ? (
                          <Check className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                        ) : (
                          <X className="h-5 w-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                        )}
                        <span className="text-gray-700">
                          {included ? format(value) : `${label} not included`}
                        </span>
                      </li>
                    )
                  })}
                </ul>

                <button
                  onClick={() => handleSubscribe(planKey as keyof typeof SUBSCRIPTION_PLANS)}
                  disabled={isCurrentPlan || isProcessing}
                  className={`w-full py-3 px-6 rounded-lg font-medium transition-colors duration-200 ${
                    isCurrentPlan
                      ? 'bg-green-100 text-green-700 cursor-not-allowed'
                      : isSelected
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {isCurrentPlan
                    ? 'Current Plan'
                    : isProcessing
                    ? 'Processing...'
                    : plan.price === 0
                    ? 'Start Free'
                    : 'Choose Trader'}
                </button>

                {isCurrentPlan && (
                  <p className="mt-3 text-sm text-green-600">
                    {currentUser?.subscriptionExpiry
                      ? `✓ Active until ${formatDate(currentUser.subscriptionExpiry)}`
                      : '✓ Your current plan'}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-12 text-center">
        <p className="text-gray-600">
          All plans include access to our marketplace, transport coordination, and basic support.
        </p>
        <p className="text-sm text-gray-500 mt-2">
          * Prices are in South African Rand (ZAR). Billing occurs monthly.
        </p>
      </div>
    </div>
  )
}

export default SubscriptionPlans
