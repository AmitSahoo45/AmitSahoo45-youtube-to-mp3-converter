import ConverterTool from '../components/ConverterTool'
import FilmStrip from '../components/FilmStrip'
import { GifSizes } from '../components/Figures'
import { BandLink, JsonLd, LinkList, Questions, Section, Steps } from '../components/PageParts'
import { converterSchema, pageMetadata } from '@/helper/site'

const page = {
  title: 'X GIF Downloader: Save GIFs From X (Twitter) Posts',
  description:
    'Paste a link to a post on X, formerly Twitter, and save its GIF as an MP4. Free, with no ads and no account. Works on phones and computers.',
  path: '/x-gif-downloader',
  image: { url: '/share-gif.jpg', alt: 'YtToMP3, an X GIF downloader' },
}

export const metadata = pageMetadata(page)

const steps = [
  {
    title: 'Copy the link',
    text: 'In X, choose Share under the post, then Copy link. On a computer, you can also copy the address at the top of your browser.',
  },
  {
    title: 'Paste it at the top of this page',
    text: 'The GIF appears, so you can check you have the right one.',
  },
  {
    title: 'Press Save GIF',
    text: 'You get it as a short MP4 video without sound, because that is how X keeps GIFs.',
  },
]

const works = [
  { name: 'Posts', address: 'x.com/name/status/' },
  { name: 'Older links', address: 'twitter.com/name/status/' },
  { name: 'Links without a name', address: 'x.com/i/status/' },
]

const fails = [
  'Videos and photos',
  'Posts from protected accounts',
  'Posts you must log in to see',
  'Deleted posts',
]

const questions = [
  {
    title: 'Can I save videos from X too?',
    text: 'No, only GIFs. X puts a small GIF label in the corner of each one, so you can tell them apart.',
  },
  {
    title: 'Do I need an X account?',
    text: 'No. The post only has to be public.',
  },
  {
    title: 'What if a post has several GIFs?',
    text: 'You get the first one.',
  },
  {
    title: 'Where does the GIF go after I save it?',
    text: 'On Windows and Mac, it goes to your Downloads folder. On Android and iPhone, open the Files app and look in Downloads.',
  },
  {
    title: 'Can I get a real .gif file?',
    text: 'Not on this site. Many video editors can turn the MP4 into one.',
  },
  {
    title: 'Is it legal to save a GIF from X?',
    text: 'It depends on the GIF. Many are cut from films and shows, and copyright law differs by country. Only save GIFs you made or have permission to use.',
  },
]

export default function XGifPage() {
  return (
    <>
      <JsonLd data={converterSchema(page)} />

      <ConverterTool
        defaultFormat="gif"
        title="X GIF downloader"
        intro="Paste a link to a post on X, formerly Twitter, and save its GIF. Free, with no ads and no account."
      />

      <section className="pt-16 sm:pt-24 lg:pt-32">
        <h2 className="gutter mb-8 max-w-[13em] sm:mb-12">How to save a GIF from X</h2>
        <FilmStrip end="picture" />
        <Steps items={steps} />
      </section>

      <Section
        title="Why the file is an MP4"
        answer="X turns every GIF into a short video when it is posted."
      >
        <GifSizes />
        <p className="mt-8 max-w-[56ch] text-soft">
          X does not hand out the original .gif, so the MP4 is what there is to save. It looks the same
          and plays on phones and computers.
        </p>
      </Section>

      <LinkList
        title="Which X links work"
        works={works}
        code="870042717589340160"
        note="The coloured part is the number of the post. Every post has its own."
        fails={fails}
      />

      <Questions title="Questions about GIFs from X" items={questions} />
      <BandLink tone="mid" href="/" text="Have a YouTube link?" action="YouTube to MP3 converter" />
      <BandLink tone="accent" href="#top" text="Paste a link to a post" action="Back to the top" />
    </>
  )
}
