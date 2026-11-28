"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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

/** The sticky site header's height right now (76px, 64px under the
 *  1200px breakpoint) — the filled frame pins itself directly
 *  beneath it. Measured live so it always matches the real bar. */
const measureHeaderH = (): number => {
  const hdr = document.querySelector(".hdr");
  return hdr ? Math.round(hdr.getBoundingClientRect().height) : 76;
};

interface FillState {
  /** Disc rect, in the sticky frame's coordinate space. Null until
   *  the frame has mounted and both rects could be measured. */
  from: Rect | null;
  /** The filled frame itself (the sticky box, in its own space). */
  frame: Rect | null;
  stage: "from" | "to";
  closing: boolean;
  /** The profile region element the fill layer is portaled into. */
  host: HTMLElement;
  /** Sticky offset: the header height at open time. */
  headerH: number;
  /** The sticky frame's height: the visible viewport height below
   *  the header. */
  frameH: number;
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
 *  of the circle to fill the profile area (the top row, quick
 *  links, My Orders and My Collection — the [data-profile-region]
 *  wrapper), cover-fit, corners rounding to the card radius.
 *
 *  While filled, the photo STAYS in view when the page scrolls
 *  (Ahsan's correction, 2026-11-28 22:52): the fill layer is an
 *  absolute overlay spanning the region, and inside it the frame
 *  is position:sticky — pinned under the site header at the
 *  visible height (viewport minus the header) for as long as the
 *  region lasts, riding out naturally at the region's end. The
 *  page behind keeps scrolling normally — no scroll lock, no
 *  fixed overlay, no backdrop. The cross at the filled frame's
 *  top-right (or Escape) morphs it back into the circle and every
 *  section fades back in. */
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
  const stickyRef = useRef<HTMLDivElement>(null);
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

  /** The disc's rect expressed relative to the sticky frame — the
   *  morphing image lives inside the frame, so both rects are
   *  measured in the same instant and the scroll offset cancels
   *  out of the subtraction, wherever the page is scrolled to. */
  const measureDiscInFrame = useCallback((): Rect | null => {
    const el = wrapRef.current;
    const frame = stickyRef.current;
    if (!el || !el.isConnected || !frame) return null;
    const d = el.getBoundingClientRect();
    const w = frame.getBoundingClientRect();
    return {
      left: d.left - w.left,
      top: d.top - w.top,
      width: d.width,
      height: d.height,
      radius: d.width / 2,
    };
  }, []);

  const openFill = () => {
    const el = wrapRef.current;
    if (!el || !el.isConnected) return;
    const region = el.closest("[data-profile-region]");
    if (!(region instanceof HTMLElement)) return;
    const headerH = measureHeaderH();
    setPrimed(false);
    setFill({
      from: null,
      frame: null,
      stage: "from",
      closing: false,
      host: region,
      headerH,
      frameH: Math.max(0, window.innerHeight - headerH),
    });
    // The whole region's content fades out as the photo fills it.
    onFillChange?.(true);
  };

  // Once the portal (overlay + sticky frame) has mounted, measure
  // the disc against the frame and prime the morph: the image is
  // painted at the disc first (this runs before paint), then the
  // stage flips two frames later and it morphs into the frame.
  useLayoutEffect(() => {
    if (!fill || fill.from || fill.closing) return;
    const frameEl = stickyRef.current;
    if (!frameEl) return;
    const from = measureDiscInFrame();
    if (!from) return;
    const el = wrapRef.current;
    const card = el?.closest("[data-profile-card]");
    const radius = card
      ? parseFloat(getComputedStyle(card).borderTopLeftRadius) || 24
      : 24;
    const frame: Rect = {
      left: 0,
      top: 0,
      width: frameEl.clientWidth,
      height: frameEl.clientHeight,
      radius,
    };
    setFill((f) => (f && !f.from && !f.closing ? { ...f, from, frame } : f));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPrimed(true);
        setFill((f) => (f && !f.closing ? { ...f, stage: "to" } : f));
      });
    });
  }, [fill, measureDiscInFrame]);

  const closeFill = useCallback(() => {
    setFill((current) => {
      if (!current || current.closing) return current;
      // Re-measure the disc against the frame — the page may have
      // scrolled (the frame is pinned, the disc is not) since the
      // fill opened. If it is gone, shrink toward the last spot.
      const fresh = measureDiscInFrame();
      return { ...current, from: fresh ?? current.from, stage: "from", closing: true };
    });
    // Every section fades back in as the photo returns to the circle.
    onFillChange?.(false);
    later(() => {
      setFill(null);
      setPrimed(false);
    }, MORPH_MS + 40);
  }, [later, measureDiscInFrame, onFillChange]);

  // Esc closes. The page is NOT scroll-locked: the frame is sticky,
  // so the photo stays in view while the page scrolls behind it.
  useEffect(() => {
    if (!fill) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFill();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fill, closeFill]);

  // Keep the frame at the visible height if the viewport changes
  // while the photo is filled.
  useEffect(() => {
    if (!fill) return;
    const onResize = () => {
      const frameEl = stickyRef.current;
      if (!frameEl) return;
      const headerH = measureHeaderH();
      const frameH = Math.max(0, window.innerHeight - headerH);
      setFill((f) => {
        if (!f || f.closing || f.stage !== "to") return f;
        const frame = f.frame
          ? { ...f.frame, width: frameEl.clientWidth, height: frameH }
          : f.frame;
        return { ...f, headerH, frameH, frame };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fill]);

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
        avatar &&
        createPortal(
          <div
            data-avatar-fill-overlay
            className="absolute inset-0 z-[90]"
            style={{ pointerEvents: "none" }}
          >
            {/* The sticky frame: pinned under the site header at
                the visible height while the region lasts, so the
                filled photo stays in view as the page scrolls
                behind it — and rides out with the region's end,
                like any sticky element. */}
            <div
              ref={stickyRef}
              data-avatar-fill-frame
              className="sticky w-full"
              style={{ top: fill.headerH, height: fill.frameH }}
            >
              {rect && (
                /* The morphing photo itself: disc <-> the sticky
                   frame, primary ring on it the whole way. */
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatar}
                  alt={name}
                  data-avatar-fill-image
                  className="absolute border-4 border-primary object-cover shadow-2xl"
                  style={{
                    left: rect.left,
                    top: rect.top,
                    width: rect.width,
                    height: rect.height,
                    borderRadius: rect.radius,
                    transition: primed ? MORPH_TRANSITION : undefined,
                  }}
                />
              )}
              {fill.stage === "to" && !fill.closing && (
                <button
                  type="button"
                  onClick={closeFill}
                  aria-label="Close photo view"
                  className="absolute z-[2] flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white shadow-lg transition hover:bg-primary"
                  style={{ right: 12, top: 12, pointerEvents: "auto" }}
                >
                  <IconClose className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>,
          fill.host,
        )}
    </span>
  );
}
