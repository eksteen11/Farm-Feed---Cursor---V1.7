'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useSupabaseStore } from '@/store/useSupabaseStore'
import SubscriptionPlans from '@/features/subscription/components/SubscriptionPlans'

export default function SubscriptionPage() {
  const { currentUser, getCurrentUser } = useSupabaseStore()
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
    getCurrentUser()
  }, [getCurrentUser])

  // Prices are public so anyone can see them. Picking a plan sends signed-out
  // visitors to sign up. For signed-in users, online card activation is not
  // connected yet, so traders are pointed to support rather than shown a fake
  // "activated" message.
  function handleChoosePlan(plan: 'farmer' | 'trader') {
    if (!currentUser) {
      router.push('/register')
      return
    }
    if (plan === 'farmer') {
      router.push('/dashboard')
      return
    }
    router.push('/support')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link
            href="/"
            className="inline-flex items-center text-sm text-gray-600 hover:text-primary-600 mb-3"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Plans & Pricing</h1>
          <p className="text-gray-600 mt-1">
            Farmers use Farm Feed free. Traders pay R499 a month.
          </p>
        </div>
      </div>

      {isClient && <SubscriptionPlans onSubscribe={handleChoosePlan} showCurrentPlan={true} />}

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <p className="text-sm text-gray-500 text-center">
          Prices in South African Rand (ZAR). Online card activation is not connected yet. A
          trader who wants to switch plans can{' '}
          <Link href="/support" className="text-[#3D693D] font-medium hover:underline">
            contact support
          </Link>{' '}
          and we will set it up.
        </p>
      </div>
    </div>
  )
}
