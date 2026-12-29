import Link from 'next/link'
import { PageHead } from './components/PageParts'

export const metadata = { title: 'Page not found | YtToMP3', robots: { index: false } }

export default function NotFound() {
  return (
    <PageHead title="Page not found">
      <p className="text-xl">This address does not exist. The converters are still here.</p>
      <div className="grid max-w-md grid-cols-3 gap-2 pt-3">
        <Link href="/" className="key key-main justify-center text-xl">
          MP3
        </Link>
        <Link href="/youtube-to-mp4" className="key justify-center text-xl">
          MP4
        </Link>
        <Link href="/x-gif-downloader" className="key justify-center text-xl">
          GIF
        </Link>
      </div>
    </PageHead>
  )
}
