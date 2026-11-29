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
  /** Disc rect, in the profile region's own coordinate space. */
  from: Rect;
  /** Region rect, same space: always {0, 0, region.w, region.h}
   *  at measure time. */
  frame: Rect;
  stage: "from" | "to";
  closing: boolean;
  /** After the open morph lands, the image switches to a fluid
   *  inset-0 rect in region space, so it IS the region's box —
   *  if the region's height shifts while filled (lazy images
   *  loading in the sections below), the photo tracks it exactly
   *  instead of freezing at the open-time measurement. */
  settled: boolean;
  /** The profile region element the fill layer is portaled into. */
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
 *  position opens the fill view (Ahsan's design, 2026-11-28): the
 *  whole profile region's content fades out (the page does that
 *  via onFillChange) while the photo — ring and all — morphs out
 *  of the circle to fill the ENTIRE profile area (the top row,
 *  quick links, My Orders and My Collection — the
 *  [data-profile-region] wrapper), cover-fit, corners rounding to
 *  the card radius.
 *
 *  The filled photo lives INSIDE its block (Ahsan's correction,
 *  2026-11-29): it is positioned in the region's own coordinate
 *  space and nowhere else — no sticky, no fixed, no
 *  viewport-derived size. When the page scrolls, the photo
 *  scrolls with the block like any part of it. The cross at the
 *  filled block's top-right (or Escape) morphs it back into the
 *  circle and every section fades back in. (The round-4 sticky
 *  frame is gone: it sized the photo from a separate sticky box's
 *  client size in a second coordinate space, which displaced the
 *  photo out of its block on the live site.) */
export default function AccountAvatar({
  name,
  avatar,
  size = 148,
  onFillChange,
}: {
  name: string;
  avatar?: string;
  size?: number;
  /** Told when the fill view opens/closes so the page can fade the
   *  whole profile region's content out and back in, in sync with
   *  the morph. */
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

  /** A viewport rect expressed in the region's coordinate space —
   *  both rects are read in the same instant, so the scroll offset
   *  cancels out of the subtraction wherever the page is scrolled
   *  to. This is the ONLY coordinate space the fill ever uses. */
  const inRegionSpace = useCallback((region: HTMLElement, box: DOMRect): Rect => {
    const g = region.getBoundingClientRect();
    return {
      left: box.left - g.left,
      top: box.top - g.top,
      width: box.width,
      height: box.height,
      radius: 0,
    };
  }, []);

  const measureDiscInRegion = useCallback(
    (region: HTMLElement): Rect | null => {
      const el = wrapRef.current;
      if (!el || !el.isConnected) return null;
      const r = inRegionSpace(region, el.getBoundingClientRect());
      return { ...r, radius: r.width / 2 };
    },
    [inRegionSpace],
  );

  const regionFrame = useCallback(
    (region: HTMLElement): Rect => {
      const card = wrapRef.current?.closest("[data-profile-card]");
      const radius = card
        ? parseFloat(getComputedStyle(card).borderTopLeftRadius) || 24
        : 24;
      const g = region.getBoundingClientRect();
      return { left: 0, top: 0, width: g.width, height: g.height, radius };
    },
    [],
  );

  const openFill = () => {
    const el = wrapRef.current;
    if (!el || !el.isConnected) return;
    const region = el.closest("[data-profile-region]");
    if (!(region instanceof HTMLElement)) return;
    const from = measureDiscInRegion(region);
    if (!from) return;
    const frame = regionFrame(region);
    setPrimed(false);
    setFill({ from, frame, stage: "from", closing: false, settled: false, host: region });
    // The whole region's content fades out as the photo fills it.
    onFillChange?.(true);
    // Two frames later the image sits at the disc; flipping the
    // stage then morphs it into the region frame.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPrimed(true);
        setFill((f) => (f && !f.closing ? { ...f, stage: "to" } : f));
        // Once the morph has landed, go fluid: the photo becomes
        // the region's own box (inset 0), so it stays pixel-exact
        // against the block even if the block's height moves.
        later(() => {
          setFill((f) => (f && !f.closing && f.stage === "to" ? { ...f, settled: true } : f));
        }, MORPH_MS + 60);
      });
    });
  };

  const closeFill = useCallback(() => {
    setFill((current) => {
      if (!current || current.closing) return current;
      const region = current.host;
      // The morph back starts from the photo's CURRENT box (it may
      // have tracked the region while settled) and ends at the
      // disc — both re-measured now, in region space, so a page
      // scrolled since opening cannot displace either end.
      const img = imgRef.current;
      const start = img
        ? { ...inRegionSpace(region, img.getBoundingClientRect()), radius: current.frame.radius }
        : current.frame;
      const disc = measureDiscInRegion(region);
      return {
        ...current,
        from: disc ?? current.from,
        frame: start,
        settled: false,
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
    // Every section fades back in as the photo returns to the circle.
    onFillChange?.(false);
    later(() => {
      setFill(null);
      setPrimed(false);
    }, MORPH_MS + 80);
  }, [inRegionSpace, later, measureDiscInRegion, onFillChange]);

  // Esc closes. The page is NOT scroll-locked: the fill lives in
  // the region's flow and scrolls away with the page, by design.
  useEffect(() => {
    if (!fill) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFill();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fill, closeFill]);

  const rect = fill ? (fill.stage === "from" ? fill.from : fill.frame) : null;
  const fluid = Boolean(fill && fill.stage === "to" && fill.settled && !fill.closing);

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
            {/* The morphing photo itself: disc <-> the whole profile
                region, primary ring on it the whole way. Absolutely
                positioned inside the region, in the region's own
                coordinates, so it scrolls with the page like any
                other part of the block. Once settled it is inset 0 —
                literally the block's box. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={avatar}
              alt={name}
              data-avatar-fill-image
              className="absolute z-[90] border-4 border-primary object-cover shadow-2xl"
              style={
                fluid
                  ? {
                      left: 0,
                      top: 0,
                      width: "100%",
                      height: "100%",
                      borderRadius: fill.frame.radius,
                    }
                  : {
                      left: rect.left,
                      top: rect.top,
                      width: rect.width,
                      height: rect.height,
                      borderRadius: rect.radius,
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
    </span>
  );
}
