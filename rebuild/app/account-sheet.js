"use client";

import { useEffect, useRef, useState } from "react";
import BrandMark from "./brand-mark";
import styles from "./account-sheet.module.css";

const authUrl = "https://mzfeyfnshuvtscfqwtud.supabase.co/auth/v1";
const publicKey = "sb_publishable_E7jf_ZXQvNl7ul_kPgsooQ_jo2EpEpK";
const verifierKey = "codebanas-auth-verifier";
const recoveryVerifierKey = "codebanas-recovery-verifier";
const sessionKey = "codebanas-auth-session";
const confirmationKey = "codebanas-pending-confirmation";
const resendDelay = 60000;
const inboxes = {
  "gmail.com": "https://mail.google.com/",
  "googlemail.com": "https://mail.google.com/",
  "outlook.com": "https://outlook.live.com/mail/",
  "hotmail.com": "https://outlook.live.com/mail/",
  "live.com": "https://outlook.live.com/mail/",
  "yahoo.com": "https://mail.yahoo.com/",
  "icloud.com": "https://www.icloud.com/mail/",
  "proton.me": "https://mail.proton.me/",
  "protonmail.com": "https://mail.proton.me/",
};

function readConfirmation() {
  try {
    const saved = JSON.parse(localStorage.getItem(confirmationKey));
    return typeof saved?.email === "string" && Number.isFinite(saved.resendAt) ? saved : null;
  } catch {
    return null;
  }
}

async function authRequest(path, body, token, method = "POST") {
  const response = await fetch(authUrl + path, {
    headers: { apikey: publicKey, "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    ...(body && { method, body: JSON.stringify(body) }),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.msg || result.message || result.error_description || "Account request failed. Try again.");
    error.code = result.error_code || result.code;
    throw error;
  }
  return result;
}

async function startAuth(provider, email, password, resend = false, recover = false) {
  if (provider) {
    const settings = await authRequest("/settings");
    if (!settings.external?.[provider]) {
      throw new Error(`${provider === "google" ? "Google" : "Apple"} sign-in isn’t available yet. You can continue with email.`);
    }
  }
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const redirect = new URL("/", window.location.origin);
  if (recover) redirect.searchParams.set("recovery", "1");
  if (provider) {
    localStorage.setItem(verifierKey, verifier);
    const params = new URLSearchParams({
      provider, redirect_to: redirect.href, code_challenge: challenge, code_challenge_method: "s256",
    });
    window.location.assign(authUrl + "/authorize?" + params);
    return;
  }
  const challengeFields = { code_challenge: challenge, code_challenge_method: "s256" };
  const redirectQuery = "?redirect_to=" + encodeURIComponent(redirect.href);
  const result = recover
    ? await authRequest("/recover" + redirectQuery, { email, ...challengeFields })
    : resend
    ? await authRequest("/resend" + redirectQuery, { type: "signup", email, ...challengeFields })
    : password
      ? await authRequest("/signup" + redirectQuery, { email, password, ...challengeFields })
      : await authRequest("/otp" + redirectQuery, { email, create_user: false, ...challengeFields });
  localStorage.setItem(verifierKey, verifier);
  if (recover) localStorage.setItem(recoveryVerifierKey, verifier);
  return result;
}

function rememberSession(session) {
  localStorage.removeItem(confirmationKey);
  localStorage.setItem(sessionKey, JSON.stringify({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: Date.now() + session.expires_in * 1000,
  }));
}

export async function signOutAccount() {
  let accessToken;
  try {
    accessToken = JSON.parse(localStorage.getItem(sessionKey))?.access_token;
  } catch {
    // A malformed session can still be cleared locally.
  }
  for (const key of [sessionKey, verifierKey, recoveryVerifierKey, confirmationKey]) {
    localStorage.removeItem(key);
  }
  if (accessToken) {
    try {
      await fetch(authUrl + "/logout?scope=local", {
        method: "POST",
        headers: { apikey: publicKey, Authorization: "Bearer " + accessToken },
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // Finish clearing this browser if Supabase is unreachable.
    }
  }
  window.location.replace("/");
}

export function useAccount() {
  const [signedIn, setSignedIn] = useState(false);
  const [authError, setAuthError] = useState("");
  const [verificationLinkUnavailable, setVerificationLinkUnavailable] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState("");
  const [resetLinkUnavailable, setResetLinkUnavailable] = useState(false);
  const [recoverySession, setRecoverySession] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function restore() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const verifier = localStorage.getItem(verifierKey);
      const recoveryVerifier = localStorage.getItem(recoveryVerifierKey);
      const markedRecovery = url.searchParams.get("recovery") === "1";
      const isRecovery = markedRecovery || Boolean(verifier && recoveryVerifier === verifier);
      const hash = new URLSearchParams(url.hash.slice(1));
      const failure = url.searchParams.get("error_code") || hash.get("error_code") ||
        url.searchParams.get("error") || hash.get("error");
      const unavailableLink = failure === "otp_expired" || Boolean(code && !verifier);
      if (code || unavailableLink || markedRecovery || (failure && verifier)) {
        for (const key of ["code", "error", "error_code", "error_description", "recovery"]) url.searchParams.delete(key);
        if (failure) url.hash = "";
        history.replaceState(history.state, "", url);
      }
      if (isRecovery && (markedRecovery || code || failure) &&
          (failure || !code || !verifier || verifier !== recoveryVerifier)) {
        setResetLinkUnavailable(true);
        return;
      }
      if (code && verifier && !failure) {
        try {
          const session = await authRequest("/token?grant_type=pkce", { auth_code: code, code_verifier: verifier });
          localStorage.removeItem(verifierKey);
          if (localStorage.getItem(recoveryVerifierKey) === verifier) {
            localStorage.removeItem(recoveryVerifierKey);
            setRecoverySession(session);
            return;
          }
          rememberSession(session);
          setSignedIn(true);
          return;
        } catch {
          if (isRecovery) setResetLinkUnavailable(true);
          else await recoverUnavailableLink();
          return;
        }
      }
      if (unavailableLink) {
        await recoverUnavailableLink();
        return;
      }
      if (failure && verifier) throw new Error("Sign-in couldn’t finish. Please try again.");
      if (await restoreSession()) setSignedIn(true);
    }

    async function restoreSession() {
      const stored = JSON.parse(localStorage.getItem(sessionKey) || "null");
      if (!stored?.refresh_token) return null;
      if (stored.expires_at > Date.now()) return stored;
      const session = await authRequest("/token?grant_type=refresh_token", { refresh_token: stored.refresh_token });
      rememberSession(session);
      return session;
    }

    async function recoverUnavailableLink() {
      try {
        const session = await restoreSession();
        if (session) {
          const user = await authRequest("/user", undefined, session.access_token);
          if (user.email_confirmed_at) {
            localStorage.removeItem(confirmationKey);
            setSignedIn(true);
            setVerificationNotice("Your email is already verified.");
            return;
          }
        }
      } catch {
        // Offer the sign-in route when the saved session no longer works.
      }
      setVerificationLinkUnavailable(true);
    }
    restore().catch(error => {
      localStorage.removeItem(sessionKey);
      setAuthError(error.message || "Sign-in couldn’t finish. Please try again.");
    });
  }, []);

  return { signedIn, authError, verificationLinkUnavailable, verificationNotice, recoverySession, resetLinkUnavailable };
}

const previewScreens = {
  "signup-email": "Sign up · Email",
  "signup-password": "Sign up · Password",
  "confirm-email": "Sign up · Check your email",
  "unavailable-link": "Sign up · Link used or expired",
  "login-email": "Sign in · Email",
  "login-password": "Sign in · Password",
  "forgot-password": "Sign in · Forgot password",
  "recovery-sent": "Sign in · Reset link sent",
  "reset-password": "Sign in · Reset password",
  "expired-reset": "Sign in · Reset link expired",
  "password-updated": "Sign in · Password updated",
};

export function AccountPreviewControls({ screen, onScreenChange, onShow, triggerEnabled, onTriggerChange }) {
  return (
    <div className={styles.previewControls} data-floating={Boolean(onShow)} aria-label="Onboarding preview">
      <label>
        Preview screen
        <select value={screen} onChange={event => onScreenChange(event.target.value)}>
          {Object.entries(previewScreens).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {onShow && <>
        <label><input type="checkbox" checked={triggerEnabled} onChange={event => onTriggerChange(event.target.checked)} /> Open on typebox click</label>
        <button type="button" onClick={onShow}>Show popup</button>
      </>}
    </div>
  );
}

const previewConfirmation = { email: "you@example.com", resendAt: 0 };

function RecoveryStatus({ error = false }) {
  return (
    <header className={styles.recoveryStatus} data-tone={error ? "error" : "success"}>
      <svg className={styles.recoveryFace} width="48" height="30" viewBox="0 0 116 71" fill="currentColor" aria-hidden="true">
        {error ? <>
          <path d="M116 44.8558L0.00251659 44.8558L0.0025177 70.3596L9.71213 70.3596L9.71213 56.6368L106.29 56.6368L106.29 70.3596L116 70.3596L116 44.8558Z" />
          <path d="M28.6256 31.9897C29.7265 31.5319 44.04 17.8489 45.979 16.0356C40.5073 10.7413 34.5283 5.3499 28.9247 0.130249C28.2187 0.157406 23.7917 4.57602 23 5.32656L34.4834 16.0282L23.002 26.7878L28.6256 31.9897Z" />
          <path d="M87.0435 32C87.7581 31.7913 92.1277 27.523 92.938 26.7604C89.0719 23.2216 85.2393 19.652 81.4407 16.0522C84.6298 12.7715 89.4736 8.49989 92.9136 5.29933C91.0087 3.55293 89.1259 1.78634 87.2658 0C86.5793 0.397264 82.8742 3.92349 82.0558 4.68705C78.0073 8.44535 73.9823 12.2247 69.9805 16.0252C71.7668 17.9344 74.332 20.1831 76.292 21.9997L87.0435 32Z" />
        </> : <>
          <path d="M-0.00139773 35.5973C-0.00139758 38.9566 0.258109 42.1006 0.777114 45.0292C1.20962 47.9578 2.07462 50.5419 3.37214 52.7814C4.66965 54.9348 6.52941 56.6144 8.95143 57.8203C11.2869 59.0262 14.3145 59.6292 18.034 59.6291L44.633 59.6291C46.536 59.6291 48.0498 60.189 49.1743 61.3088C50.2988 62.4286 51.0773 63.8929 51.5098 65.7017C52.0288 67.4244 52.2883 69.1902 52.2883 70.999L63.5767 70.999C63.5767 69.1902 63.8362 67.4244 64.3552 65.7017C64.8742 63.8929 65.6959 62.4286 66.8204 61.3088C67.9449 60.189 69.4587 59.6291 71.3617 59.6291L97.9607 59.6291C101.68 59.6291 104.708 59.0262 107.043 57.8203C109.465 56.6144 111.325 54.9348 112.623 52.7814C113.92 50.5418 114.785 47.9578 115.218 45.0292C115.737 42.1006 115.996 38.9566 115.996 35.5973L107.822 35.5973C107.822 37.2339 107.606 38.9566 107.173 40.7655C106.741 42.5743 105.919 44.1678 104.708 45.546C103.583 46.838 101.896 47.5271 99.6475 47.6132L72.3997 48.6469C68.0747 48.733 64.7012 49.8097 62.2791 51.877C59.8571 53.8581 58.6461 57.4327 58.6461 62.6008L57.3486 62.6008C57.3486 59.0693 56.7863 56.3129 55.6618 54.3318C54.5373 52.3507 52.9371 50.9295 50.861 50.0681C48.8715 49.2068 46.4062 48.733 43.4652 48.6469L16.3473 47.6132C14.0982 47.5271 12.4115 46.838 11.2869 45.546C10.0759 44.254 9.25419 42.7035 8.82168 40.8947C8.38917 39.0858 8.17293 37.3201 8.17293 35.5973L-0.00139773 35.5973Z" />
          <path d="M73.3775 7.62939e-06L89.7474 0.0346059C89.8605 12.4283 92.1188 22.3664 80.707 29.9511C79.5067 30.6431 78.1239 31.3008 76.8799 31.9281L73.3739 25.0657C75.7234 23.7579 82.6296 19.4808 80.8456 16.1389C79.4994 15.5991 75.0813 15.8348 73.3666 15.8576C73.3119 10.573 73.3155 5.28461 73.3775 7.62939e-06Z" />
          <path d="M25 0.0487154C30.5162 0.000431629 36.0324 0.00614223 41.5523 0.0662118C41.5888 12.8652 43.8069 22.3851 32.2565 30.0763L28.6921 32C27.448 29.7075 26.2806 27.3693 25.1897 24.9932C27.2583 23.8944 34.8103 19.0052 32.5921 16.0968C31.0197 15.5037 26.9373 15.8116 25.0365 15.8649L25 0.0487154Z" />
        </>}
      </svg>
      <div className={styles.recoveryBubble}>
        <h2 id="account-title">{error ? "Reset link expired" : "Password updated"}</h2>
        <p>{error ? "This password reset link is invalid or has expired." : "Your new password is ready to use."}</p>
      </div>
    </header>
  );
}

function PasswordVisibility({ id, visible, onToggle }) {
  const fieldName = id === "account-password" ? "new password" : "confirm password";
  return (
    <button type="button" className={styles.eyeButton} data-preview-interactive
      aria-controls={id} aria-label={`${visible ? "Hide" : "Show"} ${fieldName}`} onClick={onToggle}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.5" />
        {visible && <path d="m3 3 18 18" />}
      </svg>
    </button>
  );
}

export default function AccountSheet({ composerRef, initialSignIn = false, onModeChange, serverError, unavailableLink = false, recoverySession: liveRecoverySession, resetLinkUnavailable = false, onClose, previewScreen, onPreviewScreenChange }) {
  const dialog = useRef(null);
  const previewPicker = useRef(null);
  const [closing, setClosing] = useState(false);
  const [email, setEmail] = useState("");
  const isPreview = Boolean(previewScreen);
  const recoverySession = isPreview ? previewScreen === "reset-password" : liveRecoverySession;
  const signIn = isPreview ? previewScreen.startsWith("login-") : initialSignIn;
  const previousMode = useRef(signIn);
  const [livePasswordStep, setPasswordStep] = useState(Boolean(recoverySession));
  const passwordStep = isPreview ? (["signup-password", "login-password", "reset-password"].includes(previewScreen)) : livePasswordStep;
  const [livePasswordReset, setPasswordReset] = useState(false);
  const passwordReset = isPreview ? (previewScreen === "password-updated") : livePasswordReset;
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [liveEmailConfirmation, setEmailConfirmation] = useState(null);
  const emailConfirmation = isPreview ? (["confirm-email", "unavailable-link"].includes(previewScreen) ? previewConfirmation : null) : liveEmailConfirmation;
  const [liveShowUnavailableLink, setShowUnavailableLink] = useState(unavailableLink);
  const showUnavailableLink = isPreview ? (previewScreen === "unavailable-link") : liveShowUnavailableLink;
  const [resendSeconds, setResendSeconds] = useState(0);
  const confirmationTitle = useRef(null);
  const emailField = useRef(null);
  const passwordField = useRef(null);

  const [pending, setPending] = useState("");
  const [message, setMessage] = useState("");
  const [liveRecoveryView, setRecoveryView] = useState(resetLinkUnavailable ? "expired" : null);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetRequest, setResetRequest] = useState(null);
  const [resetSeconds, setResetSeconds] = useState(0);
  const resetTitle = useRef(null);
  const recoveryView = isPreview
    ? { "forgot-password": "request", "recovery-sent": "sent", "expired-reset": "expired" }[previewScreen]
    : liveRecoveryView;
  const [error, setError] = useState(serverError);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isPreview && passwordStep && !recoveryView) passwordField.current?.focus({ preventScroll: true });
  }, [isPreview, passwordStep, recoveryView]);

  useEffect(() => {
    const sheet = dialog.current;
    const panel = composerRef.current?.querySelector("form");
    const resize = () => {
      if (!panel) return;
      const bounds = panel.getBoundingClientRect();
      sheet.style.setProperty("--composer-width", `${bounds.width}px`);
      sheet.style.setProperty("--composer-bottom", `${Math.max(0, window.innerHeight - bounds.bottom)}px`);
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (panel) observer.observe(panel);
    const viewport = window.visualViewport;
    window.addEventListener("resize", resize);
    viewport?.addEventListener("resize", resize);
    sheet.showModal();
    const picker = previewPicker.current;
    picker?.showPopover();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      viewport?.removeEventListener("resize", resize);
      picker?.hidePopover();
      if (sheet.open) sheet.close();
    };
  }, [composerRef]);

  useEffect(() => {
    if (isPreview) return;
    const saved = recoverySession ? null : readConfirmation();
    if (saved) {
      setEmail(current => current || saved.email);
      if (!initialSignIn) setEmailConfirmation(saved);
    }
  }, [initialSignIn, recoverySession, isPreview]);

  useEffect(() => {
    if (isPreview || previousMode.current === signIn) return;
    previousMode.current = signIn;
    setRecoveryView(null);
    setFieldErrors({});
    setPasswordStep(false);
    setPassword("");
    setConfirmation("");
    setShowUnavailableLink(false);
    setEmailConfirmation(null);
    setError("");
    setMessage("");
  }, [signIn, isPreview]);

  useEffect(() => {
    if (isPreview) return;
    if (recoveryView === "request") emailField.current?.focus({ preventScroll: true });
    if (recoveryView === "sent") resetTitle.current?.focus({ preventScroll: true });
  }, [isPreview, recoveryView]);

  useEffect(() => {
    if (recoveryView !== "sent" || !resetRequest) return;
    function tick() {
      setResetSeconds(Math.max(0, Math.ceil((resetRequest.resendAt - Date.now()) / 1000)));
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [recoveryView, resetRequest]);

  useEffect(() => {
    if (resetLinkUnavailable) setRecoveryView("expired");
  }, [resetLinkUnavailable]);

  function switchMode(event, mode) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (pending || closing) return;
    onModeChange(mode);
  }

  useEffect(() => {
    if (!emailConfirmation) return;
    function tick() {
      setResendSeconds(Math.max(0, Math.ceil((emailConfirmation.resendAt - Date.now()) / 1000)));
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [emailConfirmation]);

  useEffect(() => {
    if (!isPreview && emailConfirmation) confirmationTitle.current?.focus({ preventScroll: true });
  }, [isPreview, emailConfirmation?.email]);

  function waitForConfirmation(address) {
    const saved = { email: address, resendAt: Date.now() + resendDelay };
    localStorage.setItem(confirmationKey, JSON.stringify(saved));
    setResendSeconds(resendDelay / 1000);
    setEmailConfirmation(saved);
  }

  async function resendConfirmation() {
    if (pending || !emailConfirmation || Date.now() < emailConfirmation.resendAt) return;
    setPending("resend");
    setMessage("");
    setError("");
    try {
      await startAuth(undefined, emailConfirmation.email, undefined, true);
      waitForConfirmation(emailConfirmation.email);
      setMessage("If your email still needs confirmation, a new link is on its way. If you already confirmed it, sign in below.");
    } catch (failure) {
      setError(failure.message || "We couldn’t resend the link. Try again in a moment.");
    } finally {
      setPending("");
    }
  }

  function changeEmail() {
    setFieldErrors({});
    localStorage.removeItem(confirmationKey);
    setEmailConfirmation(null);
    setPasswordStep(false);
    setError("");
    setMessage("");
  }

  function openInbox() {
    const domain = emailConfirmation.email.split("@").at(-1)?.toLowerCase();
    if (domain && Object.hasOwn(inboxes, domain)) {
      window.open(inboxes[domain], "_blank", "noopener,noreferrer");
      return;
    }
    setMessage("Open your usual email app or website and look for a message from Codebanas.");
  }

  function dismiss() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else setClosing(true);
  }

  function editEmail() {
    setFieldErrors({});
    setPasswordStep(false);
    setPassword("");
    setConfirmation("");
    setError("");
    setMessage("");
  }

  function showRecoveryView(view) {
    setFieldErrors({});
    setError("");
    setMessage("");
    setRecoveryView(view);
  }

  async function requestPasswordReset() {
    if (isPreview || pending) return;
    const address = resetEmail.trim();
    if (recoveryView === "request") {
      if (!address) return reportFields({ email: "Enter your email address." });
      if (emailField.current?.validity.typeMismatch) {
        return reportFields({ email: "Enter a valid email address, like you@example.com." });
      }
    }
    if (resetRequest?.email.toLowerCase() === address.toLowerCase() && Date.now() < resetRequest.resendAt) {
      setResetEmail(resetRequest.email);
      showRecoveryView("sent");
      return;
    }
    setPending("recovery");
    setError("");
    setFieldErrors({});
    try {
      await startAuth(undefined, address, undefined, false, true);
      showResetSent();
    } catch (failure) {
      if (failure.code === "user_not_found" || failure.code === "email_not_confirmed") {
        showResetSent();
      } else if (failure.code === "over_email_send_rate_limit" || failure.code === "over_request_rate_limit") {
        setError("Please wait a minute before requesting another reset link.");
      } else {
        setError("We couldn’t request a reset link. Try again in a moment.");
      }
    } finally {
      setPending("");
    }

    function showResetSent() {
      setResetEmail(address);
      setResetRequest({ email: address, resendAt: Date.now() + resendDelay });
      setResetSeconds(resendDelay / 1000);
      showRecoveryView("sent");
    }
  }

  function reportFields(errors) {
    setFieldErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) dialog.current?.querySelector(`#account-${first}`)?.focus();
  }

  function clearFieldError(field) {
    setFieldErrors(current => {
      if (!current[field] && (field !== "password" || !current["confirm-password"])) return current;
      const next = { ...current };
      delete next[field];
      if (field === "password") delete next["confirm-password"];
      return next;
    });
  }

  function fieldProps(field) {
    return {
      "aria-invalid": Boolean(fieldErrors[field]),
      "aria-describedby": fieldErrors[field] ? `account-${field}-error` : undefined,
    };
  }

  function fieldMessage(field) {
    if (!fieldErrors[field]) return null;
    return <p id={`account-${field}-error`} className={styles.fieldError} role="alert">{fieldErrors[field]}</p>;
  }

  async function submit(provider) {
    if (isPreview || pending) return;
    setMessage("");
    setError("");
    if (!provider) {
      const errors = {};
      if (!recoverySession) {
        if (!email.trim()) errors.email = "Enter your email address.";
        else if (emailField.current?.validity.typeMismatch) errors.email = "Enter a valid email address, like you@example.com.";
      }
      if (passwordStep) {
        if (!password) errors.password = recoverySession ? "Enter a new password." : "Enter your password.";
        else if (!signIn && password.length < 8) errors.password = "Use at least 8 characters.";
        if (!signIn) {
          if (!confirmation) errors["confirm-password"] = "Confirm your password.";
          else if (confirmation !== password) errors["confirm-password"] = "The passwords don’t match.";
        }
      }
      reportFields(errors);
      if (Object.keys(errors).length) return;
    }
    if (!provider && !passwordStep) {
      setEmail(email.trim());
      setPasswordStep(true);
      return;
    }
    setPending(provider || "email");
    try {
      if (recoverySession) {
        if (recoverySession.expires_at && recoverySession.expires_at <= Date.now() / 1000) {
          showRecoveryView("expired");
          return;
        }
        await authRequest("/user", { password }, recoverySession.access_token, "PUT");
        setPassword("");
        setConfirmation("");
        setPasswordReset(true);
        return;
      }
      if (signIn && !provider) {
        const session = await authRequest("/token?grant_type=password", { email: email.trim(), password });
        rememberSession(session);
        window.location.replace("/");
        return;
      }
      const result = await startAuth(provider, email.trim(), passwordStep ? password : undefined);
      if (result?.access_token) {
        rememberSession(result);
        window.location.reload();
        return;
      }
      if (passwordStep) {
        setPassword("");
        setConfirmation("");
        waitForConfirmation(email.trim());
      }
    } catch (failure) {
      if (recoverySession && ["bad_jwt", "session_expired", "session_not_found", "otp_expired"].includes(failure.code)) {
        showRecoveryView("expired");
        return;
      }
      switch (failure.code) {
        case "email_address_invalid":
        case "validation_failed":
          if (failure.code === "email_address_invalid" || /email/i.test(failure.message)) {
            reportFields({ email: "Enter a valid email address." });
          } else {
            setError(failure.message);
          }
          break;
        case "weak_password":
          reportFields({ password: failure.message || "Choose a stronger password." });
          break;
        case "same_password":
          reportFields({ password: "Choose a password different from your current one." });
          break;
        case "invalid_credentials":
          reportFields({ password: "The email or password is incorrect." });
          break;
        case "user_already_exists":
        case "email_exists":
          reportFields({ email: "An account already uses this email. Try signing in." });
          break;
        case "email_not_confirmed":
          reportFields({ email: "Confirm your email address before signing in." });
          break;
        default:
          setError(failure.message || "Something went wrong. Try again.");
      }
    } finally {
      setPending("");
    }
  }

  return (
    <dialog ref={dialog} className={styles.sheet} aria-labelledby="account-title" data-closing={closing}
      data-recovery-status={recoveryView === "expired" || passwordReset || undefined}
      data-email-confirmation={Boolean(emailConfirmation && !showUnavailableLink && !recoveryView && !passwordReset) || undefined}
      onAnimationEnd={event => { if (closing && event.target === event.currentTarget) onClose(); }}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) {
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dismiss();
      } }}>
      {isPreview && <div ref={previewPicker} popover="manual" className={styles.previewPicker}>
        <AccountPreviewControls screen={previewScreen} onScreenChange={onPreviewScreenChange} />
      </div>}
      <div className={styles.layout}>
        <aside className={styles.art} aria-label="Getting started with Codebanas">
          <div className={styles.artBrand}>
            <BrandMark />
            <span>Codebanas™</span>
          </div>
          <div className={styles.artGuide}>
            <h2>Get started with Codebanas</h2>
            <p>Type <strong><code>/getstarted</code></strong> in the CLI, or ask Vayn, your AI assistant, to show you how it works.</p>
          </div>
        </aside>
        <button type="button" className={styles.close} autoFocus onClick={dismiss} aria-label="Close account window">×</button>
        <section className={styles.body}
          onClickCapture={isPreview ? event => {
            if (!event.target.closest("button, a") || event.target.closest("[data-preview-interactive]")) return;
            event.preventDefault();
            event.stopPropagation();
          } : undefined}>
          {recoveryView === "expired" ? <>
            <RecoveryStatus error />
            <button type="button" className={styles.primary} onClick={() => {
              setResetEmail(liveRecoverySession?.user?.email || resetEmail);
              setPassword("");
              setConfirmation("");
              showRecoveryView("request");
            }}>Request a new link</button>
            <p className={styles.accountSwitch}><a href="/login">Back to sign in</a></p>
          </> : recoveryView ? <>
            <header>
              <h2 id="account-title" ref={resetTitle} tabIndex={-1}>
                {recoveryView === "sent" ? "Check your email" : "Forgot your password?"}
              </h2>
              {recoveryView === "sent" ? (
                <p role="status">If an account exists for <strong className={styles.confirmationAddress}>{isPreview ? previewConfirmation.email : resetEmail}</strong>, a password reset link is on its way. Open it in this browser and check your spam folder if you don’t see it.</p>
              ) : (
                <p>Enter the email address associated with your account and we’ll send you a reset link.</p>
              )}
            </header>
            {recoveryView === "sent" ? <>
              <button type="button" className={styles.primary} disabled={Boolean(pending) || resetSeconds > 0} onClick={requestPasswordReset}>
                {pending === "recovery" ? "Sending…" : resetSeconds > 0 ? `Resend in ${resetSeconds}s` : "Resend link"}
              </button>
              <p className={styles.accountSwitch}>
                <button type="button" disabled={Boolean(pending)} onClick={() => showRecoveryView("request")}>Use a different email</button>
              </p>
            </> : (
              <form noValidate className={styles.form} onSubmit={event => { event.preventDefault(); requestPasswordReset(); }}>
                <label htmlFor="account-email">Email</label>
                <input ref={emailField} id="account-email" name="email" type="email" autoComplete="email" required
                  placeholder="Enter your email" maxLength={254} readOnly={Boolean(pending)}
                  {...fieldProps("email")} value={isPreview ? previewConfirmation.email : resetEmail}
                  onChange={event => { setResetEmail(event.target.value); clearFieldError("email"); }} />
                {fieldMessage("email")}
                <button className={styles.primary} disabled={Boolean(pending)} aria-busy={pending === "recovery"}>
                  {pending === "recovery" ? "Sending…" : "Send reset link"}
                </button>
              </form>
            )}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <p className={styles.accountSwitch}>
              <button type="button" disabled={Boolean(pending)} onClick={() => {
                if (recoverySession || resetLinkUnavailable) window.location.assign("/login");
                else showRecoveryView(null);
              }}>Back to sign in</button>
            </p>
          </> : passwordReset ? <>
            <RecoveryStatus />
            <button type="button" className={styles.primary} onClick={() => {
              if (isPreview || !liveRecoverySession) return;
              rememberSession(liveRecoverySession);
              window.location.replace("/");
            }}>Continue to Codebanas</button>
          </> : showUnavailableLink ? <>
            <header>
              <h2 id="account-title">Link already used or expired</h2>
              <p>This verification link can’t be used again. Sign in to access your account.</p>
            </header>
            <a className={styles.loginLink} href="/login" onClick={event => switchMode(event, "login")}>Log in</a>
            {emailConfirmation && <p className={styles.accountSwitch}>
              Need a new link?{" "}
              <button type="button" disabled={Boolean(pending) || resendSeconds > 0} onClick={() => {
                setShowUnavailableLink(false);
                resendConfirmation();
              }}>
                {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend verification"}
              </button>
            </p>}
          </> : emailConfirmation ? <>
            <header>
              <h2 id="account-title" ref={confirmationTitle} tabIndex={-1}>Check your email</h2>
              <div className={styles.emailSummary}>
                <p>We sent a confirmation link to</p>
                <div className={styles.emailAddressRow}>
                  <strong className={styles.confirmationAddress}>{emailConfirmation.email}</strong>
                  <button type="button" className={styles.editEmail} aria-label="Change email" title="Change email"
                    disabled={Boolean(pending)} onClick={changeEmail}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" />
                    </svg>
                  </button>
                </div>
              </div>
            </header>
            <div className={styles.confirmationActions}>
              <button type="button" className={styles.primary} onClick={openInbox}>Open email</button>
              <button type="button" className={`${styles.primary} ${styles.resendLink}`}
                disabled={Boolean(pending) || resendSeconds > 0} onClick={resendConfirmation}>
                {pending === "resend" ? "Sending…" : resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend link"}
              </button>
            </div>
            <p className={styles.confirmationSignIn}>
              Already confirmed?{" "}
              <a href="/login" onClick={event => switchMode(event, "login")}>Sign in</a>
            </p>
            {error && <p className={styles.error} role="alert">{error}</p>}
            {message && <p className={styles.confirmation} role="status">{message}</p>}
          </> : <>
          <header>
            <h2 id="account-title">{recoverySession ? "Reset your password" : passwordStep ? (signIn ? "Enter your password" : "Set your password") : signIn ? "Sign in to Codebanas" : "Welcome to Codebanas"}</h2>
            <p>{passwordStep
              ? (signIn ? "Use the password you set for this account." : "Use at least 8 characters to secure your account.")
              : signIn ? "Enter your email address to continue." : "Create an account to get started."}</p>
          </header>
          {!passwordStep && <>
          <div className={styles.providers}>
            <button type="button" disabled={Boolean(pending)} onClick={() => submit("google")}>
              <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.2 3.6l6.85-6.85C35.89 2.38 30.46 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.2C12.43 13.72 17.74 9.5 24 9.5Z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.22 5.48-4.73 7.18l7.8 6.06c4.56-4.22 6.97-10.43 6.97-17.71Z"/>
                <path fill="#FBBC05" d="M10.53 28.58a14.4 14.4 0 0 1 0-9.16l-7.97-6.2a24 24 0 0 0 0 21.56Z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.74l-7.8-6.06c-2.17 1.45-4.94 2.3-8.11 2.3-6.26 0-11.57-4.22-13.47-9.92l-7.97 6.2C6.51 42.62 14.62 48 24 48Z"/>
              </svg>
              Continue with Google
            </button>
            <button type="button" disabled={Boolean(pending)} onClick={() => submit("apple")}>
              <svg width="20" height="20" viewBox="3 1 18 22" fill="currentColor" aria-hidden="true">
                <path d="M17.1 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.7 0-1.9-.9-3.1-.8-1.6 0-3.1.9-3.9 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.2-.8s2 .8 3.2.8c1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.7-1.1-2.7-3.9ZM14.8 5.4c.7-.9 1.2-2.1 1.1-3.3-1.1.1-2.4.8-3.1 1.7-.7.8-1.3 2-1.1 3.2 1.2.1 2.4-.6 3.1-1.6Z"/>
              </svg>
              Continue with Apple
            </button>
          </div>
          <div className={styles.divider}>or</div>
          </>}
          <form noValidate className={styles.form} onSubmit={event => { event.preventDefault(); submit(); }}>
            {!recoverySession && <>
            <label htmlFor="account-email">Email</label>
            <input ref={emailField} id="account-email" name="email" type="email" autoComplete={signIn ? "username" : "email"} readOnly={signIn && passwordStep} placeholder="Enter your email" maxLength={254}
              required {...fieldProps("email")} value={isPreview && signIn && passwordStep ? previewConfirmation.email : email} onChange={event => { setEmail(event.target.value); clearFieldError("email"); }} />
            {fieldMessage("email")}
            </>}
            {passwordStep && <>
              <div className={styles.passwordLabel}>
                <label htmlFor="account-password">{recoverySession ? "New password" : "Password"}</label>
                {signIn && <button type="button" className={styles.textAction} disabled={Boolean(pending)}
                  onClick={() => {
                    setResetEmail(email);
                    setPassword("");
                    showRecoveryView("request");
                  }}>Forgot password?</button>}
              </div>
              <div className={recoverySession ? styles.passwordControl : styles.plainPasswordControl}>
              <input ref={passwordField} id="account-password" name="password" type={recoverySession && showNewPassword ? "text" : "password"} autoComplete={signIn ? "current-password" : "new-password"}
                required minLength={signIn ? undefined : 8} {...fieldProps("password")} aria-describedby={[recoverySession && "reset-password-length", fieldErrors.password && "account-password-error"].filter(Boolean).join(" ") || undefined} value={password}
                onChange={event => { setPassword(event.target.value); clearFieldError("password"); }} />
              {recoverySession && <PasswordVisibility id="account-password" visible={showNewPassword}
                onToggle={() => setShowNewPassword(value => !value)} />}
              </div>
              {fieldMessage("password")}
              {recoverySession && <p id="reset-password-length" className={styles.passwordHint} data-met={password.length >= 8} aria-live="polite">
                {password.length >= 8 ? "✓ 8-character minimum met" : "At least 8 characters"}
              </p>}
              {!signIn && <>
              <label htmlFor="account-confirm-password">Confirm password</label>
              <div className={recoverySession ? styles.passwordControl : styles.plainPasswordControl}>
              <input id="account-confirm-password" name="confirm-password" type={recoverySession && showConfirmPassword ? "text" : "password"} autoComplete="new-password"
                required minLength={8} {...fieldProps("confirm-password")} aria-describedby={[recoverySession && "reset-password-match", fieldErrors["confirm-password"] && "account-confirm-password-error"].filter(Boolean).join(" ") || undefined} value={confirmation}
                onChange={event => { setConfirmation(event.target.value); clearFieldError("confirm-password"); }} />
              {recoverySession && <PasswordVisibility id="account-confirm-password" visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword(value => !value)} />}
              </div>
              {fieldMessage("confirm-password")}
              {recoverySession && <p id="reset-password-match" className={styles.passwordHint} data-met={Boolean(confirmation) && password === confirmation} aria-live="polite">
                {confirmation && (password === confirmation ? "✓ Passwords match" : "Passwords don’t match yet")}
              </p>}
              </>}
            </>}
            <button className={styles.primary} disabled={Boolean(pending)}>
              {pending === "email" ? "Please wait…" : recoverySession ? "Update password"
                : passwordStep ? (signIn ? "Sign in" : "Create an account") : "Continue"}
            </button>
          </form>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.confirmation} role="status">{message}</p>}
          {recoverySession && <p className={styles.accountSwitch}><a href="/login">Back to sign in</a></p>}
          {signIn && passwordStep && <p className={styles.accountSwitch}>
            <button type="button" disabled={Boolean(pending)} onClick={() => {
              editEmail();
              emailField.current?.focus({ preventScroll: true });
            }}>Change email</button>
          </p>}
          {!recoverySession && !signIn && passwordStep && <p className={styles.accountSwitch}>
            <button type="button" disabled={Boolean(pending)} onClick={() => {
              setPasswordStep(false);
              setFieldErrors({});
              setPassword("");
              setConfirmation("");
              setError("");
              setMessage("");
              emailField.current?.focus({ preventScroll: true });
            }}>Go back</button>
          </p>}
          {!passwordStep && <>
          <p className={styles.accountSwitch}>
            {signIn ? "New to Codebanas?" : "Already have an account?"}{" "}
            <a href={signIn ? "/signup" : "/login"} onClick={event => switchMode(event, signIn ? "signup" : "login")}>{signIn ? "Create an account" : "Sign in"}</a>
          </p>
          <footer className={styles.note}>
            By continuing, you agree to Codebanas’s <strong>Terms of Use</strong>.
            {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
          </footer>
          </>}
          </>}
        </section>
      </div>
    </dialog>
  );
}
