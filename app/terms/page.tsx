import { PageHead } from '../components/PageParts'
import { pageMetadata } from '@/helper/site'

export const metadata = pageMetadata({
  title: 'Terms of Use | YtToMP3',
  description:
    'The rules for using YtToMP3: what you may convert, what you are responsible for, and when we may limit requests.',
  path: '/terms',
})

export default function TermsPage() {
  return (
    <PageHead title="Terms of use">
      <p>
        YtToMP3 is provided as it is, for personal use. You are responsible for how you use the
        files you download.
      </p>
      <p>
        Only save videos and GIFs you have the right to download. Follow the terms of{' '}
        <a className="link" href="https://www.youtube.com/t/terms">
          YouTube
        </a>{' '}
        and{' '}
        <a className="link" href="https://x.com/en/tos">
          X
        </a>
        , and the copyright law that applies to you.
      </p>
      <p>We may limit or block requests, including through reCAPTCHA, to protect the site.</p>
      <p>
        The MP4 qualities on offer depend on the video. We do not promise that any particular
        quality will be available.
      </p>
    </PageHead>
  )
}
