'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import type { ConvertFormat, Format } from '@/helper/types'
import type { Look } from '@/helper/print/press'
import { gifFile, gifPicture, videoPicture } from '@/helper/pictures'
import { NO_GIF, explainFailure, explainLink, type Problem } from '@/helper/problems'
import { isAllowedDownloadUrl } from '@/helper/safeUrl'
import { readLink, type Source } from '@/helper/source'
import { useVideoDetails } from '@/helper/useVideoDetails'
import { isXGifKey } from '@/helper/xPost'
import DownloadSection, { playableFormats } from './DownloadSection'
import { ProblemIcon, SaveIcon } from './Icons'
import Stage from './Stage'

export type FilerHandlerProps = {
  title: string
  intro: string
  defaultFormat: ConvertFormat
}

type Result = {
  title?: string
  link?: string
  formats?: Format[]
  gifKey?: string
}

const KEYS: { value: ConvertFormat; about: string }[] = [
  { value: 'mp3', about: 'Sound only' },
  { value: 'mp4', about: 'Video with sound' },
]

/* Free films that anybody may copy. */
const EXAMPLES = [
  { id: 'WhWc3b3KhnY', name: 'Spring' },
  { id: 'PVGeM40dABA', name: 'Coffee Run' },
  { id: 'aqz-KE-bpKQ', name: 'Big Buck Bunny' },
]

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const FilerHandler = ({ title: heading, intro, defaultFormat }: FilerHandlerProps) => {
  const [text, setText] = useState('')
  const [source, setSource] = useState<Source | null>(null)
  const [format, setFormat] = useState<ConvertFormat>(defaultFormat)
  const [results, setResults] = useState<Record<string, Result>>({})
  const [making, setMaking] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [problem, setProblem] = useState<Problem | null>(null)

  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mainKeyRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null)
  const requestRef = useRef<AbortController | null>(null)
  const typingRef = useRef<ReturnType<typeof setTimeout>>()
  const { executeRecaptcha } = useGoogleReCaptcha()
  const securityCheckRef = useRef(executeRecaptcha)

  /* Every kind of link works on every page. The GIF page only words things for posts on X. */
  const wantsGif = defaultFormat === 'gif'
  const mainFormat = wantsGif ? 'mp3' : defaultFormat

  const isPost = source?.site === 'x'
  const videoId = source && !isPost ? source.id : null
  const details = useVideoDetails(videoId)
  const result = source ? results[`${source.id}:${format}`] : undefined
  const gifKey = result?.gifKey
  const picture = useMemo(
    () => (videoId ? videoPicture(videoId) : gifKey ? gifPicture(gifKey) : null),
    [videoId, gifKey]
  )

  const name = format.toUpperCase()
  const doing = format === 'gif' ? 'Getting' : 'Making'
  const otherFormat: ConvertFormat = format === 'mp3' ? 'mp4' : 'mp3'
  const sourceTitle = isPost
    ? source.author
      ? `Post by @${source.author}`
      : 'Post on X'
    : details?.title || result?.title || `youtu.be/${videoId}`

  const look: Look = !source ? 'link' : making ? `making-${format}` : result ? format : 'video'

  /** A post has only one thing to save, so its GIF is fetched at once. */
  const open = (found: Source) => {
    setSource(found)
    setProblem(null)
    if (found.site === 'x') convert('gif', found)
    else setFormat(mainFormat)
  }

  /** Handles a link that arrived whole: pasted, or sent with Enter. */
  const takeLink = (link: string) => {
    clearTimeout(typingRef.current)
    const found = readLink(link)
    setText(link.trim())
    if (found) open(found)
    else setProblem(explainLink(link, wantsGif))
    return Boolean(found)
  }

  const typeLink = (value: string, pasted: boolean) => {
    clearTimeout(typingRef.current)
    if (pasted) {
      takeLink(value)
      return
    }
    setText(value)
    setProblem(null)
    // Somebody typing a link by hand may still be adding to it, and the number of a post has no fixed length.
    const found = readLink(value)
    if (found) typingRef.current = setTimeout(() => open(found), found.site === 'x' ? 1500 : 700)
  }

  const startOver = () => {
    setSource(null)
    setText('')
    setProblem(null)
  }

  const paste = async () => {
    try {
      if (!takeLink(await navigator.clipboard.readText())) inputRef.current?.focus()
    } catch {
      setProblem({
        title: 'Your browser blocked the Paste button',
        detail: 'Press and hold the box to paste, or use Ctrl+V or Cmd+V.',
      })
      inputRef.current?.focus()
    }
  }

  // A link can be pasted anywhere on the page.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (making || (event.target as HTMLElement | null)?.closest?.('input, textarea')) return
      const copied = event.clipboardData?.getData('text') || ''
      if (!copied.trim() || (source && !readLink(copied))) return
      event.preventDefault()
      formRef.current?.scrollIntoView({ block: 'end' })
      if (!takeLink(copied)) inputRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  })

  // As the box changes, keep it on the screen and keep the keyboard on the next thing to press.
  const lastLook = useRef<Look>('link')
  useEffect(() => {
    if (lastLook.current === look) return
    lastLook.current = look
    const next = look === 'link' ? inputRef.current : mainKeyRef.current
    next?.focus({ preventScroll: true })
    formRef.current?.scrollIntoView({ block: 'end' })
  }, [look])

  useEffect(() => {
    if (!making) return
    setSeconds(0)
    const started = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250)
    return () => clearInterval(timer)
  }, [making])

  // Many people wait in another tab, so the tab says how it is going.
  useEffect(() => {
    if (look === 'link' || look === 'video') return
    const before = document.title
    document.title = making ? `${doing} your ${name}` : `${name} ready: ${sourceTitle}`
    return () => {
      document.title = before
    }
  }, [look, making, doing, name, sourceTitle])

  useEffect(() => {
    securityCheckRef.current = executeRecaptcha
  }, [executeRecaptcha])

  useEffect(
    () => () => {
      clearTimeout(typingRef.current)
      requestRef.current?.abort()
    },
    []
  )

  const convert = async (type: ConvertFormat, from = source) => {
    if (making || !from) return
    const place = `${from.id}:${type}`
    setFormat(type)
    setProblem(null)
    if (results[place]) return

    const request = new AbortController()
    requestRef.current = request
    setMaking(true)

    try {
      // On a slow connection, Google's script can still be on its way.
      const giveUp = Date.now() + 10_000
      while (!securityCheckRef.current && !request.signal.aborted && Date.now() < giveUp) {
        await new Promise((resolve) => setTimeout(resolve, 150))
      }
      if (request.signal.aborted) return
      if (!securityCheckRef.current) {
        setProblem({
          title: 'The security check did not load',
          detail: 'Turn off any content blocker for this site, reload the page and try again.',
        })
        return
      }

      const token = await securityCheckRef.current(`convert_to_${type}`)
      const { data } = await axios.post(
        '/api/convert',
        { token, text: from.id, type },
        { signal: request.signal }
      )
      if (request.signal.aborted) return
      if (!data?.success) throw new Error('Conversion failed')

      const title = data.title || details?.title || 'Your video'

      if (type === 'mp4') {
        const formats = playableFormats(data.formats)
        if (formats.length === 0) {
          setProblem({
            title: 'No MP4 with sound for this video',
            detail: 'YouTube does not offer one that can be saved. You can still save the sound as an MP3.',
          })
          return
        }
        setResults((current) => ({ ...current, [place]: { title, formats } }))
        return
      }

      const key = type === 'gif' ? new URL(data.link, location.origin).searchParams.get('gif') : null
      if (type === 'gif' ? !isXGifKey(key) : !isAllowedDownloadUrl(data.link)) {
        setProblem({
          title: 'The download link was not safe to use',
          detail: `${type === 'gif' ? 'Get the GIF' : 'Convert this video'} again for a new link.`,
        })
        return
      }
      setResults((current) => ({
        ...current,
        [place]: key ? { link: `${gifFile(key)}&save=1`, gifKey: key } : { title, link: data.link },
      }))
    } catch (error) {
      if (request.signal.aborted) return
      if (type === 'gif' && axios.isAxiosError(error) && error.response?.status === 404) {
        // Trying again would not help, so go back to the box for another link.
        setSource(null)
        setProblem(NO_GIF)
      } else setProblem(explainFailure(error, type))
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null
        setMaking(false)
      }
    }
  }

  const cancel = () => {
    requestRef.current?.abort()
    requestRef.current = null
    setMaking(false)
  }

  const news = making
    ? isPost
      ? 'Looking for the GIF in this post.'
      : 'Longer videos take longer. Keep this page open.'
    : result
      ? `Your ${name} is ready.${isPost ? ' It saves as an MP4.' : ''}`
      : details?.channel || ''

  return (
    <section className="hero" data-look={look}>
      <Stage look={look} picture={picture} />

      <div className="hero-words gutter pt-4 sm:pt-7">
        <h1 data-on-art className="max-w-[8em] [@media(max-height:34rem)]:max-w-none">
          {heading}
        </h1>
        <p
          data-on-art
          className="mt-5 max-w-[26ch] text-xl leading-snug min-[1360px]:absolute min-[1360px]:bottom-14 min-[1360px]:right-[var(--gutter)] min-[1360px]:mt-0 min-[1360px]:text-[1.375rem] [@media(max-height:34rem)]:mt-2 [@media(max-height:34rem)]:max-w-none"
        >
          {intro}
        </p>
      </div>

      <form
        ref={formRef}
        noValidate
        data-on-art
        className="dock gutter pb-4 pt-5 sm:pb-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (!source) takeLink(text)
        }}
      >
        {!source ? (
          <div key="link" className="arrive max-w-[56rem]">
            <label htmlFor="link" className="font-medium">
              {wantsGif ? 'Paste a link to a post on X' : 'Paste a YouTube link'}
            </label>
            <div className="field mt-2">
              <input
                ref={inputRef}
                id="link"
                type="url"
                inputMode="url"
                enterKeyHint="go"
                autoComplete="off"
                spellCheck={false}
                placeholder={wantsGif ? 'x.com/name/status/' : 'youtube.com/watch?v='}
                value={text}
                onChange={(event) => {
                  const { inputType } = event.nativeEvent as InputEvent
                  typeLink(event.target.value, /^insertFrom(Paste|Drop)/.test(inputType || ''))
                }}
                aria-invalid={Boolean(problem)}
                aria-describedby={problem ? 'link-problem' : undefined}
              />
              {text ? (
                <button
                  type="button"
                  className="key key-small"
                  onClick={() => {
                    startOver()
                    inputRef.current?.focus()
                  }}
                >
                  Clear
                </button>
              ) : (
                <button type="button" className="key key-small key-main" onClick={paste}>
                  Paste
                </button>
              )}
            </div>
            <div className="mt-3 min-h-[1.5rem] leading-snug">
              {problem ? (
                <p id="link-problem" role="alert" className="flex gap-2">
                  <ProblemIcon />
                  <span>
                    <strong className="font-semibold">{problem.title}.</strong> {problem.detail}
                  </span>
                </p>
              ) : wantsGif ? (
                <p>In X, choose Share under the post, then Copy link.</p>
              ) : (
                <p>
                  <span className="hidden sm:inline">No link? </span>Try{' '}
                  {EXAMPLES.map((film, index) => (
                    <span key={film.id}>
                      <button
                        type="button"
                        className="underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
                        onClick={() => takeLink(`https://youtu.be/${film.id}`)}
                      >
                        {film.name}
                      </button>
                      {[', ', ' or ', ''][index]}
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div
            key="video"
            className="arrive grid gap-x-10 gap-y-4 md:grid-cols-[minmax(0,1fr)_22rem] md:items-end lg:grid-cols-[minmax(0,1fr)_minmax(24rem,34rem)]"
          >
            <div aria-live="polite" className="min-h-[5.75rem] md:min-h-[7.75rem]">
              <p className="line-clamp-2 text-[1.625rem] font-medium leading-[1.1] tracking-[-0.03em] md:text-[2rem]">
                {sourceTitle}
              </p>
              {problem ? (
                <p role="alert" className="mt-2 flex gap-2 leading-snug">
                  <ProblemIcon />
                  <span>
                    <strong className="font-semibold">{problem.title}.</strong> {problem.detail}
                  </span>
                </p>
              ) : (
                <p className="mt-1.5 truncate text-soft">{news}</p>
              )}
            </div>

            <div>
              {making ? (
                <button
                  ref={mainKeyRef}
                  type="button"
                  aria-disabled="true"
                  className="key key-main w-full justify-between text-xl"
                >
                  {doing} your {name}
                  <span aria-hidden="true" className="tabular-nums">
                    {clock(seconds)}
                  </span>
                </button>
              ) : result?.link ? (
                <a ref={mainKeyRef} href={result.link} download className="key key-main text-xl">
                  <SaveIcon />
                  Save {name}
                </a>
              ) : result?.formats ? (
                <DownloadSection formats={result.formats} mainRef={mainKeyRef} />
              ) : isPost ? (
                <button
                  ref={mainKeyRef}
                  type="button"
                  className="key key-main w-full text-xl"
                  onClick={() => convert('gif')}
                >
                  Get the GIF
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {KEYS.map(({ value, about }) => (
                    <button
                      key={value}
                      ref={value === mainFormat ? mainKeyRef : undefined}
                      type="button"
                      onClick={() => convert(value)}
                      className={`key flex-col items-start justify-center gap-0 ${value === mainFormat ? 'key-main' : ''}`}
                    >
                      <span className="text-2xl tracking-[-0.03em]">{value.toUpperCase()}</span>
                      <span className="text-base font-normal">{about}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="-mx-3.5 mt-1.5 flex justify-between">
                {making ? (
                  <button type="button" className="quiet" onClick={cancel}>
                    Cancel
                  </button>
                ) : (
                  <button type="button" className="quiet" onClick={startOver}>
                    Use another link
                  </button>
                )}
                {result && !making && !isPost && (
                  <button type="button" className="quiet" onClick={() => convert(otherFormat)}>
                    {results[`${source.id}:${otherFormat}`] ? 'Back to the' : 'Get the'} {otherFormat.toUpperCase()}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* On small phones this can take a line more until the web font arrives, so that line is always kept free. */}
        <p className="mt-2 text-[0.875rem] leading-snug text-soft max-[379px]:min-h-[4.125em]">
          Only {wantsGif ? 'save GIFs' : 'convert videos'} you have permission to use. Protected by reCAPTCHA.
          Google&apos;s{' '}
          <a className="underline underline-offset-2" href="https://policies.google.com/privacy">
            privacy policy
          </a>{' '}
          and{' '}
          <a className="underline underline-offset-2" href="https://policies.google.com/terms">
            terms
          </a>{' '}
          apply.
        </p>
      </form>
    </section>
  )
}

export default FilerHandler
