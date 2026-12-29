import Link from 'next/link'
import Mark from './Mark'
import NavLink from './NavLink'
import PaperSwitch from './PaperSwitch'

const SiteHeader = () => (
  <header className="gutter relative z-10 flex h-[var(--nav)] items-center gap-2 min-[360px]:gap-3 sm:gap-8">
    <Link href="/" className="flex items-center gap-2.5 rounded-md text-xl font-medium tracking-[-0.03em]">
      <Mark className="hidden h-[1.125rem] w-[1.125rem] text-accent min-[360px]:block" />
      YtToMP3
    </Link>
    <nav aria-label="Converters" className="flex font-medium">
      <NavLink href="/">
        MP3<span className="hidden min-[880px]:inline"> converter</span>
      </NavLink>
      <NavLink href="/youtube-to-mp4">
        MP4<span className="hidden min-[880px]:inline"> converter</span>
      </NavLink>
      <NavLink href="/x-gif-downloader">
        <span className="hidden min-[880px]:inline">X </span>GIF<span className="hidden min-[880px]:inline"> downloader</span>
      </NavLink>
    </nav>
    <div className="ml-auto">
      <PaperSwitch />
    </div>
  </header>
)

export default SiteHeader
