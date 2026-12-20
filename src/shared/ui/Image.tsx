'use client'

import React, { useEffect, useState } from 'react'

interface ImageProps {
  src: string
  alt: string
  className?: string
  width?: number
  height?: number
  fallbackSrc?: string
  priority?: boolean
  quality?: number
  sizes?: string
}

const DEFAULT_FALLBACK =
  'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop'

/**
 * Some listings have image URLs that can never load, such as blob: links
 * saved from a developer browser. Treat those as missing so we show the
 * placeholder instead of a broken image icon.
 */
function isLoadableImageUrl(url: string): boolean {
  if (!url) return false
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('blob:')) return false
  if (trimmed.startsWith('data:')) return false
  return /^(https?:\/\/|\/)/i.test(trimmed)
}

const ImageComponent: React.FC<ImageProps> = ({
  src,
  alt,
  className = '',
  width,
  height,
  fallbackSrc = DEFAULT_FALLBACK,
  priority = false,
  quality = 85,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
}) => {
  const [imgSrc, setImgSrc] = useState<string>(() =>
    isLoadableImageUrl(src) ? src : fallbackSrc
  )
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const handleError = () => {
    if (!hasError && imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc)
      setHasError(true)
    }
  }

  // Re-check when the source changes (for example after listings load).
  useEffect(() => {
    setImgSrc(isLoadableImageUrl(src) ? src : fallbackSrc)
    setHasError(false)
    setIsLoading(true)
  }, [src, fallbackSrc])

  // Optimize external URLs with query parameters for better performance
  const optimizedSrc = imgSrc.includes('unsplash.com') 
    ? imgSrc.includes('w=') 
      ? imgSrc 
      : `${imgSrc}${imgSrc.includes('?') ? '&' : '?'}w=${width || 800}&h=${height || 600}&fit=crop&q=${quality}&auto=format`
    : imgSrc

  return (
    <img
      src={optimizedSrc}
      alt={alt}
      className={`${className} ${isLoading ? 'opacity-70' : 'opacity-100'} transition-opacity duration-300`}
      width={width}
      height={height}
      onError={handleError}
      onLoad={() => setIsLoading(false)}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      style={{ 
        objectFit: 'cover',
      }}
    />
  )
}

export default ImageComponent
