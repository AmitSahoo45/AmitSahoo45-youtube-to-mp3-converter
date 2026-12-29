const icon = {
  viewBox: '0 0 24 24',
  className: 'h-6 w-6 shrink-0',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const SaveIcon = () => (
  <svg {...icon}>
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  </svg>
)

export const ProblemIcon = () => (
  <svg {...icon}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.25M12 16.4v.1" />
  </svg>
)
