"use client";

import { useEffect, useRef, useState } from "react";

const LENGTH = 6;

// Six separate boxes, Stripe-style, backed by ONE real input laid over them. One input
// (not six) is what lets the phone autofill the whole code from the SMS
// (autocomplete="one-time-code"), and lets paste work in one go.
// On Android Chrome the code is also read straight from the SMS (WebOTP API) when the
// message ends with "@lemobarbershop.com #123456".
export default function OtpInput({ value, onChange, onComplete, disabled, autoFocus, error, ariaLabel }) {
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const digits = String(value || "").replace(/\D+/g, "").slice(0, LENGTH);

  const setCode = (raw) => {
    const next = String(raw || "").replace(/\D+/g, "").slice(0, LENGTH);
    onChangeRef.current?.(next);
    if (next.length === LENGTH) onCompleteRef.current?.(next);
  };

  useEffect(() => {
    if (autoFocus && !disabled) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus, disabled]);

  // Android Chrome: fill the code by itself when the SMS arrives (user taps "Allow" once).
  useEffect(() => {
    if (typeof window === "undefined" || !("OTPCredential" in window)) return undefined;
    const ac = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ["sms"] }, signal: ac.signal })
      .then((cred) => {
        if (cred?.code) setCode(cred.code);
      })
      .catch(() => {});
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeIndex = Math.min(digits.length, LENGTH - 1);

  return (
    <div
      className={`relative mx-auto flex w-full max-w-[22rem] justify-between gap-2 ${error ? "otp-shake" : ""}`}
      onClick={() => inputRef.current?.focus()}
    >
      {Array.from({ length: LENGTH }, (_, i) => {
        const char = digits[i] || "";
        const isActive = focused && i === activeIndex && !disabled;
        return (
          <div
            key={i}
            aria-hidden="true"
            className={[
              "relative flex h-14 flex-1 items-center justify-center rounded-xl border text-2xl font-semibold text-white transition-all duration-150",
              "bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
              error
                ? "border-red-400/70"
                : isActive
                ? "border-white/80 ring-4 ring-white/15"
                : char
                ? "border-white/35"
                : "border-white/15",
              i === 2 ? "mr-2" : "",
            ].join(" ")}
          >
            {char}
            {isActive && !char && (
              <span className="otp-caret absolute h-7 w-[2px] rounded bg-white/80" />
            )}
          </div>
        );
      })}

      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        maxLength={LENGTH}
        value={digits}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => setCode(e.target.value)}
        onPaste={(e) => {
          const text = e.clipboardData?.getData("text") || "";
          if (/\d/.test(text)) {
            e.preventDefault();
            setCode(text);
          }
        }}
        onFocus={(e) => {
          setFocused(true);
          // Keep typing at the end so every new digit goes into the next box.
          const len = e.target.value.length;
          requestAnimationFrame(() => e.target.setSelectionRange?.(len, len));
        }}
        onBlur={() => setFocused(false)}
        // Invisible but real: covers the boxes so a tap anywhere focuses it.
        // 16px avoids the iPhone zoom-on-focus.
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
      />
    </div>
  );
}
