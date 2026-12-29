import type { Ref } from 'react'
import { Format } from '@/helper/types'
import { isAllowedDownloadUrl } from '@/helper/safeUrl'
import { SaveIcon } from './Icons'

const MP4_ITAGS = [134, 135, 136, 137]

export function playableFormats(formats: Format[] | undefined): Format[] {
  return (formats || [])
    .filter(
      ({ itag, url }) => itag && MP4_ITAGS.includes(itag) && isAllowedDownloadUrl(url)
    )
    .sort((a, b) => (b.itag ?? 0) - (a.itag ?? 0))
}

type DownloadSectionProps = {
  formats: Format[]
  mainRef: Ref<HTMLAnchorElement>
}

/** One key per MP4 quality, best first. They open in a new tab because some browsers play the file instead of saving it. */
const DownloadSection = ({ formats, mainRef }: DownloadSectionProps) => (
  <ul className="flex gap-2">
    {formats.map(({ itag, url, qualityLabel }, index) => (
      <li key={itag} className={index === 0 ? 'min-w-0 flex-1' : 'shrink-0'}>
        <a
          ref={index === 0 ? mainRef : undefined}
          href={url}
          download
          target="_blank"
          rel="noopener"
          aria-label={`Save ${qualityLabel} MP4`}
          className={`key ${index === 0 ? 'key-main text-xl' : 'justify-center px-4'}`}
        >
          {index === 0 ? (
            <>
              <SaveIcon />
              Save {qualityLabel} MP4
            </>
          ) : (
            qualityLabel
          )}
        </a>
      </li>
    ))}
  </ul>
)

export default DownloadSection
