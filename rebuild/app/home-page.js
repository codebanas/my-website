"use client";

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { gsap } from "gsap";
import Navigation from "./navigation";
import AccountSheet, { AccountPreviewControls, signOutAccount, useAccount } from "./account-sheet";
import styles from "./command.module.css";
import { lightingDefaults, LightingSettings } from "./vayn-lighting";
import { usePopupTheme } from "./popup-theme";

const VaynViewer = dynamic(() => import("./vayn-viewer"), { ssr: false });

const menuItems = ["CLI Pricing", "What’s a CLI?", "Contact", "Legal"];
const welcomeMessage = "Hello, what’s for today?";
const readyMessage = "I'm ready";
const typingMessage = "Typing...";
const typingIdleDelay = 1200;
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

const addCardFields = [
  { label: "Name on card", placeholder: "Alex Morgan" },
  { label: "Card number", placeholder: "0000 0000 0000 0000", inputMode: "numeric" },
  { label: "Expiry date", placeholder: "MM / YY", inputMode: "numeric" },
  { label: "Security code", placeholder: "CVC", inputMode: "numeric", type: "password" },
];

function getCardFieldIssue(label, value, cardNumber) {
  const input = value.trim();
  const americanExpress = /^3[47]/.test(cardNumber);
  switch (label) {
    case "Name on card":
      return input ? "" : "Enter the name as it appears on your card.";
    case "Card number": {
      const digits = input.replace(/[ -]/g, "");
      if (!input) return "Enter your card number.";
      if (!/^\d{12,19}$/.test(digits)) return "Enter a valid card number.";
      const supportedPrefix = /^(?:4|5[1-5]|2(?:22[1-9]|2[3-9]|[3-6]|7[01]|720)|3(?:[47]|0[0-5]|[689]|5)|6011|6[245])/;
      if (!supportedPrefix.test(digits)) return "This card network isn’t supported. Try a different card.";
      // Some UnionPay numbers do not use a Luhn check digit.
      if (digits.startsWith("62")) return "";
      const checksum = Array.from(digits).reduce((sum, digit, index) => {
        const doubled = (digits.length - index) % 2 === 0 ? Number(digit) * 2 : Number(digit);
        return sum + (doubled > 9 ? doubled - 9 : doubled);
      }, 0);
      return checksum % 10 === 0 ? "" : "Enter a valid card number.";
    }
    case "Expiry date": {
      if (!input) return "Enter your card’s expiry date.";
      const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/.exec(input);
      if (!match) return "Enter the expiry date as MM / YY.";
      const year = Number(match[2]) + (match[2].length === 2 ? 2000 : 0);
      const today = new Date();
      return year * 12 + Number(match[1]) < today.getFullYear() * 12 + today.getMonth() + 1
        ? "This card has expired. Try a different card." : "";
    }
    case "Security code":
      if (!input) return "Enter your card’s security code.";
      if (americanExpress) return /^\d{4}$/.test(input) ? "" : "Enter the 4-digit security code.";
      if (cardNumber.replace(/[ -]/g, "").length >= 12) {
        return /^\d{3}$/.test(input) ? "" : "Enter the 3-digit security code.";
      }
      return /^\d{3,4}$/.test(input) ? "" : "Enter a valid security code.";
    default:
      return "";
  }
}

function revealValidationTarget(element) {
  const viewport = window.visualViewport;
  const top = (viewport?.offsetTop ?? 0) + 72;
  const viewportBottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight);
  const panel = element.closest(`.${styles.dock}`)?.querySelector(`.${styles.panel}`);
  const panelTop = panel && getComputedStyle(panel).visibility === "visible"
    ? panel.getBoundingClientRect().top
    : viewportBottom;
  const bottom = Math.min(viewportBottom, panelTop > top ? panelTop : viewportBottom) - 12;
  const bounds = element.getBoundingClientRect();
  const distance = bounds.top < top ? bounds.top - top : Math.max(0, bounds.bottom - bottom);
  if (distance) window.scrollBy({ top: distance, behavior: "instant" });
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

const plans = [
  { name: "Free", price: "$0", description: "Get started with the basic CLI and sign in with a passkey." },
  { name: "Plus", price: "$4.99", description: "Discover your next command, use your voice, and get updates from your host." },
  { name: "Pro", price: "$9.99", description: "Get everything in Plus, along with AI Mode for tasks inside Codebanas." },
];

const planFeatures = [
  { name: "Basic CLI Features", from: 0 },
  { name: "Next Command Suggestions", from: 1 },
  { name: "Voice Commands", from: 1 },
  { name: "AI Mode", from: 2 },
  { name: "Host Updates", from: 1 },
  { name: "Passkey Login", from: 0 },
];

function PlansScreen() {
  const id = useId();
  const [selected, setSelected] = useState(0);

  const commandLabel = "/plans";
  const heading = "Find your Codebanas plan";
  const intro = "Compare monthly plans for the CLI, from essential commands to voice controls and AI Mode.";
  const monthly = "/monthly";
  const billingHeading = "Billing, cancellations, and refunds";
  const billing = "Paid plans renew monthly until canceled. Cancel before your next billing date to avoid the next charge. You’ll keep access through the end of your current billing period. We generally don’t refund partial months or unused time, except where required by law. If you were charged in error, contact ";
  const support = "support@codebanas.com";
  const billingEnd = " so we can review it.";
  const availability = (index, feature) => index >= feature.from ? "Yes" : "–";
  const firstPlan = plans[0];
  const length = [
    commandLabel, heading, intro, ...plans.flatMap(({ price }) => [price, monthly]),
    firstPlan.name, " - ", firstPlan.description, "Feature", "Included",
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
        <p>{typeText(intro)}</p>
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
            <p><strong>{typeText(name)}</strong>{typeText(" - ")}{typeText(description)}</p>
            <table className={styles.planFeatures}>
              <thead>
                <tr><th scope="col">{typeText("Feature")}</th><th scope="col">{typeText("Included")}</th></tr>
              </thead>
              <tbody>
                {planFeatures.map(feature => (
                  <tr key={feature.name}>
                    <th scope="row">{typeText(feature.name)}</th>
                    <td>
                      {index >= feature.from ? typeText("Yes") : <><span aria-hidden="true">{typeText("–")}</span><span className={styles.screenReaderOnly}>No</span></>}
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
          {typeText(billing)}
          <HighlightChip text={typeText(support)} />
          {typeText(billingEnd)}
        </p>
      </section>
    </section>
  );
}

function GuideScreen({ definition, active, formRef }) {
  const [checkingCard, setCheckingCard] = useState(false);
  const shakingFeedback = useRef(false);
  const [cardErrors, setCardErrors] = useState({});
  const cardNumberRef = useRef(null);
  const cardFieldId = useId();

  function validateCardField(label, value) {
    const issue = getCardFieldIssue(label, value, cardNumberRef.current?.value.trim() ?? "");
    setCardErrors(previous => ({ ...previous, [label]: issue }));
  }

  const addingCard = definition.type === "addpayment";
  const commandLabel = definition.command;
  const fields = addingCard ? addCardFields : [];
  const continueParts = addingCard ? ["Type or click ", "/c", " when finished to check your card details."] : [];
  const total = [commandLabel, definition.heading, definition.instructions,
    ...fields.flatMap(({ label, placeholder }) => [label, `[${placeholder}]`]),
    ...continueParts,
  ].reduce((length, text) => length + Array.from(text).length, 0);
  let remaining = useTypedLength(total, definition);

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
    if (!active || remaining < 0 || shakingFeedback.current) return;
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
    const errors = Object.fromEntries(fields.map(({ label }, index) => [
      label, getCardFieldIssue(label, inputs[index].value, cardNumber),
    ]));
    setCardErrors(errors);
  }

  return (
    <section className={styles.commandScreen} aria-label={definition.heading}>
      <div className={styles.commandIntro}>
        <p className={styles.commandLabel}>{commandText}</p>
        <h1 aria-label={definition.heading}>{heading}</h1>
        <p aria-label={definition.instructions}>{body}</p>
      </div>
      {addingCard && (
        <form ref={formRef} inert={!active} className={styles.onboardingForm} onSubmit={checkCard} noValidate>
        <div className={styles.profileFields}>
          {fields.map(({ label, placeholder, inputMode, type = "text" }, index) => {
            const error = cardErrors[label];
            const errorId = `${cardFieldId}-${index}`;
            const typedLabel = typeText(label);
            const typedField = typeText(`[${placeholder}]`);
            if (!typedLabel) return null;
            return (
              <div key={label} className={styles.profileField}>
              <label>
                <strong>{typedLabel}</strong>
                {typedField.endsWith("]") ? (
                  <span className={styles.bracketField}>
                    <span aria-hidden="true">[</span>
                    <input
                  ref={label === "Card number" ? cardNumberRef : undefined}
                  type={type}
                  inputMode={inputMode}
                  autoComplete="off"
                  placeholder={placeholder}
                  size={placeholder.length}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  onBlur={event => validateCardField(label, event.currentTarget.value)}
                  onInput={() => {
                    setCardErrors(previous => ({
                    ...previous,
                    [label]: "",
                    ...(label === "Card number" ? { "Security code": "" } : {}),
                    }));
                  }}
                />
                    <span aria-hidden="true">]</span>
                  </span>
                ) : <span className={styles.partialField}>{typedField}</span>}
              </label>
              {error && <CliError id={errorId} text={error} />}
              </div>
            );
          })}
        </div>
        {(() => {
          const [before, shortcut, after] = continueParts.map(typeText);
          return before && (
            <p className={styles.continueInstruction} aria-busy={checkingCard}>
              {checkingCard && <ActionSpinner />}
              {before}
              {shortcut && <button type="submit" disabled={remaining < 0} className={styles.continueCommand}>{shortcut}</button>}
              {after}
            </p>
          );
        })()}
        </form>
      )}
    </section>
  );
}

function ConfirmationChoices({ onChoose }) {
  const parts = ["This command is still in progress. Type or click ", "/Y", " to leave and run your new command, or ", "/n", " to stay and finish."];
  const visible = useTypedLength(parts.join("").length, "confirmation");
  let remaining = visible;

  return (
    <p>
      {parts.map((part, index) => {
        const typed = part.slice(0, Math.max(0, remaining));
        remaining -= part.length;
        if (index !== 1 && index !== 3) return typed;
        if (!typed) return null;
        return <button key={part} type="button" className={styles.continueCommand} disabled={typed !== part} onClick={() => onChoose(part)}>{typed}</button>;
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
      <span aria-hidden="true">{characters.slice(0, visibleCharacters).join("")}</span>
    </p>
  );
}

function CliError({ text, id }) {
  return <TypedMessage id={id} className={styles.cliError} role="alert" text={`| ERROR: ${text.toUpperCase()}`} />;
}

function getFieldIssue(input, label) {
  const { validity } = input;
  const value = input.value.trim();
  if (input.name === "confirm_password" && !value) {
    return { message: "Confirm your password." };
  }
  if (!validity.badInput && (validity.valueMissing || (input.required && !value))) {
    const fieldName = input.type === "email" ? "email address" : label.toLowerCase();
    return { message: `Enter your ${fieldName}.` };
  }
  if (input.type === "tel" && value) {
    const digits = value.replace(/\D/g, "");
    if (!/^\+?[\d\s().-]+$/.test(value) || digits.length < 7 || digits.length > 15) {
      return { message: "Enter a valid mobile number, including the country code if needed." };
    }
  }
  if (validity.typeMismatch && input.type === "email") {
    return { message: "Enter a valid email address." };
  }
  if (validity.typeMismatch && input.type === "url") {
    return { message: "Enter a valid URL, such as https://example.com." };
  }
  if (input.name === "confirm_password" && input.value !== input.form.elements.namedItem("password").value) {
    return { message: "Passwords do not match." };
  }
  const length = input.type === "password" ? Array.from(input.value).length : value.length;
  if (value && length < input.minLength) {
    return { message: `Enter at least ${input.minLength} characters.` };
  }
  if (validity.badInput) return { message: `Enter a valid value for ${label.toLowerCase()}.` };
  if (validity.tooLong) return { message: `Enter no more than ${input.maxLength} characters.` };
  if (validity.rangeUnderflow) return { message: `Enter a value of ${input.min} or higher.` };
  if (validity.rangeOverflow) return { message: `Enter a value of ${input.max} or lower.` };
  return validity.valid ? null : { message: input.validationMessage };
}

const birthDatePlaceholder = "[mm] / [dd] / [yyyy]";

const birthDateParts = [
  { name: "month", placeholder: "mm", label: "Month" },
  { name: "day", placeholder: "dd", label: "Day" },
  { name: "year", placeholder: "yyyy", label: "Year" },
];

function BirthDateField({ field, error, onError, onEdit }) {
  const errorId = useId();

  return (
    <div className={styles.profileField} role="group" aria-label={field.label}>
      <div className={styles.birthDateRow}>
        <strong>{field.typedLabel}</strong>
        <span className={styles.birthDateParts}>
          {field.typedValue.trimStart().split(" /").map((partText, index) => {
            const part = birthDateParts[index];
            return (
              <Fragment key={part.name}>
                {index > 0 && <span className={styles.partialField} aria-hidden="true">/</span>}
                {partText.endsWith("]") ? (
                  <span className={styles.bracketField}>
                    <span aria-hidden="true">[</span>
                    <input
                      id={`signup-bday-${part.name}`}
                      name={part.name}
                      aria-label={part.label}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                      autoComplete={`bday-${part.name}`}
                      inputMode="numeric"
                      maxLength={part.placeholder.length}
                      placeholder={part.placeholder}
                      required
                      onInput={() => {
                        onError(field.name, "");
                        onEdit();
                      }}
                    />
                    <span aria-hidden="true">]</span>
                  </span>
                ) : <span className={styles.partialField} aria-hidden="true">{partText.trimStart()}</span>}
              </Fragment>
            );
          })}
        </span>
      </div>
      {error && <CliError id={errorId} text={error} />}
    </div>
  );
}

function formatMobileNumber(value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return value.trimStart().startsWith("+") ? "+" : "";
  if (!digits.startsWith("1") || digits.length > 11) return `+${digits}`;

  const area = digits.slice(1, 4);
  const prefix = digits.slice(4, 7);
  const line = digits.slice(7);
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

  const digitsBeforeCaret = value.slice(0, caret).replace(/\D/g, "").length;
  let position = 0;
  let digitsSeen = 0;
  while (position < formatted.length && digitsSeen < digitsBeforeCaret) {
    if (/\d/.test(formatted[position])) digitsSeen += 1;
    position += 1;
  }
  input.setSelectionRange(position, position);
}

function ProfileField({ field, error, onError, onEdit }) {
  const edited = useRef(false);
  const errorId = useId();
  const type = field.type ?? (field.name === "email" ? "email" : "text");
  const isFirstName = /^first[_-]?name$/i.test(field.name) || field.label.trim().toLowerCase() === "first name";
  const minLength = isFirstName ? Math.max(2, field.minLength ?? 0) : field.minLength;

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
    onError(field.name, getFieldIssue(event.currentTarget, field.label)?.message ?? "");
  }

  return (
    <div className={styles.profileField}>
      <label htmlFor={`signup-${field.autoComplete ?? field.name}-${field.name}`}>
        <strong>{field.typedLabel}</strong>
        {field.typedValue.endsWith("]") ? (
          <span className={styles.bracketField}>
            <span aria-hidden="true">[</span>
            <input
              id={`signup-${field.autoComplete ?? field.name}-${field.name}`}
              name={field.name}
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
            <span aria-hidden="true">]</span>
          </span>
        ) : <span className={styles.partialField}>{field.typedValue.trimStart()}</span>}
      </label>
      {error && <CliError id={errorId} text={error} />}
    </div>
  );
}

function OnboardingScreen({ definition, formRef, onComplete, active }) {
  const shakingFeedback = useRef(false);
  const [history, setHistory] = useState([]);
  const stepIndex = history.length;
  const activeStepRef = useRef(null);
  const [complete, setComplete] = useState(false);


  const [fieldErrors, setFieldErrors] = useState({});
  const [continuing, setContinuing] = useState(false);
  const continueTimer = useRef(null);
  const ageCheck = useRef(null);
  const commandName = "/getstarted";
  const editCommand = "/p-e";
  const continueCommand = definition.continueShortcut ?? "/c";
  const continuation = "Type or click ";
  const ending = " when finished to continue.";
  const registeredFields = definition.fields ?? [];
  const steps = [
    {
      heading: "Let’s get you started.",
      instructions: "Enter your first and last name. You can update your profile anytime with",
      fields: [
        { name: "first_name", label: "First Name", placeholder: "Alex", autoComplete: "given-name" },
        { name: "last_name", label: "Last Name", placeholder: "Morgan", autoComplete: "family-name" },
      ].map(field => ({
        ...field,
        ...registeredFields.find(item => item.name.replace(/[-_]/g, "").toLowerCase() === field.name.replace("_", "")),
        autoComplete: field.autoComplete,
      })),
    },
    {
      heading: "When were you born?",
      instructions: "Enter your date of birth to confirm you’re 18 or older.",
      fields: [{ name: "birth_date", label: "Date of Birth", type: "birthDate" }],
    },
    {
      heading: "How can we reach you?",
      instructions: "Enter an email address and mobile number you can access to verify and recover your account.",
      fields: [
        { name: "email", label: "Email", placeholder: "example@email.com", ...registeredFields.find(field => field.name === "email"), type: "email", autoComplete: "email" },
        { name: "phone", label: "Mobile Number", placeholder: "+1 (555) 123-4567", type: "tel", autoComplete: "tel" },
      ],
    },
    {
      heading: "Create your password.",
      instructions: "Choose a password with at least 8 characters, then enter it again to confirm.",
      fields: [
        { name: "password", label: "Password", placeholder: "••••••••", type: "password", autoComplete: "new-password", minLength: 8 },
        { name: "confirm_password", label: "Confirm Password", placeholder: "••••••••", type: "password", autoComplete: "new-password" },
      ],
    },
  ];
  const step = steps[stepIndex];
  const showEditCommand = stepIndex === 0;
  const birthDateNoteLead = "Use your actual date of birth";
  const birthDateNoteTail = ". If it doesn’t match your ID, we may be unable to verify your age.";
  const showBirthDateNote = step.fields.some(field => field.type === "birthDate");
  const totalCharacters = [
    step.heading, step.instructions, showEditCommand ? editCommand : "",
    showBirthDateNote ? birthDateNoteLead + birthDateNoteTail : "",
    ...step.fields.map(field => `${field.label} ${field.type === "birthDate" ? birthDatePlaceholder : `[${field.placeholder}]`}`),
    continuation, continueCommand, ending,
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
  const continuationText = typeText(continuation);
  const continueText = typeText(continueCommand);
  const endingText = typeText(ending);
  const finished = visibleCharacters >= totalCharacters;

  const headingVisible = Boolean(heading);
  useEffect(() => {
    if (stepIndex === 0 || !headingVisible) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeStepRef.current?.scrollIntoView({ block: "start", behavior: reducedMotion ? "instant" : "smooth" });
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
    if (!active || !finished || complete || shakingFeedback.current || continueTimer.current !== null || ageCheck.current) return;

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
        : getFieldIssue(form.elements.namedItem(field.name), field.label)?.message ?? "",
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
      try {
        const response = await fetch("/api/onboarding/age", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(birthDate),
          signal: check.signal,
        });
        const result = await response.json();
        if (response.status === 422 && result.error) {
          errors[birthDateField.name] = result.error;
        } else if (!response.ok || result.eligible !== true) {
          throw new Error("Age check failed");
        }
      } catch {
        errors[birthDateField.name] = "Couldn’t check your age. Try again.";
      }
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
            {entry.instructions}
            {index === 0 && <> <HighlightChip text={editCommand} /></>}
          </p>
        </div>
        {entry.showBirthDateNote && (
          <p><TextHighlight text={birthDateNoteLead} />{birthDateNoteTail}</p>
        )}
        <div className={styles.profileFields}>
          {entry.entries.map(field => (
            <p key={field.name}>
              <strong>{field.label}</strong>{" "}
              {field.values.map((value, index) => (
                <Fragment key={index}>
                  {index > 0 && <span className={styles.partialField}> / </span>}
                  [{value}]
                </Fragment>
              ))}
            </p>
          ))}
        </div>
      </section>
    ))}
    <section ref={activeStepRef} className={styles.commandScreen} aria-label={step.heading}>
      <div className={styles.commandIntro}>
        {stepIndex === 0 && <p className={styles.commandLabel}>{commandName}</p>}
        {heading && <h1 aria-label={step.heading}>{heading}</h1>}
        {instructions && (
          <p>
            {instructions}{" "}
            {editText && (
              <HighlightChip text={editText} />
            )}
          </p>
        )}
      </div>
      {noteLead && <p><TextHighlight text={noteLead} />{noteTail}</p>}
      <form ref={formRef} inert={!active} className={styles.onboardingForm} autoComplete="on" noValidate onSubmit={continueOnboarding}>
        {!complete && fields.some(field => field.typedLabel) && (
          <div className={styles.profileFields}>
            {fields.filter(field => field.typedLabel).map(field => {
              const Field = field.type === "birthDate" ? BirthDateField : ProfileField;
              return <Field key={`${stepIndex}-${field.name}`} field={field} error={fieldErrors[field.name]} onError={updateFieldError} onEdit={clearFormFeedback} />;
            })}
          </div>
        )}
        {!complete && continuationText && (
          <p className={styles.continueInstruction} aria-busy={continuing}>
            {continuing && <ActionSpinner />}
            {continuationText}
            {continueText && <button type="submit" className={styles.continueCommand} disabled={!finished || continuing}>{continueText}</button>}
            {endingText}
          </p>
        )}
        {complete && <p><strong>Password</strong> [••••••••]</p>}
      </form>
    </section>
    </>
  );
}

function TextHighlight({ text }) {
  return <span className={styles.textHighlight}>{`{{ ${text} }}`}</span>;
}

function HighlightChip({ text }) {
  return text ? <span className={styles.commandChip}>{text}</span> : null;
}

function FeatureUpgrade({ feature }) {
  return (
    <>
      <h2 id="voice-upgrade-heading" className={styles.voiceUpgradeHeading}>To use this feature upgrade your plan</h2>
      <p className={styles.voiceUpgradeInstructions}>
        Run <HighlightChip text="/pl" /> to view available plans and choose one that includes {feature}.
      </p>
    </>
  );
}

export default function HomePage({ startInSignIn = false, startInSignUp = false }) {
  const { signedIn, authError, verificationLinkUnavailable, verificationNotice, recoverySession, resetLinkUnavailable } = useAccount();
  const [previewTools, setPreviewTools] = useState(false);
  const [lightingOpen, setLightingOpen] = useState(false);
  const [lighting, setLighting] = useState(lightingDefaults);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewScreen, setPreviewScreen] = useState("signup-email");
  const [typeboxTrigger, setTypeboxTrigger] = useState(true);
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
  const popupTheme = usePopupTheme(previewTools || previewOpen || accountOpen || Boolean(recoverySession || authError || verificationLinkUnavailable || resetLinkUnavailable));
  const [accountMode, setAccountMode] = useState(startInSignIn ? "login" : "signup");
  const accountButtonRef = useRef(null);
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
  const voiceUpgradeOpen = menuView === "voice";
  const [vaynOpen, setVaynOpen] = useState(false);
  const [vaynInitialized, setVaynInitialized] = useState(false);
  const [vaynClosing, setVaynClosing] = useState(false);
  const [welcomeErased, setWelcomeErased] = useState(false);
  const upgradeOpen = voiceUpgradeOpen;
  const aiButtonRef = useRef(null);
  const voiceButtonRef = useRef(null);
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
  const clearLabelRef = useRef(null);
  const dockRef = useRef(null);

  function openAccountMode(mode) {
    const path = mode === "login" ? "/sign-in" : "/signup";
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
    setAccountMode(mode);
    setAccountOpen(true);
  }

  function closeAccount() {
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

    const rootStyle = document.documentElement.style;
    const dock = dockRef.current;
    const touchInput = window.matchMedia("(any-pointer: coarse)");
    let frame = 0;
    let restoreTimer;
    let previousField;
    let previousHeight;

    function updateResultsEditing(height, keyboardInset) {
      const active = document.activeElement;
      const field = touchInput.matches && onboardingFormRef.current?.contains(active) &&
        active.matches("input, textarea") ? active : null;

      if (field) {
        clearTimeout(restoreTimer);
        dock.dataset.resultsEditing = "true";
        if (keyboardInset >= 80 && (field !== previousField || previousHeight === undefined || Math.abs(height - previousHeight) > 24)) {
          const bounds = field.getBoundingClientRect();
          const visibleBottom = viewport.offsetTop + height - 24;
          const visibleTop = viewport.offsetTop + 80;
          const delta = bounds.bottom > visibleBottom ? bounds.bottom - visibleBottom :
            Math.min(0, bounds.top - visibleTop);
          if (delta) window.scrollBy({ top: delta, behavior: "instant" });
          previousHeight = height;
        }
      } else if (dock.dataset.resultsEditing) {
        clearTimeout(restoreTimer);
        if (keyboardInset < 80) {
          restoreTimer = setTimeout(() => {
            delete dock.dataset.resultsEditing;
          }, 300);
        }
      }

      if (!field || keyboardInset < 80) previousHeight = undefined;
      previousField = field;
    }
    function updateViewportInsets() {
      frame = 0;
      const unzoomed = viewport.scale === 1;
      const top = unzoomed ? Math.max(0, viewport.offsetTop) : 0;
      const bottom = unzoomed ? Math.max(0, window.innerHeight - viewport.height - top) : 0;
      rootStyle.setProperty("--visual-viewport-top", `${top}px`);
      rootStyle.setProperty("--visual-viewport-bottom", `${bottom}px`);
      updateResultsEditing(viewport.height, unzoomed ? Math.max(0, window.innerHeight - viewport.height) : 0);
    }

    function scheduleViewportUpdate() {
      if (!frame) frame = requestAnimationFrame(updateViewportInsets);
    }

    updateViewportInsets();
    viewport.addEventListener("resize", scheduleViewportUpdate);
    viewport.addEventListener("scroll", scheduleViewportUpdate);
    window.addEventListener("resize", scheduleViewportUpdate);
    document.addEventListener("focusin", scheduleViewportUpdate);
    document.addEventListener("focusout", scheduleViewportUpdate);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(restoreTimer);
      delete dock.dataset.resultsEditing;
      document.removeEventListener("focusin", scheduleViewportUpdate);
      document.removeEventListener("focusout", scheduleViewportUpdate);
      viewport.removeEventListener("resize", scheduleViewportUpdate);
      viewport.removeEventListener("scroll", scheduleViewportUpdate);
      window.removeEventListener("resize", scheduleViewportUpdate);
      rootStyle.removeProperty("--visual-viewport-top");
      rootStyle.removeProperty("--visual-viewport-bottom");
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setMenuView(null);
        (voiceUpgradeOpen ? voiceButtonRef : menuButtonRef).current?.focus({ preventScroll: true });
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen, voiceUpgradeOpen]);

  useEffect(() => () => clearTimeout(typingTimer.current), []);

  function stopTyping() {
    clearTimeout(typingTimer.current);
    setCommandTyping(false);
  }

  function updateCommand(event) {
    const input = event.currentTarget;
    if (!event.nativeEvent.isComposing && input.value.includes("/")) {
      const cursor = input.value.slice(0, input.selectionStart).replaceAll("/", "").length;
      input.value = input.value.replaceAll("/", "");
      input.setSelectionRange(cursor, cursor);
      setSlashEntered(true);
    }
    capitalizeFirstLetter(event);
    if (upgradeOpen && input.value.trim()) setMenuView(null);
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

  useLayoutEffect(() => {
    if (results.length === 0) window.scrollTo(0, 0);
  }, [results.length]);

  function appendResult(result) {
    const id = nextResultId.current++;
    setResults(previous => [...previous, { ...result, id }]);
    return id;
  }

  useLayoutEffect(() => {
    const resultsRegion = resultsRef.current;
    const panel = commandPanelRef.current;
    if ((!results.length && !pendingCommand) || !resultsRegion || !panel) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let target = window.scrollY;

    function scrollTowardResult() {
      frame = 0;
      const current = window.scrollY;
      const distance = target - current;
      if (distance <= 0) return;

      const next = distance <= 2 ? target : current + distance * 0.24;
      window.scrollTo({ top: next, behavior: "instant" });
      if (next < target && window.scrollY > current) {
        frame = requestAnimationFrame(scrollTowardResult);
      }
    }

    function revealLatestResult() {
      const dock = dockRef.current;
      if (!dock || dock.dataset.resultsEditing || !resultsRegion.getClientRects().length) return;
      const gap = Number.parseFloat(window.getComputedStyle(dock).rowGap) || 0;
      const overlap = resultsRegion.getBoundingClientRect().bottom + gap - panel.getBoundingClientRect().top;
      const scroller = document.scrollingElement;
      if (!scroller) return;
      target = Math.min(window.scrollY + Math.max(0, overlap), scroller.scrollHeight - scroller.clientHeight);
      if (reducedMotion.matches) {
        window.scrollTo({ top: target, behavior: "instant" });
      } else if (!frame && target - window.scrollY > 1) {
        frame = requestAnimationFrame(scrollTowardResult);
      }
    }

    revealLatestResult();
    const observer = new ResizeObserver(revealLatestResult);
    observer.observe(resultsRegion);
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
    return () => {
      stopFollowing();
      window.removeEventListener("wheel", stopFollowing);
      window.removeEventListener("touchmove", stopFollowing);
    };
  }, [results.length, pendingCommand]);

  function runCommand(event) {
    event.preventDefault();
    if (running) return;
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
    void submitCommand(command);
  }

  async function submitCommand(value) {
    const normalized = value.trim().replace(/^\//, "").toLowerCase();
    if (!normalized || commandRequest.current) return;
    stopTyping();
    let requestedCommand = `/${normalized}`;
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
            ? "{{ This command is already active. Finish it or enter a different command. }}"
            : "{{ This command is already open. Enter a different command to continue. }}",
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
      const response = await fetch(`/api/cli-command?${params}`, { cache: "no-store", signal: request.signal });
      const result = await response.json();
      if (commandRequest.current !== request) return;
      if (!response.ok) {
        appendResult({ error: result.error });
      } else if (result.type === "onboarding" || result.type === "help" || result.type === "addpayment" || result.type === "info") {
        const requiresCompletion = result.type === "onboarding" || result.requiresCompletion === true;
        setActiveResultId(appendResult({ definition: result, requiresCompletion, requestedCommand }));
        setCommand("");
      } else {
        appendResult({ error: result.message ?? "This command isn’t available in the CLI yet." });
      }
    } catch {
      if (commandRequest.current === request) appendResult({ error: "Couldn’t load the command. Try again." });
    } finally {
      if (commandRequest.current === request) {
        commandRequest.current = null;
        setRunning(false);
      }
    }
  }

  const commandActive = commandFocused || command.length > 0;
  const hasCommandOutput = results.length > 0;
  const showResults = hasCommandOutput || running;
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

  useLayoutEffect(() => {
    if (!hasCommandOutput) return;
    const label = clearLabelRef.current;
    const motion = gsap.matchMedia();

    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const interval = 10;
      const halfFlip = 0.28;

      gsap.timeline({ delay: interval, repeat: -1, repeatDelay: interval - 2 * halfFlip })
        .to(label, { rotationX: 90, duration: halfFlip, ease: "power2.in" })
        .fromTo(label, { rotationX: -90 }, {
          rotationX: 0,
          duration: halfFlip,
          ease: "power2.out",
          immediateRender: false,
        });
    });

    return () => motion.revert();
  }, [hasCommandOutput]);

  return (
    <>
      <Navigation
        menuOpen={menuOpen}
        accountAction={
          <button
            ref={accountButtonRef}
            type="button"
            className={styles.accountButton}
            data-signed-in={signedIn}
            onClick={() => {
              if (signedIn) {
                setMenuView(null);
                setVaynOpen(false);
                submitCommand("/p-e");
              } else {
                openAccountMode("login");
              }
            }}
          >{signedIn ? "Profile" : "Sign In"}</button>
        }
        menuButtonRef={menuButtonRef}
        onMenuToggle={() => {
          setVaynOpen(false);
          setMenuView(menuOpen ? null : "menu");
          if (voiceUpgradeOpen) voiceButtonRef.current?.focus({ preventScroll: true });
        }}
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
      <main ref={dockRef} className={styles.dock} data-welcome={!showResults && !menuOpen} data-vayn={showVayn}>
        <section id="cli-menu" className={styles.menu} aria-labelledby={upgradeOpen ? "voice-upgrade-heading" : "cli-menu-heading"} hidden={!menuOpen}>
          {upgradeOpen ? <FeatureUpgrade feature="voice commands" /> : <>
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
                }}>{signingOut ? "Logging out…" : "Log out"}</button>
              </li>}
            </ul>
          </>}
        </section>
        {showResults ? (
          <div ref={resultsRef} onSubmitCapture={event => {
            if (pendingCommand && event.target === onboardingFormRef.current) {
              setPendingCommand("");
            }
          }} className={styles.results} role="region" aria-label="Command results">
            {results.map(result => {
              if (result.error) return <CliError key={result.id} text={result.error} />;
              if (result.notice) {
                return (
                  <TypedMessage key={result.id} id={`duplicate-command-notice-${result.id}`} className={styles.commandNotice} text={result.notice} />
                );
              }
              if (result.definition.command === "/plans") return <PlansScreen key={result.id} />;
              if (result.definition.type === "help" || result.definition.type === "addpayment" || result.definition.type === "info") {
                return <GuideScreen key={result.id} definition={result.definition} active={result.id === activeResultId} formRef={result.id === activeResultId ? onboardingFormRef : undefined} />;
              }
              const active = result.id === activeResultId;
              return (
                <OnboardingScreen
                  key={result.id}
                  definition={result.definition}
                  active={active}
                  formRef={active ? onboardingFormRef : undefined}
                  onComplete={() => setResults(previous => previous.map(entry =>
                    entry.id === result.id ? { ...entry, finished: true } : entry
                  ))}
                />
              );
            })}
            {pendingCommand && (
              <section ref={confirmationRef} className={styles.commandScreen} aria-label="Confirmation Dialog">
                <div className={styles.commandIntro}>
                  <p><TextHighlight text="Confirmation Dialog" /></p>
                  <h2>Leave this command?</h2>
                  <ConfirmationChoices onChoose={submitCommand} />
                </div>
              </section>
            )}
          </div>
        ) : <Welcome commandActive={commandActive} isTyping={commandFocused && commandTyping} vaynOpen={showVayn} vaynClosing={vaynClosing} welcomeErased={welcomeErased} onWelcomeErased={setWelcomeErased} />}
          <section ref={commandPanelRef} className={styles.composer} aria-label="Codebanas CLI"
            onClickCapture={event => {
              if (signedIn || !typeboxTrigger || accountButtonRef.current?.contains(event.target) || event.target.closest("[data-composer-toggle]")) return;
              event.preventDefault();
              event.stopPropagation();
              setAccountOpen(true);
            }}
            onKeyDownCapture={event => {
              if (!typeboxTrigger || signedIn || accountButtonRef.current?.contains(event.target) || event.target.closest("[data-composer-toggle]") || event.key === "Tab" || event.key === "Escape" ||
                  event.ctrlKey || event.metaKey || event.altKey ||
                  (event.key.length !== 1 && event.key !== "Enter")) return;
              event.preventDefault();
              event.stopPropagation();
              setAccountOpen(true);
            }}>

            <form className={styles.panel} onSubmit={runCommand}>
              <div className={styles.composerTopRow}>
                <div ref={commandEntryRef} className={styles.commandEntry}>
                  <span className={styles.commandPrefix} data-active={commandFocused && (slashEntered || command.length > 0)} aria-hidden="true">/</span>
                  <div className={styles.commandField} data-command={command}>
                    <textarea
                      className={styles.input}
                      aria-label="Type command"
                      readOnly={!signedIn}
                      placeholder="Type Command"
                      rows={1}
                      value={command}
                      onChange={updateCommand}
                      onCompositionEnd={updateCommand}
                      onKeyDown={event => {
                        if (event.key === "/" && !event.nativeEvent.isComposing &&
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
                      onFocus={() => setCommandFocused(true)}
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
                {hasCommandOutput && (
                  <button
                    className={styles.clearButton}
                    type="button"
                    onClick={clearCli}
                  >
                    <img src="/cli/clear.svg" width="14" height="14" alt="" />
                    <span ref={clearLabelRef}>Clear Screen</span>
                  </button>
                )}
              </div>
              <div className={styles.composerToolbar}>
                <div className={styles.composerAccountActions}>
                  <button
                    className={styles.appsButton}
                    data-composer-toggle
                    type="button"
                    aria-label="Apps menu"
                    aria-controls="cli-menu"
                    aria-expanded={menuView === "menu"}
                    onClick={() => {
                      setVaynOpen(false);
                      setMenuView(menuView === "menu" ? null : "menu");
                      menuButtonRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    <img src="/cli/apps.svg" width="22" height="22" alt="" />
                  </button>

                  <button
                    ref={aiButtonRef}
                    className={styles.aiButton}
                    data-composer-toggle
                    type="button"
                    aria-controls={showVayn ? "vayn-recorder" : undefined}
                    aria-expanded={vaynOpen}
                    aria-label={vaynOpen ? "CLI Mode" : "AI Mode"}
                    onClick={() => {
                      setMenuView(null);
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
                      {vaynOpen ? "/" : <svg width="14" height="14" viewBox="51 140 134 134" fill="currentColor">
                        <path d="M144,207L184.27,187.79L167.77,159.21L131,184.48L134.5,140L101.5,140L105,184.48L68.23,159.21L51.73,187.79L92,207L51.73,226.21L68.23,254.79L105,229.52L101.5,274L134.5,274L131,229.52L167.77,254.79L184.27,226.21Z" />
                      </svg>}
                    </span>
                  </button>
                </div>
                <div className={styles.composerActions}>
                  {command.trim() || running ? (
                    <button className={styles.submit} type="submit" aria-label={running ? "Loading command" : "Run command"} aria-busy={running} disabled={running}>
                      <img className={styles.submitArrow} src="/cli/submit.svg" width="32" height="32" alt="" />
                      <img className={styles.submitSpinner} src="/cli/loading.svg" width="12" height="12" alt="" />
                    </button>
                  ) : (
                    <button
                      ref={voiceButtonRef}
                      className={styles.submit}
                      type="button"
                      aria-label="Voice command"
                      aria-controls="cli-menu"
                      aria-expanded={voiceUpgradeOpen}
                      onClick={() => {
                        setVaynOpen(false);
                        setMenuView("voice");
                        menuButtonRef.current?.focus({ preventScroll: true });
                      }}
                    >
                      <img src="/cli/voice.svg" width="16" height="16" alt="" />
                    </button>
                  )}
                </div>
              </div>
            </form>
            {!signedIn && !menuOpen && <p className={styles.codeAvailability}>
              {availableCodes !== null && <>A total of <strong>{availableCodes.toLocaleString("en-US")}</strong> {availableCodes === 1 ? "code is" : "codes are"} currently available. </>}
              Sign in or create an account to continue.
            </p>}
          </section>
      </main>
      {verificationNotice && <p className={styles.verificationNotice} role="status">{verificationNotice}</p>}
      {previewTools && <AccountPreviewControls screen={previewScreen} onScreenChange={setPreviewScreen} popupTheme={popupTheme}
        onShow={() => setPreviewOpen(true)} triggerEnabled={typeboxTrigger} onTriggerChange={setTypeboxTrigger}
        onLighting={() => {
          setLightingOpen(true);
          if (!showResults && !vaynOpen && !vaynClosing) {
            setMenuView(null);
            setWelcomeErased(false);
            setVaynOpen(true);
          }
        }}
        lightingPanel={lightingOpen ? <LightingSettings lighting={lighting}
          onChange={(key, value) => setLighting(current => ({ ...current, [key]: value }))}
          onReset={() => setLighting(lightingDefaults)}
          onClose={() => setLightingOpen(false)} /> : null} />}
      {previewOpen && popupTheme.loaded && <AccountSheet popupTheme={popupTheme} previewScreen={previewScreen}
        onPreviewScreenChange={setPreviewScreen} onClose={() => setPreviewOpen(false)} />}
      {popupTheme.loaded && !previewOpen && !signedIn && (recoverySession || accountOpen || ((authError || verificationLinkUnavailable || resetLinkUnavailable) && !dismissedAuthError)) && (
        <AccountSheet popupTheme={popupTheme} initialSignIn={accountMode === "login"} onModeChange={openAccountMode} recoverySession={recoverySession} resetLinkUnavailable={resetLinkUnavailable && !dismissedAuthError} unavailableLink={verificationLinkUnavailable && !dismissedAuthError} serverError={dismissedAuthError ? "" : authError}
          onClose={closeAccount} />
      )}
    </>
  );
}

