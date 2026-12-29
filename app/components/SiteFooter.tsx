import Link from 'next/link'

const links = [
  { href: '/', label: 'YouTube to MP3' },
  { href: '/youtube-to-mp4', label: 'YouTube to MP4' },
  { href: '/x-gif-downloader', label: 'X GIF downloader' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
]

const SiteFooter = () => (
  <footer className="band band-ink">
    <div className="gutter flex flex-col gap-8 pb-10 pt-10 lg:flex-row lg:items-start lg:justify-between">
      <div className="space-y-3">
        <p className="max-w-[34ch]">
          YtToMP3 is an independent site. It is not connected to YouTube, Google or X.
        </p>
        <p className="max-w-[46ch] text-[0.9375rem] leading-normal opacity-80">
          Film still:{' '}
          <a className="underline underline-offset-2" href="https://studio.blender.org/projects/sprite-fright/">
            Sprite Fright
          </a>{' '}
          © Blender Foundation,{' '}
          <a
            className="whitespace-nowrap underline underline-offset-2"
            href="https://creativecommons.org/licenses/by/4.0/"
          >
            CC BY 4.0
          </a>
          , recoloured.
        </p>
      </div>
      <nav
        aria-label="Site"
        className="grid grid-cols-2 gap-x-6 font-medium sm:flex sm:flex-wrap sm:gap-x-0 lg:-mr-3 lg:-mt-2.5 lg:shrink-0 lg:flex-nowrap"
      >
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="whitespace-nowrap rounded-md py-2.5 underline-offset-4 hover:underline sm:pr-5 lg:px-3"
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  </footer>
)

export default SiteFooter
