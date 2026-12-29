'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type NavLinkProps = {
  href: string
  children: ReactNode
}

/** Header link that stays dark on the page it points to. */
const NavLink = ({ href, children }: NavLinkProps) => {
  const isHere = usePathname() === href

  return (
    <Link
      href={href}
      aria-current={isHere ? 'page' : undefined}
      className={`whitespace-nowrap rounded-md px-2 py-2.5 hover:text-ink min-[360px]:px-2.5 sm:px-3 ${isHere ? 'text-ink' : 'text-soft'}`}
    >
      {children}
    </Link>
  )
}

export default NavLink
