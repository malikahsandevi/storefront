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
  /** Photo-zone rect, in the hero card's own coordinate space. */
  from: Rect;
  /** Hero-card rect, same space: the card's border box expressed
   *  against its own padding box (left/top = −border width). */
  frame: Rect;
  /** The landed box in fluid form: the −border offsets plus a
   *  calc() size — 100% of the card's padding box plus the border
   *  widths. (Plain left+right offsets cannot size an <img>: as a
   *  replaced element it falls back to its intrinsic size and the
   *  end offset is dropped.) Once the open morph lands, the photo
   *  is sized by these percentages, so it IS the hero's box at all
   *  times — if the hero grows or shrinks (the details side is not
   *  in this card any more, but a window resize still moves it),
   *  the photo follows instantly and exactly, no gap. */
  fluid: { left: number; top: number; width: string; height: string; radius: number };
  stage: "from" | "to";
  closing: boolean;
  /** The hero card element the fill layer is portaled into. */
  host: HTMLElement;
}

/** The profile hero's PHOTO ZONE (fresh /account structure,
 *  2026-11-29): a large rounded area filling the hero's left
 *  cell — the customer's photo full-bleed (cover) when there is a
 *  loadable one; their initials as art on a primary-tinted
 *  gradient when there is not (a stored placeholder value,
 *  "default-avatar.png", or a failed load must never paint the
 *  browser's broken-image glyph — same fallback contract as
 *  ReviewAvatar).
 *
 *  The EYE badge on the zone opens the fill view (Ahsan's fill
 *  idea, 2026-11-28, at hero scale in the new structure): the
 *  hero's other content fades out (the page does that via
 *  onFillChange) while the photo morphs out of the zone to fill
 *  THE ENTIRE HERO CARD, cover-fit, corners rounding to the
 *  hero's own radius. The cross at the hero's top-right (or
 *  Escape) morphs it back into the zone and the hero's content
 *  fades back in.
 *
 *  The fill layer is portaled into the hero card itself and
 *  positioned in the card's own coordinate space — no sticky, no
 *  fixed, no viewport-derived size, no scroll lock. The page
 *  scrolls normally and the filled hero scrolls with it, like
 *  any other card. And the landed fill is FLUID: sized by calc()
 *  percentages of the card (100% + its borders), so it has no
 *  fixed size of its own and tracks the card's box exactly.
 *  Closing re-measures the photo's then-current box, so the
 *  morph back starts from the true size even after a resize. */
export default function AccountAvatar({
  name,
  avatar,
  onFillChange,
}: {
  name: string;
  avatar?: string;
  /** Told when the fill view opens/closes so the hero can fade
   *  its other content out and back in, in sync with the morph. */
  onFillChange?: (active: boolean) => void;
}) {
  const [failed, setFailed] = useState(false);
  const zoneRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [fill, setFill] = useState<FillState | null>(null);
  const [primed, setPrimed] = useState(false);
  /** True once the open morph has landed and the photo has gone
   *  fluid inside the hero (see FillState.fluid). */
  const [landed, setLanded] = useState(false);
  /** Token guarding the landing timer: bumped on every open and
   *  close, so a stale timer can never land a fill that has
   *  already started closing (or a newer fill). */
  const landTokenRef = useRef(0);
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

  /** A viewport rect expressed in the hero card's coordinate
   *  space — the space an absolutely positioned child of the card
   *  lives in (origin at the card's padding box, so the card's
   *  border width is subtracted too). Both rects are read in the
   *  same instant, so the scroll offset cancels out of the
   *  subtraction wherever the page is scrolled to. This is the
   *  ONLY coordinate space the fill ever uses. */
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

  const measureZoneInCard = useCallback(
    (card: HTMLElement): Rect | null => {
      const el = zoneRef.current;
      if (!el || !el.isConnected) return null;
      const r = inCardSpace(card, el.getBoundingClientRect());
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20;
      return { ...r, radius };
    },
    [inCardSpace],
  );

  /** The hero's own box in card space: sized to the card's border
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

  /** The same border box in fluid form for the landed state:
   *  −border offsets, and a size of 100% (the card's padding box)
   *  plus the border widths on each axis — percentages make it
   *  track every later change of the card's box on its own. */
  const cardFluid = useCallback((card: HTMLElement) => {
    const cs = getComputedStyle(card);
    const radius = parseFloat(cs.borderTopLeftRadius) || 24;
    const bl = parseFloat(cs.borderLeftWidth) || 0;
    const bt = parseFloat(cs.borderTopWidth) || 0;
    const br = parseFloat(cs.borderRightWidth) || 0;
    const bb = parseFloat(cs.borderBottomWidth) || 0;
    const plus = (px: number) => `calc(100% + ${Math.round(px * 1000) / 1000}px)`;
    return {
      left: -bl,
      top: -bt,
      width: plus(bl + br),
      height: plus(bt + bb),
      radius,
    };
  }, []);

  const openFill = () => {
    const el = zoneRef.current;
    if (!el || !el.isConnected) return;
    const card = el.closest("[data-profile-card]");
    if (!(card instanceof HTMLElement)) return;
    const from = measureZoneInCard(card);
    if (!from) return;
    const frame = cardFrame(card);
    const fluid = cardFluid(card);
    const token = ++landTokenRef.current;
    setLanded(false);
    setPrimed(false);
    setFill({ from, frame, fluid, stage: "from", closing: false, host: card });
    // The hero's other content fades out as the photo fills it.
    onFillChange?.(true);
    // Two frames later the image sits at the zone; flipping the
    // stage then morphs it into the hero frame.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPrimed(true);
        setFill((f) => (f && !f.closing ? { ...f, stage: "to" } : f));
        // Once the morph has run its course, the photo goes
        // fluid: from here on it is pinned to the hero's edges
        // and follows the hero's box, whatever changes it.
        later(() => {
          if (landTokenRef.current === token) setLanded(true);
        }, MORPH_MS + 60);
      });
    });
  };

  const closeFill = useCallback(() => {
    // The photo leaves its fluid landed state NOW: the morph back
    // runs on measured boxes again, starting from the box the
    // fluid state currently gives it (re-measured below).
    landTokenRef.current++;
    setLanded(false);
    setFill((current) => {
      if (!current || current.closing) return current;
      const card = current.host;
      // The morph back starts from the photo's CURRENT box and
      // ends at the zone — both re-measured now, in card space,
      // so a page scrolled since opening cannot displace either
      // end.
      const img = imgRef.current;
      const start = img
        ? { ...inCardSpace(card, img.getBoundingClientRect()), radius: current.frame.radius }
        : current.frame;
      const zone = measureZoneInCard(card);
      return {
        ...current,
        from: zone ?? current.from,
        frame: start,
        closing: true,
      };
    });
    // Paint the start box without a transition for one frame, then
    // flip to the zone with the transition on.
    setPrimed(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPrimed(true);
        setFill((f) => (f && f.closing ? { ...f, stage: "from" } : f));
      });
    });
    // The hero's content fades back in as the photo returns.
    onFillChange?.(false);
    later(() => {
      setFill(null);
      setPrimed(false);
    }, MORPH_MS + 80);
  }, [inCardSpace, later, measureZoneInCard, onFillChange]);

  // Esc closes. The page is NOT scroll-locked: the fill lives in
  // the hero's own space and scrolls with the page, by design.
  useEffect(() => {
    if (!fill) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFill();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fill, closeFill]);

  const rect = fill ? (fill.stage === "from" ? fill.from : fill.frame) : null;
  /** Landed: the morph is done and the photo is fluid in the
   *  hero — glued to its edges by the fluid offsets, following
   *  the hero's box as it changes. Any other moment (mid-morph,
   *  closing) runs on the measured boxes above. */
  const fluidActive = Boolean(fill && landed && fill.stage === "to" && !fill.closing);

  return (
    <div ref={zoneRef} data-photo-zone className="acct-zone absolute inset-0">
      {!usable ? (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center rounded-[20px]"
          style={{
            background:
              "linear-gradient(140deg, color-mix(in srgb, var(--sf-primary) 48%, var(--sf-surface)) 0%, color-mix(in srgb, var(--sf-primary) 22%, var(--sf-secondary)) 55%, var(--sf-surface-2) 100%)",
            boxShadow:
              "0 26px 60px -18px var(--sf-glow), inset 0 0 0 1px color-mix(in srgb, var(--sf-primary) 35%, transparent)",
          }}
        >
          <span
            className="font-display font-bold"
            style={{
              fontSize: 72,
              color: "color-mix(in srgb, var(--sf-primary) 82%, var(--sf-text))",
              textShadow: "0 0 26px color-mix(in srgb, var(--sf-primary) 45%, transparent)",
            }}
          >
            {initials || "?"}
          </span>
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
            className="absolute inset-0 h-full w-full rounded-[20px] object-cover"
            style={{
              visibility: fill ? "hidden" : "visible",
              boxShadow:
                "0 26px 60px -18px var(--sf-glow), 0 0 0 1px color-mix(in srgb, var(--sf-primary) 42%, transparent)",
            }}
          />
          {/* Eye badge on the photo zone: opens the hero fill. */}
          <button
            type="button"
            onClick={openFill}
            aria-label="View profile photo"
            title="View photo"
            className="acct-badge absolute bottom-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white shadow-lg backdrop-blur-sm transition hover:bg-primary"
            style={{ visibility: fill ? "hidden" : "visible" }}
          >
            <IconEye className="h-5 w-5" />
          </button>
        </>
      )}

      {fill &&
        rect &&
        avatar &&
        createPortal(
          <>
            {/* The morphing photo itself: photo zone <-> the hero
                card's own box. Absolutely positioned inside the
                hero, in the hero's own coordinates, so it scrolls
                with the page like any other part of the card. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={avatar}
              alt={name}
              data-avatar-fill-image
              className="absolute z-[90] object-cover shadow-2xl"
              style={
                fluidActive && fill
                  ? {
                      // Landed and fluid: the size is a calc()
                      // percentage of the hero, so it tracks the
                      // hero's box exactly as the box changes. No
                      // transition: following the card is instant,
                      // not animated.
                      left: fill.fluid.left,
                      top: fill.fluid.top,
                      width: fill.fluid.width,
                      height: fill.fluid.height,
                      borderRadius: fill.fluid.radius,
                      maxWidth: "none",
                    }
                  : {
                      left: rect.left,
                      top: rect.top,
                      width: rect.width,
                      height: rect.height,
                      borderRadius: rect.radius,
                      // Preflight's img max-width:100% would clamp
                      // the photo to the hero's padding box — short
                      // of the hero's edge. The fill must be the
                      // hero's box exactly, border to border.
                      maxWidth: "none",
                      transition: primed ? MORPH_TRANSITION : undefined,
                    }
              }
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
    </div>
  );
}
