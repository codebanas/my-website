"use client";

import { useState } from "react";
import styles from "./checkout.module.css";

const METHODS = [
  { id: "card", label: "Card" },
  { id: "bank", label: "Bank" },
  { id: "gpay", label: "Google Pay" },
  { id: "cashapp", label: "Cash App Pay" },
];

const COUNTRIES = [
  "United States",
  "Canada",
  "United Kingdom",
  "Australia",
  "Germany",
  "France",
  "Jamaica",
  "Other",
];

function MethodIcon({ id }) {
  if (id === "card") {
    return (
      <svg className={styles.methodIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    );
  }
  if (id === "bank") {
    return (
      <svg className={styles.methodIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 10l9-6 9 6" />
        <path d="M5 10v8M9 10v8M15 10v8M19 10v8" />
        <line x1="3" y1="19" x2="21" y2="19" />
      </svg>
    );
  }
  if (id === "gpay") {
    return (
      <svg className={styles.methodIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="3" />
        <circle cx="9" cy="12" r="2.2" />
        <path d="M14 14v-4h1.5a1.25 1.25 0 0 1 0 2.5H14" />
      </svg>
    );
  }
  return (
    <svg className={styles.methodIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 7.5v9M14.5 9.8c0-.9-1.1-1.6-2.5-1.6s-2.5.7-2.5 1.6c0 1 .9 1.4 2.5 1.8s2.5.8 2.5 1.9c0 1-1.1 1.7-2.5 1.7s-2.5-.7-2.5-1.7" />
    </svg>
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

export default function CheckoutForm({ plan, initialName = "", initialEmail = "" }) {
  const [method, setMethod] = useState("card");
  const [fullName, setFullName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [country, setCountry] = useState("United States");
  const [zip, setZip] = useState("");
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState("");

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
    if (field === "email") {
      if (!value) return "Enter your email address.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
    }
    if (method === "card") {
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
    const fields =
      method === "card"
        ? { email, cardNumber, expiry, cvc, zip }
        : { email, zip };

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
    setStatusMessage(
      `Checkout UI preview ready for Banas ${plan.name} (${formattedAmount} / month). Live Stripe billing is not connected yet, and no card data was sent or saved.`
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="checkout-name">
          Full name <span className={styles.optional}>(optional)</span>
        </label>
        <div className={styles.inputWrap}>
          <input
            id="checkout-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="John Doe"
            className={styles.input}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError("fullName");
            }}
          />
        </div>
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
        <span className={styles.label} id="checkout-method-label">
          Payment method
        </span>
        <div className={styles.methodGrid} role="radiogroup" aria-labelledby="checkout-method-label">
          {METHODS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={method === item.id}
              className={styles.methodTile}
              onClick={() => {
                setMethod(item.id);
                setErrors({});
                setStatusMessage("");
              }}
            >
              <MethodIcon id={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {method === "card" ? (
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
                className={`${styles.input} ${styles.inputWithNetworks}`}
                value={cardNumber}
                onChange={(e) => {
                  setCardNumber(formatCardNumber(e.target.value));
                  clearError("cardNumber");
                }}
                onBlur={(e) => handleBlur("cardNumber", e.target.value)}
                aria-invalid={Boolean(errors.cardNumber)}
                aria-describedby={errors.cardNumber ? "checkout-card-error" : undefined}
              />
              <div className={styles.cardNetworks} aria-hidden="true">
                <span className={styles.networkChip}>VISA</span>
                <span className={styles.networkChip}>MC</span>
                <span className={styles.networkChip}>AMEX</span>
                <span className={styles.networkChip}>DISC</span>
              </div>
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
      ) : (
        <p className={styles.walletNote}>
          {method === "bank" && "You’ll securely link your bank account when live Stripe billing is enabled."}
          {method === "gpay" && "Google Pay will open securely when live Stripe billing is enabled."}
          {method === "cashapp" && "Cash App Pay will open securely when live Stripe billing is enabled."}
        </p>
      )}

      <div className={styles.row}>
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

      <section className={styles.summary} aria-label="Order summary">
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Subtotal</span>
          <span className={styles.summaryValue}>{formattedAmount}</span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.summaryLabel}>Tax</span>
          <span className={styles.summaryValue}>$0.00</span>
        </div>
        <div className={styles.summaryDivider} />
        <div className={styles.summaryRow}>
          <span className={styles.summaryTotalLabel}>Total</span>
          <span className={styles.summaryTotalValue}>
            {formattedAmount} <span className={styles.summaryCadence}>/ month</span>
          </span>
        </div>
      </section>

      {statusMessage && (
        <p className={styles.feedbackBanner} role="status">
          {statusMessage}
        </p>
      )}

      <button type="submit" className={styles.submitButton}>
        Subscribe to Banas {plan.name}
      </button>

      <p className={styles.previewNote}>
        Preview checkout UI — test data only. Card fields are never sent or saved.
      </p>
    </form>
  );
}
