"use client";

import { Fragment, createContext, useContext, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import dynamic from "next/dynamic";
import { getBirthDateError } from "./birth-date-validation";
import { gsap } from "gsap";
import Navigation from "./navigation";
import AccountSheet, { AccountPreviewControls, ProfileCodeBadge, signOutAccount, useAccount } from "./account-sheet";
import styles from "./command.module.css";
import SegmentedFields from "./segmented-fields";
import { formatErrorMessage } from "./error-message";
import { lightingDefaults, LightingSettings } from "./vayn-lighting";
import { usePopupTheme } from "./popup-theme";
import { resolveVaynSubmission } from "./vayn-ai/intent-engine.mjs";

const VaynViewer = dynamic(() => import("./vayn-viewer"), { ssr: false });

const menuItems = ["CLI pricing", "What’s a CLI?", "Contact", "Legal"];
const welcomeMessage = "Hello, what’s for today?";
const readyMessage = "I'm ready";
const typingMessage = "Typing...";
const typingIdleDelay = 1200;
const CliCopyContext = createContext({});
const useCliCopy = () => useContext(CliCopyContext);
const fillCopy = (template, values) => (template ?? "").replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
function getCommandHeaders() {
  try {
    const token = JSON.parse(localStorage.getItem("codebanas-auth-session") || "null")?.access_token;
    return token ? { Authorization: "Bearer " + token } : {};
  } catch { return {}; }
}

const scrambleLetters = "abcdefghijklmnopqrstuvwxyz".split("");

function capitalizeFirstLetter(event) {
  const field = event.currentTarget;
  if (field.type === "email" || event.nativeEvent.isComposing) return;
  const firstLetter = field.value.match(/\p{L}/u);
  if (!firstLetter) return;
  const [letter] = firstLetter;
  const uppercase = letter.toUpperCase();
  if (letter !== uppercase) {
    const start = firstLetter.index;
    const end = start + letter.length;
    const caret = field.selectionEnd;
    field.setRangeText(uppercase, start, end, "end");

    // Restore the caret explicitly so the replacement cannot stay selected.
    const nextCaret = caret < start ? caret : caret < end ? start + uppercase.length : caret + uppercase.length - letter.length;
    field.setSelectionRange(nextCaret, nextCaret);
  }
}

// Illustrative concepts until the real app catalog is connected.
const appPreviews = [
  { id: "orbit", name: "Orbit", tone: "blue", category: "Productivity", publisher: "Codebanas" },
  { id: "bloom", name: "Bloom", tone: "green", category: "Lifestyle", publisher: "Codebanas" },
  { id: "relay", name: "Relay", tone: "yellow", category: "Automation", publisher: "Codebanas" },
  { id: "prism", name: "Prism", tone: "lilac", category: "Design", publisher: "Codebanas" },
  { id: "ripple", name: "Ripple", tone: "coral", category: "Communication", publisher: "Codebanas" },
  { id: "flux", name: "Flux", tone: "teal", category: "Workflow", publisher: "Codebanas" },
  { id: "loom", name: "Loom", tone: "periwinkle", category: "Creative tools", publisher: "Codebanas" },
  { id: "sol", name: "Sol", tone: "amber", category: "Daily planning", publisher: "Codebanas" },
  { id: "atlas", name: "Atlas", tone: "white", category: "Discovery", publisher: "Codebanas" },
  { id: "pulse", name: "Pulse", tone: "coral", category: "Analytics", publisher: "Codebanas" },
  { id: "nexus", name: "Nexus", tone: "blue", category: "Workspace", publisher: "Codebanas" },
  { id: "drift", name: "Drift", tone: "teal", category: "Focus", publisher: "Codebanas" },
  { id: "halo", name: "Halo", tone: "lilac", category: "Personal tools", publisher: "Codebanas" },
  { id: "echo", name: "Echo", tone: "periwinkle", category: "Audio", publisher: "Codebanas" },
  { id: "grove", name: "Grove", tone: "green", category: "Organization", publisher: "Codebanas" },
  { id: "spark", name: "Spark", tone: "yellow", category: "Ideas", publisher: "Codebanas" },
];

function AppPreviewMark({ id }) {
  const marks = {
    orbit: <>
      <circle cx="48" cy="48" r="20" fill="currentColor" />
      <ellipse cx="48" cy="48" rx="42" ry="19" transform="rotate(-40 48 48)" fill="none" stroke="currentColor" strokeWidth="5" />
      <circle cx="77" cy="23" r="6" fill="currentColor" />
    </>,
    bloom: <>
      {[0, 90, 180, 270].map(rotation => <path key={rotation} d="M48 48C14 48 11 13 31 13c17 0 23 19 17 35Z" fill="currentColor" transform={`rotate(${rotation} 48 48)`} />)}
      <circle cx="48" cy="48" r="6" fill="var(--app-tile-fill)" />
    </>,
    relay: <>
      <path d="M22 15h32L38 45h24L43 81H11l20-36H8Z" fill="currentColor" />
      <path d="M66 15h22L72 45h16L68 81H47l21-39H50Z" fill="currentColor" opacity=".55" />
    </>,
    prism: <>
      <path d="M48 9 84 75 48 60 12 75Z" fill="currentColor" />
      <path d="M48 9v51L12 75Z" fill="var(--app-tile-fill)" opacity=".35" />
      <path d="M48 66 84 81 48 88 12 81Z" fill="currentColor" opacity=".55" />
    </>,
    ripple: <>
      {[12, 25, 38].map(radius => <circle key={radius} cx="48" cy="48" r={radius} fill="none" stroke="currentColor" strokeWidth="6" />)}
      <circle cx="48" cy="48" r="3" fill="currentColor" />
    </>,
    flux: <>
      <path d="M10 59c0-19 14-32 29-32 13 0 20 7 26 17 5 8 8 10 15 10h6v15h-7c-14 0-24-8-31-21-3-6-6-7-10-7-8 0-13 7-13 18v10H10Z" fill="currentColor" />
      <path d="M86 37c0 19-14 32-29 32-13 0-20-7-26-17-5-8-8-10-15-10h-6V27h7c14 0 24 8 31 21 3 6 6 7 10 7 8 0 13-7 13-18V27h15Z" fill="currentColor" opacity=".55" />
    </>,
    loom: <>
      {[0, 1, 2].map(n => <rect key={n} x={16 + n * 23} y="14" width="18" height="68" rx="9" fill="currentColor" opacity={1 - n * .18} transform="rotate(35 48 48)" />)}
      {[0, 1, 2].map(n => <rect key={n} x={16 + n * 23} y="14" width="18" height="68" rx="9" fill="currentColor" opacity={.64 - n * .1} transform="rotate(-35 48 48)" />)}
    </>,
    sol: <>
      <circle cx="48" cy="48" r="16" fill="currentColor" />
      {Array.from({ length: 12 }, (_, n) => <rect key={n} x="45" y="6" width="6" height="17" rx="3" fill="currentColor" transform={`rotate(${n * 30} 48 48)`} />)}
    </>,
    atlas: <><circle cx="48" cy="48" r="35" fill="none" stroke="currentColor" strokeWidth="6"/><ellipse cx="48" cy="48" rx="16" ry="35" fill="none" stroke="currentColor" strokeWidth="5"/><path d="M15 48h66M22 30h52M22 66h52" stroke="currentColor" strokeWidth="5" fill="none"/></>,
    pulse: <path d="M9 48h20l10-24 16 49 10-25h22" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>,
    nexus: <><path d="M18 18h60v60H18zM18 18l60 60M78 18 18 78" fill="none" stroke="currentColor" strokeWidth="6"/>{[[18,18],[78,18],[18,78],[78,78],[48,48]].map(([x,y])=><circle key={x+"-"+y} cx={x} cy={y} r="9" fill="currentColor"/>)}</>,
    drift: <>{[24,48,72].map((y,i)=><path key={y} d={`M9 ${y} Q30 ${y-17} 48 ${y} T87 ${y}`} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" opacity={1-i*.2}/>)}</>,
    halo: <><ellipse cx="48" cy="48" rx="38" ry="22" transform="rotate(-35 48 48)" fill="none" stroke="currentColor" strokeWidth="7"/><circle cx="48" cy="48" r="19" fill="currentColor" opacity=".65"/></>,
    echo: <>{[15,27,39].map((r,i)=><path key={r} d={`M34 ${48-r} A${r} ${r} 0 0 1 34 ${48+r}`} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" opacity={1-i*.18}/>)}<circle cx="30" cy="48" r="8" fill="currentColor"/></>,
    grove: <><path d="M48 12 18 54h17L16 78h64L61 54h17Z" fill="currentColor"/><path d="M48 60v24" stroke="currentColor" strokeWidth="7" strokeLinecap="round"/></>,
    spark: <path d="M48 6 57 36 88 48 57 60 48 90 39 60 8 48 39 36Z" fill="currentColor"/>,
  };
  return <svg width="42" height="42" viewBox="0 0 96 96" fill="none" aria-hidden="true">{marks[id]}</svg>;
}

function AppsBrowser({ query, catalogRef }) {
  const [openedMenu, setOpenedMenu] = useState(null);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [allAppsExpanded, setAllAppsExpanded] = useState(false);
  const filter = query.trim().toLowerCase();
  const matchesQuery = app => app.name.toLowerCase().includes(filter);
  // Filter the entire catalog first, never just the initially visible rows.
  const apps = appPreviews.filter(matchesQuery);
  const initialAppCount = 4;

  useEffect(() => {
    setOpenedMenu(null);
    setCopyFeedback("");
  }, [query]);

  useEffect(() => {
    if (!openedMenu) return;
    function dismissMenu(event) {
      if (!event.target.closest?.("[data-app-actions]")) setOpenedMenu(null);
    }
    function onEscape(event) {
      if (event.key === "Escape") setOpenedMenu(null);
    }
    document.addEventListener("pointerdown", dismissMenu);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissMenu);
      document.removeEventListener("keydown", onEscape);
    };
  }, [openedMenu]);

  async function copyAppName(name) {
    try {
      await navigator.clipboard.writeText(name);
      setCopyFeedback("Copied");
    } catch {
      setCopyFeedback("Could not copy");
    }
  }
  // Preview grouping until real app usage data is available.
  const mostlyUsed = appPreviews.slice(0, 3).filter(matchesQuery);

  function renderRows(id, entries) {
    return entries.map(app => {
            const rowId = id + "-" + app.id;
            const menuOpen = openedMenu === rowId;
            return (
              <li key={app.id} className={styles.appListRow}>
                <div className={styles.appArtwork} data-tone={app.tone} aria-hidden="true">
                  <AppPreviewMark id={app.id} />
                </div>
                <div className={styles.appRowDetails}>
                  <div className={styles.appNameLine}>
                    <span className={styles.appName}>{app.name}</span>
                    <span className={styles.appConceptMark} role="img" aria-label="Concept app" title="Concept app">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M8 1.75 10.2 5.8 14.25 8 10.2 10.2 8 14.25 5.8 10.2 1.75 8 5.8 5.8 8 1.75Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round"/>
                      </svg>
                    </span>
                  </div>
                  <span className={styles.appMetadata}>{app.category}<span aria-hidden="true"> · </span>By {app.publisher}</span>
                </div>
                <div className={styles.appRowActions} data-app-actions>
                  <button type="button" className={styles.appMoreButton} aria-label={`More options for ${app.name}`} aria-expanded={menuOpen} aria-controls={rowId + "-options"} onClick={() => {
                    setCopyFeedback("");
                    setOpenedMenu(menuOpen ? null : rowId);
                  }}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <circle cx="5" cy="10" r="1.35"/><circle cx="10" cy="10" r="1.35"/><circle cx="15" cy="10" r="1.35"/>
                    </svg>
                  </button>
                  {menuOpen && <div id={rowId + "-options"} className={styles.appOptions} role="group" aria-label={app.name + " options"}>
                    <button type="button" onClick={() => void copyAppName(app.name)}>{copyFeedback || "Copy app name"}</button>
                  </div>}
                </div>
              </li>
            );
    });
  }

  function renderGroup(title, id, entries, compact = false) {
    const canExpand = compact && !filter && entries.length > initialAppCount;
    const visible = canExpand ? entries.slice(0, initialAppCount) : entries;
    const remaining = canExpand ? entries.slice(initialAppCount) : [];
    const remainingNames = remaining.slice(0, 3).map(app => app.name).join(", ");
    const extraCount = Math.max(0, remaining.length - 3);
    return (
      <section className={styles.appListGroup} aria-labelledby={id}>
        <h2 id={id}>{title}</h2>
        <ul className={styles.appList}>{renderRows(id, visible)}</ul>
        {canExpand && <>
          <button type="button" className={styles.appListDisclosure}
            aria-expanded={allAppsExpanded} aria-controls={id + "-remaining"}
            onClick={() => { setOpenedMenu(null); setAllAppsExpanded(expanded => !expanded); }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 4 4 4-4 4"/>
            </svg>
            <span>{allAppsExpanded ? "Show fewer apps" : `More apps: ${remainingNames}${extraCount ? ` and ${extraCount} more` : ""}`}</span>
          </button>
          <ul id={id + "-remaining"} className={styles.appList} hidden={!allAppsExpanded}>
            {allAppsExpanded && renderRows(id, remaining)}
          </ul>
        </>}
      </section>
    );
  }

  return (
    <div id="cli-apps" ref={catalogRef} className={styles.appsCatalog} role="region" aria-label="Apps">
      {mostlyUsed.length > 0 && renderGroup("Mostly used", "apps-mostly-used", mostlyUsed)}
      {apps.length > 0 && renderGroup("All apps", "apps-all", apps, true)}
    </div>
  );
}

function WelcomeHeading({ commandActive, isTyping, vaynOpen, onWelcomeErased }) {
  const textRef = useRef(null);
  const animationRef = useRef(null);
  const eraseRef = useRef(null);

  useLayoutEffect(() => {
    const text = textRef.current;
    const flickerFrames = Array(4).fill(welcomeMessage);
    const eraseFrames = Array.from({ length: welcomeMessage.length - 1 }, (_, frame) => welcomeMessage.slice(0, -(frame + 1)));
    const scrambleFrames = [...flickerFrames, ...eraseFrames];
    const readyFrames = Array.from({ length: readyMessage.length + 1 }, (_, length) => readyMessage.slice(0, length));
    const frames = [welcomeMessage, ...scrambleFrames, ...readyFrames];
    const position = { frame: 0 };

    const animation = gsap.to(position, {
      paused: true,
      frame: frames.length - 1,
      duration: 0.28,
      ease: "none",
      onStart: () => {
        scrambleFrames.forEach((frame, index) => {
          frames[index + 1] = frame.replace(/[a-z]/gi, () => gsap.utils.random(scrambleLetters));
        });
      },
      onUpdate: () => {
        const frame = frames[Math.round(position.frame)];
        if (text.textContent !== frame) text.textContent = frame;
      },
    });
    animationRef.current = animation;
    return () => animation.kill();
  }, []);

  useLayoutEffect(() => {
    const animation = animationRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.pause().progress(commandActive ? 1 : 0);
    } else if (commandActive) {
      animation.play();
    } else if (animation.progress() > 0) {
      animation.reverse();
    } else {
      animation.pause();
    }
  }, [commandActive]);

  const headingMessage = commandActive ? readyMessage : welcomeMessage;

  useLayoutEffect(() => {
    if (!vaynOpen) return;
    const target = eraseRef.current;
    const message = isTyping ? typingMessage : textRef.current.textContent;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onWelcomeErased(true);
      return;
    }
    target.textContent = message;
    const position = { length: message.length };
    const erase = gsap.to(position, {
      length: 0,
      duration: .18,
      ease: "none",
      onUpdate: () => { target.textContent = message.slice(0, Math.round(position.length)); },
      onComplete: () => onWelcomeErased(true),
    });
    return () => erase.kill();
  }, [vaynOpen, onWelcomeErased]); // Capture the visible heading when Vayn opens.

  return (
    <h1 id="welcome-heading" aria-hidden={vaynOpen} aria-label={isTyping ? typingMessage : headingMessage}>
      <span className={styles.headingPlaceholder} aria-hidden="true">{welcomeMessage}</span>
      <span className={styles.headingText} ref={textRef} aria-hidden="true" hidden={isTyping || vaynOpen}>{welcomeMessage}</span>
      {vaynOpen && <span className={styles.headingText} ref={eraseRef} aria-hidden="true" />}
      {isTyping && !vaynOpen && (
        <span className={styles.headingText} aria-hidden="true">
          Typing<span className={styles.typingDots}>...</span>
        </span>
      )}
    </h1>
  );
}

function VaynHeading({ closing }) {
  const text = useRef(null);
  useLayoutEffect(() => {
    if (!closing) return;
    const target = text.current;
    const greeting = "Hi, I’m Vayn.";
    const position = { length: greeting.length };
    const erase = gsap.to(position, {
      length: 0,
      duration: .18,
      ease: "none",
      onUpdate: () => { target.textContent = greeting.slice(0, Math.round(position.length)); },
    });
    return () => {
      erase.kill();
      target.textContent = greeting;
    };
  }, [closing]);

  return (
    <h1 id="welcome-heading" aria-label="Hi, I’m Vayn.">
      <span className={styles.headingPlaceholder} aria-hidden="true">Hi, I’m Vayn.</span>
      <span ref={text} className={styles.headingText} aria-hidden="true">Hi, I’m Vayn.</span>
    </h1>
  );
}

function Welcome({ commandActive, isTyping, vaynOpen, vaynClosing, welcomeErased, onWelcomeErased }) {
  return (
    <section className={styles.welcome} aria-labelledby="welcome-heading">
      {vaynOpen && welcomeErased
        ? <VaynHeading closing={vaynClosing} />
        : <WelcomeHeading commandActive={commandActive} isTyping={isTyping} vaynOpen={vaynOpen} onWelcomeErased={onWelcomeErased} />}
    </section>
  );
}

function useTypedLength(length, replayKey) {
  const [visibleCharacters, setVisibleCharacters] = useState(0);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleCharacters(length);
      return;
    }

    let frame;
    let start;
    function type(now) {
      start ??= now;
      const elapsed = now - start;
      const count = Math.min(length, 1 + Math.floor(elapsed / 6));
      setVisibleCharacters(count);
      if (count < length) frame = requestAnimationFrame(type);
    }

    setVisibleCharacters(0);
    frame = requestAnimationFrame(type);
    return () => cancelAnimationFrame(frame);
  }, [replayKey, length]);

  return visibleCharacters;
}



function getCardFieldIssue(name, value, cardNumber, copy) {
  const input = value.trim();
  const americanExpress = /^3[47]/.test(cardNumber);
  switch (name) {
    case "card_name":
      return input ? "" : copy.cardName;
    case "card_number": {
      const digits = input.replace(/[ -]/g, "");
      if (!input) return copy.cardNumber;
      if (!/^\d{12,19}$/.test(digits)) return copy.validCardNumber;
      const supportedPrefix = /^(?:4|5[1-5]|2(?:22[1-9]|2[3-9]|[3-6]|7[01]|720)|3(?:[47]|0[0-5]|[689]|5)|6011|6[245])/;
      if (!supportedPrefix.test(digits)) return copy.unsupportedCard;
      // Some UnionPay numbers do not use a Luhn check digit.
      if (digits.startsWith("62")) return "";
      const checksum = Array.from(digits).reduce((sum, digit, index) => {
        const doubled = (digits.length - index) % 2 === 0 ? Number(digit) * 2 : Number(digit);
        return sum + (doubled > 9 ? doubled - 9 : doubled);
      }, 0);
      return checksum % 10 === 0 ? "" : copy.validCardNumber;
    }
    case "expiry_date": {
      if (!input) return copy.cardExpiry;
      const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/.exec(input);
      if (!match) return copy.validCardExpiry;
      const year = Number(match[2]) + (match[2].length === 2 ? 2000 : 0);
      const today = new Date();
      return year * 12 + Number(match[1]) < today.getFullYear() * 12 + today.getMonth() + 1
        ? copy.expiredCard : "";
    }
    case "security_code":
      if (!input) return copy.cardSecurity;
      if (americanExpress) return /^\d{4}$/.test(input) ? "" : copy.cardSecurity4;
      if (cardNumber.replace(/[ -]/g, "").length >= 12) {
        return /^\d{3}$/.test(input) ? "" : copy.cardSecurity3;
      }
      return /^\d{3,4}$/.test(input) ? "" : copy.validCardSecurity;
    default:
      return "";
  }
}

function getResultsScroller(region) {
  return getComputedStyle(region).overflowY === "visible"
    ? document.scrollingElement ?? document.documentElement : region;
}

function revealValidationTarget(element) {
  const region = element.closest(`.${styles.results}`);
  if (!region) return;
  const scroller = getResultsScroller(region);
  const frame = scroller === region ? region.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
  const bounds = element.getBoundingClientRect();
  // The nav is an overlay now, so keep interactive fields below it when visible.
  const nav = document.querySelector('nav[aria-label="Main navigation"]');
  const navVisible = nav && getComputedStyle(nav.closest("header")).visibility === "visible";
  const top = Math.max(frame.top + 4, navVisible ? nav.getBoundingClientRect().bottom + 8 : frame.top + 4);
  const composer = region.closest(`.${styles.dock}`)?.querySelector(`.${styles.composer}`);
  const composerTop = composer?.getClientRects().length ? composer.getBoundingClientRect().top : frame.bottom;
  const bottom = Math.min(frame.bottom, composerTop) - 12;
  const distance = bounds.top < top ? bounds.top - top : Math.max(0, bounds.bottom - bottom);
  if (distance) scroller.scrollBy({ top: distance, behavior: "instant" });
}

function shakeSideToSide(element, delay = 0) {
  return element.animate(
    [0, -5, 5, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })),
    { duration: 260, delay, easing: "ease-out" },
  );
}

function shakeValidationFeedback(form) {
  const errors = [...form.querySelectorAll(`.${styles.cliError}`)];
  const targets = errors.length ? errors : [...form.querySelectorAll("input")]
    .filter(input => !input.disabled && !input.readOnly && !input.value.trim())
    .map(input => input.closest(`.${styles.bracketField}`))
    .filter(Boolean);
  if (!targets.length) return;

  revealValidationTarget(targets[0]);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const animations = targets.map((target, index) => shakeSideToSide(target, index * 90));
  return Promise.allSettled(animations.map(animation => animation.finished));
}

function ActionSpinner() {
  return <img className={styles.commandSpinner} src="/cli/loading.svg" width="12" height="12" alt="" />;
}

function inlineActionLead(text = "") {
  return text.replace(/type or click\s+/gi, match => `${match[0] === "T" ? "Click" : "click"} `);
}

function inlineContinueTail(text = "") {
  return text.replace(/when finished to continue\./i, "when you’re ready to continue.");
}

function InlineCommandAction({ shortcut, typed, kind = "continue", busy = false, disabled = false, onChoose }) {
  const [activated, setActivated] = useState(false);
  if (!typed || typed !== shortcut) return null;
  const label = { continue: "Continue", yes: "Yes", no: "No" }[kind];
  const type = onChoose ? "button" : "submit";
  function onClick() {
    setActivated(true);
    onChoose?.(shortcut);
  }
  return (
    <button type={type} className={styles.continueIconButton} title={label} aria-label={label} aria-busy={busy} disabled={disabled || busy} data-activated={activated || undefined} onPointerLeave={() => setActivated(false)} onPointerEnter={() => setActivated(false)} onClick={onClick}>
      {busy ? <ActionSpinner /> : <img src={`/cli/${kind}.svg`} width="16" height="16" alt="" />}
    </button>
  );
}

function ContinueInstruction({ parts, typedParts, busy, finished }) {
  const [, shortcut] = parts;
  const [typedBefore, typedShortcut, typedAfter] = typedParts;
  if (!typedBefore && !typedShortcut) return null;
  return (
    <p aria-busy={busy}>
      <CommandBodyText text={typedBefore} />
      <InlineCommandAction shortcut={shortcut} typed={typedShortcut} busy={busy} disabled={!finished} />
      <CommandBodyText text={typedAfter} />
    </p>
  );
}



const commandActions = [
  { icon: "copy", label: "Copy" },
  { icon: "bookmark", label: "Bookmark" },
  { icon: "read-aloud", label: "Read aloud" },
  { icon: "clear-screen", label: "Clear screen" },
  { icon: "delete-command", label: "Delete command" },
];

function CommandSuggestions({ id, suggestions, onChoose, animate }) {
  const copy = useCliCopy();
  const items = Array.isArray(suggestions) ? suggestions : [];
  if (!items.length) return null;
  return (
    <div id={id} className={styles.commandSuggestionReveal} data-animate={animate ? "true" : undefined}>
      <div className={styles.commandSuggestionClip}>
        <div className={styles.commandSuggestions}>
          <h3>{copy.suggestionsHeading ?? ""}</h3>
          {items.map(item => (
            <div key={item.command} className={styles.commandSuggestion}>
              <button type="button" className={styles.continueCommand} onClick={() => onChoose(item.command)} disabled={!onChoose}>{item.command}</button>
              <span><CommandBodyText text={item.description} /></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CommandActions({ suggestions, onChoose, currentCommand }) {
  const [expanded, setExpanded] = useState(false);
  const [animateReveal, setAnimateReveal] = useState(false);
  const hasOpened = useRef(false);
  const groupRef = useRef(null);
  const restAfterToggle = useRef(false);
  const suggestionScroll = useRef({ moved: false, originalTop: 0 });
  const suggestionsId = useId();
  const hasSuggestions = Array.isArray(suggestions) && suggestions.length > 0;
  const showSuggestions = currentCommand && expanded && hasSuggestions;

  useLayoutEffect(() => {
    if (!restAfterToggle.current) return;
    restAfterToggle.current = false;
    const group = groupRef.current;
    const region = group?.closest(`.${styles.results}`);
    const composer = region?.closest(`.${styles.dock}`)?.querySelector(`.${styles.composer}`);
    if (!group || !region || !composer?.getClientRects().length) return;

    // Stop automatic command following even if the suggestions already fit.
    region.dispatchEvent(new Event("command-suggestions-rest"));
    const scrollState = suggestionScroll.current;
    if (showSuggestions) {
      scrollState.moved = false;
      scrollState.originalTop = getResultsScroller(region).scrollTop;
    } else if (!scrollState.moved) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const started = performance.now();

    function restSuggestions() {
      const scroller = getResultsScroller(region);
      const current = scroller.scrollTop;
      const gap = Number.parseFloat(getComputedStyle(region).getPropertyValue("--results-rest-gap")) || 32;
      const composerTop = composer.getBoundingClientRect().top;
      const groupBottom = group.getBoundingClientRect().bottom;
      const elapsed = performance.now() - started;

      // Leave the scroll position untouched unless expanded suggestions actually
      // cross the top edge of the typebox. Wait for the first reveal to expand.
      if (showSuggestions && !scrollState.moved && groupBottom <= composerTop) {
        if (!reducedMotion && elapsed < 560) frame = requestAnimationFrame(restSuggestions);
        return;
      }

      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const target = Math.min(max, Math.max(0, showSuggestions
        ? current + groupBottom - (composerTop - gap)
        : scrollState.originalTop));
      const distance = target - current;
      if (showSuggestions && Math.abs(distance) > 1) scrollState.moved = true;

      // Follow a reveal that overlaps the typebox; undo only that auto-scroll on close.
      if (reducedMotion || elapsed >= 560 || Math.abs(distance) <= 1) {
        scroller.scrollTo({ top: target, behavior: "instant" });
      } else {
        scroller.scrollTo({ top: current + distance * 0.28, behavior: "instant" });
      }
      if (!reducedMotion && elapsed < 560) frame = requestAnimationFrame(restSuggestions);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function stopOnUserScroll() {
      stop();
      scrollState.moved = false;
    }

    restSuggestions();
    window.addEventListener("wheel", stopOnUserScroll, { passive: true });
    window.addEventListener("touchmove", stopOnUserScroll, { passive: true });
    return () => {
      stop();
      window.removeEventListener("wheel", stopOnUserScroll);
      window.removeEventListener("touchmove", stopOnUserScroll);
    };
  }, [showSuggestions]);

  function toggleSuggestions() {
    restAfterToggle.current = true;
    if (showSuggestions) {
      setExpanded(false);
      return;
    }
    setAnimateReveal(!hasOpened.current);
    hasOpened.current = true;
    setExpanded(true);
  }

  return (
    <div ref={groupRef} className={styles.commandActionGroup}>
      <div className={styles.commandActions} role="group" aria-label="Command actions">
        {commandActions.map(({ icon, label }) => (
          <button key={icon} type="button" disabled aria-label={label} title={label}>
            <img src={`/cli/command-actions/${icon}.svg`} width="24" height="24" alt="" />
          </button>
        ))}
        {currentCommand && (
          <button type="button" disabled={!hasSuggestions} aria-label={showSuggestions ? "Hide suggested commands" : "Show suggested commands"} title={showSuggestions ? "Hide suggested commands" : "Show suggested commands"} aria-expanded={showSuggestions} aria-controls={showSuggestions ? suggestionsId : undefined} onClick={toggleSuggestions}>
            <img src="/cli/command-actions/lamp.svg" width="24" height="24" alt="" />
          </button>
        )}
      </div>
      {showSuggestions && <CommandSuggestions id={suggestionsId} suggestions={suggestions} onChoose={onChoose} animate={animateReveal} />}
    </div>
  );
}

function PlansScreen({ definition, onSuggest, currentCommand }) {
  const { plans, planFeatures, monthly, billingHeading, billing, support, billingEnd, featureLabel, includedLabel, yesLabel, noLabel, unavailableLabel, planSeparator } = definition;
  const id = useId();
  const [selected, setSelected] = useState(0);

  const commandLabel = definition.command;
  const heading = definition.heading;
  const intro = definition.instructions;
  const availability = (index, feature) => index >= feature.from ? yesLabel : unavailableLabel;
  const firstPlan = plans[0];
  const length = [
    commandLabel, heading, intro, ...plans.flatMap(({ price }) => [price, monthly]),
    firstPlan.name, planSeparator, firstPlan.description, featureLabel, includedLabel,
    ...planFeatures.flatMap(feature => [feature.name, availability(0, feature)]),
    billingHeading, billing, support, billingEnd,
  ].join("").length;
  let remaining = useTypedLength(length, commandLabel);
  const finished = remaining >= length;

  function typeText(value) {
    if (finished) return value;
    const visible = value.slice(0, Math.max(0, remaining));
    remaining -= value.length;
    return visible;
  }

  function moveTab(event, index) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1 };
    let next;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = plans.length - 1;
    else if (event.key in offsets) next = (index + offsets[event.key] + plans.length) % plans.length;
    else return;
    event.preventDefault();
    setSelected(next);
    event.currentTarget.parentElement.children[next].focus();
  }

  return (
    <section className={`${styles.commandScreen} ${styles.plans}`} aria-labelledby={`${id}-heading`}>
      <header className={styles.commandIntro}>
        <p className={styles.commandLabel}>{typeText(commandLabel)}</p>
        <h1 id={`${id}-heading`} aria-label={heading}>{typeText(heading)}</h1>
        <p><CommandBodyText text={typeText(intro)} /></p>
      </header>
      <div className={styles.planTabs} role="tablist" aria-label="Monthly plans">
        {plans.map(({ name, price }, index) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={selected === index}
            aria-controls={`${id}-panel-${index}`}
            aria-label={`${name}, ${price} monthly`}
            tabIndex={selected === index ? 0 : -1}
            disabled={!finished}
            onClick={() => setSelected(index)}
            onKeyDown={event => moveTab(event, index)}
          >
            {typeText(price)}<span>{typeText(monthly)}</span>
          </button>
        ))}
      </div>
      {plans.map(({ name, description }, index) => (
        <div
          key={name}
          className={styles.planDetails}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={selected !== index}
          tabIndex={0}
        >
          {selected === index && <>
            <p><strong>{typeText(name)}</strong>{typeText(planSeparator)}<CommandBodyText text={typeText(description)} /></p>
            <table className={styles.planFeatures}>
              <thead>
                <tr><th scope="col">{typeText(featureLabel)}</th><th scope="col">{typeText(includedLabel)}</th></tr>
              </thead>
              <tbody>
                {planFeatures.map(feature => (
                  <tr key={feature.name}>
                    <th scope="row">{typeText(feature.name)}</th>
                    <td>
                      {index >= feature.from ? typeText(yesLabel) : <><span aria-hidden="true">{typeText(unavailableLabel)}</span><span className={styles.screenReaderOnly}>{noLabel}</span></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>}
        </div>
      ))}
      <section className={styles.commandIntro} aria-labelledby={`${id}-billing`}>
        <h2 id={`${id}-billing`}>{typeText(billingHeading)}</h2>
        <p>
          <CommandBodyText text={typeText(billing)} />
          <HighlightChip text={typeText(support)} />
          <CommandBodyText text={typeText(billingEnd)} />
        </p>
      </section>
      {finished && <CommandActions suggestions={definition.suggestions} onChoose={onSuggest} currentCommand={currentCommand} />}
    </section>
  );
}

function useInlineFieldEditor({ enabled = false, initialValues = [], check, validate, onCommit, onEditingChange }) {
  const ref = useRef(null);
  const version = useRef(0);
  const pending = useRef(false);
  const editedSinceOpen = useRef(false);
  const [hasValue, setHasValue] = useState(initialValues.some(value => Boolean(value)));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [canSave, setCanSave] = useState(false);
  const inputs = () => [...(ref.current?.querySelectorAll("input") ?? [])];

  function refreshEligibility() {
    const elements = inputs();
    setCanSave(editedSinceOpen.current && elements.length > 0 && check(elements));
  }

  // Recheck after a sibling field changes as well (e.g. confirm password or CVV).
  useLayoutEffect(() => {
    if (enabled && editing && !busy) refreshEligibility();
  });

  function onInput() {
    if (!enabled) return;
    editedSinceOpen.current = true;
    version.current += 1;
    setHasValue(inputs().some(input => Boolean(input.value.trim())));
    if (enabled && editing && !busy) refreshEligibility();
  }

  function startEditing() {
    if (!enabled || pending.current || editing) return;
    editedSinceOpen.current = false;
    setCanSave(false);
    setEditing(true);
    onEditingChange?.(true);
  }

  function onFieldInteraction(event) {
    if (event.target.tagName === "INPUT") startEditing();
  }

  function onFieldBlur(event) {
    // An untouched edit can be left without needing a Save button.
    if (!editing || pending.current || editedSinceOpen.current || ref.current?.contains(event.relatedTarget)) return;
    setEditing(false);
    setCanSave(false);
    onEditingChange?.(false);
  }

  async function toggle(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!enabled || pending.current) return;
    if (!editing) {
      // Make a historical field writable before focusing it in the same user gesture.
      flushSync(() => startEditing());
      const input = inputs()[0];
      if (input) {
        input.focus();
        input.select();
      }
      return;
    }
    const elements = inputs();
    if (!editedSinceOpen.current || !elements.length || !check(elements)) {
      refreshEligibility();
      return;
    }
    const currentVersion = version.current;
    pending.current = true;
    setBusy(true);
    try {
      const valid = await validate(elements);
      if (version.current !== currentVersion || !ref.current?.isConnected) return;
      if (!valid) {
        revealValidationTarget(ref.current);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) shakeSideToSide(ref.current);
        elements[0]?.focus();
        return;
      }
      onCommit?.(elements.map(input => input.value));
      editedSinceOpen.current = false;
      setEditing(false);
      setCanSave(false);
      onEditingChange?.(false);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { enabled, ref, hasValue, editing, busy, canSave, onInput, onFieldInteraction, onFieldBlur, toggle };
}

function FieldEditButton({ editor, label, always = false }) {
  if (!editor.enabled) return null;
  if (editor.editing && !editor.canSave && !editor.busy) return null;
  if (!always && !editor.hasValue && !editor.editing) return null;
  const action = editor.editing ? "Save" : "Edit";
  return (
    <button type="button" className={styles.fieldEditButton} aria-label={`${action} ${label}`} title={`${action} ${label}`} aria-busy={editor.busy} disabled={editor.busy} onClick={editor.toggle}>
      {editor.busy ? <ActionSpinner /> : <img src={editor.editing ? "/cli/save.svg" : "/icons/email-edit.svg"} width="18" height="18" alt="" />}
    </button>
  );
}

async function getBirthDateIssue(birthDate, copy, signal) {
  try {
    const response = await fetch("/api/onboarding/age", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(birthDate),
      signal,
    });
    const result = await response.json();
    if (response.status === 422 && result.error) return result.error;
    if (!response.ok || result.eligible !== true) throw new Error("Age check failed");
    return "";
  } catch {
    return copy.ageCheckFailed;
  }
}

function CardField({ field, typedLabel, typedField, error, errorId, cardNumberRef, onIssue, onEdit, completed }) {
  const copy = useCliCopy();
  const { name, label, placeholder, inputMode, type = "text" } = field;
  const validate = input => {
    const issue = getCardFieldIssue(name, input.value, cardNumberRef.current?.value.trim() ?? "", copy);
    onIssue(name, issue);
    return !issue;
  };
  const editor = useInlineFieldEditor({
    enabled: completed,
    check: ([input]) => !getCardFieldIssue(name, input.value, cardNumberRef.current?.value.trim() ?? "", copy),
    validate: ([input]) => validate(input),
  });
  return (
    <div ref={editor.ref} onInput={editor.onInput} onPointerDown={editor.onFieldInteraction} onFocus={editor.onFieldInteraction} onClick={editor.onFieldInteraction} onBlur={editor.onFieldBlur} className={styles.profileField}>
      <div className={styles.fieldEditLine}>
        <label>
          <strong>{typedLabel}</strong>
          {typedField.endsWith("]") ? (
            <span className={styles.bracketField}>
              <input ref={name === "card_number" ? cardNumberRef : undefined} name={name}
                type={type} inputMode={inputMode} autoComplete="off" placeholder={placeholder}
                readOnly={completed && !editor.editing}
                size={placeholder.length} aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onBlur={event => validate(event.currentTarget)} onInput={() => onEdit(name)} />
            </span>
          ) : <InlineFieldPreview text={typedField} />}
        </label>
        <FieldEditButton editor={editor} label={label} always={completed} />
      </div>
      {error && <CliError id={errorId} text={error} />}
    </div>
  );
}

function GuideScreen({ definition, active, formRef, onSuggest }) {
  const copy = useCliCopy();
  const [checkingCard, setCheckingCard] = useState(false);
  const [cardCompleted, setCardCompleted] = useState(false);
  const shakingFeedback = useRef(false);
  const [cardErrors, setCardErrors] = useState({});
  const cardNumberRef = useRef(null);
  const cardFieldId = useId();

  function updateCardIssue(name, issue) {
    setCardErrors(previous => ({ ...previous, [name]: issue }));
  }

  const addingCard = definition.type === "addpayment";
  const commandLabel = definition.command;
  const fields = addingCard ? definition.fields : [];
  const continueParts = addingCard ? (definition.continueParts ?? ["Type or click ", definition.continueShortcut ?? "/c", " when finished to continue."]) : [];
  const actionParts = continueParts.length ? [inlineActionLead(continueParts[0]), continueParts[1], inlineContinueTail(continueParts[2])] : [];
  const total = [commandLabel, definition.heading, definition.instructions,
    ...fields.flatMap(({ label, placeholder }) => [label, `[${placeholder}]`]),
    ...actionParts,
  ].reduce((length, text) => length + Array.from(text).length, 0);
  let remaining = useTypedLength(total, definition);
  const finished = remaining >= total;

  function typeText(text) {
    const characters = Array.from(text);
    const typed = characters.slice(0, Math.max(0, remaining)).join("");
    remaining -= characters.length;
    return typed;
  }

  const commandText = typeText(commandLabel);
  const heading = typeText(definition.heading);
  const body = typeText(definition.instructions);

  async function checkCard(event) {
    event.preventDefault();
    if (!active || !finished || shakingFeedback.current) return;
    const form = event.currentTarget;
    const shake = shakeValidationFeedback(form);
    if (shake) {
      shakingFeedback.current = true;
      setCheckingCard(true);
      await shake;
      shakingFeedback.current = false;
      setCheckingCard(false);
      if (!form.isConnected || form.inert) return;
    }

    const inputs = form.querySelectorAll("input");
    const cardNumber = cardNumberRef.current?.value.trim() ?? "";
    const errors = Object.fromEntries(fields.map(({ name }, index) => [
      name, getCardFieldIssue(name, inputs[index].value, cardNumber, copy),
    ]));
    setCardErrors(errors);
    if (!Object.values(errors).some(Boolean)) setCardCompleted(true);
  }

  return (
    <section className={styles.commandScreen} aria-label={definition.heading}>
      <div className={styles.commandIntro}>
        <p className={styles.commandLabel}>{commandText}</p>
        <h1 aria-label={definition.heading}>{heading}</h1>
        <p aria-label={definition.instructions}><CommandBodyText text={body} /></p>
      </div>
      {addingCard && (
        <form ref={formRef} inert={!active} className={styles.onboardingForm} onSubmit={checkCard} noValidate>
        <div className={styles.profileFields}>
          {fields.map((field, index) => {
            const { name, label, placeholder } = field;
            const typedLabel = typeText(label);
            const typedField = typeText(`[${placeholder}]`);
            if (!typedLabel) return null;
            return <CardField key={name} field={field} typedLabel={typedLabel} typedField={typedField} completed={cardCompleted}
              error={cardErrors[name]} errorId={`${cardFieldId}-${index}`} cardNumberRef={cardNumberRef}
              onIssue={updateCardIssue} onEdit={name => setCardErrors(previous => ({
                ...previous, [name]: "", ...(name === "card_number" ? { security_code: "" } : {}),
              }))} />;
          })}
        </div>
        <ContinueInstruction parts={actionParts} typedParts={actionParts.map(typeText)} busy={checkingCard} finished={finished} />
        </form>
      )}
      {finished && <CommandActions suggestions={definition.suggestions} onChoose={onSuggest} currentCommand={active} />}
    </section>
  );
}

function ConfirmationChoices({ onChoose }) {
  const { confirmationParts = [] } = useCliCopy();
  const parts = confirmationParts.map((part, index) => {
    if (index === 0) return inlineActionLead(part).replace(/^This command is still in progress\.\s*/i, "");
    if (index === 2) return part.replace(/to leave and run your new command, or\s*/i, "to run the new command, or ");
    if (index === 4) return part.replace(/to stay and finish\./i, "to finish this one.");
    return part;
  });
  const visible = useTypedLength(parts.join("").length, "confirmation");
  let remaining = visible;

  return (
    <p>
      {parts.map((part, index) => {
        const typed = part.slice(0, Math.max(0, remaining));
        remaining -= part.length;
        if (index !== 1 && index !== 3) return <CommandBodyText key={index} text={typed} />;
        return <InlineCommandAction key={index} shortcut={part} typed={typed} kind={index === 1 ? "yes" : "no"} onChoose={onChoose} />;
      })}
    </p>
  );
}

function TypedMessage({ text, className, role = "status", feedback = false, id }) {
  const message = text;
  const characters = Array.from(message);
  const visibleCharacters = useTypedLength(characters.length, message);

  return (
    <p id={id} className={[className, feedback && styles.feedback].filter(Boolean).join(" ")} role={role}>
      <span className={styles.screenReaderOnly}>{message}</span>
      <span aria-hidden="true">{role === "alert" ? characters.slice(0, visibleCharacters).join("") : <CommandBodyText text={characters.slice(0, visibleCharacters).join("")} />}</span>
    </p>
  );
}

function CliError({ text, id }) {
  const copy = useCliCopy();
  return <TypedMessage id={id} className={`${styles.cliError} error-message`} role="alert" text={formatErrorMessage(`${copy.errorPrefix ?? ""}${String(text).toUpperCase()}`)} />;
}

function getFieldIssue(input, label, copy) {
  const { validity } = input;
  const value = input.value.trim();
  if (input.name === "confirm_password" && !value) {
    return { message: copy.confirmPassword };
  }
  if (!validity.badInput && (validity.valueMissing || (input.required && !value))) {
    const fieldName = input.type === "email" ? "email" : label.toLowerCase();
    return { message: fillCopy(copy.requiredField, { field: fieldName }) };
  }
  if (input.type === "tel" && value) {
    const digits = value.replace(/\D/g, "");
    if (!/^\+1[\d\s().-]*$/.test(value) || !/^1[2-9]\d{2}[2-9]\d{6}$/.test(digits)) {
      return { message: copy.validPhone };
    }
  }
  if (validity.typeMismatch && input.type === "email") {
    return { message: copy.validEmail };
  }
  if (validity.typeMismatch && input.type === "url") {
    return { message: copy.validUrl };
  }
  if (input.name === "confirm_password" && input.value !== input.form.elements.namedItem("password").value) {
    return { message: copy.passwordMismatch };
  }
  const length = input.type === "password" ? Array.from(input.value).length : value.length;
  if (value && length < input.minLength) {
    return { message: fillCopy(copy.minLength, { length: input.minLength }) };
  }
  if (validity.badInput) return { message: fillCopy(copy.invalidField, { field: label.toLowerCase() }) };
  if (validity.tooLong) return { message: fillCopy(copy.maxLength, { length: input.maxLength }) };
  if (validity.rangeUnderflow) return { message: fillCopy(copy.minValue, { value: input.min }) };
  if (validity.rangeOverflow) return { message: fillCopy(copy.maxValue, { value: input.max }) };
  return validity.valid ? null : { message: copy.invalidValue };
}

function InlineFieldPreview({ text }) {
  const value = text.trimStart();
  if (!value.startsWith("[")) return null;
  return <span className={styles.inlineFieldValue} aria-hidden="true">{value.slice(1)}</span>;
}

function BirthDateField({ field, error, onError, onEdit, birthDateParts, initialValues = [], historyMode = false, onCommit, onEditingChange }) {
  const errorId = useId();
  const copy = useCliCopy();
  const editor = useInlineFieldEditor({
    enabled: historyMode, initialValues, onCommit, onEditingChange,
    check: elements => {
      const values = Object.fromEntries(elements.map(input => [input.name, input.value]));
      return !getBirthDateError([values.month, values.day, values.year]);
    },
    validate: async elements => {
      const values = Object.fromEntries(elements.map(input => [input.name, input.value]));
      const issue = await getBirthDateIssue(values, copy);
      onError(field.name, issue);
      return !issue;
    },
  });

  return (
    <div ref={editor.ref} onInput={editor.onInput} onPointerDown={editor.onFieldInteraction} onFocus={editor.onFieldInteraction} onClick={editor.onFieldInteraction} onBlur={editor.onFieldBlur} className={styles.profileField} role="group" aria-label={field.label}>
      <div className={styles.birthDateRow}>
        <strong>{field.typedLabel}</strong>
        <SegmentedFields className={styles.birthDateParts}>
          {field.typedValue.trimStart().split(" /").map((partText, index) => {
            const part = birthDateParts[index];
            return (
              <Fragment key={part.name}>
                {index > 0 && <span className={styles.partialField} aria-hidden="true">/</span>}
                {partText.endsWith("]") ? (
                  <span className={styles.bracketField}>
                    <input
                      id={`${errorId}-bday-${part.name}`}
                      name={part.name}
                      defaultValue={initialValues[index] ?? ""}
                      readOnly={editor.busy || (historyMode && !editor.editing)}
                      aria-label={part.label}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                      autoComplete={`bday-${part.name}`}
                      inputMode="numeric"
                      maxLength={part.placeholder.length}
                      size={part.placeholder.length}
                      placeholder={part.placeholder}
                      required
                      onInput={() => {
                        onError(field.name, "");
                        onEdit();
                      }}
                    />
                  </span>
                ) : <InlineFieldPreview text={partText} />}
              </Fragment>
            );
          })}
        </SegmentedFields>
        <FieldEditButton editor={editor} label={field.label} always={historyMode} />
      </div>
      {error && <CliError id={errorId} text={error} />}
    </div>
  );
}

function formatMobileNumber(value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const explicitInternational = value.trimStart().startsWith("+");
  if (explicitInternational && digits && !digits.startsWith("1")) return value.trim();
  // Accept national input or an already-prefixed US/NANP number without doubling +1.
  const national = digits.startsWith("1") ? digits.slice(1) : digits;
  if (national.length > 10) return `+1 ${national}`;

  const area = national.slice(0, 3);
  const prefix = national.slice(3, 6);
  const line = national.slice(6);
  if (!area) return "+1";
  if (!prefix) return `+1 (${area}`;
  return `+1 (${area}) ${prefix}${line ? `-${line}` : ""}`;
}

function formatMobileInput(input) {
  const value = input.value;
  const caret = input.selectionStart;
  const formatted = formatMobileNumber(value);
  if (formatted === value) return;

  input.value = formatted;
  if (caret === null) return;
  if (caret === value.length) {
    input.setSelectionRange(formatted.length, formatted.length);
    return;
  }

  const prefixAdded = !value.replace(/\D/g, "").startsWith("1") && formatted.startsWith("+1");
  const digitsBeforeCaret = value.slice(0, caret).replace(/\D/g, "").length + Number(prefixAdded);
  let position = 0;
  let digitsSeen = 0;
  while (position < formatted.length && digitsSeen < digitsBeforeCaret) {
    if (/\d/.test(formatted[position])) digitsSeen += 1;
    position += 1;
  }
  input.setSelectionRange(position, position);
}

function ProfileField({ field, error, onError, onEdit, initialValues = [], historyMode = false, onCommit, onEditingChange }) {
  const copy = useCliCopy();
  const edited = useRef(false);
  const errorId = useId();
  const type = field.type ?? (field.name === "email" ? "email" : "text");
  const fixed = typeof field.fixedValue === "string";
  const isFirstName = /^first[_-]?name$/i.test(field.name) || field.label.trim().toLowerCase() === "first name";
  const minLength = isFirstName ? Math.max(2, field.minLength ?? 0) : field.minLength;
  const editor = useInlineFieldEditor({
    enabled: historyMode && !fixed, initialValues, onCommit, onEditingChange,
    check: ([input]) => !getFieldIssue(input, field.label, copy),
    validate: ([input]) => {
      const issue = getFieldIssue(input, field.label, copy)?.message ?? "";
      onError(field.name, issue);
      return !issue;
    },
  });

  function handleInput(event) {
    if (type === "text") capitalizeFirstLetter(event);
    if (type === "tel" && !event.nativeEvent.isComposing) formatMobileInput(event.currentTarget);
    edited.current = true;
    onError(field.name, "");
    onEdit();
  }

  function handleBlur(event) {
    if (!edited.current) return;
    edited.current = false;
    onError(field.name, getFieldIssue(event.currentTarget, field.label, copy)?.message ?? "");
  }

  return (
    <div ref={editor.ref} onInput={editor.onInput} onPointerDown={editor.onFieldInteraction} onFocus={editor.onFieldInteraction} onClick={editor.onFieldInteraction} onBlur={editor.onFieldBlur} className={styles.profileField}>
      <div className={styles.fieldEditLine}>
      <label htmlFor={`${errorId}-${field.name}`}>
        <strong>{field.typedLabel}</strong>
        {field.typedValue.endsWith("]") ? (
          <span className={styles.bracketField}>
            <input
              id={`${errorId}-${field.name}`}
              name={field.name}
              defaultValue={fixed ? field.fixedValue : (initialValues[0] ?? "")}
              readOnly={fixed || (historyMode && !editor.editing)}
              tabIndex={fixed ? -1 : undefined}
              size={field.placeholder.length}
              type={type}
              placeholder={field.placeholder}
              autoComplete={field.autoComplete}
              required={field.required ?? true}
              pattern={field.pattern}
              minLength={minLength}
              maxLength={field.maxLength}
              min={field.min}
              max={field.max}
              step={field.step}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onInput={handleInput}
              onBlur={handleBlur}
              onCompositionEnd={type === "text" ? capitalizeFirstLetter : type === "tel" ? handleInput : undefined}
            />
          </span>
        ) : <InlineFieldPreview text={field.typedValue} />}
      </label>
      <FieldEditButton editor={editor} label={field.label} always={historyMode} />
      </div>
      {error && <CliError id={errorId} text={error} />}
    </div>
  );
}

function HistoricalField({ field, values, birthDateParts, birthDatePlaceholder, active, onCommit, onEditingChange }) {
  const [error, setError] = useState("");
  const Field = field.type === "birthDate" ? BirthDateField : ProfileField;
  // Passwords belong to the final credential step; never reveal prior secret values.
  if (field.type === "password" || /password/i.test(field.name)) {
    return <p><strong>{field.label}</strong>{" "}<span className={styles.inlineFieldValue}>••••••••</span></p>;
  }
  return (
    <form inert={!active} onSubmit={event => event.preventDefault()} autoComplete="on" noValidate>
      <Field field={{ ...field, typedLabel: field.label, typedValue: field.type === "birthDate" ? birthDatePlaceholder : `[${field.placeholder}]` }}
        initialValues={values} historyMode birthDateParts={birthDateParts} error={error}
        onError={(_, issue) => setError(issue)} onEdit={() => {}} onCommit={onCommit} onEditingChange={onEditingChange} />
    </form>
  );
}

function OnboardingScreen({ definition, formRef, onComplete, active, onSuggest }) {
  const copy = useCliCopy();
  const shakingFeedback = useRef(false);
  const [history, setHistory] = useState([]);
  const [historyEditing, setHistoryEditing] = useState({});
  const hasHistoryEdit = Object.values(historyEditing).some(Boolean);
  const stepIndex = history.length;
  const activeStepRef = useRef(null);
  const [complete, setComplete] = useState(false);


  const [fieldErrors, setFieldErrors] = useState({});
  const [continuing, setContinuing] = useState(false);
  const continueTimer = useRef(null);
  const ageCheck = useRef(null);
  const commandName = definition.command;
  const { editCommand, continuation, ending, steps, birthDatePlaceholder, birthDateParts, birthDateNoteLead, birthDateNoteTail } = definition;
  const actionParts = [inlineActionLead(continuation ?? "Type or click "), definition.continueShortcut ?? "/c", inlineContinueTail(ending ?? " when finished to continue.")];
  const step = steps[stepIndex];
  const showEditCommand = stepIndex === 0;
  const showBirthDateNote = step.fields.some(field => field.type === "birthDate");
  const totalCharacters = [
    step.heading, step.instructions, showEditCommand ? editCommand : "",
    showBirthDateNote ? birthDateNoteLead + birthDateNoteTail : "",
    ...step.fields.map(field => `${field.label} ${field.type === "birthDate" ? birthDatePlaceholder : `[${field.placeholder}]`}`),
    ...actionParts,
  ].reduce((total, text) => total + Array.from(text).length, 0);

  const visibleCharacters = useTypedLength(totalCharacters, stepIndex);

  useEffect(() => () => {
    clearTimeout(continueTimer.current);
    ageCheck.current?.abort();
  }, []);

  let remaining = visibleCharacters;
  function typeText(text) {
    const characters = Array.from(text);
    const typed = characters.slice(0, Math.max(0, remaining)).join("");
    remaining -= characters.length;
    return typed;
  }

  const heading = typeText(step.heading);
  const instructions = typeText(step.instructions);
  const editText = showEditCommand ? typeText(editCommand) : "";
  const noteLead = showBirthDateNote ? typeText(birthDateNoteLead) : "";
  const noteTail = showBirthDateNote ? typeText(birthDateNoteTail) : "";
  const fields = step.fields.map(field => ({
    ...field,
    typedLabel: typeText(field.label),
    typedValue: typeText(` ${field.type === "birthDate" ? birthDatePlaceholder : `[${field.placeholder}]`}`),
  }));
  const finished = visibleCharacters >= totalCharacters;

  const headingVisible = Boolean(heading);
  useEffect(() => {
    if (stepIndex === 0 || !headingVisible) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const activeStep = activeStepRef.current;
    const region = activeStep?.closest(`.${styles.results}`);
    if (region) {
      const scroller = getResultsScroller(region);
      const top = scroller === region ? region.getBoundingClientRect().top : 0;
      scroller.scrollTo({
        top: scroller.scrollTop + activeStep.getBoundingClientRect().top - top - (Number.parseFloat(getComputedStyle(region).scrollPaddingBlockStart) || 0),
        behavior: reducedMotion ? "instant" : "smooth",
      });
    }
  }, [stepIndex, headingVisible]);

  function clearFormFeedback() {
    if (ageCheck.current) {
      ageCheck.current.abort();
      ageCheck.current = null;
      setContinuing(false);
    }
    if (continueTimer.current !== null) {
      clearTimeout(continueTimer.current);
      continueTimer.current = null;
      setContinuing(false);
    }
  }

  function updateFieldError(name, error) {
    setFieldErrors(current => ({
      ...current,
      ...(name === "password" && !error ? { confirm_password: "" } : {}),
      [name]: error,
    }));
  }

  async function continueOnboarding(event) {
    event.preventDefault();
    if (!active || !finished || complete || hasHistoryEdit || shakingFeedback.current || continueTimer.current !== null || ageCheck.current) return;

    const form = event.currentTarget;
    const shake = shakeValidationFeedback(form);
    if (shake) {
      shakingFeedback.current = true;
      await shake;
      shakingFeedback.current = false;
      if (!form.isConnected || form.inert) return;
    }

    const errors = Object.fromEntries(fields.map(field => [
      field.name,
      field.type === "birthDate"
        ? ""
        : getFieldIssue(form.elements.namedItem(field.name), field.label, copy)?.message ?? "",
    ]));
    setContinuing(true);

    function finishStep() {
      setContinuing(false);
      setFieldErrors(errors);
      if (!Object.values(errors).some(Boolean)) {
        if (stepIndex < steps.length - 1) {
          const entries = fields.map(field => ({
            name: field.name,
            label: field.label,
            values: field.type === "birthDate"
              ? birthDateParts.map(part => form.elements.namedItem(part.name).value)
              : [form.elements.namedItem(field.name).value],
          }));
          setHistory(previous => [...previous, { heading: step.heading, instructions: step.instructions, showBirthDateNote, entries }]);
        } else {
          form.reset();
          setComplete(true);
          onComplete();
        }
      }
    }

    const birthDateField = fields.find(field => field.type === "birthDate");
    if (birthDateField) {
      const check = new AbortController();
      ageCheck.current = check;
      const birthDate = Object.fromEntries(birthDateParts.map(({ name }) => [name, form.elements.namedItem(name).value]));
      errors[birthDateField.name] = await getBirthDateIssue(birthDate, copy, check.signal);
      if (ageCheck.current !== check) return;
      ageCheck.current = null;
      finishStep();
      return;
    }

    if (shake) {
      finishStep();
      return;
    }

    // Keep the loading indicator visible briefly for local validation.
    continueTimer.current = setTimeout(() => {
      continueTimer.current = null;
      finishStep();
    }, 400);
  }

  return (
    <>
    {history.map((entry, index) => (
      <section key={entry.heading} className={styles.commandScreen} aria-label={entry.heading}>
        <div className={styles.commandIntro}>
          {index === 0 && <p className={styles.commandLabel}>{commandName}</p>}
          <h2>{entry.heading}</h2>
          <p>
            <CommandBodyText text={entry.instructions} />
            {index === 0 && <> <HighlightChip text={editCommand} /></>}
          </p>
        </div>
        {entry.showBirthDateNote && (
          <p><TextHighlight text={birthDateNoteLead} /><CommandBodyText text={birthDateNoteTail} /></p>
        )}
        <div className={styles.profileFields}>
          {entry.entries.map(field => {
            const definitionField = steps[index].fields.find(candidate => candidate.name === field.name);
            if (!definitionField) return null;
            const key = `${index}-${field.name}`;
            return <HistoricalField key={key} field={definitionField} values={field.values}
              birthDateParts={birthDateParts} birthDatePlaceholder={birthDatePlaceholder} active={active && !continuing}
              onEditingChange={editing => setHistoryEditing(previous => ({ ...previous, [key]: editing }))}
              onCommit={values => setHistory(previous => previous.map((item, itemIndex) => itemIndex !== index ? item : ({
                ...item, entries: item.entries.map(old => old.name === field.name ? { ...old, values } : old),
              })))} />;
          })}
        </div>
      </section>
    ))}
    <section ref={activeStepRef} className={styles.commandScreen} aria-label={step.heading}>
      <div className={styles.commandIntro}>
        {stepIndex === 0 && <p className={styles.commandLabel}>{commandName}</p>}
        {heading && <h1 aria-label={step.heading}>{heading}</h1>}
        {instructions && (
          <p>
            <CommandBodyText text={instructions} />{" "}
            {editText && (
              <HighlightChip text={editText} />
            )}
          </p>
        )}
      </div>
      {noteLead && <p><TextHighlight text={noteLead} /><CommandBodyText text={noteTail} /></p>}
      <form ref={formRef} inert={!active} className={styles.onboardingForm} autoComplete="on" noValidate onSubmit={continueOnboarding}>
        {!complete && fields.some(field => field.typedLabel) && (
          <div className={styles.profileFields}>
            {fields.filter(field => field.typedLabel).map(field => {
              const Field = field.type === "birthDate" ? BirthDateField : ProfileField;
              return <Field key={`${stepIndex}-${field.name}`} field={field} birthDateParts={birthDateParts} error={fieldErrors[field.name]} onError={updateFieldError} onEdit={clearFormFeedback} />;
            })}
          </div>
        )}
        {!complete && <ContinueInstruction parts={actionParts} typedParts={actionParts.map(typeText)} busy={continuing} finished={finished && !hasHistoryEdit} />}
        {complete && <p><strong>{definition.completedPasswordLabel}</strong> <span className={styles.inlineFieldValue}>{definition.completedPasswordMask}</span></p>}
      </form>
      {finished && <CommandActions suggestions={definition.suggestions} onChoose={onSuggest} currentCommand={active} />}
    </section>
    </>
  );
}

function TextHighlight({ text }) {
  return <span className={styles.textHighlight}><CommandBodyText text={text} /></span>;
}

// Highlight command references in registry-supplied prose, including partial typed text.
function CommandBodyText({ text }) {
  const value = String(text ?? "");
  // Registry copy may contain legacy double-brace emphasis markers.
  if (value.includes("{{") || value.includes("}}")) {
    return <>{value.split(/(\{\{[\s\S]*?(?:\}\}|$))/g).map((part, index) => {
      if (part.startsWith("{{")) {
        const content = part.slice(2).replace(/\}+$/, "").trim();
        return content && <TextHighlight key={index} text={content} />;
      }
      return <CommandBodyText key={index} text={part.replaceAll("}}", "")} />;
    })}</>;
  }
  const pattern = /(^|[\s([{"'“‘])(\/[A-Za-z][A-Za-z0-9_-]*)(?![A-Za-z0-9_/-])/g;
  const nodes = [];
  let cursor = 0;
  for (const match of value.matchAll(pattern)) {
    const start = match.index + match[1].length;
    const end = start + match[2].length;
    nodes.push(value.slice(cursor, start));
    nodes.push(<HighlightChip key={start} text={match[2]} />);
    cursor = end;
  }
  nodes.push(value.slice(cursor));
  return <>{nodes}</>;
}

function HighlightChip({ text }) {
  return text ? <span className={styles.commandChip}>{text}</span> : null;
}

export default function HomePage({ startInSignIn = false, startInSignUp = false }) {
  const [copy, setCopy] = useState({});
  async function refreshCliCopy() {
    const res = await fetch("/api/cli-command?copy=1", { cache: "no-store" });
    if (!res.ok) throw new Error("CLI copy unavailable");
    const value = await res.json();
    setCopy(value);
    return value;
  }
  useEffect(() => { void refreshCliCopy().catch(() => {}); }, []);

  const { signedIn, authError, verificationLinkUnavailable, verificationNotice, recoverySession, resetLinkUnavailable, verifiedWelcome, profileCode, profileCodeLoading, profileCodeError, completeSignup, dismissWelcome, retryProfileCode } = useAccount();
  const [previewTools, setPreviewTools] = useState(false);
  const [lightingOpen, setLightingOpen] = useState(false);
  const [lightingOverride, setLightingOverride] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewScreen, setPreviewScreen] = useState("signup-email");
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setPreviewTools(query.get("editor") === "1" || query.get("onboardingPreview") === "1");
  }, []);
  const [signingOut, setSigningOut] = useState(false);
  const [accountOpen, setAccountOpen] = useState(startInSignIn || startInSignUp);
  const [availableCodes, setAvailableCodes] = useState(null);
  useEffect(() => {
    if (signedIn) return;
    let active = true;
    async function refreshCount() {
      try {
        const response = await fetch("/api/collection-count", { cache: "no-store", signal: AbortSignal.timeout(7000) });
        if (!response.ok) return;
        const { count } = await response.json();
        if (active && Number.isSafeInteger(count) && count >= 0) setAvailableCodes(count);
      } catch {
        // Never display a made-up count when the registry is unavailable.
      }
    }
    refreshCount();
    window.addEventListener("focus", refreshCount);
    const timer = window.setInterval(refreshCount, 60000);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshCount);
      window.clearInterval(timer);
    };
  }, [signedIn]);
  const popupTheme = usePopupTheme();
  const lighting = previewTools && lightingOverride !== null ? lightingOverride : popupTheme.lighting;
  const [accountMode, setAccountMode] = useState(startInSignIn ? "login" : "signup");
  useEffect(() => {
    function syncAccountRoute() {
      const path = window.location.pathname;
      if (path === "/sign-in" || path === "/login" || path === "/signup") {
        setAccountMode(path === "/signup" ? "signup" : "login");
        setAccountOpen(true);
      } else {
        setAccountOpen(false);
      }
    }
    window.addEventListener("popstate", syncAccountRoute);
    return () => window.removeEventListener("popstate", syncAccountRoute);
  }, []);

  useEffect(() => {
    if (signedIn && (window.location.pathname === "/sign-in" || window.location.pathname === "/login" || window.location.pathname === "/signup")) {
      window.history.replaceState(null, "", "/");
      setAccountOpen(false);
    }
  }, [signedIn]);
  const [dismissedAuthError, setDismissedAuthError] = useState(false);
  const [menuView, setMenuView] = useState(null);
  const menuOpen = menuView !== null;
  const [appsExpanded, setAppsExpanded] = useState(false);
  const [appQuery, setAppQuery] = useState("");
  const [appSearchOpen, setAppSearchOpen] = useState(false);
  const appSearchRef = useRef(null);
  const appSearchButtonRef = useRef(null);
  const appsBoxRef = useRef(null);
  const appsButtonRef = useRef(null);
  const appsCatalogRef = useRef(null);
  const previousResultsScroll = useRef(null);
  const restoredResultsScroll = useRef(false);
  const [vaynOpen, setVaynOpen] = useState(false);
  const [vaynInitialized, setVaynInitialized] = useState(false);
  const [vaynClosing, setVaynClosing] = useState(false);
  const [welcomeErased, setWelcomeErased] = useState(false);
  const aiButtonRef = useRef(null);
  const [command, setCommand] = useState("");
  const commandEntryRef = useRef(null);
  const [commandFocused, setCommandFocused] = useState(false);
  const [slashEntered, setSlashEntered] = useState(false);
  const [commandTyping, setCommandTyping] = useState(false);
  const [results, setResults] = useState([]);
  const [activeResultId, setActiveResultId] = useState(null);
  const nextResultId = useRef(0);
  const activeResult = results.find(result => result.id === activeResultId);
  const definition = activeResult?.definition;
  const [pendingCommand, setPendingCommand] = useState("");
  const confirmationRef = useRef(null);
  const resultsRef = useRef(null);
  const commandPanelRef = useRef(null);
  const [running, setRunning] = useState(false);
  const commandRequest = useRef(null);
  const typingTimer = useRef(null);
  const onboardingFormRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuTriggerRef = useRef(null);
  const dockRef = useRef(null);
  const refreshIndicatorRef = useRef(null);

  // Embedded browsers may not provide their own pull-to-refresh.
  useEffect(() => {
    if (!window.matchMedia("(any-pointer: coarse)").matches && !navigator.maxTouchPoints) return;
    const indicator = refreshIndicatorRef.current;
    if (!indicator) return;
    const label = indicator.querySelector("span");
    const threshold = 88;
    let gesture = null;
    let refreshTimer = null;

    function showPullState(state, distance = 0) {
      if (indicator.dataset.state !== state) {
        indicator.dataset.state = state;
        label.textContent = state === "ready" ? "Release to refresh" :
          state === "refreshing" ? "Refreshing…" : state === "pulling" ? "Pull to refresh" : "";
      }
      indicator.style.setProperty("--refresh-pull", Math.min(56, distance * .38) + "px");
    }

    function blocked() {
      return document.documentElement.dataset.mobileKeyboard === "true" ||
        Boolean(document.querySelector('dialog[open], [aria-modal="true"]')) ||
        Math.abs((window.visualViewport?.scale ?? 1) - 1) > .01;
    }

    function atTop(target) {
      if ((document.scrollingElement?.scrollTop ?? window.scrollY) > 2) return false;
      // A refresh must start at the top of every scrolling ancestor, including results.
      for (let element = target; element && element !== document.documentElement; element = element.parentElement) {
        const overflow = getComputedStyle(element).overflowY;
        if ((overflow === "auto" || overflow === "scroll") && element.scrollTop > 2) return false;
      }
      return true;
    }

    function start(event) {
      if (gesture) cancel();
      if (refreshTimer !== null || event.touches.length !== 1 || blocked()) return;
      const target = event.target;
      if (!(target instanceof Element) || commandPanelRef.current?.contains(target) ||
          target.closest('button, a, input, textarea, select, [contenteditable="true"], #vayn-avatar') ||
          !atTop(target)) return;
      const touch = event.touches[0];
      gesture = { id: touch.identifier, x: touch.clientX, y: touch.clientY, distance: 0, pulling: false };
    }

    function cancel() {
      gesture = null;
      if (refreshTimer === null) showPullState("idle");
    }

    function move(event) {
      if (!gesture) return;
      if (event.touches.length !== 1 || blocked()) { cancel(); return; }
      const touch = event.touches[0];
      if (touch.identifier !== gesture.id) { cancel(); return; }
      const dy = touch.clientY - gesture.y;
      const dx = Math.abs(touch.clientX - gesture.x);
      if (!gesture.pulling) {
        if (dy < -8 || (dx > 10 && dx >= dy)) { cancel(); return; }
        if (dy < 8 || dy < dx * 1.4) return;
        if (!atTop(event.target)) { cancel(); return; }
        gesture.pulling = true;
      }
      if (event.cancelable) event.preventDefault();
      gesture.distance = Math.max(0, dy);
      showPullState(gesture.distance >= threshold ? "ready" : "pulling", gesture.distance);
    }

    function end(event) {
      if (!gesture) return;
      const touch = Array.from(event.changedTouches).find(item => item.identifier === gesture.id);
      const refresh = gesture.pulling && touch &&
        gesture.distance >= threshold && touch.clientY - gesture.y >= threshold &&
        event.touches.length === 0 && !blocked();
      gesture = null;
      if (!refresh) { showPullState("idle"); return; }
      showPullState("refreshing", threshold);
      refreshTimer = window.setTimeout(() => window.location.reload(), 120);
    }

    window.addEventListener("touchstart", start, { passive: true, capture: true });
    window.addEventListener("touchmove", move, { passive: false, capture: true });
    window.addEventListener("touchend", end, { passive: true, capture: true });
    window.addEventListener("touchcancel", cancel, { passive: true, capture: true });
    return () => {
      window.removeEventListener("touchstart", start, true);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("touchend", end, true);
      window.removeEventListener("touchcancel", cancel, true);
      if (refreshTimer !== null) clearTimeout(refreshTimer);
    };
  }, []);

  function openAccountMode(mode) {
    const path = mode === "login" ? "/sign-in" : "/signup";
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
    setAccountMode(mode);
    setAccountOpen(true);
  }

  function closeAccount() {
    dismissWelcome();
    if (recoverySession) {
      window.location.replace("/sign-in");
      return;
    }
    if (window.location.pathname === "/sign-in" || window.location.pathname === "/login" || window.location.pathname === "/signup") {
      window.history.replaceState(null, "", "/");
    }
    setAccountMode("signup");
    setAccountOpen(false);
    if (authError || verificationLinkUnavailable || resetLinkUnavailable) setDismissedAuthError(true);
  }

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const root = document.documentElement;
    const rootStyle = root.style;
    const dock = dockRef.current;
    const touchInput = window.matchMedia("(any-pointer: coarse)");
    let frame = 0;
    let restoreTimer;
    let previousField;
    let previousHeight;
    let keyboardScrollStart = null;

    function updateResultsEditing(height, keyboardInset) {
      const active = document.activeElement;
      const field = touchInput.matches && onboardingFormRef.current?.contains(active) &&
        active.matches("input, textarea") ? active : null;

      if (field && keyboardInset >= 80) {
        clearTimeout(restoreTimer);
        dock.dataset.resultsEditing = "true";
        if (field !== previousField || previousHeight === undefined || Math.abs(height - previousHeight) > 24) {
          revealValidationTarget(field);
          previousHeight = height;
        }
      } else if (dock.dataset.resultsEditing && keyboardInset < 80) {
        clearTimeout(restoreTimer);
        restoreTimer = setTimeout(() => {
          delete dock.dataset.resultsEditing;
        }, 300);
      }

      if (!field || keyboardInset < 80) previousHeight = undefined;
      previousField = field;
    }
    function updateViewportInsets() {
      frame = 0;
      const unzoomed = Math.abs(viewport.scale - 1) < 0.01;
      const keyboardInset = unzoomed ? Math.max(0, window.innerHeight - viewport.height) : 0;
      const active = document.activeElement;
      const editingText = touchInput.matches && active?.matches(
        'textarea, input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="hidden"], [type="image"], [type="file"]), [contenteditable="true"]'
      );
      // iOS can report changing visualViewport offsets as browser chrome moves
      // or the document rubber-bands. Fixed chrome must not follow those offsets.
      // Only compensate when a text field actually opens the software keyboard.
      const keyboardOpen = editingText && keyboardInset >= 80;
      // Latch the keyboard session until the native closing animation ends.
      const keyboardVisible = keyboardOpen || (root.dataset.mobileKeyboard === "true" && keyboardInset >= 80);
      if (keyboardVisible) {
        root.dataset.mobileKeyboard = "true";
        // Anchor the entire dock to the actual visible document rectangle.
        // iOS may pan the layout viewport while the software keyboard is up.
        const pageTop = Number.isFinite(viewport.pageTop)
          ? viewport.pageTop : window.scrollY + viewport.offsetTop;
        rootStyle.setProperty("--keyboard-viewport-page-top", `${Math.max(0, pageTop)}px`);
        rootStyle.setProperty("--keyboard-viewport-height", `${viewport.height}px`);
      } else {
        rootStyle.removeProperty("--keyboard-viewport-page-top");
        rootStyle.removeProperty("--keyboard-viewport-height");
        delete root.dataset.mobileKeyboard;
        delete root.dataset.keyboardNavRevealed;
        keyboardScrollStart = null;
      }
      const top = keyboardVisible ? Math.min(keyboardInset, Math.max(0, viewport.offsetTop)) : 0;
      const bottom = keyboardVisible ? Math.max(0, keyboardInset - top) : 0;
      rootStyle.setProperty("--visual-viewport-top", `${top}px`);
      rootStyle.setProperty("--visual-viewport-bottom", `${bottom}px`);
      updateResultsEditing(viewport.height, keyboardInset);
    }

    function scheduleViewportUpdate() {
      if (!frame) frame = requestAnimationFrame(updateViewportInsets);
    }

    // Reveal only when deliberately scrolling toward the top (finger moves down).
    // Do not use viewport scroll alone: iOS scrolls automatically on field focus.
    function startKeyboardScroll(event) {
      keyboardScrollStart = event.touches.length === 1 &&
        root.dataset.mobileKeyboard === "true" && !commandPanelRef.current?.contains(event.target)
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }

    function revealKeyboardNav(event) {
      if (!keyboardScrollStart || event.touches.length !== 1 || root.dataset.mobileKeyboard !== "true") return;
      const touch = event.touches[0];
      const dy = touch.clientY - keyboardScrollStart.y;
      const dx = Math.abs(touch.clientX - keyboardScrollStart.x);
      if (dy >= 12 && dy > dx) {
        root.dataset.keyboardNavRevealed = "true";
        keyboardScrollStart = null;
        scheduleViewportUpdate();
      }
    }

    function endKeyboardScroll() {
      keyboardScrollStart = null;
    }

    updateViewportInsets();
    window.addEventListener("touchstart", startKeyboardScroll, { passive: true, capture: true });
    window.addEventListener("touchmove", revealKeyboardNav, { passive: true, capture: true });
    window.addEventListener("touchend", endKeyboardScroll, { passive: true, capture: true });
    window.addEventListener("touchcancel", endKeyboardScroll, { passive: true, capture: true });
    viewport.addEventListener("resize", scheduleViewportUpdate);
    viewport.addEventListener("scroll", scheduleViewportUpdate);
    window.addEventListener("resize", scheduleViewportUpdate);
    window.addEventListener("pageshow", scheduleViewportUpdate);
    window.addEventListener("scroll", scheduleViewportUpdate, { passive: true });
    document.addEventListener("visibilitychange", scheduleViewportUpdate);
    document.addEventListener("focusin", scheduleViewportUpdate);
    document.addEventListener("focusout", scheduleViewportUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("touchstart", startKeyboardScroll, true);
      window.removeEventListener("touchmove", revealKeyboardNav, true);
      window.removeEventListener("touchend", endKeyboardScroll, true);
      window.removeEventListener("touchcancel", endKeyboardScroll, true);
      clearTimeout(restoreTimer);
      delete dock.dataset.resultsEditing;
      document.removeEventListener("focusin", scheduleViewportUpdate);
      document.removeEventListener("focusout", scheduleViewportUpdate);
      viewport.removeEventListener("resize", scheduleViewportUpdate);
      viewport.removeEventListener("scroll", scheduleViewportUpdate);
      window.removeEventListener("resize", scheduleViewportUpdate);
      window.removeEventListener("pageshow", scheduleViewportUpdate);
      window.removeEventListener("scroll", scheduleViewportUpdate);
      document.removeEventListener("visibilitychange", scheduleViewportUpdate);
      delete root.dataset.mobileKeyboard;
      delete root.dataset.keyboardNavRevealed;
      rootStyle.removeProperty("--visual-viewport-top");
      rootStyle.removeProperty("--visual-viewport-bottom");
      rootStyle.removeProperty("--keyboard-viewport-page-top");
      rootStyle.removeProperty("--keyboard-viewport-height");
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      setMenuView(null);
      (menuTriggerRef.current || menuButtonRef.current)?.focus({ preventScroll: true });
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  function openApps() {
    if (menuOpen) setMenuView(null);
    if (resultsRef.current) previousResultsScroll.current = getResultsScroller(resultsRef.current).scrollTop;
    else previousResultsScroll.current = null;
    setAppQuery("");
    setAppSearchOpen(false);
    setAppsExpanded(true);
  }

  const closeApps = useCallback((restoreFocus = true) => {
    if (!appsExpanded) return;
    setAppSearchOpen(false);
    setAppQuery("");
    setAppsExpanded(false);
    if (restoreFocus) requestAnimationFrame(() => appsButtonRef.current?.focus({ preventScroll: true }));
  }, [appsExpanded]);

  useLayoutEffect(() => {
    const region = resultsRef.current;
    if (appsExpanded && region) {
      getResultsScroller(region).scrollTo({ top: 0, behavior: "instant" });
    } else if (previousResultsScroll.current !== null) {
      if (region) {
        getResultsScroller(region).scrollTo({ top: previousResultsScroll.current, behavior: "instant" });
        restoredResultsScroll.current = true;
      }
      previousResultsScroll.current = null;
    }
  }, [appsExpanded]);

  useEffect(() => {
    if (!appsExpanded) return;
    function closeOnOutsideClick(event) {
      const path = event.composedPath();
      if (appsBoxRef.current && !path.includes(appsBoxRef.current) &&
          !path.includes(appsCatalogRef.current)) {
        closeApps(false);
      }
    }
    window.addEventListener("click", closeOnOutsideClick, true);
    return () => window.removeEventListener("click", closeOnOutsideClick, true);
  }, [appsExpanded, closeApps]);

  function openAppSearch() {
    flushSync(() => setAppSearchOpen(true));
    appSearchRef.current?.focus({ preventScroll: true });
  }

  function closeAppSearch() {
    setAppQuery("");
    setAppSearchOpen(false);
    requestAnimationFrame(() => appSearchButtonRef.current?.focus({ preventScroll: true }));
  }

  useEffect(() => () => clearTimeout(typingTimer.current), []);

  function stopTyping() {
    clearTimeout(typingTimer.current);
    setCommandTyping(false);
  }

  function updateCommand(event) {
    const input = event.currentTarget;
    if (!vaynOpen && !event.nativeEvent.isComposing && input.value.includes("/")) {
      const cursor = input.value.slice(0, input.selectionStart).replaceAll("/", "").length;
      input.value = input.value.replaceAll("/", "");
      input.setSelectionRange(cursor, cursor);
      setSlashEntered(true);
    }
    capitalizeFirstLetter(event);
    setCommand(event.currentTarget.value);
    setCommandTyping(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setCommandTyping(false), typingIdleDelay);
  }

  function clearCli() {
    commandRequest.current?.abort();
    commandRequest.current = null;
    setRunning(false);
    setCommand("");
    setCommandFocused(false);
    stopTyping();
    setResults([]);
    setActiveResultId(null);
    setPendingCommand("");
    setVaynOpen(false);
    setMenuView(null);
  }

  // Reserve enough scroll space for the last result to clear the glass overlay,
  // including multi-line commands and composer resizing on mobile.
  useLayoutEffect(() => {
    const dock = dockRef.current;
    const composer = commandPanelRef.current;
    if (!dock || !composer) return;
    const measureComposer = () => {
      dock.style.setProperty("--composer-overlap-height", `${composer.getBoundingClientRect().height}px`);
    };
    measureComposer();
    const observer = new ResizeObserver(measureComposer);
    observer.observe(composer);
    return () => {
      observer.disconnect();
      dock.style.removeProperty("--composer-overlap-height");
    };
  }, []);

  useLayoutEffect(() => {
    if (results.length === 0) {
      if (resultsRef.current) resultsRef.current.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  }, [results.length]);

  function appendResult(result) {
    const id = nextResultId.current++;
    setResults(previous => [...previous, { ...result, id }]);
    return id;
  }

  useLayoutEffect(() => {
    const resultsRegion = resultsRef.current;
    const panel = commandPanelRef.current;
    if (appsExpanded || (!results.length && !pendingCommand) || !resultsRegion || !panel) return;
    if (restoredResultsScroll.current) {
      restoredResultsScroll.current = false;
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let target = getResultsScroller(resultsRegion).scrollTop;

    function scrollTowardResult() {
      frame = 0;
      const scroller = getResultsScroller(resultsRegion);
      const current = scroller.scrollTop;
      const distance = target - current;
      if (distance <= 0) return;

      const next = distance <= 2 ? target : current + distance * 0.24;
      scroller.scrollTo({ top: next, behavior: "instant" });
      if (next < target && scroller.scrollTop > current) {
        frame = requestAnimationFrame(scrollTowardResult);
      }
    }

    const content = resultsRegion.firstElementChild;
    function revealLatestResult() {
      const dock = dockRef.current;
      if (!dock || dock.dataset.resultsEditing || !resultsRegion.getClientRects().length) return;
      const scroller = getResultsScroller(resultsRegion);
      target = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      if (reducedMotion.matches) {
        scroller.scrollTo({ top: target, behavior: "instant" });
      } else if (!frame && target - scroller.scrollTop > 1) {
        frame = requestAnimationFrame(scrollTowardResult);
      }
    }

    revealLatestResult();
    const observer = new ResizeObserver(revealLatestResult);
    observer.observe(resultsRegion);
    if (content) observer.observe(content);
    observer.observe(panel);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", revealLatestResult);
    const stopFollowing = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
      viewport?.removeEventListener("resize", revealLatestResult);
    };
    window.addEventListener("wheel", stopFollowing, { passive: true });
    window.addEventListener("touchmove", stopFollowing, { passive: true });
    resultsRegion.addEventListener("command-suggestions-rest", stopFollowing);
    return () => {
      stopFollowing();
      window.removeEventListener("wheel", stopFollowing);
      window.removeEventListener("touchmove", stopFollowing);
      resultsRegion.removeEventListener("command-suggestions-rest", stopFollowing);
    };
  }, [results.length, pendingCommand, appsExpanded]);

  function runCommand(event) {
    event.preventDefault();
    if (running || appsExpanded) return;
    if (!command.trim()) {
      const entry = commandEntryRef.current;
      if (entry && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        entry.getAnimations().forEach(animation => animation.cancel());
        entry.animate(
          [0, -5, 5, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })),
          { duration: 260, easing: "ease-out" },
        );
      }
      return;
    }
    if (!vaynOpen) {
      void submitCommand(command);
      return;
    }
    const intent = resolveVaynSubmission(command, {
      pendingConfirmation: Boolean(pendingCommand),
      canContinue: Boolean(definition && activeResult && !activeResult.finished &&
        ["onboarding", "addpayment"].includes(definition.type) && onboardingFormRef.current),
      unfinishedWorkflow: Boolean(activeResult?.requiresCompletion && !activeResult.finished),
    });
    if (intent.kind === "command") {
      void submitCommand(intent.command);
      return;
    }
    setCommand("");
    setSlashEntered(false);
    stopTyping();
    if (intent.kind === "apps") {
      openApps();
      return;
    }
    if (intent.reason === "confirmation") {
      // Preserve the existing confirmation guard and feedback. Never infer approval.
      void submitCommand("/vayn-unresolved");
      return;
    }
    appendResult({ notice: intent.reason === "no-active-form"
      ? "There isn’t an active form to continue."
      : intent.reason === "finish-flow"
      ? "Finish your current command before opening Apps."
      : "I can help with Codebanas accounts, profiles, payment methods, plans, commands and apps. Try rephrasing your request." });
  }

  async function submitCommand(value) {
    const normalized = value.trim().replace(/^\//, "").toLowerCase();
    if (!normalized || commandRequest.current) return;
    stopTyping();
    let currentCopy = copy;
    if (!copy.errorPrefix) { try { currentCopy = await refreshCliCopy(); } catch { appendResult({ error: "Command registry unavailable. Try again." }); return; } }
    let requestedCommand = `/${normalized}`;
    if (requestedCommand === "/yes") requestedCommand = "/y";
    if (requestedCommand === "/no") requestedCommand = "/n";
    if ((definition?.type === "onboarding" || definition?.type === "addpayment") && [definition.continueCommand ?? "/continue", definition.continueShortcut ?? "/c"].includes(requestedCommand)) {
      const form = onboardingFormRef.current;
      const button = form?.querySelector('button[type="submit"]:enabled');
      if (button) {
        form.requestSubmit(button);
        setCommand("");
      }
      return;
    }
    if (pendingCommand) {
      if (requestedCommand !== "/y" && requestedCommand !== "/n") {
        const confirmation = confirmationRef.current;
        if (confirmation) {
          revealValidationTarget(confirmation);
          if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            confirmation.getAnimations().forEach(animation => animation.cancel());
            shakeSideToSide(confirmation);
          }
        }
        return;
      }
      setPendingCommand("");
      setCommand("");
      if (requestedCommand === "/n") return;
      requestedCommand = pendingCommand;
      setActiveResultId(null);
    }
    if (!pendingCommand && definition &&
        [definition.command, definition.shortcut, activeResult.requestedCommand].includes(requestedCommand)) {
      const existingNotice = results.find(result => result.duplicateOf === activeResult.id);
      if (existingNotice) {
        const notice = document.getElementById(`duplicate-command-notice-${existingNotice.id}`);
        if (notice) {
          revealValidationTarget(notice);
          if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            notice.getAnimations().forEach(animation => animation.cancel());
            shakeSideToSide(notice);
          }
        }
      } else {
        appendResult({
          duplicateOf: activeResult.id,
          notice: activeResult.requiresCompletion && !activeResult.finished
            ? currentCopy.duplicateActive
            : currentCopy.duplicateOpen,
        });
      }
      setCommand("");
      return;
    }
    if (!pendingCommand && activeResult?.requiresCompletion && !activeResult.finished) {
      setPendingCommand(requestedCommand);
      setCommand("");
      return;
    }
    const request = new AbortController();
    commandRequest.current = request;
    setRunning(true);
    try {
      const params = new URLSearchParams({ command: requestedCommand });
      const response = await fetch(`/api/cli-command?${params}`, { cache: "no-store", headers: getCommandHeaders(), signal: request.signal });
      const result = await response.json();
      if (commandRequest.current !== request) return;
      if (!response.ok) {
        appendResult({ error: result.error });
      } else if (result.type === "onboarding" || result.type === "help" || result.type === "addpayment" || result.type === "info") {
        const requiresCompletion = result.type === "onboarding" || result.requiresCompletion === true;
        setActiveResultId(appendResult({ definition: result, requiresCompletion, requestedCommand }));
        setCommand("");
      } else {
        appendResult({ error: result.message ?? currentCopy.notAvailable });
      }
    } catch {
      if (commandRequest.current === request) appendResult({ error: currentCopy.loadFailed });
    } finally {
      if (commandRequest.current === request) {
        commandRequest.current = null;
        setRunning(false);
      }
    }
  }

  const commandActive = commandFocused || command.length > 0;
  const hasCommandOutput = results.length > 0;
  const showResults = hasCommandOutput || running || appsExpanded;
  const showVayn = (vaynOpen || vaynClosing) && !menuOpen && !showResults;

  useEffect(() => {
    if (showVayn) setVaynInitialized(true);
  }, [showVayn]);

  useEffect(() => {
    if (!vaynClosing) return;
    if (menuOpen || showResults) {
      setVaynClosing(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVaynClosing(false);
      setWelcomeErased(false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [vaynClosing, menuOpen, showResults]);

  useEffect(() => {
    if (showResults) setWelcomeErased(false);
  }, [showResults]);

  function toggleMenu(event) {
    if (!menuOpen) menuTriggerRef.current = event.currentTarget;
    setVaynOpen(false);
    setMenuView(menuOpen ? null : "menu");
  }

  return (
    <CliCopyContext.Provider value={copy}>
      <Navigation
        menuOpen={menuOpen}
        menuButtonRef={menuButtonRef}
        onMenuToggle={toggleMenu}
      />
      {(showVayn || vaynInitialized) && (
        <VaynViewer
          active={showVayn}
          panelRef={commandPanelRef}
          lighting={lighting}
          canRise={welcomeErased}
          closing={vaynClosing}
          onClose={() => {
            setVaynOpen(false);
            aiButtonRef.current?.focus({ preventScroll: true });
          }}
        />
      )}
      <div ref={refreshIndicatorRef} className={styles.refreshIndicator} data-state="idle" role="status" aria-live="polite">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.5 10a6.5 6.5 0 1 1-1.8-4.5L17 8M17 3.5V8h-4.5"/>
        </svg>
        <span />
      </div>
      <main ref={dockRef} className={styles.dock} data-welcome={!showResults && !menuOpen} data-vayn={showVayn}
        data-menu-open={menuOpen} data-results={showResults && !menuOpen}
        data-command-screen={results.some(result => Boolean(result.definition)) || Boolean(pendingCommand)}>
        <section id="cli-menu" className={styles.menu} aria-labelledby="cli-menu-heading" hidden={!menuOpen}>
            <h2 id="cli-menu-heading">Menu</h2>
            <ul>
              {menuItems.map(label => (
                <li key={label} className={label === "Legal" ? styles.legal : undefined}>
                  <span>{label}</span>
                  {label === "Legal" && (
                    <span className={styles.legalArrow}>
                      <img src="/cli/menu/legal-arrow.svg" width="47.832" height="47.845" alt="" />
                    </span>
                  )}
                </li>
              ))}
              {signedIn && <li>
                <button type="button" className={styles.logOutButton} disabled={signingOut} onClick={() => {
                  setSigningOut(true);
                  void signOutAccount();
                }}>{signingOut ? "Signing out…" : "Sign out"}</button>
              </li>}
            </ul>
        </section>
        {showResults ? (
          <div ref={resultsRef} onSubmitCapture={event => {
            if (pendingCommand && event.target === onboardingFormRef.current) {
              setPendingCommand("");
            }
          }} className={styles.results} role="region" aria-label="Command results">
            <div className={styles.resultContent} hidden={appsExpanded}>
            {results.map(result => {
              if (result.error) return <CliError key={result.id} text={result.error} />;
              if (result.notice) {
                return (
                  <TypedMessage key={result.id} id={`duplicate-command-notice-${result.id}`} className={styles.commandNotice} text={result.notice} />
                );
              }
              if (result.definition.command === "/plans") return <PlansScreen key={result.id} definition={result.definition} onSuggest={submitCommand} currentCommand={result.id === activeResultId} />;
              if (result.definition.type === "help" || result.definition.type === "addpayment" || result.definition.type === "info") {
                return <GuideScreen key={result.id} definition={result.definition} onSuggest={submitCommand} active={result.id === activeResultId} formRef={result.id === activeResultId ? onboardingFormRef : undefined} />;
              }
              const active = result.id === activeResultId;
              return (
                <OnboardingScreen
                  key={result.id}
                  definition={result.definition}
                  onSuggest={submitCommand}
                  active={active}
                  formRef={active ? onboardingFormRef : undefined}
                  onComplete={() => setResults(previous => previous.map(entry =>
                    entry.id === result.id ? { ...entry, finished: true } : entry
                  ))}
                />
              );
            })}
            {pendingCommand && (
              <section ref={confirmationRef} className={styles.commandScreen} aria-label={copy.confirmationLabel}>
                <div className={styles.commandIntro}>
                  <p className={styles.commandLabel}>{`| ${copy.confirmationLabel?.replace(/\b\w/g, letter => letter.toUpperCase()) ?? ""}`}</p>
                  <h2>{copy.confirmationHeading}</h2>
                  <ConfirmationChoices onChoose={submitCommand} />
                </div>
              </section>
            )}
            </div>
            {appsExpanded && <AppsBrowser query={appQuery} catalogRef={appsCatalogRef} />}
          </div>
        ) : <Welcome commandActive={commandActive} isTyping={commandFocused && commandTyping} vaynOpen={showVayn} vaynClosing={vaynClosing} welcomeErased={welcomeErased} onWelcomeErased={setWelcomeErased} />}
          <section ref={commandPanelRef} className={styles.composer} aria-label="Codebanas CLI">
            <div className={styles.panelAnchor}>
              <form ref={appsBoxRef} className={styles.panel} onSubmit={runCommand}>
                <div className={styles.composerBody}>
                  <div className={styles.composerTopRow}>
                    <div ref={commandEntryRef} className={styles.commandEntry}>
                      <span className={styles.commandPrefix} data-active={commandFocused && (slashEntered || command.length > 0)} aria-hidden="true">{vaynOpen ? "" : "/"}</span>
                      <div className={styles.commandField} data-command={command}>
                        <textarea
                          className={styles.input}
                          aria-label={vaynOpen ? "Ask Vayn about Codebanas" : "Type command"}
                          placeholder={vaynOpen ? "Ask Vayn" : "Type command"}
                          rows={1}
                          value={command}
                          onChange={updateCommand}
                          onCompositionEnd={updateCommand}
                          onKeyDown={event => {
                            if (!vaynOpen && event.key === "/" && !event.nativeEvent.isComposing &&
                                !event.ctrlKey && !event.metaKey && !event.altKey) {
                              event.preventDefault();
                              setSlashEntered(true);
                              return;
                            }
                            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                              event.preventDefault();
                              event.currentTarget.form.requestSubmit();
                            }
                          }}
                          onFocus={() => { if (appsExpanded) closeApps(false); setCommandFocused(true); }}
                          onBlur={() => {
                            setCommandFocused(false);
                            setSlashEntered(false);
                            stopTyping();
                          }}
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </div>
                    </div>
                  </div>
                  <div className={styles.composerToolbar} data-app-search={appsExpanded && appSearchOpen}>
                    <div className={styles.composerAccountActions}>
                      <button
                        ref={aiButtonRef}
                        className={styles.aiButton}
                        data-composer-toggle
                        type="button"
                        aria-controls={showVayn ? "vayn-avatar" : undefined}
                        aria-expanded={vaynOpen}
                        aria-label={vaynOpen ? "CLI mode" : "AI mode"}
                        onClick={() => {
                          setMenuView(null);
                          if (appsExpanded) closeApps(false);
                          if (vaynClosing) return;
                          if (showVayn && welcomeErased && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                            setVaynClosing(true);
                            setVaynOpen(false);
                            return;
                          }
                          setWelcomeErased(false);
                          setVaynOpen(open => !open);
                        }}
                      >
                        <span className={styles.aiModeIcon} aria-hidden="true">
                          {vaynOpen ? "/" : <svg width="12" height="12" viewBox="51 140 134 134" fill="currentColor">
                            <path d="M144,207L184.27,187.79L167.77,159.21L131,184.48L134.5,140L101.5,140L105,184.48L68.23,159.21L51.73,187.79L92,207L51.73,226.21L68.23,254.79L105,229.52L101.5,274L134.5,274L131,229.52L167.77,254.79L184.27,226.21Z" />
                          </svg>}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={styles.accountButton}
                        data-signed-in={signedIn}
                        aria-label={signedIn && profileCode ? `Profile, code ${profileCode}` : undefined}
                        onClick={() => {
                          if (signedIn) {
                            setMenuView(null);
                            setVaynOpen(false);
                            submitCommand("/p-e");
                          } else {
                            openAccountMode("login");
                          }
                        }}
                      >{signedIn && profileCode ? <ProfileCodeBadge code={profileCode} compact /> : signedIn ? "Profile" : "Sign in"}</button>
                      {appsExpanded && appSearchOpen ? (
                        <div className={styles.appSearchSlot}>
                          <input ref={appSearchRef} className={styles.appQueryInput} type="search" aria-label="Search apps" placeholder="Search apps" value={appQuery}
                            onChange={event => setAppQuery(event.target.value)}
                            onKeyDown={event => { if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault(); }}
                            autoComplete="off" spellCheck={false} />
                          {appQuery.length > 0 && (
                            <button type="button" className={styles.clearAppSearch}
                              onMouseDown={event => event.preventDefault()}
                              onClick={() => { setAppQuery(""); appSearchRef.current?.focus({ preventScroll: true }); }}>Clear</button>
                          )}
                        </div>
                      ) : (
                      <button
                        ref={appsButtonRef}
                        className={styles.appsButton}
                        data-composer-toggle
                        type="button"
                        aria-label="Apps menu"
                        aria-expanded={appsExpanded}
                        aria-controls="cli-apps"
                        onClick={() => appsExpanded ? closeApps() : openApps()}
                      >
                        <span className={styles.appsIcon} aria-hidden="true" />
                        <span>Apps</span>
                      </button>
                      )}
                    </div>
                    <div className={styles.composerActions}>
                      {appsExpanded ? (
                        appSearchOpen ? (
                        <button className={styles.closeApps} type="button" onClick={closeAppSearch} aria-label="Close app search">
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                            <path d="m4 4 8 8m0-8-8 8" />
                          </svg>
                        </button>
                        ) : (
                          <button ref={appSearchButtonRef} className={styles.searchAppsToggle} type="button" onClick={openAppSearch} aria-label="Search apps">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
                              <circle cx="8.5" cy="8.5" r="5.5" />
                              <path d="m12.5 12.5 4.2 4.2" />
                            </svg>
                          </button>
                        )
                      ) : (
                      <button className={styles.submit} type="submit" aria-label={running ? "Loading command" : "Run command"} aria-busy={running} disabled={running}>
                        <svg className={styles.submitArrow} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3 8h10M8 3l5 5-5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <img className={styles.submitSpinner} src="/cli/loading.svg" width="12" height="12" alt="" />
                      </button>
                      )}
                    </div>
                  </div>
                </div>
              </form>
            </div>
            {!signedIn && !menuOpen && !showResults && <p className={styles.codeAvailability}>
              <span>Active codes</span>
              <strong>{availableCodes === null ? "—" : availableCodes.toLocaleString("en-US")}</strong>
            </p>}
          </section>
      </main>
      {verificationNotice && <p className={styles.verificationNotice} role="status">{verificationNotice}</p>}
      {previewTools && <AccountPreviewControls screen={previewScreen} onScreenChange={setPreviewScreen} popupTheme={popupTheme}
        onShow={() => setPreviewOpen(true)}
        onLighting={() => {
          setLightingOpen(true);
          if (!showResults && !vaynOpen && !vaynClosing) {
            setMenuView(null);
            setWelcomeErased(false);
            setVaynOpen(true);
          }
        }}
        lightingPanel={lightingOpen ? <LightingSettings lighting={lighting}
          onChange={(key, value) => setLightingOverride(current => ({ ...(current ?? popupTheme.lighting), [key]: value }))}
          onReset={() => setLightingOverride(lightingDefaults)}
          onClose={() => setLightingOpen(false)} /> : null} />}
      {previewOpen && popupTheme.loaded && <AccountSheet popupTheme={popupTheme} previewScreen={previewScreen}
        onPreviewScreenChange={setPreviewScreen} onClose={() => setPreviewOpen(false)} />}
      {popupTheme.loaded && !previewOpen && (verifiedWelcome || (!signedIn && (recoverySession || accountOpen || ((authError || verificationLinkUnavailable || resetLinkUnavailable) && !dismissedAuthError)))) && (
        <AccountSheet popupTheme={popupTheme} initialSignIn={accountMode === "login"} onModeChange={openAccountMode} recoverySession={recoverySession} resetLinkUnavailable={resetLinkUnavailable && !dismissedAuthError} unavailableLink={verificationLinkUnavailable && !dismissedAuthError} serverError={dismissedAuthError ? "" : authError}
          verifiedWelcome={verifiedWelcome} profileCode={profileCode} profileCodeError={profileCodeError} profileCodeLoading={profileCodeLoading} onRetryProfileCode={retryProfileCode} onSignupComplete={completeSignup} onClose={closeAccount} />
      )}
    </CliCopyContext.Provider>
  );
}

