const PATHS = {
  home: <rect x="3" y="6" width="18" height="12" rx="4" />,
  spark: <path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="currentColor" stroke="none" />,
  chart: <path d="M4 4h16v16H4zM8 16v-4M12 16V8M16 16v-2" />,
  pill: <path d="M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7zM3 12h18" />,
  grid: <path d="M4 4h16v16H4zM12 4v16M4 12h16" />,
  info: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7v.5" />,
  back: <path d="M15 5l-7 7 7 7" />,
  moon: <path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z" fill="#fdc935" stroke="none" />,
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className={`icon icon-${name}`} viewBox="0 0 24 24" aria-hidden="true">
    {PATHS[name]}
  </svg>
)
