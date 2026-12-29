type MarkProps = {
  className?: string
}

/** Four sound bars that together make a play button. */
const Mark = ({ className }: MarkProps) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <rect x="2" y="1.5" width="3.8" height="21" rx="1.9" />
    <rect x="7.6" y="4.8" width="3.8" height="14.4" rx="1.9" />
    <rect x="13.2" y="8" width="3.8" height="8" rx="1.9" />
    <rect x="18.8" y="10.1" width="3.8" height="3.8" rx="1.9" />
  </svg>
)

export default Mark
