'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong!</h2>
        <p className="text-red-600 mb-4">{error?.message}</p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 bg-[#3D693D] text-white rounded-lg hover:bg-[#2A4A2A]"
        >
          Try again
        </button>
      </div>
    </div>
  )
}



