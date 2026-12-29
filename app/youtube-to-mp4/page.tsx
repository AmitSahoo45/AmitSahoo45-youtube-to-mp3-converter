import Link from 'next/link'
import ConverterTool from '../components/ConverterTool'
import FilmStrip from '../components/FilmStrip'
import { PictureSizes } from '../components/Figures'
import { BandLink, JsonLd, Questions, Section, Steps } from '../components/PageParts'
import { converterSchema, pageMetadata } from '@/helper/site'

const page = {
  title: 'YouTube to MP4 Converter: Save Videos With Sound',
  description:
    'Save a YouTube video as an MP4 with the sound included. Paste the link, pick from the qualities it has, and download. Free, no ads, no account.',
  path: '/youtube-to-mp4',
}

export const metadata = pageMetadata(page)

const steps = [
  {
    title: 'Copy the link',
    text: 'In the YouTube app, tap Share, then Copy link. On a computer, copy the address at the top of your browser.',
  },
  {
    title: 'Paste it at the top of this page',
    text: 'The picture and title of the video appear, so you can check you have the right one.',
  },
  {
    title: 'Press MP4, then pick a quality',
    text: 'You get one Save button for each quality the video has, with the best one first.',
  },
]

const comparison = [
  { label: 'What you get', mp3: 'Sound only', mp4: 'Picture and sound' },
  { label: 'Good for', mp3: 'Music, podcasts, talks', mp4: 'Watching without internet' },
  { label: 'File size', mp3: 'Smaller', mp4: 'Several times larger' },
  { label: 'Plays on', mp3: 'Phones, computers, car stereos', mp4: 'Phones, computers, most TVs' },
]

const questions = [
  {
    title: 'The video opened in my browser. How do I save it?',
    text: 'On a computer, right-click the video and choose Save video as. On a phone, press and hold the video, or open the menu next to it, and choose Download.',
  },
  {
    title: 'Why is the quality I want missing?',
    text: 'The buttons only show what this video has with sound included. If you only see 360p, that is the best one available here.',
  },
  {
    title: 'Can I save YouTube Shorts as MP4?',
    text: 'Yes. Paste the Shorts link the same way. The file keeps its upright shape.',
  },
  {
    title: 'Which videos cannot be saved?',
    text: 'Private, members-only and age-restricted videos, and streams that are still live.',
  },
  {
    title: 'Can I save GIFs from X as well?',
    text: (
      <>
        Yes, with the{' '}
        <Link className="link" href="/x-gif-downloader">
          X GIF downloader
        </Link>
        . Videos from X do not work.
      </>
    ),
  },
  {
    title: 'Is it legal to download YouTube videos?',
    text: 'It depends on the video. YouTube only allows downloads where it offers them itself, or where you have permission from YouTube and the rights holder. Copyright law also applies, and it differs by country. Only save videos you own or have permission to use.',
  },
]

export default function Mp4Page() {
  return (
    <>
      <JsonLd data={converterSchema(page)} />

      <ConverterTool
        defaultFormat="mp4"
        title="YouTube to MP4 converter"
        intro="Paste a link and save the video with its sound. Free, with no ads and no account."
      />

      <section className="pt-16 sm:pt-24 lg:pt-32">
        <h2 className="gutter mb-8 max-w-[13em] sm:mb-12">How to convert a YouTube video to MP4</h2>
        <FilmStrip end="picture" />
        <Steps items={steps} />
      </section>

      <Section
        title="What quality you can get"
        answer="Usually 360p. Some videos also have 720p or better."
      >
        <PictureSizes />
        <p className="mt-8 max-w-[56ch] text-soft">
          YouTube keeps most of its HD picture and its sound in separate files. This converter only
          lists MP4s that have both, so your download is never silent. You see the choices after you
          press MP4.
        </p>
      </Section>

      <section className="gutter pb-24 sm:pb-32 lg:pb-40">
        <h2>MP3 or MP4</h2>
        <table className="mt-8 w-full table-fixed border-collapse text-left sm:mt-12">
          <thead>
            <tr className="text-[clamp(1.75rem,4vw,3.25rem)] leading-none tracking-[-0.04em]">
              <th scope="col" className="w-[30%] pb-5 pr-3 align-bottom">
                <span className="sr-only">Compare</span>
              </th>
              <th scope="col" className="pb-5 pr-3 font-medium">
                MP3
              </th>
              <th scope="col" className="pb-5 font-medium text-link">
                MP4
              </th>
            </tr>
          </thead>
          <tbody>
            {comparison.map(({ label, mp3, mp4 }) => (
              <tr key={label} className="border-t border-line align-top leading-snug">
                <th scope="row" className="py-4 pr-3 font-normal text-soft">
                  {label}
                </th>
                <td className="py-4 pr-3">{mp3}</td>
                <td className="py-4">{mp4}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <Questions title="Questions about YouTube to MP4" items={questions} />
      <BandLink tone="mid" href="/" text="Only need the sound?" action="YouTube to MP3 converter" />
      <BandLink tone="accent" href="#top" text="Paste a YouTube link" action="Back to the top" />
    </>
  )
}
