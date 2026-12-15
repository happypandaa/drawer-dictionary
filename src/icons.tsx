import type { ReactNode } from 'react'

const paths = {
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
  gear: <><path d="M10.3 2h3.4l.5 2.7 1.4.6 2.3-1.5 2.3 2.3-1.5 2.3.6 1.4 2.7.5v3.4l-2.7.5-.6 1.4 1.5 2.3-2.3 2.3-2.3-1.5-1.4.6-.5 2.7h-3.4l-.5-2.7-1.4-.6-2.3 1.5-2.3-2.3 1.5-2.3-.6-1.4-2.7-.5v-3.4l2.7-.5.6-1.4-1.5-2.3 2.3-2.3 2.3 1.5 1.4-.6z" /><circle cx="12" cy="12" r="3.3" /></>,
  down: <path d="M6 9l6 6 6-6" />,
  back: <path d="M15 18l-6-6 6-6" />,
  swap: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
  speaker: <><path d="M11 5L6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
} satisfies Record<string, ReactNode>

export function Icon({ name, size = 16, filled = false }: { name: keyof typeof paths; size?: number; filled?: boolean }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

export function Logo({ size = 26 }: { size?: number }) {
  return <svg className="logo" width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true">
    <image href="/icon/app-icon.png" width="1024" height="1024" />
    {/* Eyelids follow the tilt of the panda's head in the shared launcher artwork. */}
    <g fill="#1d1e3b" transform="rotate(22 581 348)">
      <ellipse className="blink" cx="504" cy="347" rx="45" ry="46" />
      <ellipse className="blink" cx="660" cy="349" rx="44" ry="46" />
    </g>
  </svg>
}
