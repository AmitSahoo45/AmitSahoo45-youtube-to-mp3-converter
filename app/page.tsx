import ConverterTool from './components/ConverterTool'
import FilmStrip from './components/FilmStrip'
import { SoundSizes } from './components/Figures'
import { BandLink, JsonLd, LinkList, Questions, Section, Steps } from './components/PageParts'
import { SITE_NAME, SITE_URL, converterSchema, pageMetadata } from '@/helper/site'

const page = {
  title: 'YouTube to MP3 Converter: Free, No Ads, No Account',
  description:
    'Paste a YouTube link, check it is the right video, and save the sound as an MP3. Free, with no ads and no account. Works on phones and computers.',
  path: '/',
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
    title: 'Press MP3, then save it',
    text: 'Converting starts at once. When the button changes to Save MP3, press it to get the file.',
  },
]

const works = [
  { name: 'Normal videos', address: 'youtube.com/watch?v=' },
  { name: 'Share links', address: 'youtu.be/' },
  { name: 'Shorts', address: 'youtube.com/shorts/' },
  { name: 'YouTube Music songs', address: 'music.youtube.com/watch?v=' },
  { name: 'Live streams that have ended', address: 'youtube.com/live/' },
]

const fails = [
  'Private and members-only videos',
  'Age-restricted videos',
  'Streams that are still live',
  'Whole playlists or channels',
]

const questions = [
  {
    title: 'Where does the MP3 go after I save it?',
    text: 'On Windows and Mac, it goes to your Downloads folder. On Android and iPhone, open the Files app and look in Downloads.',
  },
  {
    title: 'Do I need to install anything?',
    text: 'No. The converting happens on our server, so a web browser is all you need.',
  },
  {
    title: 'Is it really free?',
    text: 'Yes. There is no payment, no account and no advertising. There is an hourly limit on conversions, which keeps the site working for everyone.',
  },
  {
    title: 'Can I convert a whole playlist?',
    text: 'Not in one go. Open each video in the playlist and paste its own link.',
  },
  {
    title: 'Why did my video fail?',
    text: 'Check the list of videos that do not work. If yours is a normal public video, wait a minute and try again.',
  },
  {
    title: 'Is it legal to convert YouTube videos?',
    text: 'It depends on the video. YouTube only allows downloads where it offers them itself, or where you have permission from YouTube and the rights holder. Copyright law also applies, and it differs by country. Only convert videos you own or have permission to use.',
  },
]

export default function Home() {
  return (
    <>
      <JsonLd data={converterSchema(page)} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        }}
      />

      <ConverterTool
        defaultFormat="mp3"
        title="YouTube to MP3 converter"
        intro="Paste a link and save the sound as an MP3. Free, with no ads and no account."
      />

      <section className="pt-16 sm:pt-24 lg:pt-32">
        <h2 className="gutter mb-8 max-w-[13em] sm:mb-12">How to convert a YouTube video to MP3</h2>
        <FilmStrip end="bars" />
        <Steps items={steps} />
      </section>

      <Section
        title="How good the MP3 will sound"
        answer="An MP3 can only sound as good as the video it came from."
      >
        <SoundSizes />
        <p className="mt-8 max-w-[56ch] text-soft">
          Some converters offer 320 kbps. That makes a bigger file, but it cannot add detail that was
          never there. Starting from the artist&apos;s or channel&apos;s own upload makes more
          difference than the number.
        </p>
      </Section>

      <LinkList
        title="Which YouTube links work"
        works={works}
        code="aqz-KE-bpKQ"
        note="The coloured part is the code of the video. Every YouTube video has its own."
        fails={fails}
      />

      <Questions title="Questions about YouTube to MP3" items={questions} />
      <BandLink tone="mid" href="/youtube-to-mp4" text="Want the picture as well?" action="YouTube to MP4 converter" />
      <BandLink tone="accent" href="#top" text="Paste a YouTube link" action="Back to the top" />
    </>
  )
}
