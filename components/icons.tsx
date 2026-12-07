// Shared stroke icons (20px, currentColor) in the reference design's
// line style. Pure presentational SVGs — no behaviour attached.

type P = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
  "aria-hidden": true,
} as const;

export function IconCheck({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}

export function IconArrow({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function IconChevron({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  );
}

export function IconCaretDown({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="m5.5 9.5 6.5 6.5 6.5-6.5" />
    </svg>
  );
}

export function IconSearch({ className }: P) {
  return (
    <svg {...base} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.6-4.6" />
    </svg>
  );
}

export function IconBag({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M5.5 8h15l-1.6 10.2a1.5 1.5 0 0 1-1.5 1.3H8.4a1.5 1.5 0 0 1-1.5-1.2L5.5 8Z" />
      <path d="M8.8 10V6.8a3.2 3.2 0 0 1 6.4 0V10" />
    </svg>
  );
}

export function IconHeart({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.6 3.5 7.2 5.3 5.5 7.6 5.5c1.7 0 3.4 1 4.4 2.6.9-1.6 2.7-2.6 4.4-2.6 2.3 0 4.1 1.7 4.1 4.1 0 3.6-3.5 6.9-8.5 10.9Z" />
    </svg>
  );
}

export function IconSun({ className }: P) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19" />
    </svg>
  );
}

export function IconMoon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M20 13.6A8.2 8.2 0 1 1 10.4 4 6.6 6.6 0 0 0 20 13.6Z" />
    </svg>
  );
}

export function IconUser({ className }: P) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c1.2-3.2 3.8-4.8 7-4.8s5.8 1.6 7 4.8" />
    </svg>
  );
}

export function IconBox({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="M4 7l8 4 8-4" />
      <path d="M12 11v10" />
    </svg>
  );
}

export function IconMail({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function IconPhone({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3c0 .8-.7 1.5-1.5 1.4C10.8 16.9 7.1 13.2 6.1 5c-.1-.8.6-1.5 1.4-1.5Z" />
    </svg>
  );
}

/** WhatsApp glyph — the brand mark is a filled silhouette, so this
 *  one fills instead of stroking, in the same 24px box. */
export function IconWhatsApp({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.4 15.2L2.6 22l4.9-1a9.94 9.94 0 1 0 4.54-19Zm0 1.8a8.14 8.14 0 1 1-4.16 15.13l-.3-.18-3.1.64.66-2.95-.2-.31A8.14 8.14 0 0 1 12.04 3.8Zm-3.1 4.06c-.17 0-.45.06-.68.31-.23.26-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.6.13.17 1.75 2.8 4.4 3.8 2.2.83 2.64.67 3.12.56.48-.11 1.56-.64 1.78-1.26.22-.62.22-1.15.15-1.26-.07-.1-.25-.17-.53-.26-.27-.1-1.6-.79-1.85-.88-.25-.09-.43-.13-.61.14-.18.27-.7.86-.86 1.04-.16.18-.32.2-.6.07-.28-.14-1.17-.58-2.23-1.38-.82-.61-1.38-1.37-1.54-1.6-.16-.24-.02-.37.12-.49.13-.12.27-.31.41-.47.14-.16.18-.27.27-.46.09-.18.05-.35-.02-.49-.07-.14-.62-1.5-.85-2.04-.22-.5-.44-.44-.61-.44Z" />
    </svg>
  );
}

/** Facebook glyph — filled brand silhouette, same 24px box as
 *  the WhatsApp mark. */
export function IconFacebook({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2.1-.1-2.1 0-3.6 1.3-3.6 3.7V11H8.3v3h2.4v7h2.8Z" />
    </svg>
  );
}

/** Instagram glyph — the camera outline reads fine as a stroke
 *  in the house line style. */
export function IconInstagram({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** TikTok glyph — filled brand silhouette, same 24px box as
 *  the WhatsApp mark. */
export function IconTikTok({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.6 0-3-.5-3.9-1.3v6.6c0 3.4-2.5 5.8-5.7 5.8A5.6 5.6 0 0 1 5.3 15c0-3.2 2.6-5.7 6-5.5v3.1c-1.5-.3-2.9.8-2.9 2.4 0 1.4 1.1 2.5 2.5 2.5 1.5 0 2.6-1.1 2.6-2.7V3h3.1Z" />
    </svg>
  );
}

export function IconClock({ className }: P) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconPin({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M12 21s-6.5-5.3-6.5-10.4a6.5 6.5 0 0 1 13 0C18.5 15.7 12 21 12 21Z" />
      <circle cx="12" cy="10.3" r="2.4" />
    </svg>
  );
}

export function IconEye({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconEyeOff({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 4l16 16" />
      <path d="M10.6 6.1A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.4 17.4 0 0 1-3.4 4" />
      <path d="M6.2 8.1A16.7 16.7 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.7-.4 3.9-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

export function IconClose({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconShield({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3.5 5 6v5.5c0 4.4 2.9 7.4 7 9 4.1-1.6 7-4.6 7-9V6l-7-2.5Z" />
      <path d="m9 11.8 2.2 2.2L15.5 9.5" />
    </svg>
  );
}

export function IconTruck({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </svg>
  );
}

export function IconChat({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" />
    </svg>
  );
}

export function IconCamera({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 8h2.6l2-2.5h6.8L17.4 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  );
}

export function IconLock({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </svg>
  );
}

/* ── Phase B (Marketplace) additions ─────────────────────────── */

export function IconHome({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v10h12V10" />
    </svg>
  );
}

export function IconGrid({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  );
}

export function IconCash({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <circle cx="12" cy="12.5" r="3" />
      <path d="M6.5 9.5h.01M17.5 15.5h.01" />
    </svg>
  );
}

export function IconReturns({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 9a8 8 0 0 1 14.5-3M20 15a8 8 0 0 1-14.5 3" />
      <path d="M18.5 2v4h-4M5.5 22v-4h4" />
    </svg>
  );
}

export function IconSupport({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 13a8 8 0 0 1 16 0" />
      <rect x="2.5" y="13" width="4" height="6" rx="2" />
      <rect x="17.5" y="13" width="4" height="6" rx="2" />
      <path d="M19.5 19a3 3 0 0 1-3 3h-3" />
    </svg>
  );
}
