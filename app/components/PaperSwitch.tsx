'use client'

import { useEffect, useState } from 'react'
import { PAPER_CHANGED, PAPERS, type PaperId } from '@/helper/papers'

type Transition = { ready: Promise<void> }
type WithTransitions = Document & { startViewTransition?: (change: () => void) => Transition }

const Swatch = ({ colors }: { colors: readonly [string, string] }) => (
  <span
    aria-hidden="true"
    className="block h-5 w-5 rounded-full shadow-[inset_0_0_0_1px_rgb(128_128_128/.55)]"
    style={{ background: `linear-gradient(135deg, ${colors[0]} 50%, ${colors[1]} 50%)` }}
  />
)

const PaperSwitch = () => {
  const [current, setCurrent] = useState<PaperId | null>(null)

  useEffect(() => {
    setCurrent((document.documentElement.dataset.paper as PaperId) || 'swiss')
  }, [])

  const choose = (id: PaperId, button: HTMLElement) => {
    if (id === current) return
    const page = document.documentElement

    const change = () => {
      page.dataset.paper = id
      const color = getComputedStyle(page).getPropertyValue('--paper').trim()
      document.querySelectorAll('meta[name="theme-color"]').forEach((tag) => {
        tag.setAttribute('content', color)
      })
      window.dispatchEvent(new Event(PAPER_CHANGED))
    }

    setCurrent(id)
    try {
      localStorage.setItem('paper', id)
    } catch {
      // Private windows may refuse. The choice then lasts until the page closes.
    }

    const start = (document as WithTransitions).startViewTransition
    if (!start || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change()
      return
    }

    const { left, top, width, height } = button.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    start
      .call(document, change)
      .ready.then(() => {
        page.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
        )
      })
      .catch(() => {})
  }

  const position = PAPERS.findIndex(({ id }) => id === current)
  const next = PAPERS[(position + 1) % PAPERS.length]

  return (
    <>
      <div role="group" aria-label="Page colours" className="hidden items-center sm:flex">
        {PAPERS.map(({ id, name, colors }) => (
          <button
            key={id}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={current === id}
            onClick={(event) => choose(id, event.currentTarget)}
            className="grid h-9 w-9 place-items-center rounded-full"
          >
            <span className={`rounded-full p-[3px] ${current === id ? 'ring-2 ring-ink' : 'hover:ring-2 hover:ring-line'}`}>
              <Swatch colors={colors} />
            </span>
          </button>
        ))}
      </div>

      <button
        type="button"
        aria-label={`Change page colours to ${next.name}`}
        onClick={(event) => choose(next.id, event.currentTarget)}
        className="-mr-2 grid h-11 w-11 place-items-center rounded-full sm:hidden"
      >
        <Swatch colors={next.colors} />
      </button>
    </>
  )
}

export default PaperSwitch
