'use client'

import React from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/shared/ui/Card'
import Button from '@/shared/ui/Button'
import { Mail, ArrowLeft, KeyRound } from 'lucide-react'

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8">
        <Card variant="elevated">
          <CardContent className="p-8 text-center">
            <div className="w-14 h-14 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <KeyRound className="w-7 h-7 text-primary-600" />
            </div>

            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              Need a new password?
            </h1>
            <p className="text-gray-600 mb-6">
              Password resets are handled by our support team for now. Email us from
              the address on your Farm Feed account and we will help you back in.
            </p>

            <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
              <div className="flex items-center space-x-2 text-gray-700">
                <Mail className="w-4 h-4 text-primary-600" />
                <a href="mailto:info@farmfeed.co.za" className="font-medium hover:underline">
                  info@farmfeed.co.za
                </a>
              </div>
            </div>

            <Link href="/login">
              <Button variant="secondary" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
