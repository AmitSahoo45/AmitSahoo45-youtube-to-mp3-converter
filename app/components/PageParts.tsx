import type { ReactNode } from 'react'
import Link from 'next/link'

type Entry = {
  title: string
  text: ReactNode
}

/** Top of the pages that are only text. */
export const PageHead = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="gutter pb-28 pt-10 sm:pb-40 sm:pt-16">
    <h1 className="max-w-[9em]">{title}</h1>
    <div className="mt-10 max-w-[40rem] space-y-5 sm:mt-16">{children}</div>
  </div>
)

type SectionProps = {
  title: string
  /** The short answer, in large type. */
  answer: string
  children: ReactNode
}

/** Heading on the left, content on the right. Stacks on small screens. */
export const Section = ({ title, answer, children }: SectionProps) => (
  <section className="gutter grid gap-x-10 gap-y-8 py-16 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-32">
    <h2 className="max-w-[9em]">{title}</h2>
    <div className="min-w-0">
      <p className="mb-10 max-w-[24ch] text-[clamp(1.5rem,2.5vw,2.25rem)] font-medium leading-[1.15] tracking-[-0.03em]">
        {answer}
      </p>
      {children}
    </div>
  </section>
)

export const Steps = ({ items }: { items: Entry[] }) => (
  <ol className="gutter mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
    {items.map(({ title, text }, index) => (
      <li key={title} className="grid grid-cols-[2rem_1fr]">
        <span aria-hidden="true" className="text-2xl font-medium leading-[1.2] text-link">
          {index + 1}
        </span>
        <div>
          <h3>{title}</h3>
          <p className="mt-2 max-w-[38ch] text-soft">{text}</p>
        </div>
      </li>
    ))}
  </ol>
)

type LinkListProps = {
  title: string
  works: { name: string; address: string }[]
  /** The end of each address, which names one video or post. */
  code: string
  note: string
  fails: string[]
}

/** The kinds of link the converter takes, and what it cannot save. */
export const LinkList = ({ title, works, code, note, fails }: LinkListProps) => (
  <section className="gutter pb-24 sm:pb-32 lg:pb-40">
    <h2>{title}</h2>
    <ul className="mt-8 border-t border-line sm:mt-12">
      {works.map(({ name, address }) => (
        <li
          key={name}
          className="flex flex-col gap-x-8 gap-y-1 border-b border-line py-4 sm:py-5 lg:flex-row lg:items-baseline lg:justify-between"
        >
          <span className="text-[clamp(1.1875rem,3.5vw,3.25rem)] font-medium leading-tight tracking-[-0.04em]">
            {address}
            <wbr />
            <span className="text-link">{code}</span>
          </span>
          <span className="text-soft">{name}</span>
        </li>
      ))}
    </ul>
    <p className="mt-5 max-w-[56ch] text-soft">{note}</p>

    <h3 className="mt-14">These do not work</h3>
    <ul className="mt-4 grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
      {fails.map((name) => (
        <li key={name} className="text-soft">
          {name}
        </li>
      ))}
    </ul>
  </section>
)

export const Questions = ({ title, items }: { title: string; items: Entry[] }) => (
  <section className="band band-surface">
    <div className="gutter pb-24 pt-14 sm:pb-32 sm:pt-20">
      <h2 className="max-w-[10em]">{title}</h2>
      <div className="mt-12 grid gap-x-10 gap-y-10 sm:mt-16 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div key={item.title}>
            <h3>{item.title}</h3>
            <p className="mt-2 max-w-[46ch] text-soft">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
)

/* Whole class names, because Tailwind drops the ones it cannot find in the code. */
const TONES = {
  mid: 'band band-mid',
  accent: 'band band-accent',
}

type BandLinkProps = {
  tone: keyof typeof TONES
  href: string
  text: string
  action: string
}

/** A whole band of colour that is one link. */
export const BandLink = ({ tone, href, text, action }: BandLinkProps) => {
  const className =
    'gutter flex min-h-[8rem] flex-wrap items-center justify-between gap-x-10 gap-y-4 py-9 focus-visible:-outline-offset-8 sm:min-h-[11rem]'
  const content = (
    <>
      <span className="text-[clamp(1.75rem,3.6vw,3.5rem)] font-medium leading-none tracking-[-0.04em]">{text}</span>
      <span className="pill">{action}</span>
    </>
  )

  return (
    <div className={TONES[tone]}>
      {href.startsWith('#') ? (
        <a href={href} className={className}>
          {content}
        </a>
      ) : (
        <Link href={href} className={className}>
          {content}
        </Link>
      )}
    </div>
  )
}

export const JsonLd = ({ data }: { data: object }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
  />
)
