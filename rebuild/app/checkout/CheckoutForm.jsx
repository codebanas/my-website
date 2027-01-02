"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { saveProfileStyle } from "../ar/profile-style.mjs";
import { PREVIEW_USER_CODE } from "../[code]/user-code.mjs";
import styles from "./checkout.module.css";

const DRAFT_KEY = "banas:checkout:plan-switch";
const STUDIO_RESTORE_KEY = "banas:studio:restore-appearance";

const COUNTRIES = ["United States"];

// Match partial prefixes for immediate feedback, without treating a logo as validation.
const NETWORKS = [
  { id: "visa", name: "Visa", ranges: [["4"]] },
  { id: "mastercard", name: "Mastercard", ranges: [["51", "55"], ["2221", "2720"]] },
  { id: "american-express", name: "American Express", ranges: [["34"], ["37"]] },
  { id: "discover", name: "Discover", ranges: [["6011"], ["622126", "622925"], ["644", "649"], ["65"]] },
];

function matchingNetwork(value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return NETWORKS.find(({ ranges }) =>
    ranges.some(([start, end = start]) => {
      const prefix = digits.slice(0, start.length);
      return prefix >= start.slice(0, prefix.length) && prefix <= end.slice(0, prefix.length);
    })
  );
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

function formatDob(value) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} / ${digits.slice(2, 4)} / ${digits.slice(4)}`;
}

export default function CheckoutForm({ plan, plans = [], from = "pricing", initialName = "", initialEmail = "" }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [dob, setDob] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [country, setCountry] = useState("United States");
  const [zip, setZip] = useState("");
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState("");

  // Consume the draft once. The second Strict Mode effect sees an empty key.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      sessionStorage.removeItem(DRAFT_KEY);
      const draft = JSON.parse(raw);
      if (typeof draft.fullName === "string") setFullName(draft.fullName);
      if (typeof draft.email === "string") setEmail(draft.email);
      if (typeof draft.dob === "string") setDob(draft.dob);
      if (COUNTRIES.includes(draft.country)) setCountry(draft.country);
      if (typeof draft.zip === "string") setZip(draft.zip);
    } catch {
      // Storage may be disabled. Checkout still works without a draft.
    }
  }, []);

  function switchPlan() {
    setCardNumber("");
    setExpiry("");
    setCvc("");
    setErrors({});
    setStatusMessage("");
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ fullName, email, dob, country, zip }));
    } catch {
      // Never block navigation when the browser disallows storage.
    }
  }

  const isFree = plan.id === "free";
  const network = matchingNetwork(cardNumber);
  const numericPrice = Number(String(plan.price).replace(/[^0-9.]/g, "")) || 0;
  const formattedAmount = `$${numericPrice.toFixed(2)}`;

  function clearError(field) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (statusMessage) setStatusMessage("");
  }

  function validateField(field, rawValue) {
    const value = String(rawValue ?? "").trim();
    if (field === "fullName" && !value) {
      return "Enter your full name.";
    }
    if (field === "email") {
      if (!value) return "Enter your email address.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
    }
    if (field === "dob") {
      if (!value) return "Enter your date of birth.";
      const match = value.match(/^(\d{2})\s*\/\s*(\d{2})\s*\/\s*(\d{4})$/);
      if (!match) return "Use MM / DD / YYYY format.";
      const month = Number(match[1]);
      const day = Number(match[2]);
      const year = Number(match[3]);
      const date = new Date(year, month - 1, day);
      const today = new Date();
      if (
        year < 1900 ||
        month < 1 ||
        month > 12 ||
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day ||
        date > today
      ) {
        return "Enter a valid date of birth.";
      }
      const cutoff = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      if (date > cutoff) return "You must be 18 or older to continue.";
    }
    if (!isFree) {
      if (field === "cardNumber") {
        const digits = value.replace(/\D/g, "");
        if (digits.length < 13) return "Enter a valid card number.";
      }
      if (field === "expiry") {
        const match = value.match(/^(\d{2})\s*\/\s*(\d{2})$/);
        if (!match) return "Use MM / YY format.";
        const month = Number(match[1]);
        if (month < 1 || month > 12) return "Enter a valid month (01–12).";
      }
      if (field === "cvc") {
        const digits = value.replace(/\D/g, "");
        if (digits.length < 3) return "Enter a 3- or 4-digit code.";
      }
    }
    if (field === "zip" && !value) {
      return "Enter your ZIP or postal code.";
    }
    return "";
  }

  function handleBlur(field, value) {
    const message = validateField(field, value);
    setErrors((prev) => {
      if (!message) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      return { ...prev, [field]: message };
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const fields = isFree
      ? { fullName, email, dob, zip }
      : { fullName, email, dob, cardNumber, expiry, cvc, zip };

    const nextErrors = {};
    for (const [key, value] of Object.entries(fields)) {
      const msg = validateField(key, value);
      if (msg) nextErrors[key] = msg;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatusMessage("");
      return;
    }

    // Preview-only UI: never transmit or persist card details.
    setCardNumber("");
    setExpiry("");
    setCvc("");
    setStatusMessage("");
    saveProfileStyle(PREVIEW_USER_CODE, plan.id);
    router.push(`/${PREVIEW_USER_CODE}`);
  }

  function closeCheckout() {
    switchPlan();
    if (from === "studio") {
      try {
        sessionStorage.setItem(STUDIO_RESTORE_KEY, "1");
      } catch {
        // Never block navigation when the browser disallows storage.
      }
    }
  }

  return (
    <>
      <div className={styles.topBar}>
        <Link href={from === "studio" ? "/" : "/pricing"} onNavigate={closeCheckout} className={styles.backButton} aria-label="Close checkout" title="Close checkout">
          <span className={styles.backIcon} aria-hidden="true" />
        </Link>
      </div>

      <div className={styles.scrollWrap}>
        <div className={styles.topFade} aria-hidden="true" />
        <div className={styles.scrollArea}>
          <div className={styles.layout} data-free={isFree}>
        <section className={styles.planCol} aria-label="Change Plan">
          <h2 className={styles.title}>Change Plan</h2>
          <div className={styles.planGrid}>
            {plans.map((item) => {
              const active = item.id === plan.id;
              return (
                <div key={item.id} className={styles.planItem}>
                  <div className={styles.planLabelRow}>
                    <span className={styles.planLabel}>{item.name}</span>
                    {item.popular && <span className={styles.popularPill}>MOST POPULAR</span>}
                  </div>
                  <Link
                    href={from === "studio" ? `/checkout?plan=${item.id}&from=studio` : `/checkout?plan=${item.id}`}
                    onNavigate={switchPlan}
                    className={styles.planCard}
                    data-plan={item.id}
                    data-active={active}
                    aria-current={active ? "true" : undefined}
                  >
                    <span className={styles.planSelectCircle} data-active={active} aria-hidden="true">
                      {active && <span className={styles.planSelectTick} />}
                    </span>
                    <div className={styles.planCardPriceRow}>
                      <span className={styles.planCardPrice}>{item.price}</span>
                    </div>
                    <span className={styles.planCardBilling}>
                      {item.id === "free" ? "/no purchase" : "/billed monthly"}
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>

          <ul className={styles.planFeatures} aria-label={`${plan.name} plan features`}>
            {(plan.features ?? []).map((feature, index) => {
              const isObj = typeof feature === "object" && feature !== null;
              return (
                <li key={index} className={styles.planFeatureItem}>
                  <span className={styles.planFeatureTick} aria-hidden="true" />
                  <span>
                    {isObj ? (
                      <>
                        {feature.text}
                        <strong className={styles.planFeatureBold}>{feature.bold}</strong>
                      </>
                    ) : (
                      feature
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <div className={styles.container}>
          <header className={styles.header}>
            <h1 className={styles.title}>Checkout</h1>
            <Link href="/pricing" onNavigate={switchPlan} className={styles.mobileChangePlan}>
              Change Plan
            </Link>
          </header>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="checkout-name">
              Full name
            </label>
            <div className={styles.inputWrap} data-invalid={Boolean(errors.fullName)}>
              <input
                id="checkout-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                placeholder="John Doe"
                className={styles.input}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearError("fullName");
                }}
                onBlur={(e) => handleBlur("fullName", e.target.value)}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "checkout-name-error" : undefined}
              />
            </div>
            {errors.fullName && (
              <p id="checkout-name-error" className={styles.errorText} role="alert">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="checkout-email">
              Email
            </label>
            <div className={styles.inputWrap} data-invalid={Boolean(errors.email)}>
              <input
                id="checkout-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                className={styles.input}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearError("email");
                }}
                onBlur={(e) => handleBlur("email", e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "checkout-email-error" : undefined}
              />
            </div>
            {errors.email && (
              <p id="checkout-email-error" className={styles.errorText} role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="checkout-dob">
              Date of birth
            </label>
            <div className={styles.inputWrap} data-invalid={Boolean(errors.dob)}>
              <input
                id="checkout-dob"
                name="dob"
                type="text"
                inputMode="numeric"
                autoComplete="bday"
                required
                placeholder="MM / DD / YYYY"
                className={styles.input}
                value={dob}
                onChange={(e) => {
                  setDob(formatDob(e.target.value));
                  clearError("dob");
                }}
                onBlur={(e) => handleBlur("dob", e.target.value)}
                aria-invalid={Boolean(errors.dob)}
                aria-describedby={errors.dob ? "checkout-dob-error" : undefined}
              />
            </div>
            {errors.dob && (
              <p id="checkout-dob-error" className={styles.errorText} role="alert">
                {errors.dob}
              </p>
            )}
          </div>

          {!isFree && (
          <>
          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="checkout-card-number">
              Card number
            </label>
            <div className={styles.inputWrap} data-invalid={Boolean(errors.cardNumber)}>
              <input
                id="checkout-card-number"
                name="cardNumber"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="1234 1234 1234 1234"
                className={`${styles.input} ${styles.cardInput}`}
                value={cardNumber}
                onChange={(e) => {
                  setCardNumber(formatCardNumber(e.target.value));
                  clearError("cardNumber");
                }}
                onBlur={(e) => handleBlur("cardNumber", e.target.value)}
                aria-invalid={Boolean(errors.cardNumber)}
                aria-describedby={errors.cardNumber ? "checkout-card-error" : undefined}
              />
              {NETWORKS.map((brand) => (
                <img
                  key={brand.id}
                  className={styles.cardLogo}
                  data-match={network === brand}
                  src={`/cards/${brand.id}.svg`}
                  alt={brand.name}
                  width="32"
                  height="22"
                />
              ))}
            </div>
            {errors.cardNumber && (
              <p id="checkout-card-error" className={styles.errorText} role="alert">
                {errors.cardNumber}
              </p>
            )}
          </div>

          <div className={styles.row}>
            <div className={styles.fieldGroup}>
              <label className={styles.label} htmlFor="checkout-expiry">
                Expiration date
              </label>
              <div className={styles.inputWrap} data-invalid={Boolean(errors.expiry)}>
                <input
                  id="checkout-expiry"
                  name="expiry"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="MM / YY"
                  className={styles.input}
                  value={expiry}
                  onChange={(e) => {
                    setExpiry(formatExpiry(e.target.value));
                    clearError("expiry");
                  }}
                  onBlur={(e) => handleBlur("expiry", e.target.value)}
                  aria-invalid={Boolean(errors.expiry)}
                  aria-describedby={errors.expiry ? "checkout-expiry-error" : undefined}
                />
              </div>
              {errors.expiry && (
                <p id="checkout-expiry-error" className={styles.errorText} role="alert">
                  {errors.expiry}
                </p>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label} htmlFor="checkout-cvc">
                Security code
              </label>
              <div className={styles.inputWrap} data-invalid={Boolean(errors.cvc)}>
                <input
                  id="checkout-cvc"
                  name="cvc"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="CVC"
                  className={`${styles.input} ${styles.inputWithIcon}`}
                  value={cvc}
                  onChange={(e) => {
                    setCvc(e.target.value.replace(/\D/g, "").slice(0, 4));
                    clearError("cvc");
                  }}
                  onBlur={(e) => handleBlur("cvc", e.target.value)}
                  aria-invalid={Boolean(errors.cvc)}
                  aria-describedby={errors.cvc ? "checkout-cvc-error" : undefined}
                />
                <svg className={styles.cvcIcon} viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="1" y="1" width="22" height="16" rx="2.5" />
                  <line x1="1" y1="6" x2="23" y2="6" />
                  <text x="12" y="13.5" fontSize="6" fill="currentColor" stroke="none" textAnchor="middle">123</text>
                </svg>
              </div>
              {errors.cvc && (
                <p id="checkout-cvc-error" className={styles.errorText} role="alert">
                  {errors.cvc}
                </p>
              )}
            </div>
          </div>
          </>
          )}

          <div className={`${styles.row} ${styles.billingRow}`}>
            <div className={styles.fieldGroup}>
              <label className={styles.label} htmlFor="checkout-country">
                Country
              </label>
              <div className={styles.inputWrap}>
                <select
                  id="checkout-country"
                  name="country"
                  className={styles.select}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                >
                  {COUNTRIES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <svg className={styles.selectChevron} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                  <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label} htmlFor="checkout-zip">
                ZIP code
              </label>
              <div className={styles.inputWrap} data-invalid={Boolean(errors.zip)}>
                <input
                  id="checkout-zip"
                  name="zip"
                  type="text"
                  autoComplete="postal-code"
                  placeholder="12345"
                  className={styles.input}
                  value={zip}
                  onChange={(e) => {
                    setZip(e.target.value);
                    clearError("zip");
                  }}
                  onBlur={(e) => handleBlur("zip", e.target.value)}
                  aria-invalid={Boolean(errors.zip)}
                  aria-describedby={errors.zip ? "checkout-zip-error" : undefined}
                />
              </div>
              {errors.zip && (
                <p id="checkout-zip-error" className={styles.errorText} role="alert">
                  {errors.zip}
                </p>
              )}
            </div>
          </div>

          {statusMessage && (
            <p className={styles.feedbackBanner} role="status">
              {statusMessage}
            </p>
          )}

          <button type="submit" className={styles.submitButton} data-plan={plan.id}>
            {isFree ? "Start with Banas Free" : `Subscribe to Banas ${plan.name}`}
          </button>

          <p className={styles.footerNote}>
            {isFree
              ? "Upgrade anytime to unlock more ways to personalize Banas."
              : `Tax: $0.00 · Total: ${formattedAmount} / month. Local taxes may apply at checkout.`}
          </p>
        </form>
        </div>
          </div>
        </div>
      </div>
    </>
  );
}
