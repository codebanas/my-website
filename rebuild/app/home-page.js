"use client";

import { Fragment, createContext, useContext, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import dynamic from "next/dynamic";
import { getBirthDateError } from "./birth-date-validation";
import { gsap } from "gsap";
import Navigation from "./navigation";
import AccountSheet, { AccountFacePicker, AccountPreviewControls, ProfileCodeBadge, signOutAccount, useAccount } from "./account-sheet";
import styles from "./command.module.css";
import InventoryPanel from "./inventory-panel";
import SegmentedFields from "./segmented-fields";
import { formatErrorMessage } from "./error-message";
import { lightingDefaults, LightingSettings } from "./vayn-lighting";
import { usePopupTheme } from "./popup-theme";
import { resolveVaynSubmission } from "./vayn-ai/intent-engine.mjs";
import { cloudIntentText, cloudIntentResult, mayUseCloud } from "./vayn-ai/cloud-intent.mjs";

const VaynViewer = dynamic(() => import("./vayn-viewer"), { ssr: false });

const menuItems = ["Pricing", "What’s Banas?", "Contact", "Legal"];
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

function WelcomeHeading({ commandActive, isTyping }) {
  const [introduced, setIntroduced] = useState(false);
  const textRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroduced(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  const headingMessage = commandActive ? readyMessage : introduced ? welcomeMessage : "Hello, I’m Banas";
  useLayoutEffect(() => {
    const text = textRef.current;
    const previous = text.textContent;
    if (previous === headingMessage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      text.textContent = headingMessage;
      return;
    }
    const scramble = Array.from({ length: 4 }, () =>
      previous.replace(/[a-z]/gi, () => gsap.utils.random(scrambleLetters)));
    const erase = Array.from({ length: previous.length }, (_, i) => previous.slice(0, -(i + 1)));
    const reveal = Array.from({ length: headingMessage.length }, (_, i) => headingMessage.slice(0, i + 1));
    const frames = [previous, ...scramble, ...erase, ...reveal];
    const position = { frame: 0 };
    const animation = gsap.to(position, {
      frame: frames.length - 1,
      duration: .28,
      ease: "none",
      onUpdate: () => { text.textContent = frames[Math.round(position.frame)]; },
      onComplete: () => { text.textContent = headingMessage; },
    });
    return () => animation.kill();
  }, [headingMessage]);

  return (
    <h1 id="welcome-heading" aria-label={isTyping ? typingMessage : headingMessage}>
      <span className={styles.headingPlaceholder} aria-hidden="true">{welcomeMessage}</span>
      <span className={styles.headingText} ref={textRef} aria-hidden="true" hidden={isTyping}>Hello, I’m Banas</span>
      {isTyping && <span className={styles.headingText} aria-hidden="true">
        Typing<span className={styles.typingDots}>...</span>
      </span>}
    </h1>
  );
}

function Welcome({ commandActive, isTyping }) {
  return (
    <section className={styles.welcome} aria-labelledby="welcome-heading">
      <WelcomeHeading commandActive={commandActive} isTyping={isTyping} />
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
    <section className={styles.commandScreen} aria-label={step.heading}>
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

export default function HomePage({ startInSignIn = false, startInSignUp = false, studio = false, studioActive = true, onStudioState }) {
  const DockTag = studio ? "div" : "main";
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
  const faceDialog=useRef(null);
  const [editingFace,setEditingFace]=useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [vaynInitialized, setVaynInitialized] = useState(false);
  const [command, setCommand] = useState("");
  const [inventoryOpen, setInventoryOpen] = useState(false);
  // Inventory is a local preview: deletion never touches account or server data.
  const [inventorySelection, setInventorySelection] = useState(null);
  const [inventoryRemoved, setInventoryRemoved] = useState([]);
  useEffect(() => {
    if (!inventoryOpen) setInventorySelection(null);
  }, [inventoryOpen]);
  function confirmInventoryDeletion() {
    if (!inventoryOpen || !inventorySelection?.length) return;
    setInventoryRemoved(previous => [...new Set([...previous, ...inventorySelection])]);
    setInventorySelection(null);
  }
  const inventoryButtonRef = useRef(null);
  const restoreInventoryFocus = useRef(false);
  useEffect(() => {
    if (!inventoryOpen && restoreInventoryFocus.current) {
      restoreInventoryFocus.current = false;
      inventoryButtonRef.current?.focus({ preventScroll: true });
    }
  }, [inventoryOpen]);
  const commandEntryRef = useRef(null);
  const [commandFocused, setCommandFocused] = useState(false);
  const [commandTyping, setCommandTyping] = useState(false);
  const [results, setResults] = useState([]);
  const latestMessageId = results.reduce((id, result) => typeof result.userMessage === "string" ? result.id : id, null);
  const latestMessageRef = useRef(null);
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
    if (studio || (!window.matchMedia("(any-pointer: coarse)").matches && !navigator.maxTouchPoints)) return;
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

  // Spoken/typed Inventory intents still respect command-flow guards. The
  // toolbar disclosure below is independent of those flows.
  function openInventoryFromIntent() {
    if (running || commandRequest.current || pendingCommand) return;
    setMenuView(null);
    if (activeResult?.requiresCompletion && !activeResult.finished) {
      appendResult({ notice: "Finish your current command before opening Inventory." });
      return;
    }
    stopTyping();
    setCommandFocused(false);
    setInventoryOpen(true);
  }

  function closeInventory() {
    restoreInventoryFocus.current = true;
    setInventoryOpen(false);
  }


  useEffect(() => () => clearTimeout(typingTimer.current), []);

  function stopTyping() {
    clearTimeout(typingTimer.current);
    setCommandTyping(false);
  }

  function updateCommand(event) {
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
    setHasSubmitted(false);
    setInventoryOpen(false);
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

  // Anchor a newly submitted message once. A temporary tail reserve lets even
  // a short or not-yet-typed response start below the nav. As the response
  // grows, it consumes that reserve; long responses keep the normal rest gap.
  // Layout observers adjust space only, never the user's scroll position.
  useLayoutEffect(() => {
    const region = resultsRef.current;
    const panel = commandPanelRef.current;
    const message = latestMessageRef.current;
    const content = region?.firstElementChild;
    if (!region || !panel || !message || !content || latestMessageId === null) return;
    const dock = dockRef.current;

    function messageTop() {
      const scroller = getResultsScroller(region);
      const frameTop = scroller === region ? region.getBoundingClientRect().top : 0;
      return frameTop + (Number.parseFloat(getComputedStyle(region).paddingTop) || 0);
    }

    function reserveTail() {
      if (!region.getClientRects().length || !panel.getClientRects().length || dock?.dataset.resultsEditing) return;
      const gap = Number.parseFloat(getComputedStyle(region).getPropertyValue("--results-rest-gap")) || 32;
      const usable = panel.getBoundingClientRect().top - gap - messageTop();
      const tail = content.getBoundingClientRect().bottom - message.getBoundingClientRect().top;
      const extra = `${Math.max(0, Math.ceil(usable - tail))}px`;
      if (region.style.getPropertyValue("--results-anchor-space") !== extra) {
        region.style.setProperty("--results-anchor-space", extra);
      }
    }

    // Update the existing composer reservation before the single scroll.
    if (dock && panel.getClientRects().length) {
      dock.style.setProperty("--composer-overlap-height", `${panel.getBoundingClientRect().height}px`);
    }
    reserveTail();
    const scroller = getResultsScroller(region);
    scroller.scrollTo({
      top: Math.max(0, scroller.scrollTop + message.getBoundingClientRect().top - messageTop()),
      behavior: "instant",
    });

    const observer = new ResizeObserver(reserveTail);
    observer.observe(content);
    observer.observe(panel);
    observer.observe(region);
    window.visualViewport?.addEventListener("resize", reserveTail);
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", reserveTail);
      region.style.removeProperty("--results-anchor-space");
    };
  }, [latestMessageId]);

  async function runCommand(event) {
    event.preventDefault();
    if (running || inventoryOpen || commandRequest.current) return;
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
    setInventoryOpen(false);
    setMenuView(null);
    setHasSubmitted(true);
    stopTyping();
    // Echo only composer submissions in this in-memory conversation, not form fields or logs.
    appendResult({ userMessage: command });
    setCommand("");
    const context = {
      pendingConfirmation: Boolean(pendingCommand),
      canContinue: Boolean(definition && activeResult && !activeResult.finished &&
        ["onboarding", "addpayment"].includes(definition.type) && onboardingFormRef.current),
      unfinishedWorkflow: Boolean(activeResult?.requiresCompletion && !activeResult.finished),
    };
    let intent = resolveVaynSubmission(command, context);
    if (mayUseCloud(command, intent, context)) {
      const request = new AbortController();
      commandRequest.current = request;
      setRunning(true);
      const timeout = setTimeout(() => request.abort(), 9500);
      try {
        const response = await fetch("/api/vayn/intent", {
          method: "POST", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cloudIntentText(command) }),
          signal: request.signal,
        });
        if (response.ok) {
          const { label } = await response.json();
          intent = cloudIntentResult(label) ?? intent;
        }
      } catch {
        // The local clarification remains available when inference fails.
      } finally {
        clearTimeout(timeout);
        if (commandRequest.current === request) {
          commandRequest.current = null;
          setRunning(false);
        } else {
          return; // The conversation was cleared while inference was pending.
        }
      }
    }
    if (intent.kind === "command") {
      void submitCommand(intent.command, true);
      return;
    }
    if (intent.kind === "inventory") {
       openInventoryFromIntent();
      return;
    }
    if (intent.reason === "confirmation") {
      // Preserve the existing confirmation guard and feedback. Never infer approval.
      void submitCommand("/vayn-unresolved", true);
      return;
    }
    appendResult({ notice: intent.reason === "no-active-form"
      ? "There isn’t an active form to continue."
      : intent.reason === "finish-flow"
       ? "Finish your current command before opening Inventory."
      : "I can help with Codebanas accounts, profiles, payment methods, plans, commands and inventory. Try rephrasing your request." });
  }

  async function submitCommand(value, preserveInventory = false) {
    const normalized = value.trim().replace(/^\//, "").toLowerCase();
    if (!normalized || commandRequest.current) return;
    // If Vayn was already processing a submitted message, a subsequently
    // opened Inventory should stay open as the result arrives behind it.
    if (!preserveInventory) setInventoryOpen(false);
    setMenuView(null);
    setHasSubmitted(true);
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
  const showResults = hasSubmitted || hasCommandOutput || running;
  // Inventory is an overlay, not a change to the welcome/avatar state.
  const showVayn = !studio && !menuOpen && !showResults;
  // Report the committed result state before the browser paints, so Vayn
  // and the status heading never overlap the first visible result frame.
  useLayoutEffect(() => {
    if (studio) onStudioState?.({ typing: studioActive && commandFocused && commandTyping, results: showResults, focused: studioActive && commandFocused });
  }, [studio, studioActive, commandFocused, commandTyping, showResults, onStudioState]);
  useEffect(() => {
    if (studio && !studioActive) {
      if (dockRef.current?.contains(document.activeElement)) document.activeElement.blur();
      setCommandFocused(false);
      stopTyping();
      setInventoryOpen(false);
    }
  }, [studio, studioActive]);

   useEffect(() => {
    if (showVayn) setVaynInitialized(true);
  }, [showVayn]);

  function toggleMenu(event) {
    if (!menuOpen) menuTriggerRef.current = event.currentTarget;
    setInventoryOpen(false);
    setMenuView(menuOpen ? null : "menu");
  }

  return (
    <CliCopyContext.Provider value={copy}>
      {!studio && <Navigation
        menuOpen={inventoryOpen}
        menuButtonRef={inventoryButtonRef}
        onMenuToggle={inventoryOpen ? closeInventory : () => setInventoryOpen(true)}
        leftSlot={
          <button
            type="button"
            className={styles.accountButton}
            data-signed-in={signedIn}
            aria-label={signedIn && profileCode ? `Profile, code ${profileCode}` : undefined}
            onClick={() => {
              if (signedIn) {
                setMenuView(null);
                submitCommand("/p-e");
              } else {
                setInventoryOpen(false);
                openAccountMode("login");
              }
            }}
          >{signedIn && profileCode ? <ProfileCodeBadge code={profileCode} compact /> : signedIn ? "Profile" : "Sign in"}</button>
        }
      />}
      {!studio && <div ref={refreshIndicatorRef} className={styles.refreshIndicator} data-state="idle" role="status" aria-live="polite">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.5 10a6.5 6.5 0 1 1-1.8-4.5L17 8M17 3.5V8h-4.5"/>
        </svg>
        <span />
      </div>}
      <DockTag ref={dockRef} className={styles.dock} data-studio={studio ? "true" : undefined} hidden={studio && !studioActive} inert={studio && !studioActive} data-welcome={!studio && !showResults && !menuOpen} data-vayn={showVayn}
        data-focused={commandFocused && !showResults && !menuOpen && !inventoryOpen}
        data-menu-open={menuOpen} data-results={showResults && !menuOpen && (!studio || studioActive)} data-inventory={inventoryOpen}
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
                <button type="button" className={styles.logOutButton} onClick={()=>{setEditingFace(true);faceDialog.current.showModal();}}>Banas face</button>
              </li>}
              {signedIn && <li>
                <button type="button" className={styles.logOutButton} disabled={signingOut} onClick={() => {
                  setSigningOut(true);
                  void signOutAccount();
                }}>{signingOut ? "Signing out…" : "Sign out"}</button>
              </li>}
            </ul>
        </section>
        {signedIn&&<dialog ref={faceDialog} aria-label="Banas face" onClose={()=>setEditingFace(false)}
          style={{margin:"auto",background:"var(--color-panel)",color:"var(--color-text)",padding:24,border:"var(--surface-border)",borderRadius:24,width:"min(380px,90vw)"}}>
          {editingFace&&<AccountFacePicker/>}
          <button type="button" style={{display:"block",margin:"auto",color:"inherit",font:"inherit",background:"transparent",border:0,padding:10,cursor:"pointer"}} onClick={()=>faceDialog.current.close()}>Close</button>
        </dialog>}
        {showResults ? (
          <div ref={resultsRef} onSubmitCapture={event => {
            if (pendingCommand && event.target === onboardingFormRef.current) {
              setPendingCommand("");
            }
          }} className={styles.results} role="region" aria-label="Command results">
             <div className={styles.resultContent}>
            {results.map(result => {
              if (typeof result.userMessage === "string") {
                return (
                  <div key={result.id} ref={result.id === latestMessageId ? latestMessageRef : undefined} className={styles.userMessageRow} role="group" aria-label="Your message">
                    <p className={styles.userMessage} dir="auto">{result.userMessage}</p>
                  </div>
                );
              }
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
          </div>
        ) : !studio ? (
          <div className={styles.welcomeSmileWrap}>
            <svg
              className={styles.welcomeSmile}
              data-hidden={commandFocused ? "true" : "false"}
              width="168"
              height="88"
              viewBox="0 0 168 88"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M 4 4 A 80 80 0 0 0 164 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                pathLength="100"
              />
            </svg>
            <Welcome commandActive={commandActive} isTyping={commandFocused && commandTyping} />
          </div>
        ) : null}
          <section ref={commandPanelRef} className={styles.composer} aria-label="Codebanas Banas">
            <div className={styles.panelAnchor}>
              <form className={styles.panel} data-inventory-open={inventoryOpen} onSubmit={runCommand}
                onKeyDown={event => {
                  if (inventoryOpen && event.key === "Escape" && !event.defaultPrevented) {
                    event.preventDefault();
                    closeInventory();
                  }
                }}>
                {inventoryOpen && <InventoryPanel onClose={closeInventory} selection={inventorySelection} setSelection={setInventorySelection} removedIds={inventoryRemoved} />}
                <div className={styles.composerBody}>
                  <div className={styles.composerTopRow} inert={inventoryOpen}>
                    <div ref={commandEntryRef} className={styles.commandEntry}>
                      <div className={styles.commandField} data-command={command}>
                        <textarea
                          className={styles.input}
                          aria-label="Ask Banas about Codebanas"
                          placeholder="Ask Banas"
                          rows={1}
                          value={command}
                          onChange={updateCommand}
                          onCompositionEnd={updateCommand}
                          onKeyDown={event => {
                            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                              event.preventDefault();
                              event.currentTarget.form.requestSubmit();
                            }
                          }}
                          onFocus={() => setCommandFocused(true)}
                          onBlur={() => {
                            setCommandFocused(false);
                            stopTyping();
                          }}
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </div>
                    </div>
                  </div>
                  <div className={styles.composerToolbar}>
                    <div className={styles.composerAccountActions}>
                      <button ref={inventoryButtonRef} className={styles.inventoryCircleButton} type="button" aria-label={inventoryOpen ? "Close inventory" : "Open inventory"} aria-expanded={inventoryOpen} aria-controls={inventoryOpen ? "inventory-panel" : undefined} onClick={inventoryOpen ? closeInventory : () => setInventoryOpen(true)}>
                        <span className={styles.inventoryAddIcon} aria-hidden="true" />
                      </button>
                    </div>
                    <div className={styles.composerActions}>
                      {inventoryOpen ? (
                        <button className={styles.submit} data-inventory-confirm="true" type="button" aria-label="Delete selected inventory items"
                          disabled={!inventorySelection?.length} onClick={confirmInventoryDeletion}>
                          <span className={styles.inventoryConfirmTick} aria-hidden="true" />
                        </button>
                      ) : <button className={styles.submit} type="submit" aria-label={running ? "Loading command" : "Run command"} aria-busy={running} disabled={running}>
                        <svg className={styles.submitArrow} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3 8h10M8 3l5 5-5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <img className={styles.submitSpinner} src="/cli/loading.svg" width="12" height="12" alt="" />
                      </button>}
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </section>
      </DockTag>
      {(!studio || studioActive) && verificationNotice && <p className={styles.verificationNotice} role="status">{verificationNotice}</p>}
      {(!studio || studioActive) && previewTools && <AccountPreviewControls screen={previewScreen} onScreenChange={setPreviewScreen} popupTheme={popupTheme}
        onShow={() => setPreviewOpen(true)}
        onLighting={() => {
          setLightingOpen(true);
          if (!showResults) setMenuView(null);
        }}
        lightingPanel={lightingOpen ? <LightingSettings lighting={lighting}
          onChange={(key, value) => setLightingOverride(current => ({ ...(current ?? popupTheme.lighting), [key]: value }))}
          onReset={() => setLightingOverride(lightingDefaults)}
          onClose={() => setLightingOpen(false)} /> : null} />}
      {(!studio || studioActive) && previewOpen && popupTheme.loaded && <AccountSheet popupTheme={popupTheme} previewScreen={previewScreen}
        onPreviewScreenChange={setPreviewScreen} onClose={() => setPreviewOpen(false)} />}
      {(!studio || studioActive) && popupTheme.loaded && !previewOpen && (verifiedWelcome || (!signedIn && (recoverySession || accountOpen || ((authError || verificationLinkUnavailable || resetLinkUnavailable) && !dismissedAuthError)))) && (
        <AccountSheet popupTheme={popupTheme} initialSignIn={accountMode === "login"} onModeChange={openAccountMode} recoverySession={recoverySession} resetLinkUnavailable={resetLinkUnavailable && !dismissedAuthError} unavailableLink={verificationLinkUnavailable && !dismissedAuthError} serverError={dismissedAuthError ? "" : authError}
          verifiedWelcome={verifiedWelcome} profileCode={profileCode} profileCodeError={profileCodeError} profileCodeLoading={profileCodeLoading} onRetryProfileCode={retryProfileCode} onSignupComplete={completeSignup} onClose={closeAccount} />
      )}
    </CliCopyContext.Provider>
  );
}

