"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconClose, IconEye } from "@/components/icons";

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}

const MORPH_MS = 320;
const EASING = "cubic-bezier(0.22, 0.61, 0.36, 1)";
const MORPH_TRANSITION = `left ${MORPH_MS}ms ${EASING}, top ${MORPH_MS}ms ${EASING}, width ${MORPH_MS}ms ${EASING}, height ${MORPH_MS}ms ${EASING}, border-radius ${MORPH_MS}ms ${EASING}`;

interface FillState {
  /** Disc rect, in the profile card's own coordinate space. */
  from: Rect;
  /** Card rect, same space: the card's border box expressed
   *  against its own padding box (left/top = −border width). */
  frame: Rect;
  stage: "from" | "to";
  closing: boolean;
  /** The profile card element the fill layer is portaled into. */
  host: HTMLElement;
}

/** The account card's big profile disc: the customer's photo when
 *  there is a loadable one; their initials on the house disc when
 *  there is not — a stored placeholder value ("default-avatar.png")
 *  or a failed load must never paint the browser's broken-image
 *  glyph. Same fallback contract as ReviewAvatar, at profile size.
 *
 *  The disc always wears a primary-colour ring. When a real photo
 *  is showing, an eye badge pinned to the rim at the 4 o'clock
 *  position opens the fill view (Ahsan's design, 2026-11-28; set
 *  back to the card for good by his final word, 2026-11-29:
 *  "phely ki tharah banwo, usi block me set krna hai"): the card's
 *  other content fades out (the page does that via onFillChange)
 *  while the photo — ring and all — morphs out of the circle to
 *  fill THE PROFILE CARD it lives in, cover-fit, corners rounding
 *  to the card's own radius. The cross at the card's top-right (or
 *  Escape) morphs it back into the circle and the card's details
 *  fade back in.
 *
 *  The block is the card, and only the card: the details card,
 *  quick links, My Orders and My Collection are never touched,
 *  hidden or covered. The fill layer is portaled into the card
 *  itself and positioned in the card's own coordinate space — no
 *  sticky, no fixed, no viewport-derived size, no scroll lock.
 *  The page scrolls normally and the filled card scrolls with it,
 *  like any other card. */
export default function AccountAvatar({
  name,
  avatar,
  size = 148,
  onFillChange,
}: {
  name: string;
  avatar?: string;
  size?: number;
  /** Told when the fill view opens/closes so the card can fade its
   *  other content out and back in, in sync with the morph. */
  onFillChange?: (active: boolean) => void;
}) {
  const [failed, setFailed] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [fill, setFill] = useState<FillState | null>(null);
  const [primed, setPrimed] = useState(false);
  const timersRef = useRef<number[]>([]);

  const usable = Boolean(avatar) && /^https?:\/\//i.test(avatar || "") && !failed;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  /** A viewport rect expressed in the card's coordinate space —
   *  the space an absolutely positioned child of the card lives in
   *  (origin at the card's padding box, so the card's border width
   *  is subtracted too). Both rects are read in the same instant,
   *  so the scroll offset cancels out of the subtraction wherever
   *  the page is scrolled to. This is the ONLY coordinate space
   *  the fill ever uses. */
  const inCardSpace = useCallback((card: HTMLElement, box: DOMRect): Rect => {
    const g = card.getBoundingClientRect();
    return {
      left: box.left - g.left - card.clientLeft,
      top: box.top - g.top - card.clientTop,
      width: box.width,
      height: box.height,
      radius: 0,
    };
  }, []);

  const measureDiscInCard = useCallback(
    (card: HTMLElement): Rect | null => {
      const el = wrapRef.current;
      if (!el || !el.isConnected) return null;
      const r = inCardSpace(card, el.getBoundingClientRect());
      return { ...r, radius: r.width / 2 };
    },
    [inCardSpace],
  );

  /** The card's own box in card space: sized to the card's border
   *  box, offset by −border so the landed photo covers the card
   *  exactly, edge to edge, corners at the card's radius. */
  const cardFrame = useCallback((card: HTMLElement): Rect => {
    const g = card.getBoundingClientRect();
    const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 24;
    return {
      left: -card.clientLeft,
      top: -card.clientTop,
      width: g.width,
      height: g.height,
      radius,
    };
  }, []);

  const openFill = () => {
    const el = wrapRef.current;
    if (!el || !el.isConnected) return;
    const card = el.closest("[data-profile-card]");
    if (!(card instanceof HTMLElement)) return;
    const from = measureDiscInCard(card);
    if (!from) return;
    const frame = cardFrame(card);
    setPrimed(false);
    setFill({ from, frame, stage: "from", closing: false, host: card });
    // The card's details fade out as the photo fills the card.
    onFillChange?.(true);
    // Two frames later the image sits at the disc; flipping the
    // stage then morphs it into the card frame.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPrimed(true);
        setFill((f) => (f && !f.closing ? { ...f, stage: "to" } : f));
      });
    });
  };

  const closeFill = useCallback(() => {
    setFill((current) => {
      if (!current || current.closing) return current;
      const card = current.host;
      // The morph back starts from the photo's CURRENT box and
      // ends at the disc — both re-measured now, in card space, so
      // a page scrolled since opening cannot displace either end.
      const img = imgRef.current;
      const start = img
        ? { ...inCardSpace(card, img.getBoundingClientRect()), radius: current.frame.radius }
        : current.frame;
      const disc = measureDiscInCard(card);
      return {
        ...current,
        from: disc ?? current.from,
        frame: start,
        closing: true,
      };
    });
    // Paint the start box without a transition for one frame, then
    // flip to the disc with the transition on.
    setPrimed(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPrimed(true);
        setFill((f) => (f && f.closing ? { ...f, stage: "from" } : f));
      });
    });
    // The card's details fade back in as the photo returns.
    onFillChange?.(false);
    later(() => {
      setFill(null);
      setPrimed(false);
    }, MORPH_MS + 80);
  }, [inCardSpace, later, measureDiscInCard, onFillChange]);

  // Esc closes. The page is NOT scroll-locked: the fill lives in
  // the card's own space and scrolls with the page, by design.
  useEffect(() => {
    if (!fill) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFill();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fill, closeFill]);

  const rect = fill ? (fill.stage === "from" ? fill.from : fill.frame) : null;

  return (
    <span
      ref={wrapRef}
      className="relative inline-block flex-none"
      style={{ width: size, height: size }}
    >
      {!usable ? (
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center rounded-full border-4 border-primary bg-primary/20 font-display font-bold text-primary"
          style={{ fontSize: Math.round(size * 0.36) }}
        >
          {initials || "?"}
        </span>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={avatar}
            src={avatar}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full rounded-full border-4 border-primary object-cover"
            style={{ visibility: fill ? "hidden" : "visible" }}
          />
          {/* Eye badge pinned ON the rim at 4 o'clock: its centre
              sits on the circle's boundary (93.3% across, 75% down
              is the rim point 30° below the right-hand horizontal),
              so the badge straddles the edge. */}
          <button
            type="button"
            onClick={openFill}
            aria-label="View profile photo"
            title="View photo"
            className="absolute z-10 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-ink-2 text-cream shadow-lg transition hover:text-primary"
            style={{
              left: "93.3%",
              top: "75%",
              transform: "translate(-50%, -50%)",
              visibility: fill ? "hidden" : "visible",
            }}
          >
            <IconEye className="h-[18px] w-[18px]" />
          </button>
        </>
      )}

      {fill &&
        rect &&
        avatar &&
        createPortal(
          <>
            {/* The morphing photo itself: disc <-> the profile
                card's own box, primary ring on it the whole way.
                Absolutely positioned inside the card, in the card's
                own coordinates, so it scrolls with the page like
                any other part of the card. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={avatar}
              alt={name}
              data-avatar-fill-image
              className="absolute z-[90] border-4 border-primary object-cover shadow-2xl"
              style={{
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                borderRadius: rect.radius,
                // Preflight's img max-width:100% would clamp the
                // photo to the card's padding box — 2px short of
                // the card's edge. The fill must be the card's box
                // exactly, border to border.
                maxWidth: "none",
                transition: primed ? MORPH_TRANSITION : undefined,
              }}
            />
            {fill.stage === "to" && !fill.closing && (
              <button
                type="button"
                onClick={closeFill}
                aria-label="Close photo view"
                className="absolute z-[91] flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white shadow-lg transition hover:bg-primary"
                style={{ right: 12, top: 12 }}
              >
                <IconClose className="h-4 w-4" />
              </button>
            )}
          </>,
          fill.host,
        )}
    </span>
  );
}
