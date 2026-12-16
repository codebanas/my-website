"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./account-sheet.module.css";

const authUrl = "https://mzfeyfnshuvtscfqwtud.supabase.co/auth/v1";
const publicKey = "sb_publishable_E7jf_ZXQvNl7ul_kPgsooQ_jo2EpEpK";
const verifierKey = "codebanas-auth-verifier";
const sessionKey = "codebanas-auth-session";

async function authRequest(path, { method = "GET", body, token } = {}) {
  const response = await fetch(authUrl + path, {
    method,
    headers: {
      apikey: publicKey,
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.msg || result.message || result.error_description || "Account request failed. Try again.");
    error.code = result.error_code || result.code;
    error.status = response.status;
    throw error;
  }
  return result;
}

async function createAccount(email, password) {
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const redirect = new URL("/", window.location.origin);
  localStorage.setItem(verifierKey, verifier);
  return authRequest("/signup?redirect_to=" + encodeURIComponent(redirect.href), {
    method: "POST",
    body: { email, password, code_challenge: challenge, code_challenge_method: "s256" },
  });
}

function rememberSession(session) {
  const saved = {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: Date.now() + session.expires_in * 1000,
  };
  localStorage.setItem(sessionKey, JSON.stringify(saved));
  return saved;
}

async function currentSession(stored) {
  if (stored.expires_at > Date.now() + 30000) return stored;
  const session = await authRequest("/token?grant_type=refresh_token", {
    method: "POST", body: { refresh_token: stored.refresh_token },
  });
  return rememberSession(session);
}

export function useAccount() {
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const started = useRef(false);

  async function acceptSession(session) {
    const stored = rememberSession(session);
    setUser(session.user || await authRequest("/user", { token: stored.access_token }));
    setAuthError("");
  }

  async function verifyPhone(phone, code) {
    const saved = JSON.parse(localStorage.getItem(sessionKey));
    if (!saved) throw new Error("Your session expired. Reopen Codebanas and sign in again.");
    const stored = await currentSession(saved);
    const result = await authRequest("/verify", {
      method: "POST", token: stored.access_token,
      body: { phone, token: code, type: "phone_change" },
    });
    if (result.access_token) rememberSession(result);
    const verified = await authRequest("/user", { token: result.access_token || stored.access_token });
    if (!verified.phone_confirmed_at || verified.phone?.replace(/^\+/, "") !== phone.slice(1)) {
      throw new Error("Your number hasn’t been verified. Request a new code and try again.");
    }
    setUser(verified);
    setAuthError("");
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function restore() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const verifier = localStorage.getItem(verifierKey);
      const failure = url.searchParams.get("error") || new URLSearchParams(url.hash.slice(1)).get("error");
      if (verifier && (code || failure)) {
        for (const key of ["code", "error", "error_code", "error_description"]) url.searchParams.delete(key);
        if (failure) url.hash = "";
        history.replaceState(history.state, "", url);
        localStorage.removeItem(verifierKey);
        if (failure) throw new Error("This confirmation link couldn’t be used. Try signing in after confirming your email.");
        const session = await authRequest("/token?grant_type=pkce", {
          method: "POST", body: { auth_code: code, code_verifier: verifier },
        });
        await acceptSession(session);
        return;
      }
      const saved = JSON.parse(localStorage.getItem(sessionKey) || "null");
      if (!saved?.refresh_token) return;
      const session = await currentSession(saved);
      setUser(await authRequest("/user", { token: session.access_token }));
    }
    restore().catch(error => {
      if (error.status === 401 || error.status === 400) localStorage.removeItem(sessionKey);
      setAuthError(error.message || "Sign-in couldn’t finish. Please try again.");
    });
  }, []);

  return { signedIn: Boolean(user?.email_confirmed_at && user?.phone_confirmed_at), user, authError, acceptSession, verifyPhone };
}

const titles = {
  email: "Create your account",
  password: "Set your password",
  confirmation: "Check your email",
  phone: "Verify your mobile number",
  code: "Enter your verification code",
  signin: "Sign in to Codebanas",
};
const descriptions = {
  email: "Enter your email address to get started.",
  password: "Use at least 8 characters.",
  phone: "We’ll text you a six-digit code.",
  signin: "Use the email and password for your account.",
};

export default function AccountSheet({ composerRef, account, serverError, onClose }) {
  const dialog = useRef(null);
  const title = useRef(null);
  const lastStep = useRef(null);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(serverError);
  const activeStep = account.user && step !== "code" ? "phone" : step;
  const stepIndex = { email: 0, password: 1, confirmation: 2, phone: 3, code: 3 }[activeStep];

  useEffect(() => {
    const sheet = dialog.current;
    const panel = composerRef.current?.querySelector("form");
    const resize = () => {
      if (panel) sheet.style.setProperty("--composer-width", panel.getBoundingClientRect().width + "px");
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (panel) observer.observe(panel);
    sheet.showModal();
    return () => {
      observer.disconnect();
      if (sheet.open) sheet.close();
    };
  }, [composerRef]);

  function dismiss() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else setClosing(true);
  }

  useEffect(() => {
    if (lastStep.current && lastStep.current !== activeStep) title.current?.focus({ preventScroll: true });
    lastStep.current = activeStep;
  }, [activeStep]);

  function goTo(next) {
    setError("");
    if (next !== "password" && next !== "signin") {
      setPassword("");
      setConfirmation("");
    }
    setStep(next);
  }

  async function sendCode() {
    const phone = number.replace(/[\s().-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error("Enter a mobile number with its country code, such as +1 for the US.");
    const saved = JSON.parse(localStorage.getItem(sessionKey));
    if (!saved) throw new Error("Your session expired. Reopen Codebanas and sign in again.");
    const session = await currentSession(saved);
    try {
      await authRequest("/user", { method: "PUT", token: session.access_token, body: { phone, channel: "sms" } });
    } catch (failure) {
      if (failure.code === "phone_provider_disabled" || failure.code === "sms_send_failed" || /SMS provider/i.test(failure.message)) {
        throw new Error("Codebanas couldn’t send a text right now. Please try again later.");
      }
      throw failure;
    }
    setNumber(phone);
    setCode("");
    goTo("code");
  }

  async function submit(event) {
    event.preventDefault();
    if (pending || closing) return;
    setError("");
    if (activeStep === "email") {
      setEmail(email.trim());
      goTo("password");
      return;
    }
    if (activeStep === "password" && password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }
    setPending(true);
    try {
      switch (activeStep) {
        case "password": {
          const result = await createAccount(email, password);
          if (result.access_token) await account.acceptSession(result);
          goTo(result.access_token ? "phone" : "confirmation");
          break;
        }
        case "signin": {
          const result = await authRequest("/token?grant_type=password", {
            method: "POST", body: { email: email.trim(), password },
          });
          await account.acceptSession(result);
          goTo("phone");
          break;
        }
        case "phone":
          await sendCode();
          break;
        case "code":
          await account.verifyPhone(number, code);
          break;
      }
    } catch (failure) {
      setError(failure.code === "email_not_confirmed"
        ? "Confirm your email from the link we sent, then sign in again."
        : failure.message || "Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} className={styles.sheet} aria-labelledby="account-title" data-closing={closing}
      onAnimationEnd={event => { if (closing && event.target === event.currentTarget) onClose(); }}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) {
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dismiss();
      } }}>
      <div className={styles.layout}>
        <div className={styles.art} aria-hidden="true" />
        <button type="button" className={styles.close} autoFocus onClick={dismiss} aria-label="Close account window">×</button>
        <section className={styles.body}>
          <header>
            {stepIndex !== undefined && <ol className={styles.progress} aria-label="Account setup progress">
              {["Email", "Password", "Confirm", "Phone"].map((label, index) => (
                <li key={label} aria-current={index === stepIndex ? "step" : undefined}
                  data-complete={index < stepIndex}>{label}</li>
              ))}
            </ol>}
            <h2 id="account-title" ref={title} tabIndex={-1}>{titles[activeStep]}</h2>
            {descriptions[activeStep] && <p>{descriptions[activeStep]}</p>}
            {activeStep === "confirmation" && <p>Open the confirmation link sent to <strong>{email}</strong> in this browser to continue.</p>}
            {activeStep === "code" && <p>Enter the code sent to <strong>{number}</strong>.</p>}
          </header>
          {activeStep !== "confirmation" && <form className={styles.form} onSubmit={submit} aria-busy={pending}>
            {(activeStep === "email" || activeStep === "signin") && <>
              <label htmlFor="account-email">Email</label>
              <input id="account-email" name="email" type="email" autoComplete="email" placeholder="you@example.com"
                required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
            </>}
            {(activeStep === "password" || activeStep === "signin") && <>
              {activeStep === "password" && <p className={styles.accountEmail}>{email}</p>}
              <label htmlFor="account-password">Password</label>
              <input id="account-password" name="password" type="password"
                autoComplete={activeStep === "signin" ? "current-password" : "new-password"}
                required minLength={activeStep === "password" ? 8 : undefined}
                value={password} onChange={event => setPassword(event.target.value)} />
            </>}
            {activeStep === "password" && <>
              <label htmlFor="account-confirm">Confirm password</label>
              <input id="account-confirm" name="confirm-password" type="password" autoComplete="new-password"
                required minLength={8} value={confirmation} onChange={event => setConfirmation(event.target.value)} />
            </>}
            {activeStep === "phone" && <>
              <label htmlFor="account-phone">Mobile number</label>
              <input id="account-phone" name="phone" type="tel" autoComplete="tel" placeholder="+1 555 123 4567"
                required maxLength={24} value={number} onChange={event => setNumber(event.target.value)} />
              <p className={styles.hint}>Include your country code.</p>
            </>}
            {activeStep === "code" && <>
              <label htmlFor="account-code">SMS code</label>
              <input id="account-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
                required pattern="[0-9]{6}" maxLength={6} value={code}
                onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ""))} />
            </>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={styles.primary} disabled={pending || closing}>
              {pending ? "Please wait…" : {
                email: "Continue", password: "Create an account", signin: "Sign in", phone: "Send code", code: "Verify number",
              }[activeStep]}
            </button>
          </form>}
          <div className={styles.secondary}>
            {activeStep === "email" && <button type="button" onClick={() => goTo("signin")}>Already have an account? <strong>Sign in</strong></button>}
            {activeStep === "signin" && <button type="button" disabled={pending} onClick={() => goTo("email")}>Create an account</button>}
            {activeStep === "password" && <button type="button" disabled={pending} onClick={() => goTo("email")}>Change email</button>}
            {activeStep === "confirmation" && <button type="button" onClick={() => goTo("signin")}>Already confirmed? <strong>Sign in</strong></button>}
            {activeStep === "code" && <>
              <button type="button" disabled={pending} onClick={() => goTo("phone")}>Change number</button>
              <button type="button" disabled={pending} onClick={async () => {
                setError("");
                setPending(true);
                try { await sendCode(); }
                catch (failure) { setError(failure.message); }
                finally { setPending(false); }
              }}>Resend code</button>
            </>}
          </div>
          {(activeStep === "email" || activeStep === "password") && <footer className={styles.note}>
            By using the Codebanas CLI, you agree to the <strong>Terms of Use</strong>.
            {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
          </footer>}
        </section>
      </div>
    </dialog>
  );
}
