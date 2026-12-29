import type { Metadata } from 'next'

export const SITE_NAME = 'YtToMP3'

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://convert-youtube-to-mp3.vercel.app'
).replace(/\/+$/, '')

type PageInfo = {
  title: string
  description: string
  path: string
  /** The picture shown when the page is shared. */
  image?: { url: string; alt: string }
}

const SHARE_IMAGE = { url: '/share.png', alt: 'YtToMP3, a YouTube to MP3 and MP4 converter' }

export function pageMetadata({ title, description, path, image = SHARE_IMAGE }: PageInfo): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_US',
      images: [{ ...image, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image.url],
    },
  }
}

export function converterSchema({ title, description, path }: PageInfo) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: title,
    description,
    url: new URL(path, SITE_URL).toString(),
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }
}
