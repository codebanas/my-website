"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./account-sheet.module.css";
import StatusBadge from "./status-badge";
import { formatErrorMessage } from "./error-message";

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

async function startAuth(email, password, resend = false, recover = false) {
  const verifier = (resend && localStorage.getItem(verifierKey) !== localStorage.getItem(recoveryVerifierKey) && localStorage.getItem(verifierKey)) || Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  const redirect = new URL("/", window.location.origin);
  if (recover) redirect.searchParams.set("recovery", "1");
  const challengeFields = { code_challenge: challenge, code_challenge_method: "s256" };
  const redirectQuery = "?redirect_to=" + encodeURIComponent(redirect.href);
  const result = recover
    ? await authRequest("/recover" + redirectQuery, { email, ...challengeFields })
    : resend
    ? await authRequest("/resend" + redirectQuery, { type: "signup", email, ...challengeFields })
    : await authRequest("/signup" + redirectQuery, { email, password, ...challengeFields });
  localStorage.setItem(verifierKey, verifier);
  if (recover) localStorage.setItem(recoveryVerifierKey, verifier);
  return result;
}

// Cosmetic only. Read server-managed account metadata, never a pricing click.
export function watchActivePlus(apply){
  let revision=0;
  async function sync(event){
    if(event?.type==="storage"&&event.key!==null&&event.key!==sessionKey)return;
    const current=++revision;
    try{
      const session=await restoreSession();
      if(current!==revision)return;
      if(!session?.access_token){apply(false);return;}
      const user=await authRequest("/user",undefined,session.access_token);
      const meta=user?.app_metadata;
      if(current===revision)apply(meta?.plan==="plus"&&meta?.subscription_status==="active");
    }catch{if(current===revision)apply(false);}
  }
  const events=[faceEvent,"storage","focus"];
  for(const name of events)window.addEventListener(name,sync);
  sync();
  return ()=>{revision++;for(const name of events)window.removeEventListener(name,sync);};
}

const faceEvent="vayn-face-changed";
function notifyFace(){window.dispatchEvent(new Event(faceEvent));}
let refreshing;
async function restoreSession(){
  const stored=JSON.parse(localStorage.getItem(sessionKey)||"null");
  if(!stored?.refresh_token)return null;
  if(stored.expires_at>Date.now())return stored;
  if(refreshing?.token===stored.refresh_token)return refreshing.promise;
  const token=stored.refresh_token;
  const promise=authRequest("/token?grant_type=refresh_token",{refresh_token:token}).then(session=>{
    if(JSON.parse(localStorage.getItem(sessionKey)||"null")?.refresh_token!==token)return null;
    rememberSession(session);
    return session;
  }).finally(()=>{if(refreshing?.token===token)refreshing=null;});
  refreshing={token,promise};
  return promise;
}

async function faceRequest(method="GET",photo,expected){
  const session=await restoreSession();
  if(!session?.access_token||expected&&expected!==session.access_token){
    if(method==="GET")return "";
    throw new Error("Session changed");
  }
  const url=authUrl.replace("/auth/v1","/rest/v1/vayn_faces");
  const res=await fetch(url+(method==="POST"?"?on_conflict=user_id":"?select=photo"),{
    method,cache:"no-store",headers:{apikey:publicKey,Authorization:"Bearer "+session.access_token,
      ...(method==="POST"?{"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,missing=default"}:{})},
    body:method==="POST"?JSON.stringify({photo}):undefined
  });
  if(!res.ok)throw new Error("Face request failed");
  if(method==="GET")return (await res.json())[0]?.photo||"";
  notifyFace();
  try{localStorage.setItem("vayn-face-update",String(Date.now()));}catch{}
}

export function watchAccountFace(apply){
  let revision=0;
  async function sync(event){
    if(event?.type==="storage"&&event.key!==null&&![sessionKey,"vayn-face-update"].includes(event.key))return;
    const current=++revision;
    if(event)apply("");
    try{
      const face=await faceRequest();
      if(current===revision)apply(face);
    }catch{/* Keep the sample rotation available offline. */}
  }
  window.addEventListener(faceEvent,sync);
  window.addEventListener("storage",sync);
  sync();
  return ()=>{revision++;window.removeEventListener(faceEvent,sync);window.removeEventListener("storage",sync);};
}

export function AccountFacePicker(){
  const input=useRef(null),version=useRef(0);
  const [draft,setDraft]=useState(null),[saved,setSaved]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  useEffect(()=>watchAccountFace(face=>setSaved(face)),[]);
  async function choose(file){
    if(!file)return;
    const id=++version.current;
    setMessage("");setDraft(null);
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5242880){
      setMessage("Choose a JPG, PNG or WebP up to 5 MB.");return;
    }
    setBusy(true);
    let bitmap;
    try{
      const session=await restoreSession();
      if(!session)throw new Error();
      bitmap=await createImageBitmap(file);
      const canvas=document.createElement("canvas");
      canvas.width=512;canvas.height=252;
      const scale=Math.max(512/bitmap.width,252/bitmap.height);
      const w=bitmap.width*scale,h=bitmap.height*scale;
      canvas.getContext("2d").drawImage(bitmap,(512-w)/2,(252-h)/2,w,h);
      let photo=canvas.toDataURL("image/webp",.88);
      if(!photo.startsWith("data:image/webp")||photo.length>160000)photo=canvas.toDataURL("image/jpeg",.8);
      if(id===version.current)setDraft({photo,token:session.access_token});
    }catch{setMessage("Couldn’t prepare the photo. Try another image.");}
    finally{bitmap?.close();setBusy(false);}
  }
  async function save(){
    setBusy(true);
    try{
      await faceRequest("POST",draft.photo,draft.token);
      setSaved(draft.photo);setDraft(null);setMessage("Face saved.");
    }catch{setMessage("Couldn’t save your face. Check your connection and select the photo again.");}
    finally{setBusy(false);}
  }
  return <div style={{display:"grid",justifyItems:"center",gap:10,textAlign:"center",paddingBlock:8}}>
    {(draft||saved)&&<img src={draft?.photo||saved} width="144" height="71" alt="Banas face preview" style={{borderRadius:14}}/>}
    <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files[0];e.target.value="";void choose(file);}}/>
    <button type="button" disabled={busy} className={styles.primary} style={{color:"var(--color-on-brand)",paddingInline:20}} onClick={()=>input.current.click()}>{draft?"Choose another photo":saved?"Change Banas’s face":"Add your face to Banas"}</button>
    <span style={{fontSize:12,lineHeight:1.4}}>Center both eyes in a wide photo. JPG, PNG or WebP up to 5 MB.</span>
    {draft&&<button type="button" disabled={busy} className={styles.primary} style={{color:"var(--color-on-brand)"}} onClick={save}>Save face</button>}
    <span role="status" style={{fontSize:14}}>{busy?"Please wait…":message}</span>
  </div>;
}

function rememberSession(session) {
  localStorage.removeItem(confirmationKey);
  localStorage.setItem(sessionKey, JSON.stringify({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: Date.now() + session.expires_in * 1000,
  }));
  notifyFace();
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
  notifyFace();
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

async function fetchProfileCode(accessToken) {
  const response = await fetch(authUrl.replace("/auth/v1", "/rest/v1/rpc/ensure_profile_code"), {
    method: "POST",
    headers: { apikey: publicKey, Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    body: "{}",
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("Your profile code is unavailable.");
  const code = await response.json();
  if (typeof code !== "string" || !/^[A-Z0-9]{5}$/.test(code)) throw new Error("Invalid profile code.");
  return code;
}

export function useAccount() {
  const [signedIn, setSignedIn] = useState(false);
  const [verifiedWelcome, setVerifiedWelcome] = useState(false);
  const [profileCode, setProfileCode] = useState("");
  const [profileCodeError, setProfileCodeError] = useState(false);
  const [profileCodeLoading, setProfileCodeLoading] = useState(false);

  async function loadProfileCode(session) {
    setProfileCodeLoading(true);
    setProfileCodeError(false);
    try {
      const saved = session || JSON.parse(localStorage.getItem(sessionKey) || "null");
      if (!saved?.access_token) throw new Error("No session.");
      setProfileCode(await fetchProfileCode(saved.access_token));
    } catch {
      setProfileCodeError(true);
    } finally {
      setProfileCodeLoading(false);
    }
  }

  function completeSignup(session) {
    rememberSession(session);
    setVerifiedWelcome(true);
    setSignedIn(true);
    void loadProfileCode(session);
  }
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
          completeSignup(session);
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
      if (failure && verifier) throw new Error("Couldn’t sign in. Try again.");
      const session = await restoreSession();
      if (session) {
        setSignedIn(true);
        void loadProfileCode(session);
      }
    }

    async function recoverUnavailableLink() {
      try {
        const session = await restoreSession();
        if (session) {
          const user = await authRequest("/user", undefined, session.access_token);
          if (user.email_confirmed_at) {
            localStorage.removeItem(confirmationKey);
            setSignedIn(true);
            void loadProfileCode(session);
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
      notifyFace();
      setAuthError(error.message || "Couldn’t sign in. Try again.");
    });
  }, []);

  return { signedIn, authError, verificationLinkUnavailable, verificationNotice, recoverySession, resetLinkUnavailable, verifiedWelcome, profileCode, profileCodeError, profileCodeLoading, completeSignup, dismissWelcome: () => setVerifiedWelcome(false), retryProfileCode: () => loadProfileCode() };
}

const previewScreens = {
  "signup-email": "Sign up · Email and password",
  "confirm-email": "Sign up · Check your email",
  "verified-welcome": "Sign up · You’re in",
  "unavailable-link": "Sign up · Verification link used or expired",
  "login-email": "Sign in · Email and password",
  "login-existing": "Sign in · Existing account",
  "forgot-password": "Sign in · Forgot password",
  "recovery-sent": "Sign in · Reset link sent",
  "reset-password": "Sign in · Reset password",
  "expired-reset": "Sign in · Reset link expired",
  "password-updated": "Sign in · Password updated",
  "status-badges": "Status badges · All variants",
};

export function AccountPreviewControls({ screen, onScreenChange, onShow, onLighting, lightingPanel, popupTheme }) {
  return (
    <div className={styles.previewControls} data-floating={Boolean(onShow)} aria-label={onShow ? "Editor" : "Onboarding preview"}>
      {onShow && <strong style={lightingPanel ? { flexBasis: "100%" } : undefined}>Editor</strong>}
      {lightingPanel || <>
      <label>
        Preview screen
        <select value={screen} onChange={event => onScreenChange(event.target.value)}>
          {Object.entries(previewScreens).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {popupTheme && <span>System appearance: {popupTheme.theme}</span>}
      {onShow && <>
        <button type="button" onClick={onShow}>Show popup</button>
        {onLighting && <button type="button" onClick={onLighting}>Banas lighting</button>}
      </>}
      </>}
    </div>
  );
}

const previewConfirmation = { email: "you@example.com", resendAt: 0 };

function EmailAddressRow({ email, onEdit, disabled, comma = false }) {
  return (
    <div className={styles.emailAddressRow}>
      <span><strong className={styles.confirmationAddress}>{email}</strong>{comma ? "," : ""}</span>
      <button type="button" className={styles.editEmail} aria-label="Change email" title="Change email"
        disabled={disabled} data-preview-interactive onClick={onEdit}>
        <span aria-hidden="true" className={styles.editEmailIcon} />
      </button>
    </div>
  );
}

function RecoveryStatus({ error = false }) {
  return (
    <header className={styles.recoveryStatus}>
      <StatusBadge variant={error ? "warning" : "success"} label={error ? "Link expired" : "Success"} className={styles.headingBadge} />
      <div className={styles.recoveryCopy}>
        <h2 id="account-title" tabIndex={-1}>{error ? "Reset link expired" : "Password updated"}</h2>
        <p>{error ? "This reset link is invalid or has expired." : "Your new password is ready to use."}</p>
      </div>
    </header>
  );
}

function PasswordVisibility({ id, visible, onToggle, fieldName = id === "account-password" ? "new password" : "confirm password" }) {
  return (
    <button type="button" className={styles.eyeButton} data-preview-interactive
      aria-controls={id} aria-label={`${visible ? "Hide" : "Show"} ${fieldName}`} onClick={onToggle}>
      <span aria-hidden="true" className={styles.eyeIcon} data-visible={visible} />
    </button>
  );
}

export function ProfileCodeBadge({ code, compact = false }) {
  return (
    <span className={styles.profileCodeBadge} data-compact={compact} aria-label={`Profile code ${code}`}>
      <span className={styles.profileCodeText} aria-hidden="true">{code}</span>
      <span className={styles.profileCodeLabel} aria-hidden="true">Profile</span>
    </span>
  );
}

export default function AccountSheet({ popupTheme, initialSignIn = false, onModeChange, serverError, unavailableLink = false, recoverySession: liveRecoverySession, resetLinkUnavailable = false, verifiedWelcome = false, profileCode = "", profileCodeError = false, profileCodeLoading = false, onRetryProfileCode, onSignupComplete, onClose, previewScreen, onPreviewScreenChange }) {
  const dialog = useRef(null);
  const layoutRef = useRef(null);
  const lastHeight = useRef(0);
  const lastStage = useRef(null);
  const heightAnimation = useRef(null);
  const previewPicker = useRef(null);
  const [closing, setClosing] = useState(false);
  const [email, setEmail] = useState("");
  const [existingAccountEmail, setExistingAccountEmail] = useState("");
  const isPreview = Boolean(previewScreen);
  const welcome = isPreview ? previewScreen === "verified-welcome" : verifiedWelcome;
  const displayCode = isPreview ? "K7M4Q" : profileCode;
  const welcomeTitle = useRef(null);
  const recoverySession = isPreview ? previewScreen === "reset-password" : liveRecoverySession;
  const signIn = !recoverySession && (isPreview ? previewScreen.startsWith("login-") : initialSignIn);
  const existingAccount = signIn && (isPreview ? previewScreen === "login-existing" : Boolean(existingAccountEmail) && email.trim() === existingAccountEmail);
  const previousMode = useRef(signIn);
  const passwordStep = Boolean(recoverySession);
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
  const confirmPasswordField = useRef(null);

  const [pending, setPending] = useState("");
  const [message, setMessage] = useState("");
  const [liveRecoveryView, setRecoveryView] = useState(resetLinkUnavailable ? "expired" : null);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  }, [previewScreen, passwordStep, signIn]);
  const [resetEmail, setResetEmail] = useState("");
  const [resetRequest, setResetRequest] = useState(null);
  const [resetSeconds, setResetSeconds] = useState(0);
  const resetTitle = useRef(null);
  const recoveryView = isPreview
    ? { "forgot-password": "request", "recovery-sent": "sent", "expired-reset": "expired" }[previewScreen]
    : liveRecoveryView;
  const [error, setError] = useState(serverError);
  const [fieldErrors, setFieldErrors] = useState({});
  const badgePreview = previewScreen === "status-badges";
  const stage = badgePreview ? "badges" : welcome ? "verified" : passwordReset ? "success" : recoveryView === "expired" || showUnavailableLink ? "warning" : (emailConfirmation && !showUnavailableLink && !recoveryView ? "confirmation" : "entry");

  useLayoutEffect(() => {
    const sheet = dialog.current;
    const layout = layoutRef.current;
    if (!sheet || !layout) return;
    heightAnimation.current?.cancel();
    const height = Math.min(layout.offsetHeight + 2, parseFloat(getComputedStyle(sheet).maxHeight) || Infinity);
    const previous = lastHeight.current;
    const changed = lastStage.current !== null && lastStage.current !== stage;
    lastStage.current = stage;
    lastHeight.current = height;
    if (changed && previous > 0 && height > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heightAnimation.current = sheet.animate([{ height: `${previous}px` }, { height: `${height}px` }], {
        duration: 340, easing: "cubic-bezier(.22,.75,.24,1)",
      });
    }
    const observer = new ResizeObserver(() => {
      lastHeight.current = Math.min(layout.offsetHeight + 2, parseFloat(getComputedStyle(sheet).maxHeight) || Infinity);
    });
    observer.observe(layout);
    return () => { observer.disconnect(); heightAnimation.current?.cancel(); };
  }, [stage]);

  useEffect(() => {
    if (!isPreview && passwordStep && !recoveryView) (recoverySession ? passwordField : confirmPasswordField).current?.focus({ preventScroll: true });
  }, [isPreview, passwordStep, recoveryView, recoverySession]);

  useEffect(() => {
    const sheet = dialog.current;
    // Focus the dialog itself on opening instead of outlining the close button.
    sheet.setAttribute("autofocus", "");
    sheet.showModal();
    sheet.querySelector("#account-title")?.focus({ preventScroll: true });
    const picker = previewPicker.current;
    picker?.showPopover();
    return () => {
      picker?.hidePopover();
      if (sheet.open) sheet.close();
    };
  }, []);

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
    if (!signIn) setExistingAccountEmail("");
    setRecoveryView(null);
    setFieldErrors({});
    setPassword("");
    setConfirmation("");
    setShowUnavailableLink(false);
    setEmailConfirmation(null);
    setError("");
    setMessage("");
  }, [signIn, isPreview]);

  useEffect(() => {
    if (!existingAccount) return;
    if (isPreview) {
      setPassword("");
      setConfirmation("");
    } else {
      dialog.current?.querySelector("#account-title")?.focus({ preventScroll: true });
    }
  }, [existingAccount, isPreview]);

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

  useEffect(() => {
    if (welcome) welcomeTitle.current?.focus({ preventScroll: true });
  }, [welcome]);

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
      await startAuth(emailConfirmation.email, undefined, true);
      waitForConfirmation(emailConfirmation.email);
      setMessage("If your email still needs verification, a new verification link is on its way. If you already verified it, sign in below.");
    } catch (failure) {
      setError(failure.message || "We couldn’t resend the verification link. Try again in a moment.");
    } finally {
      setPending("");
    }
  }

  function changeEmail() {
    setFieldErrors({});
    localStorage.removeItem(confirmationKey);
    setEmailConfirmation(null);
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
      if (!address) return reportFields({ email: "Enter your email." });
      if (emailField.current?.validity.typeMismatch) {
        return reportFields({ email: "Enter a valid email, like you@example.com." });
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
      await startAuth(address, undefined, false, true);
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
    return <p id={`account-${field}-error`} className={styles.fieldError} role="alert">{fieldErrors[field] === "The email or password is incorrect." && <StatusBadge variant="error" label="Invalid credentials" className={styles.fieldBadge} />}<span className="error-message">{formatErrorMessage(fieldErrors[field])}</span></p>;
  }

  async function submit() {
    if (isPreview || pending) return;
    setMessage("");
    setError("");
    const errors = {};
    if (!recoverySession) {
      if (!email.trim()) errors.email = "Enter your email.";
      else if (emailField.current?.validity.typeMismatch) errors.email = "Enter a valid email, like you@example.com.";
    }
    if (!password) errors.password = recoverySession ? "Enter a new password." : "Enter your password.";
    else if (!signIn && password.length < 8) errors.password = "Use at least 8 characters.";
    if (recoverySession) {
      if (!confirmation) errors["confirm-password"] = "Confirm your password.";
      else if (confirmation !== password) errors["confirm-password"] = "The passwords don’t match.";
    }
    reportFields(errors);
    if (Object.keys(errors).length) return;
    setPending("email");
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
      if (signIn) {
        const session = await authRequest("/token?grant_type=password", { email: email.trim(), password });
        rememberSession(session);
        window.location.replace("/");
        return;
      }
      const result = await startAuth(email.trim(), password);
      if (result?.access_token) {
        onSignupComplete?.(result);
        return;
      }
      setPassword("");
      setConfirmation("");
      waitForConfirmation(email.trim());
    } catch (failure) {
      if (recoverySession && ["bad_jwt", "session_expired", "session_not_found", "otp_expired"].includes(failure.code)) {
        showRecoveryView("expired");
        return;
      }
      switch (failure.code) {
        case "email_address_invalid":
        case "validation_failed":
          if (failure.code === "email_address_invalid" || /email/i.test(failure.message)) {
            reportFields({ email: "Enter a valid email." });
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
          if (!signIn && !recoverySession) {
            const address = email.trim();
            setEmail(address);
            setExistingAccountEmail(address);
            setPassword("");
            setConfirmation("");
            setFieldErrors({});
            localStorage.removeItem(confirmationKey);
            setEmailConfirmation(null);
            onModeChange("login");
          } else {
            reportFields({ email: "An account already uses this email. Sign in instead." });
          }
          break;
        case "email_not_confirmed":
          reportFields({ email: "Verify your email before you sign in." });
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
      onCancel={event => event.preventDefault()}>
      {isPreview && <div ref={previewPicker} popover="manual" className={styles.previewPicker}>
        <AccountPreviewControls screen={previewScreen} onScreenChange={onPreviewScreenChange} popupTheme={popupTheme} />
      </div>}
      <div ref={layoutRef} className={styles.sheetContent}>
      <div className={styles.layout}>
        <div className={styles.modalHeader}>
          <button type="button" className={styles.close} onClick={dismiss} aria-label="Close account window">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        </div>
        <section key={stage} className={styles.body}
          data-morph-state={stage}
          data-entry-screen={!welcome && !recoverySession && !recoveryView && !passwordReset && !showUnavailableLink && !emailConfirmation || undefined}
          onClickCapture={isPreview ? event => {
            if (!event.target.closest("button, a") || event.target.closest("[data-preview-interactive]")) return;
            event.preventDefault();
            event.stopPropagation();
          } : undefined}>
          {badgePreview ? <>
            <header><h2 id="account-title" tabIndex={-1}>Status badges</h2></header>
            <div className={styles.badgeExamples}>
              <StatusBadge variant="warning" label="Link expired" />
              <StatusBadge variant="success" label="Email verified" />
              <StatusBadge variant="error" label="Something went wrong" />
            </div>
          </> : welcome ? <>
            <header className={styles.welcomeHeader}>
              <StatusBadge variant="success" label="Email verified" className={styles.headingBadge} />
              <h2 id="account-title" ref={welcomeTitle} tabIndex={-1}>You’re in.</h2>
              <p>Your email is verified. You can also find your personal code in the typebox.</p>
            </header>
            <div className={styles.welcomeCode}>
              {displayCode ? <ProfileCodeBadge code={displayCode} /> :
                profileCodeError ? <button type="button" className={styles.retryCode} onClick={onRetryProfileCode} disabled={profileCodeLoading}>Retry loading your code</button> :
                <span role="status">Loading your code…</span>}
            </div>
            {!isPreview&&<AccountFacePicker/>}
          </> : recoveryView === "expired" ? <>
            <RecoveryStatus error />
            <button type="button" className={styles.primary} onClick={() => {
              setResetEmail(liveRecoverySession?.user?.email || resetEmail);
              setPassword("");
              setConfirmation("");
              showRecoveryView("request");
            }}>Request a new link</button>
            <p className={styles.accountSwitch}><a href="/sign-in">Back to sign in</a></p>
          </> : recoveryView ? <>
            <header>
              <h2 id="account-title" ref={resetTitle} tabIndex={-1}>
                {recoveryView === "sent" ? "Check your email" : "Forgot your password?"}
              </h2>
              {recoveryView === "sent" ? (
                <div className={styles.emailSummary}>
                  <p>If an account exists for</p>
                  <EmailAddressRow email={isPreview ? previewConfirmation.email : resetEmail} comma
                    disabled={Boolean(pending)}
                    onEdit={() => isPreview ? onPreviewScreenChange("forgot-password") : showRecoveryView("request")} />
                  <p role="status">a reset link is on its way. Check spam too.</p>
                </div>
              ) : (
                <p>Enter the email associated with your account and we’ll send you a reset link.</p>
              )}
            </header>
            {recoveryView === "sent" ? <>
              <button type="button" className={styles.primary} disabled={Boolean(pending) || resetSeconds > 0} onClick={requestPasswordReset}>
                {pending === "recovery" ? "Sending…" : resetSeconds > 0 ? `Resend in ${resetSeconds}s` : "Resend link"}
              </button>
            </> : (
              <form noValidate className={styles.form} onSubmit={event => { event.preventDefault(); requestPasswordReset(); }}>
                <div className={styles.field}>
                <label htmlFor="account-email">Email</label>
                <input ref={emailField} id="account-email" name="email" type="email" autoComplete="email" required
                  placeholder="Enter your email" maxLength={254} readOnly={Boolean(pending)}
                  {...fieldProps("email")} value={isPreview ? previewConfirmation.email : resetEmail}
                  onChange={event => { setResetEmail(event.target.value); clearFieldError("email"); }} />
                {fieldMessage("email")}
                </div>
                <button className={styles.primary} disabled={Boolean(pending)} aria-busy={pending === "recovery"}>
                  {pending === "recovery" ? "Sending…" : "Send reset link"}
                </button>
              </form>
            )}
            {error && <div className={styles.errorNotice} role="alert"><StatusBadge variant="error" label="Error" /><p className={`${styles.error} error-message`}>{formatErrorMessage(error)}</p></div>}
            <p className={styles.accountSwitch}>
              <button type="button" disabled={Boolean(pending)} onClick={() => {
                if (recoverySession || resetLinkUnavailable) window.location.assign("/sign-in");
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
              <StatusBadge variant="warning" label="Link expired" className={styles.headingBadge} />
              <h2 id="account-title" tabIndex={-1}>Verification link already used or expired</h2>
              <p>This verification link can’t be used again. Sign in to access your account.</p>
            </header>
            <a className={styles.loginLink} href="/sign-in" onClick={event => switchMode(event, "login")}>Sign in</a>
            {emailConfirmation && <p className={styles.accountSwitch}>
              Need a new verification link?{" "}
              <button type="button" disabled={Boolean(pending) || resendSeconds > 0} onClick={() => {
                setShowUnavailableLink(false);
                resendConfirmation();
              }}>
                {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend link"}
              </button>
            </p>}
          </> : emailConfirmation ? <>
            <header>
              <h2 id="account-title" ref={confirmationTitle} tabIndex={-1}>Check your email</h2>
              <div className={styles.emailSummary}>
                <p>We sent a verification link to</p>
                <EmailAddressRow email={emailConfirmation.email} disabled={Boolean(pending)}
                  onEdit={() => isPreview ? onPreviewScreenChange("signup-email") : changeEmail()} />
              </div>
            </header>
            <div className={styles.confirmationActions}>
              <button type="button" className={styles.primary} onClick={openInbox}>Open email</button>
              <button type="button" className={`${styles.primary} ${styles.resendLink}`}
                disabled={Boolean(pending) || resendSeconds > 0} onClick={resendConfirmation}>
                {pending === "resend" ? "Sending…" : resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend link"}
              </button>
            </div>
            <p className={styles.accountSwitch}>
              <a href="/sign-in" onClick={event => switchMode(event, "login")}>Back to sign in</a>
            </p>
            {error && <div className={styles.errorNotice} role="alert"><StatusBadge variant="error" label="Error" /><p className={`${styles.error} error-message`}>{formatErrorMessage(error)}</p></div>}
            {message && <p className={styles.confirmation} role="status">{message}</p>}
          </> : <>
          <header>
            <h2 id="account-title" tabIndex={-1}>{recoverySession ? "Reset your password" : signIn ? "Sign in to Codebanas" : "Welcome to Codebanas"}</h2>
            <p>{recoverySession ? "Use at least 8 characters to secure your account."
              : existingAccount ? "This email is already associated with an account. Sign in to continue."
               : signIn ? "Enter your email and password to sign in." : "Sign up to get started."}</p>
          </header>
          <form noValidate className={styles.form} onSubmit={event => { event.preventDefault(); if (isPreview && !signIn && !recoverySession) onPreviewScreenChange("confirm-email"); else submit(); }}>
            <div className={styles.fields}>
            {!recoverySession && <div className={styles.field}>
            <label htmlFor="account-email">Email</label>
            <input ref={emailField} id="account-email" name="email" type="email" autoComplete={signIn ? "username" : "email"} placeholder="Enter your email" maxLength={254}
              required {...fieldProps("email")} value={isPreview && existingAccount ? previewConfirmation.email : email} readOnly={isPreview && existingAccount}
               onChange={event => { setEmail(event.target.value); setExistingAccountEmail(""); clearFieldError("email"); }} />
            {fieldMessage("email")}
            </div>}
              <div className={styles.field}>
              <label htmlFor="account-password">{recoverySession ? "New password" : "Password"}</label>
              <div className={styles.passwordControl}>
              <input ref={passwordField} id="account-password" name="password" type={showNewPassword ? "text" : "password"} autoComplete={signIn ? "current-password" : "new-password"}
                required placeholder={signIn ? "Enter your password" : "At least 8 characters"} minLength={signIn ? undefined : 8} {...fieldProps("password")} value={password}
                onChange={event => { setPassword(event.target.value); clearFieldError("password"); }} />
              <PasswordVisibility id="account-password" fieldName={signIn ? "password" : "new password"} visible={showNewPassword}
                onToggle={() => setShowNewPassword(value => !value)} />
              </div>
              {fieldMessage("password")}
              </div>
              {recoverySession && <div className={styles.field}>
              <label htmlFor="account-confirm-password">Confirm password</label>
              <div className={styles.passwordControl}>
              <input ref={confirmPasswordField} id="account-confirm-password" name="confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password"
                required placeholder="Re-enter your password" minLength={8} {...fieldProps("confirm-password")} value={confirmation}
                onChange={event => { setConfirmation(event.target.value); clearFieldError("confirm-password"); }} />
              <PasswordVisibility id="account-confirm-password" visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword(value => !value)} />
              </div>
              {fieldMessage("confirm-password")}
              </div>}
            </div>
            <button className={styles.primary} data-preview-interactive={isPreview && !signIn && !recoverySession || undefined} disabled={Boolean(pending)}>
              {pending === "email" ? "Please wait…" : recoverySession ? "Update password"
                : signIn ? "Sign in" : "Sign up"}
            </button>
          </form>
          {error && <div className={styles.errorNotice} role="alert"><StatusBadge variant="error" label="Error" /><p className={`${styles.error} error-message`}>{formatErrorMessage(error)}</p></div>}
          {message && <p className={styles.confirmation} role="status">{message}</p>}
          {recoverySession && <p className={styles.accountSwitch}><a href="/sign-in">Back to sign in</a></p>}
          {!recoverySession && <>
          <p className={styles.accountSwitch}>
            {signIn ? "New to Codebanas?" : "Already have an account?"}{" "}
            <a href={signIn ? "/signup" : "/sign-in"} onClick={event => switchMode(event, signIn ? "signup" : "login")}>{signIn ? "Sign up" : "Sign in"}</a>
          </p>
          {signIn && <p className={styles.accountSwitch}>
            Need help?{" "}
            <button type="button" disabled={Boolean(pending)} onClick={() => {
              setResetEmail(email);
              setPassword("");
              showRecoveryView("request");
            }}>Reset your password</button>
          </p>}
          <footer className={styles.note}>
            By continuing, you agree to Codebanas’s <strong>Terms of Use</strong>.
            {" "}Our <strong>Privacy Policy</strong> explains how we handle your information.
          </footer>
          </>}
          </>}
        </section>
      </div>
      </div>
    </dialog>
  );
}
