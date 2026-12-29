'use client'

import { useEffect, useRef } from 'react'
import { PAPER_CHANGED } from '@/helper/papers'
import type { Press } from '@/helper/print/press'

type FilmStripProps = {
  /** What the right-hand end turns into. */
  end: 'bars' | 'picture'
}

const DESCRIPTION = {
  bars: 'One film still from left to right: out of focus, then printed in two inks, then as sound bars',
  picture: 'One film still from left to right: out of focus, then printed in two inks, then in full colour',
}

/** A video on its way to becoming a file, in one wide print. The change follows the pointer. */
const FilmStrip = ({ end }: FilmStripProps) => {
  const imageRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const image = imageRef.current
    const canvas = canvasRef.current
    if (!image || !canvas) return

    let press: Press | null = null
    let gone = false
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const sizes = new ResizeObserver(() => {
      press?.resize({ width: canvas.clientWidth, height: canvas.clientHeight, top: 0, bottom: 0 })
    })
    const usePaper = () => press?.usePaper()

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        Promise.all([import('@/helper/print/press'), image.decode()])
          .then(([{ createPress }]) => {
            if (gone) return
            press = createPress(canvas, { still, strip: end })
            if (!press) return
            sizes.observe(canvas)
            press.printStrip(image)
            window.addEventListener(PAPER_CHANGED, usePaper)
          })
          .catch(() => {})
      },
      { rootMargin: '900px' }
    )
    near.observe(canvas)

    const follow = (event: PointerEvent) => press?.slide(event.offsetX / canvas.clientWidth)
    const letGo = () => press?.slide(null)
    if (!still) {
      canvas.addEventListener('pointermove', follow)
      canvas.addEventListener('pointerleave', letGo)
    }

    return () => {
      gone = true
      near.disconnect()
      sizes.disconnect()
      window.removeEventListener(PAPER_CHANGED, usePaper)
      canvas.removeEventListener('pointermove', follow)
      canvas.removeEventListener('pointerleave', letGo)
      press?.destroy()
    }
  }, [end])

  return (
    <div
      role="img"
      aria-label={DESCRIPTION[end]}
      className="relative h-[clamp(15rem,34vw,40rem)] overflow-hidden bg-surface"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        src="/sprite-fright.webp"
        width={1280}
        height={720}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[50%_42%] grayscale"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-pan-y opacity-0 data-[ready]:opacity-100 motion-safe:cursor-ew-resize"
      />
    </div>
  )
}

export default FilmStrip
