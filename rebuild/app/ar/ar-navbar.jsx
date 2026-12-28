"use client";

import { useState } from "react";
import Navigation from "../navigation";
import AccountSheet, { ProfileCodeBadge, useAccount } from "../account-sheet";
import { usePopupTheme } from "../popup-theme";
import commandStyles from "../command.module.css";

export function ArNavbar() {
  const { signedIn, profileCode, profileCodeError, profileCodeLoading, retryProfileCode, completeSignup } = useAccount();
  const popupTheme = usePopupTheme();
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState("login");

  function openAccountMode(mode) {
    setAccountMode(mode);
    setAccountOpen(true);
  }

  return (
    <>
      <div data-vayn-cursor-solid="">
        <Navigation
          placement="bottom"
          menuOpen={false}
          onMenuToggle={() => {
            window.location.href = "/";
          }}
          leftSlot={
            <button
              type="button"
              className={commandStyles.accountButton}
              data-signed-in={signedIn}
              aria-label={signedIn && profileCode ? `Profile, code ${profileCode}` : undefined}
              onClick={() => {
                if (signedIn) {
                  window.location.href = "/";
                } else {
                  openAccountMode("login");
                }
              }}
            >
              {signedIn && profileCode ? <ProfileCodeBadge code={profileCode} compact /> : signedIn ? "Profile" : "Sign in"}
            </button>
          }
        />
      </div>
      {popupTheme.loaded && !signedIn && accountOpen && (
        <AccountSheet
          popupTheme={popupTheme}
          initialSignIn={accountMode === "login"}
          onModeChange={openAccountMode}
          profileCode={profileCode}
          profileCodeError={profileCodeError}
          profileCodeLoading={profileCodeLoading}
          onRetryProfileCode={retryProfileCode}
          onSignupComplete={completeSignup}
          onClose={() => setAccountOpen(false)}
        />
      )}
    </>
  );
}
