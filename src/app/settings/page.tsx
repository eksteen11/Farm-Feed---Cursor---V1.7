'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSupabaseStore } from '@/store/useSupabaseStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/Card'
import Button from '@/shared/ui/Button'
import { ArrowLeft, Mail, MapPin, Phone, ShieldCheck, User } from 'lucide-react'

export default function SettingsPage() {
  const { currentUser, getCurrentUser } = useSupabaseStore()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
    getCurrentUser()
  }, [])

  if (!isClient || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl font-semibold text-gray-600">Loading your settings...</div>
      </div>
    )
  }

  const rows = [
    { label: 'Name', value: currentUser.name, icon: User },
    { label: 'Email', value: currentUser.email, icon: Mail },
    { label: 'Location', value: currentUser.location, icon: MapPin },
    { label: 'Phone', value: currentUser.phone || 'Not set', icon: Phone },
    { label: 'Verification', value: currentUser.ficaStatus, icon: ShieldCheck },
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link href="/dashboard" className="inline-flex items-center text-sm text-gray-600 hover:text-primary-600">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>
        </div>

        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Account Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {rows.map((row) => (
                <div key={row.label} className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0">
                  <span className="flex items-center text-gray-600">
                    <row.icon className="w-4 h-4 mr-2 text-primary-600" />
                    {row.label}
                  </span>
                  <span className={`font-medium text-gray-900 ${row.label === 'Verification' ? 'capitalize' : ''}`}>{row.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/profile" className="flex-1">
                <Button className="w-full">Edit Profile</Button>
              </Link>
              <Link href="/support" className="flex-1">
                <Button variant="secondary" className="w-full">Contact Support</Button>
              </Link>
            </div>

            <p className="text-sm text-gray-500 mt-4">
              Need a change to your email or password? Contact support and we will help.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
