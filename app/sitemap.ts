import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/helper/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/youtube-to-mp4', '/x-gif-downloader', '/privacy', '/terms'].map((path) => ({
    url: new URL(path, SITE_URL).toString(),
  }))
}
