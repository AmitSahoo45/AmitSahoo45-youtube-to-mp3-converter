'use client'

import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { PAPER_CHANGED } from '@/helper/papers'
import type { Picture } from '@/helper/pictures'
import type { Look, Press } from '@/helper/print/press'

type StageProps = {
  look: Look
  picture: Picture | null
}

/** The artwork behind the opening screen. It prints the video or GIF that was pasted. */
const Stage = ({ look, picture }: StageProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pressRef = useRef<Press | null>(null)
  const latest = useRef({ look, picture })
  const [cannotDraw, setCannotDraw] = useState(false)

  useEffect(() => {
    latest.current = { look, picture }
    pressRef.current?.show(look, picture)
  }, [look, picture])

  useEffect(() => {
    const canvas = canvasRef.current
    const hero = canvas?.closest<HTMLElement>('.hero')
    if (!canvas || !hero) return

    const stop = new AbortController()
    const watchers: { disconnect: () => void }[] = []

    import('@/helper/print/press').then(({ createPress }) => {
      if (stop.signal.aborted) return
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const press = createPress(canvas, { still })
      if (!press) {
        setCannotDraw(true)
        return
      }
      pressRef.current = press

      const dock = hero.querySelector<HTMLElement>('.dock')
      const words = document.createRange()
      const measure = () => {
        const corner = hero.getBoundingClientRect()
        press.resize({
          width: hero.clientWidth,
          height: hero.clientHeight,
          top: parseFloat(getComputedStyle(hero).paddingTop),
          bottom: dock?.offsetHeight ?? 0,
          text: Array.from(hero.querySelectorAll('[data-on-art]'), (element) => {
            words.selectNodeContents(element)
            const { left, top, width, height } = words.getBoundingClientRect()
            return [left - corner.left, top - corner.top, width, height]
          }),
        })
      }
      const sizes = new ResizeObserver(measure)
      sizes.observe(hero)
      if (dock) sizes.observe(dock)

      const sight = new IntersectionObserver(([entry]) => press.pause(!entry.isIntersecting))
      sight.observe(hero)
      watchers.push(sizes, sight)

      measure()
      document.fonts.ready.then(() => {
        if (!stop.signal.aborted) measure()
      })
      press.show(latest.current.look, latest.current.picture)

      const { signal } = stop
      window.addEventListener(PAPER_CHANGED, press.usePaper, { signal })
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType === 'touch') return
          const { left, top } = hero.getBoundingClientRect()
          press.pluck(event.clientX - left, event.clientY - top, event.movementY)
        },
        { signal, passive: true }
      )
    })

    return () => {
      stop.abort()
      watchers.forEach((watcher) => watcher.disconnect())
      pressRef.current?.destroy()
      pressRef.current = null
    }
  }, [])

  /* When YouTube does not have the large picture, it sends a tiny grey one instead. */
  const trySmaller = ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
    const smaller = picture?.addresses[1]
    if (smaller && currentTarget.naturalWidth < 200 && currentTarget.src !== smaller) currentTarget.src = smaller
  }

  return (
    <div className="stage" aria-hidden="true">
      <canvas ref={canvasRef} />
      {cannotDraw && picture && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={picture.id}
          src={picture.addresses[0]}
          alt=""
          onLoad={trySmaller}
          onError={trySmaller}
          className={`absolute inset-x-0 top-[18%] aspect-video w-full md:top-[var(--nav)] md:aspect-auto md:h-[calc(100%-var(--nav)-12rem)] ${picture.film ? 'object-contain' : 'object-cover'}`}
        />
      )}
    </div>
  )
}

export default Stage
