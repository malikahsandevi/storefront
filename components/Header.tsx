"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { apiCall, discountPercent, formatMoney, type CatalogCategory, type CatalogProduct } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useCartUI } from "./CartDrawer";
import CurrencySwitcher from "./CurrencySwitcher";
import { IconArrow, IconBag, IconCaretDown, IconChevron, IconHeart, IconMoon, IconSearch, IconSun, IconUser } from "./icons";

/* Mega panel morph geometry — the admin AvatarViewer's FLIP
   timing, shared by the open/close morphs below: the card's own
   box (left/top/width/height/border-radius) transitions between
   the pill item's rect and the card's natural frame rect. */
interface MegaRect {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}
interface MegaMorph {
  from: MegaRect;
  frame: MegaRect;
  /** "from" renders the card at the item box; "to" at the frame. */
  stage: "from" | "to";
  closing: boolean;
}
const MEGA_MORPH_MS = 300;
const MEGA_MORPH_EASING = "cubic-bezier(0.22, 0.61, 0.36, 1)";
const MEGA_MORPH_TRANSITION = `left ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}, top ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}, width ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}, height ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}, border-radius ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}`;
/** The panel card's own corner radius (.hdr__panel-card). */
const MEGA_CARD_RADIUS = 26;
/** The resting card's fill, copied from .hdr__panel-card in
    globals.css — painted inline while a morph runs, keyed to
    the morph's stage ("to" = this fill, "from" = the clear twin
    below), so the centre colours ramp in sync with the size
    change in both directions. */
const MEGA_CARD_BG =
  "radial-gradient(900px 300px at 85% -20%, color-mix(in srgb, var(--sf-primary) 16%, transparent), transparent 60%), var(--mkt-card)";
/** The same background with every stop transparent — the close
    fade's target: matching layer structure, so the gradient
    cross-fades instead of flipping. */
const MEGA_CARD_BG_CLEAR =
  "radial-gradient(900px 300px at 85% -20%, transparent, transparent 60%), transparent";
const MEGA_CARD_SHADOW = "0 40px 90px -30px rgb(0 0 0 / 0.85)";
const MEGA_CARD_BORDER = "var(--sf-line)";
/** The borders-only frame colour (.hdr__mega-card--morph). */
const MEGA_CARD_BORDER_ONLY = "color-mix(in srgb, var(--sf-text) 32%, transparent)";

/**
 * The store's header: ONE sticky glass bar — wordmark left,
 * the category navigation on its own row under it (desktop),
 * and on the right the search field (with the ⌘K chip) and icon
 * actions with count bubbles, all inside the same 1320px
 * container as the page content. The cart icon opens the cart
 * drawer; typing in the search field opens a live-results
 * dropdown directly under the bar (no separate search panel);
 * on small screens a burger opens the numbered link panel.
 * All destinations, the search submit and the badges are the
 * store's own wiring. ALL top-level categories stay in the nav.
 */
export default function Header({
  storeName,
  logo,
  categories,
  featured,
  currency,
  exchangeRates = [],
  defaultMode,
  announcement,
  announcementLink,
  announcementStyle,
}: {
  storeName: string;
  logo: string;
  tagline: string;
  categories: CatalogCategory[];
  /** One real product per main category that has subcategories —
   *  the hover mega panel's featured card (server-fetched). */
  featured: Record<string, CatalogProduct>;
  currency: string;
  exchangeRates?: { code: string; rate: number }[];
  contactEmail: string;
  phone: string;
  /** The admin-kept mode as the server resolved it — the theme
   *  switch's starting point before any visitor choice applies. */
  defaultMode: string;
  /** The announcement bar line (free-shipping threshold + COD,
   *  composed by the layout from the store's settings); null
   *  hides the bar. */
  announcement?: string | null;
  announcementLink?: string;
  announcementStyle?: string;
}) {
  const { cartCount, wishlist, user, openAuth, addToCart } = useShop();
  const { setOpen: setCartOpen } = useCartUI();
  const router = useRouter();
  const pathname = usePathname();

  // Theme switch (dark/light): the admin-kept mode is the default
  // every new visitor gets; this switch is the visitor's OWN choice
  // — it flips <html data-mode> at once (the layout's token sets key
  // off it) and saves to localStorage, where the layout's pre-paint
  // boot script picks it up on later visits. It never writes back
  // to the admin setting and the palette is untouched. State starts
  // at the server-rendered default and syncs on mount to the
  // effective attribute the boot script already stamped.
  const [mode, setMode] = useState<"dark" | "light">(
    defaultMode === "light" ? "light" : "dark",
  );
  useEffect(() => {
    const m = document.documentElement.getAttribute("data-mode");
    if (m === "dark" || m === "light") setMode(m);
  }, []);
  const toggleMode = () => {
    const next = mode === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-mode", next);
    try {
      localStorage.setItem("sf-mode", next);
    } catch {
      /* storage unavailable (private mode etc.) — the flip still
         applies for this visit, it just won't persist. */
    }
    setMode(next);
  };
  const [term, setTerm] = useState("");
  const [panel, setPanel] = useState<"none" | "menu">("none");
  // The search dropdown (live results under the bar) — open
  // while the visitor is working in the header search field.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchPanel, setSearchPanel] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchFormRef = useRef<HTMLFormElement>(null);
  const searchDropRef = useRef<HTMLDivElement>(null);
  // Route changes shut the search dropdown (a result click
  // navigates; the dropdown must not linger over the new page).
  useEffect(() => {
    setSearchOpen(false);
  }, [pathname]);
  // The sticky bar gains its shadow once the page scrolls.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // The mobile bottom navigation's Search / Categories items ask
  // the header for its search field / menu panel (both live
  // here). Search no longer opens a panel: the bottom nav's
  // Search item scrolls to the top and focuses the header
  // search field, so typing happens in the bar itself.
  useEffect(() => {
    const onSearch = () => {
      // Bottom-nav Search opens a search popup over the current
      // position (the header field is hidden on phones).
      setSearchPanel(true);
    };
    const onMenu = () => {
      // Header is sticky, so the menu opens in place at the
      // top — never scroll the page. Toggle: same button
      // opens and closes it.
      setPanel((p) => (p === "menu" ? "none" : "menu"));
    };
    window.addEventListener("mk:open-search", onSearch);
    window.addEventListener("mk:open-menu", onMenu);
    return () => {
      window.removeEventListener("mk:open-search", onSearch);
      window.removeEventListener("mk:open-menu", onMenu);
    };
  }, []);
  // A press anywhere outside the search field and its dropdown
  // shuts the dropdown.
  useEffect(() => {
    if (!searchOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (searchFormRef.current?.contains(t)) return;
      if (searchDropRef.current?.contains(t)) return;
      setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [searchOpen]);
  // Live results in the dropdown under the search field
  // (Ahsan, 2026-11-26: "results search bar box me show krwo";
  // 2026-12-07: the panel is gone — typing happens in the bar
  // itself and the results hang directly under it). As the
  // visitor types, matching products appear in the dropdown,
  // queried debounced from the same catalog search the
  // /shop?q= page reads. Enter still goes to the full page.
  const [searchResults, setSearchResults] = useState<CatalogProduct[] | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const searchSeqRef = useRef(0);
  useEffect(() => {
    const q = term.trim();
    const seq = (searchSeqRef.current += 1);
    const timer = setTimeout(() => {
      if (searchSeqRef.current !== seq) return;
      if (!q) {
        setSearchResults(null);
        setSearchBusy(false);
        return;
      }
      setSearchBusy(true);
      apiCall<{ products: CatalogProduct[] }>(
        "GET",
        `/api/storefront/products?search=${encodeURIComponent(q)}&limit=6`,
      )
        .then((res) => {
          if (searchSeqRef.current !== seq) return;
          setSearchResults(res.products);
          setSearchBusy(false);
        })
        .catch(() => {
          if (searchSeqRef.current !== seq) return;
          setSearchResults([]);
          setSearchBusy(false);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [term]);
  // The hover mega panel's category (desktop nav) — null when shut.
  const [mega, setMega] = useState<string | null>(null);
  const topCategories = categories.filter((c) => !c.parent);
  const subsOf = (id: string) =>
    categories.filter((c) => (c.parent && String(c.parent._id) === String(id)) || (c.alsoParents || []).map(String).includes(String(id)));
  const megaCategory = mega
    ? topCategories.find((c) => String(c._id) === mega) || null
    : null;
  const megaSubs = megaCategory ? subsOf(megaCategory._id) : [];
  const megaIndex = megaCategory
    ? topCategories.findIndex((c) => String(c._id) === String(megaCategory._id))
    : -1;
  const megaProduct = megaCategory ? featured[String(megaCategory._id)] : undefined;

  /* Mega panel open/close ANIMATION — the admin AvatarViewer's
     FLIP morph (Ahsan, 2026-11-26: "category se sub popup tak
     size change show — wo animation lagao"). The scale/fade grow
     shipped first was rejected: like the admin's customer profile
     image growing into its viewer card, the popup's CARD ITSELF
     changes size — its box is measured at the pill item it came
     from and at its own natural frame, and left/top/width/
     height/border-radius transition between the two rects (the
     viewer's exact 300ms + easing). Closing re-measures the item
     and shrinks the card back into it before unmounting. While a
     morph runs the card is absolutely positioned inside the panel
     with panel-relative rects (so page scroll can't skew them)
     and the grid keeps the frame's width, clipped by the card's
     overflow — the content never reflows mid-morph. The centre
     fill + content are keyed to the morph's own stage (below),
     so their opacity RAMPS with the size change — 0 → 1 as the
     box grows on open, 1 → 0 as it shrinks on close, same 300ms
     + easing, one synced motion (Ahsan, 2026-11-26: "opacity
     value bahry gi animation jisy complete hogi") — while the
     border frame itself never fades, and at the end of the
     shrink nothing but the frame lands on the category, so no
     colour is left on it. `mega` stays set through the exit
     so the panel can animate before unmounting. All helpers touch
     only refs + setState, so the first-render closures captured
     by the global key handler stay valid. */
  const [megaMorph, setMegaMorph] = useState<MegaMorph | null>(null);
  /** False only for a morph's first render (placed, not yet morphing). */
  const [megaPrimed, setMegaPrimed] = useState(false);
  const megaRef = useRef<string | null>(null);
  const megaClickRef = useRef<string | null>(null);
  const megaMorphRef = useRef<MegaMorph | null>(null);
  const megaClosingRef = useRef(false);
  /** Category whose open morph starts once its panel has rendered. */
  const megaPendingRef = useRef<string | null>(null);
  /** Bumped on every open/close/kill so stale rAFs + timers bail. */
  const megaSessionRef = useRef(0);
  const megaTimerRef = useRef<number | null>(null);
  /* Hover region grace (Ahsan, 2026-12-07: the mega panel must
     stay open ONLY while the pointer is on the category item or
     the panel itself — leaving both closes it). Leaving either
     half of the region starts this short timer; entering either
     half cancels it, so a diagonal move from the item down into
     the panel doesn't flicker it shut, but the moment the
     pointer is clearly elsewhere (page content, logo, actions)
     the panel closes instead of lingering. */
  const megaGraceRef = useRef<number | null>(null);
  const cancelMegaGrace = () => {
    if (megaGraceRef.current !== null) {
      window.clearTimeout(megaGraceRef.current);
      megaGraceRef.current = null;
    }
  };
  const scheduleMegaClose = () => {
    cancelMegaGrace();
    megaGraceRef.current = window.setTimeout(() => {
      megaGraceRef.current = null;
      closeMega();
    }, 150);
  };
  const megaCardRef = useRef<HTMLDivElement>(null);
  const navItemRefs = useRef(new Map<string, HTMLLIElement>());
  const megaReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clearMegaTimer = () => {
    if (megaTimerRef.current !== null) {
      window.clearTimeout(megaTimerRef.current);
      megaTimerRef.current = null;
    }
  };
  const setMorph = (m: MegaMorph | null) => {
    megaMorphRef.current = m;
    setMegaMorph(m);
  };
  const flipMorph = (stage: "from" | "to") => {
    const m = megaMorphRef.current;
    if (m) setMorph({ ...m, stage });
  };
  /** The pill item's box (the link is the visual pill), viewport coords. */
  const megaItemRect = (id: string): MegaRect | null => {
    const li = navItemRefs.current.get(id);
    if (!li) return null;
    const el = (li.querySelector("a") as HTMLElement | null) ?? li;
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      radius: r.height / 2,
    };
  };
  /** A viewport rect → panel-relative (the morph's coordinate space). */
  const megaRel = (panel: HTMLElement, r: MegaRect): MegaRect => {
    const p = panel.getBoundingClientRect();
    return { ...r, left: r.left - p.left, top: r.top - p.top };
  };
  const killMega = () => {
    megaSessionRef.current += 1;
    clearMegaTimer();
    cancelMegaGrace();
    megaRef.current = null;
    megaClosingRef.current = false;
    megaPendingRef.current = null;
    setMorph(null);
    setMegaPrimed(false);
    setMega(null);
  };
  const finishMegaClose = () => {
    megaTimerRef.current = null;
    megaRef.current = null;
    megaClosingRef.current = false;
    setMorph(null);
    setMegaPrimed(false);
    setMega(null);
  };
  const closeMega = () => {
    if (megaRef.current === null || megaClosingRef.current) return;
    if (megaReducedMotion()) {
      killMega();
      return;
    }
    const session = (megaSessionRef.current += 1);
    clearMegaTimer();
    megaClosingRef.current = true;
    const card = megaCardRef.current;
    const itemRect = megaItemRect(megaRef.current);
    const panelEl = card?.offsetParent as HTMLElement | null | undefined;
    if (!card || !itemRect || !panelEl) {
      finishMegaClose();
      return;
    }
    const current = megaMorphRef.current;
    if (current) {
      // Mid-open morph: redirect it — re-measure the item (it may
      // have moved) and shrink from wherever the card is now.
      setMorph({
        ...current,
        from: megaRel(panelEl, itemRect),
        closing: true,
        stage: "from",
      });
      megaTimerRef.current = window.setTimeout(
        finishMegaClose,
        MEGA_MORPH_MS + 40,
      );
      return;
    }
    // Steady state: place the card at its natural box first (no
    // transition), then flip the stage so it shrinks into the item.
    const cr = card.getBoundingClientRect();
    const frame = megaRel(panelEl, {
      left: cr.left,
      top: cr.top,
      width: cr.width,
      height: cr.height,
      radius: MEGA_CARD_RADIUS,
    });
    setMegaPrimed(false);
    setMorph({ from: megaRel(panelEl, itemRect), frame, stage: "to", closing: true });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (megaSessionRef.current !== session) return;
        setMegaPrimed(true);
        flipMorph("from");
        megaTimerRef.current = window.setTimeout(
          finishMegaClose,
          MEGA_MORPH_MS + 40,
        );
      });
    });
  };
  /* Start an open morph for the rendered panel: measure the item
     box and the card's natural frame, place the card at the item,
     then flip the stage two frames later so the transition runs
     it into the frame (the AvatarViewer's exact sequence). A
     morph already in flight (re-hover mid-close) instead resumes
     from the card's current rendered box into its stored frame. */
  const startOpenMorph = (id: string) => {
    const card = megaCardRef.current;
    const itemRect = megaItemRect(id);
    const panelEl = card?.offsetParent as HTMLElement | null | undefined;
    if (!card || !itemRect || !panelEl) return;
    const current = megaMorphRef.current;
    let from: MegaRect;
    let frame: MegaRect;
    const cr = card.getBoundingClientRect();
    if (current) {
      from = megaRel(panelEl, {
        left: cr.left,
        top: cr.top,
        width: cr.width,
        height: cr.height,
        radius: MEGA_CARD_RADIUS,
      });
      frame = current.frame;
    } else {
      frame = megaRel(panelEl, {
        left: cr.left,
        top: cr.top,
        width: cr.width,
        height: cr.height,
        radius: MEGA_CARD_RADIUS,
      });
      from = megaRel(panelEl, itemRect);
    }
    const session = megaSessionRef.current;
    setMegaPrimed(false);
    setMorph({ from, frame, stage: "from", closing: false });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (megaSessionRef.current !== session) return;
        setMegaPrimed(true);
        flipMorph("to");
        megaTimerRef.current = window.setTimeout(() => {
          megaTimerRef.current = null;
          if (megaSessionRef.current !== session) return;
          setMorph(null);
          setMegaPrimed(false);
        }, MEGA_MORPH_MS + 40);
      });
    });
  };
  useEffect(() => {
    if (!mega) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest(".hdr__nav") && !t.closest(".hdr__mega")) closeMega();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mega]);
  const openMega = (id: string) => {
    // Re-entrant enter for the item already open/opening: while
    // the card morphs, it sweeps over the resting pointer, the
    // hit target churns off and back onto the item, and the
    // browser refires mouseenter — a true no-op here, so the
    // refire can't cancel the running morph's completion timer.
    if (megaRef.current === id && !megaClosingRef.current) return;
    megaSessionRef.current += 1;
    clearMegaTimer();
    cancelMegaGrace();
    const fresh = megaRef.current === null;
    const rescue = megaClosingRef.current;
    const sameItem = megaRef.current === id;
    megaClosingRef.current = false;
    megaRef.current = id;
    if ((fresh || rescue) && !megaReducedMotion()) {
      // A fresh open morphs once the panel renders (layout effect
      // below); a re-hover of the SAME item mid-close finds the
      // panel already rendered with its category unchanged, so no
      // render is coming — resume the morph right here.
      if (rescue && sameItem) startOpenMorph(id);
      else megaPendingRef.current = id;
    } else {
      megaPendingRef.current = null;
    }
    setMega(id);
  };
  // Fresh opens (and category changes mid-rescue) start their
  // morph here, once the panel for the new category has rendered.
  useLayoutEffect(() => {
    if (!mega || megaPendingRef.current !== mega) return;
    megaPendingRef.current = null;
    startOpenMorph(mega);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mega]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setPanel("none");
        setSearchOpen(false);
        closeMega();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The mega panel and the menu panel never stack: opening the
  // menu shuts the hover panel (instantly, as before).
  useEffect(() => {
    if (panel !== "none") killMega();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel]);

  // Category pill scroll arrows: an arrow (over a soft shade of
  // the pill's own colour) shows at an end only while the pill can
  // scroll that way, so the scrollability is discoverable; clicking
  // scrolls the pill by a chunk. Native scroll/drag/wheel still work.
  const navListRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const updateNavArrows = () => {
    const el = navListRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };
  useEffect(() => {
    updateNavArrows();
    window.addEventListener("resize", updateNavArrows);
    return () => window.removeEventListener("resize", updateNavArrows);
  }, [categories]);
  const scrollNav = (dir: 1 | -1) => {
    const el = navListRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(220, el.clientWidth * 0.6), behavior: "smooth" });
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    setSearchPanel(false);
    searchInputRef.current?.blur();
    router.push(term.trim() ? `/shop?q=${encodeURIComponent(term.trim())}` : "/shop");
  };

  const nameParts = storeName.trim().split(/\s+/);
  const wordmark =
    nameParts.length > 1 ? (
      <>
        {nameParts.slice(0, -1).join(" ")}{" "}
        <span className="grad-text">{nameParts[nameParts.length - 1]}</span>
      </>
    ) : (
      storeName
    );

  const tailLinks: { href: string; label: string; auth?: boolean }[] = [
    { href: "/account/wishlist", label: "Wishlist" },
    user
      ? { href: "/account", label: "My Account" }
      : { href: "/login", label: "Sign In", auth: true },
  ];

  // Mobile menu rows: main entries keep the panel's sequential
  // numbering; subcategories ride directly under their main category
  // as indented rows (no hover on touch — they must be reachable).
  const menuRows = (() => {
    let n = 0;
    const main = (href: string, label: string, auth = false) => ({
      href,
      label,
      sub: false,
      idx: String(++n).padStart(2, "0"),
      depth: 0,
      auth,
    });
    const sub = (href: string, label: string, depth: number) => ({
      href,
      label,
      sub: true,
      idx: "–",
      depth,
      auth: false,
    });
    // Recursive walk: every descendant sits under its main category
    // as an indented row, so deeper levels stay reachable without
    // hover (each extra level indents further at render).
    const walkSubs = (parentId: string, depth: number): ReturnType<typeof sub>[] =>
      subsOf(parentId).flatMap((s) => [
        sub(`/category/${s.slug}`, s.name, depth),
        ...walkSubs(s._id, depth + 1),
      ]);
    return [
      main("/shop", "All Products"),
      ...topCategories.flatMap((category) => [
        main(`/category/${category.slug}`, category.name),
        ...walkSubs(category._id, 1),
      ]),
      ...tailLinks.map((link) => main(link.href, link.label, link.auth)),
    ];
  })();

  // While a morph runs, the card is placed by the morph's current
  // rect (panel-relative, via the --morph class + these inline
  // styles; the transition attaches only once the card is primed,
  // exactly like the admin viewer). The PAINT is keyed to the
  // stage, so it rides the same transition as the geometry:
  // stage "from" paints the clear twin (transparent fill, no
  // shadow, the strengthened border colour) and stage "to" the
  // resting card's fill — opening (from → to) the centre colours
  // ramp 0 → 1 as the box grows, closing (to → from) they ramp
  // 1 → 0 as it shrinks, reaching each end exactly when the size
  // change completes. The grid's content opacity follows the
  // same keying. The border frame never fades: both stages paint
  // a fully visible border colour.
  const megaMorphRect = megaMorph
    ? megaMorph.stage === "from"
      ? megaMorph.from
      : megaMorph.frame
    : null;
  const megaMorphCardStyle: React.CSSProperties | undefined =
    megaMorph && megaMorphRect
      ? {
          left: megaMorphRect.left,
          top: megaMorphRect.top,
          width: megaMorphRect.width,
          height: megaMorphRect.height,
          borderRadius: megaMorphRect.radius,
          transition: megaPrimed
            ? `${MEGA_MORPH_TRANSITION}, background ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}, box-shadow ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}, border-color ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}`
            : undefined,
          ...(megaMorph.stage === "to"
            ? {
                background: MEGA_CARD_BG,
                boxShadow: MEGA_CARD_SHADOW,
                borderColor: MEGA_CARD_BORDER,
              }
            : {
                background: MEGA_CARD_BG_CLEAR,
                boxShadow: "none",
                borderColor: MEGA_CARD_BORDER_ONLY,
              }),
        }
      : undefined;
  const megaMorphGridStyle: React.CSSProperties | undefined = megaMorph
    ? {
        width: megaMorph.frame.width,
        opacity: megaMorph.stage === "to" ? 1 : 0,
        transition: megaPrimed
          ? `opacity ${MEGA_MORPH_MS}ms ${MEGA_MORPH_EASING}`
          : "none",
      }
    : undefined;

  /* Search dropdown content (Ahsan, 2026-12-07: "Search
     products ke neeche relevant show karo taake user zyada se
     zyada shopping kare") — result rows carry photo, name, price
     AND the struck compare-at + discount where the product has
     one, plus a quick Add for simple in-stock products (variant
     products still go through their page, as everywhere else).
     When a query resolves to few or no matches, the dropdown's
     lower section fills with real picks — the per-category
     featured products the layout already fetched, same-category
     ones first — under a "You may also like" heading. Nothing
     here is invented: every row is a real catalog product. */
  const resultList = searchResults ?? [];
  const picks =
    searchResults !== null && resultList.length < 4
      ? Object.values(featured)
          .filter((p) => !resultList.some((r) => r._id === p._id))
          .sort((a, b) => {
            const aMatch = a.category && resultList.some((r) => r.category?._id === a.category?._id) ? 0 : 1;
            const bMatch = b.category && resultList.some((r) => r.category?._id === b.category?._id) ? 0 : 1;
            return aMatch - bMatch;
          })
          .slice(0, 4)
      : [];
  const renderSearchRow = (product: CatalogProduct) => {
    const thumb =
      product.image ||
      product.images?.find((img) => img.isMain)?.url ||
      product.images?.[0]?.url ||
      "";
    const pct = discountPercent(product);
    const quickAdd =
      !(product.variantItems && product.variantItems.length > 0) &&
      product.stock > 0;
    return (
      <li key={product._id}>
        <div className="hdr__search-row">
          <Link
            href={`/product/${product.slug}`}
            className="hdr__search-main"
            onClick={() => { setSearchOpen(false); setSearchPanel(false); }}
          >
            <span className="hdr__search-thumb">
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumb} alt="" loading="lazy" />
              ) : (
                <span aria-hidden>{product.name.charAt(0)}</span>
              )}
            </span>
            <span className="hdr__search-info">
              <span className="hdr__search-name">{product.name}</span>
              <span className="hdr__search-prices">
                <span className="hdr__search-price">
                  {formatMoney(product.price, currency)}
                </span>
                {product.comparePrice !== null &&
                  product.comparePrice > product.price && (
                    <span className="hdr__search-was">
                      {formatMoney(product.comparePrice, currency)}
                    </span>
                  )}
                {pct !== null && <span className="hdr__search-off">−{pct}%</span>}
              </span>
            </span>
          </Link>
          {quickAdd && (
            <button
              type="button"
              className="hdr__search-add"
              aria-label={`Add ${product.name} to cart`}
              onClick={() => addToCart(product)}
            >
              Add
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      {announcement && (
        <div className={`mk-announce mk-announce--${announcementStyle || "primary"}`}>
          {announcementLink ? <a href={announcementLink}>{announcement}</a> : announcement}
        </div>
      )}
      <div className={`hdr${scrolled ? " is-scrolled" : ""}${panel === "menu" ? " hdr--menu-open" : ""}`}>
      {/* Main bar. The mega panel's hover region is the nav row
          plus the panel itself (handlers on both below) — leaving
          that region, not just the bar, closes the panel. */}
      <header className="hdr__bar">
        <div className="hwrap hdr__bar-in">
          <button
            type="button"
            className="hdr__burger"
            aria-label="Menu"
            aria-expanded={panel === "menu"}
            onClick={() => setPanel((p) => (p === "menu" ? "none" : "menu"))}
          >
            <span aria-hidden />
            <span aria-hidden />
          </button>

          <Link href="/" className="hdr__logo" aria-label={`${storeName} home`}>
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt={storeName} width={160} height={44} />
            ) : (
              <span className="hdr__wordmark">{wordmark}</span>
            )}
          </Link>

          <nav
            className="hdr__nav"
            aria-label="Categories"
            onMouseEnter={cancelMegaGrace}
            onMouseLeave={scheduleMegaClose}
          >
            <ul ref={navListRef} className="hdr__nav-list no-scrollbar" onScroll={updateNavArrows}>
              <li
                onMouseEnter={() => {
                  cancelMegaGrace();
                  closeMega();
                }}
              >
                <Link href="/shop" className="hdr__nav-link" onClick={() => closeMega()}>
                  All Products
                </Link>
              </li>
              {topCategories.map((category) => {
                const subs = subsOf(category._id);
                return (
                  <li
                    key={category._id}
                    ref={(el) => {
                      if (el) navItemRefs.current.set(String(category._id), el);
                      else navItemRefs.current.delete(String(category._id));
                    }}
                    onMouseEnter={() => {
                      cancelMegaGrace();
                      if (panel === "none") {
                        if (subs.length) openMega(String(category._id));
                        else closeMega();
                      }
                    }}
                  >
                    {subs.length ? (
                    <button
                      type="button"
                      className="hdr__nav-link"
                      onClick={() => {
                        // Click opens popup, never redirects.
                        const id = String(category._id);
                        if (mega === id && megaClickRef.current === id) {
                          megaClickRef.current = null;
                          closeMega();
                        } else {
                          megaClickRef.current = id;
                          openMega(id);
                        }
                      }}
                      aria-haspopup="true"
                      aria-expanded={mega === String(category._id)}
                    >
                      {category.name}
                      {/* Dropdown caret: only on categories WITH
                          subcategories — the same set that opens
                          the mega panel — so visitors can tell
                          which pill items open it. */}
                      <IconCaretDown className="hdr__nav-caret" />
                    </button>
                    ) : (
                    <Link href={`/category/${category.slug}`} className="hdr__nav-link" onClick={() => closeMega()}>
                      {category.name}
                    </Link>
                    )}
                  </li>
                );
              })}
            </ul>
            {canPrev && (
              <span className="hdr__nav-fade hdr__nav-fade--prev">
                <button
                  type="button"
                  className="hdr__nav-arrow hdr__nav-arrow--prev"
                  aria-label="Scroll categories back"
                  onClick={() => scrollNav(-1)}
                >
                  <IconChevron />
                </button>
              </span>
            )}
            {canNext && (
              <span className="hdr__nav-fade hdr__nav-fade--next">
                <button
                  type="button"
                  className="hdr__nav-arrow hdr__nav-arrow--next"
                  aria-label="Scroll categories forward"
                  onClick={() => scrollNav(1)}
                >
                  <IconChevron />
                </button>
              </span>
            )}
          </nav>

          <div className="hdr__actions">
            <form
              ref={searchFormRef}
              className="hdr__search"
              role="search"
              onSubmit={submitSearch}
            >
              <IconSearch />
              <input
                ref={searchInputRef}
                value={term}
                onChange={(e) => {
                  setTerm(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => {
                  setSearchOpen(true);
                  closeMega();
                }}
                type="search"
                name="q"
                placeholder="Search products…"
                aria-label="Search products"
                autoComplete="off"
                className="hdr__search-field"
              />
              
              {/* Search dropdown (Ahsan, 2026-12-07: the expanded
                  search panel is REMOVED — typing happens in the
                  bar's own field, and the live results hang in this
                  dropdown DIRECTLY under the search field: it lives
                  INSIDE the form, which is its positioned wrapper,
                  so the dropdown takes the field's own left edge
                  and width instead of floating right-aligned to the
                  page container. No input, no Browse chips, no
                  Search button in here — results only, with the
                  "See all results" foot). */}
              {searchOpen && term.trim() && (
                <div className="hdr__searchdrop" ref={searchDropRef}>
                  <div className="hdr__panel-card hdr__searchdrop-card">
                    <div className="hdr__search-results">
                      {searchBusy && !searchResults ? (
                        <p className="hdr__search-note">Searching…</p>
                      ) : resultList.length > 0 ? (
                        <>
                          <ul>{resultList.map(renderSearchRow)}</ul>
                          <Link
                            href={`/shop?q=${encodeURIComponent(term.trim())}`}
                            className="hdr__search-foot"
                            onClick={() => setSearchOpen(false)}
                          >
                            <span>See all results for &ldquo;{term.trim()}&rdquo;</span>
                            <IconArrow className="h-4 w-4 shrink-0" />
                          </Link>
                        </>
                      ) : searchResults ? (
                        <p className="hdr__search-note">
                          No products match &ldquo;{term.trim()}&rdquo;.
                        </p>
                      ) : (
                        <p className="hdr__search-note">Searching…</p>
                      )}
                      {picks.length > 0 && (
                        <>
                          <p className="hdr__search-picks-head">You may also like</p>
                          <ul>{picks.map(renderSearchRow)}</ul>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </form>
            <Link href="/account/wishlist" className="hdr__icon hdr__icon--labeled hdr__wish" aria-label="Wishlist">
              <IconHeart />
              <span className="hdr__icon-label" aria-hidden>Wishlist</span>
              {wishlist.length > 0 && (
                <span key={wishlist.length} className="hdr__bubble">{wishlist.length}</span>
              )}
            </Link>
            {/* The account spot (Ahsan's rule, 2026-11-26): until
                a user has actually loaded, the spot reads Login —
                during validation exactly as when logged out. The
                profile icon appears only for a validated, loaded
                user; an inert icon placeholder used to sit here
                mid-validation and read as already-signed-in, which
                is why he ordered it gone. */}
            {user ? (
              <Link href="/account" className="hdr__icon hdr__icon--labeled hdr__acct" aria-label="My account">
                <IconUser />
                <span className="hdr__icon-label" aria-hidden>Account</span>
              </Link>
            ) : (
              <button type="button" className="hdr__login" onClick={() => openAuth("login")}>
                Login
              </button>
            )}
            <CurrencySwitcher baseCurrency={currency} exchangeRates={exchangeRates} />
            <button
              type="button"
              className="hdr__icon hdr__theme-toggle"
              aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleMode}
            >
              {mode === "dark" ? <IconSun /> : <IconMoon />}
            </button>
            <button type="button" className="hdr__icon hdr__icon--labeled hdr__cartbtn" aria-label="Cart" onClick={() => setCartOpen(true)}>
              <IconBag />
              <span className="hdr__icon-label" aria-hidden>Cart</span>
              {cartCount > 0 && (
                <span key={cartCount} className="hdr__bubble">{cartCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Hover mega panel (desktop): the reference store's
            composition — the category's index, name and description
            with a View All link on the left, its subcategories as a
            numbered list in the middle, and one featured product of
            the category on the right. Only categories WITH
            subcategories open it; it lives inside the bar, so moving
            from the nav down into the panel keeps it open and
            leaving the bar shuts it. */}
        {megaCategory && panel === "none" && (
          <div className="hdr__panel hdr__mega">
            <div
              ref={megaCardRef}
              onMouseEnter={cancelMegaGrace}
              onMouseLeave={scheduleMegaClose}
              className={`hdr__panel-card${megaMorph ? " hdr__mega-card--morph" : ""}${megaMorph?.closing ? " hdr__mega-card--closing" : ""}${megaMorph?.stage === "to" ? " hdr__mega-card--paintin" : ""}`}
              style={megaMorphCardStyle}
            >
              <div className="hdr__mega-grid" style={megaMorphGridStyle}>
                <div className="hdr__mega-intro">
                  <p className="hdr__mega-idx" aria-hidden>
                    {String(megaIndex + 1).padStart(2, "0")}
                  </p>
                  <h3 className="hdr__mega-title">{megaCategory.name}</h3>
                  {megaCategory.description && (
                    <p className="hdr__mega-desc">{megaCategory.description}</p>
                  )}
                  <Link
                    href={`/category/${megaCategory.slug}`}
                    className="hdr__mega-all"
                    onClick={() => closeMega()}
                  >
                    View All {megaCategory.name}
                    <IconArrow className="h-4 w-4" />
                  </Link>
                </div>
                <nav
                  className="hdr__mega-subs"
                  aria-label={`${megaCategory.name} subcategories`}
                >
                  {megaSubs.map((sub, i) => (
                    <Link
                      key={sub._id}
                      href={`/category/${sub.slug}`}
                      onClick={() => closeMega()}
                    >
                      <span className="idx" aria-hidden>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>{sub.name}</span>
                    </Link>
                  ))}
                </nav>
                {megaProduct && (
                  <Link
                    href={`/product/${megaProduct.slug}`}
                    className="hdr__mega-feat"
                    onClick={() => closeMega()}
                  >
                    <span className="hdr__mega-feat-media">
                      {megaProduct.image ||
                      megaProduct.images?.find((img) => img.isMain)?.url ||
                      megaProduct.images?.[0]?.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={
                            megaProduct.image ||
                            megaProduct.images?.find((img) => img.isMain)?.url ||
                            megaProduct.images?.[0]?.url
                          }
                          alt={megaProduct.name}
                          loading="lazy"
                        />
                      ) : (
                        <span className="hdr__mega-feat-initial" aria-hidden>
                          {megaProduct.name.charAt(0)}
                        </span>
                      )}
                    </span>
                    {(megaProduct.brand?.name || megaProduct.category?.name) && (
                      <span className="hdr__mega-feat-tag">
                        {megaProduct.brand?.name || megaProduct.category?.name}
                      </span>
                    )}
                    <span className="hdr__mega-feat-name">{megaProduct.name}</span>
                    <span className="hdr__mega-feat-price">
                      {formatMoney(megaProduct.price, currency)}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {panel === "menu" &&
          typeof document !== "undefined" &&
          createPortal(
            <button
              type="button"
              className="hdr__menu-backdrop"
              aria-label="Close categories"
              onClick={() => setPanel("none")}
            />,
            document.body,
          )}
        {/* Mobile menu panel */}
        {panel === "menu" && (
          <div className="hdr__panel hdr__panel--inline">
            <div className="hdr__panel-card">
              <nav className="hdr__mobile-links" aria-label="Menu">
                {menuRows.map((row) =>
                  row.auth ? (
                    // Sign In opens the auth POPUP (there is no
                    // login page any more) and shuts the menu.
                    <button
                      key="auth-signin"
                      type="button"
                      className="hdr__mobile-authrow"
                      onClick={() => {
                        setPanel("none");
                        openAuth("login");
                      }}
                    >
                      <span className="idx" aria-hidden>{row.idx}</span>
                      <span>{row.label}</span>
                      <IconArrow className="h-4 w-4 text-primary" />
                    </button>
                  ) : (
                    <Link
                      key={row.href}
                      href={row.href}
                      className={row.sub ? "hdr__mobile-sublink" : undefined}
                      style={
                        row.sub && row.depth > 1
                          ? { paddingLeft: 46 + (row.depth - 1) * 20 }
                          : undefined
                      }
                      onClick={() => setPanel("none")}
                    >
                      <span className="idx" aria-hidden>{row.idx}</span>
                      <span>{row.label}</span>
                      <IconArrow className="h-4 w-4 text-primary" />
                    </Link>
                  ),
                )}
                {/* The visitor's own theme switch, reachable on
                    mobile too — same behaviour as the header icon:
                    flips this device only, the menu stays open so
                    the change is visible at once. */}
                <button
                  type="button"
                  className="hdr__mobile-theme"
                  aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  onClick={toggleMode}
                >
                  <span className="idx" aria-hidden>–</span>
                  <span>{mode === "dark" ? "Light Mode" : "Dark Mode"}</span>
                  {mode === "dark" ? (
                    <IconSun className="h-4 w-4 text-primary" />
                  ) : (
                    <IconMoon className="h-4 w-4 text-primary" />
                  )}
                </button>
              </nav>
            </div>
          </div>
        )}
        {searchPanel &&
          typeof document !== "undefined" &&
          createPortal(
            <div className="hdr__searchpop" role="dialog" aria-label="Search">
              <button type="button" className="hdr__searchpop-back" aria-label="Close search" onClick={() => setSearchPanel(false)} />
              <form className="hdr__searchpop-card" onSubmit={submitSearch}>
                <IconSearch />
                <input
                  autoFocus
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                />
                <button type="submit">Search</button>
              </form>
              {term.trim() && (
                <div className="hdr__searchpop-results">
                  <div className="hdr__search-results">
                    {searchBusy && !searchResults ? (
                      <p className="hdr__search-note">Searching…</p>
                    ) : resultList.length > 0 ? (
                      <>
                        <ul>{resultList.map(renderSearchRow)}</ul>
                        <Link
                          href={`/shop?q=${encodeURIComponent(term.trim())}`}
                          className="hdr__search-foot"
                          onClick={() => setSearchPanel(false)}
                        >
                          <span>See all results for &ldquo;{term.trim()}&rdquo;</span>
                          <IconArrow className="h-4 w-4 shrink-0" />
                        </Link>
                      </>
                    ) : searchResults ? (
                      <p className="hdr__search-note">No products match &ldquo;{term.trim()}&rdquo;.</p>
                    ) : (
                      <p className="hdr__search-note">Searching…</p>
                    )}
                    {picks.length > 0 && (
                      <>
                        <p className="hdr__search-picks-head">You may also like</p>
                        <ul>{picks.map(renderSearchRow)}</ul>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>,
            document.body,
          )}
      </header>
      </div>
    </>
  );
}
