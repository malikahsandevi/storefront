// Storefront icons: Lucide (lucide-react) behind the house IconX
// names, so callers stay unchanged. Default 20px, stroke 1.8,
// currentColor; CSS classes passed via className still size the
// svg. Brand/social glyphs (WhatsApp, Facebook, Instagram, TikTok)
// stay custom below — Lucide ships no brand logos.

import {
  ArrowRight, ArrowUpDown, Banknote, Camera, Check, ChevronDown, ChevronRight,
  Clock, Eye, EyeOff, Headset, Heart, House, LayoutGrid, Lock,
  Mail, MapPin, MessageCircle, Moon, Package, Phone, RefreshCcw,
  Search, ShieldCheck, ShoppingBag, Sun, Truck, User, X,
  type LucideIcon,
} from "lucide-react";

type P = { className?: string };

function wrap(Icon: LucideIcon) {
  return function WrappedIcon({ className }: P) {
    return <Icon className={className} size={20} strokeWidth={1.8} aria-hidden />;
  };
}

export const IconCheck = wrap(Check);
export const IconArrow = wrap(ArrowRight);
export const IconChevron = wrap(ChevronRight);
export const IconCaretDown = wrap(ChevronDown);
export const IconSearch = wrap(Search);
export const IconBag = wrap(ShoppingBag);
export const IconHeart = wrap(Heart);
export const IconSun = wrap(Sun);
export const IconMoon = wrap(Moon);
export const IconUser = wrap(User);
export const IconBox = wrap(Package);
export const IconMail = wrap(Mail);
export const IconPhone = wrap(Phone);
export const IconClock = wrap(Clock);
export const IconPin = wrap(MapPin);
export const IconEye = wrap(Eye);
export const IconEyeOff = wrap(EyeOff);
export const IconClose = wrap(X);
export const IconShield = wrap(ShieldCheck);
export const IconTruck = wrap(Truck);
export const IconChat = wrap(MessageCircle);
export const IconCamera = wrap(Camera);
export const IconLock = wrap(Lock);
export const IconHome = wrap(House);
export const IconGrid = wrap(LayoutGrid);
export const IconSort = wrap(ArrowUpDown);
export const IconCash = wrap(Banknote);
export const IconReturns = wrap(RefreshCcw);
export const IconSupport = wrap(Headset);

/* ── Brand / social glyphs (no Lucide equivalent) ────────────── */

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
  "aria-hidden": true,
} as const;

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
