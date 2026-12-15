import { useId } from 'react'
import type { ReactNode } from 'react'

const paths = {
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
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

/** 抽屉宝宝: a small drawer with a face. public/icon/app-icon.svg is the same drawing. */
export function Logo({ size = 26 }: { size?: number }) {
  const fill = useId()
  return <svg className="logo" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <defs><linearGradient id={fill} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6E9BFF" /><stop offset="1" stopColor="#2563EB" /></linearGradient></defs>
    <rect x="4" y="4" width="40" height="40" rx="13" fill={`url(#${fill})`} />
    <rect x="10" y="13" width="28" height="25" rx="8" fill="#fff" />
    <rect x="10" y="21.5" width="28" height="1.6" fill="#DCE6FF" />
    <rect x="21" y="16.3" width="6" height="2.2" rx="1.1" fill="#9DB6FF" />
    <g className="blink" fill="#1B2A55"><circle cx="19" cy="28" r="1.9" /><circle cx="29" cy="28" r="1.9" /></g>
    <g fill="#FFB3C1"><ellipse cx="15.8" cy="31.2" rx="2.3" ry="1.4" /><ellipse cx="32.2" cy="31.2" rx="2.3" ry="1.4" /></g>
    <path d="M21.6 31.4q2.4 2.3 4.8 0" stroke="#1B2A55" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <path d="M38.5 6.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#fff" />
  </svg>
}
