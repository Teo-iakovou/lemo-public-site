"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "../../components/Header";
import { useLanguage } from "../../components/LanguageProvider";
import { readLastBooking, buildIcs } from "../../lib/lastBooking";

const MAPS_URL = "https://www.google.com/maps?q=34.688222,32.956536";
const PHONE_TEL = "tel:+35799884716";
const PHONE_LABEL = "+357 99 884716";

// "YYYY-MM-DD" is the shop's calendar day: format it in UTC so no timezone shifts it.
function dayParts(ds, locale) {
  const [y, m, d] = String(ds || "").split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  const f = (o) => date.toLocaleDateString(locale, { timeZone: "UTC", ...o });
  return {
    day: String(d),
    month: f({ month: "short" }).replace(".", ""),
    weekday: f({ weekday: "long" }),
    full: f({ day: "numeric", month: "long", year: "numeric" }),
  };
}

function endTime(time, minutes) {
  const [h, m] = String(time || "").split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "";
  const total = h * 60 + m + (Number(minutes) || 40);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function AnimatedCheck() {
  return (
    <div className="relative mx-auto h-20 w-20">
      <div className="absolute inset-0 rounded-full bg-emerald-400/20 blur-xl success-glow" />
      <svg viewBox="0 0 52 52" className="relative h-20 w-20" aria-hidden="true">
        <circle cx="26" cy="26" r="24" fill="none" stroke="rgba(52,211,153,0.9)" strokeWidth="2" className="success-circle" />
        <path fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" d="M15 27 l7 7 l15 -16" className="success-check" />
      </svg>
    </div>
  );
}

function SuccessContent() {
  const { t, locale } = useLanguage();
  const searchParams = useSearchParams();
  const isUpdate = searchParams.get("mode") === "updated";
  const idParam = searchParams.get("id") || "";
  const [booking, setBooking] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setBooking(readLastBooking());
    setReady(true);
  }, []);

  const slots = booking?.slots || [];
  const firstName = String(booking?.name || "").trim().split(/\s+/)[0] || "";
  const refId = String(booking?.id || idParam || "").slice(-6).toUpperCase();

  const downloadIcs = () => {
    if (!slots.length) return;
    const ics = buildIcs({
      slots: slots.map((s) => ({
        ...s,
        title: s.barber ? t("success.calendarTitleWith", { barber: s.barber }) : t("success.calendarTitle"),
      })),
      title: t("success.calendarTitle"),
      location: "Lemo Barbershop, Limassol, Cyprus",
      description: `${t("success.reference")} ${refId}\n${PHONE_LABEL}\n${MAPS_URL}`,
    });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lemo-${slots[0].date}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_60%)]">
      <Header />
      <main className="mx-auto w-full max-w-lg px-4 pb-16 pt-24 sm:pt-28">
        <div className={`text-center transition-all duration-700 ${ready ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
          <AnimatedCheck />
          <p className="mt-6 text-[11px] uppercase tracking-[0.35em] text-white/50">{t("success.eyebrow")}</p>
          <h1 className="mt-2 font-display text-4xl leading-none tracking-tight text-white sm:text-5xl">
            {isUpdate ? t("success.updatedTitle2") : t("success.confirmedTitle")}
          </h1>
          <p className="mt-3 text-white/70">
            {firstName ? t("success.greeting", { name: firstName }) : t("success.greetingNoName")}
          </p>
        </div>

        {slots.length > 0 && (
          <section
            className={`relative mt-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] shadow-[0_30px_80px_rgba(0,0,0,0.55)] backdrop-blur transition-all delay-150 duration-700 ${ready ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <span className="font-display text-xl tracking-wide text-white">LEMO</span>
              {refId && (
                <span className="font-mono text-xs text-white/55">
                  {t("success.reference")} <span className="text-white/85">#{refId}</span>
                </span>
              )}
            </div>

            {slots.map((s, i) => {
              const dp = dayParts(s.date, locale);
              return (
                <div key={`${s.date}-${s.time}-${i}`}>
                  {i > 0 && (
                    <div className="relative mx-5 border-t border-dashed border-white/15">
                      <span className="absolute -left-8 -top-3 h-6 w-6 rounded-full bg-[var(--background)]" />
                      <span className="absolute -right-8 -top-3 h-6 w-6 rounded-full bg-[var(--background)]" />
                    </div>
                  )}
                  <div className="flex items-center gap-4 px-5 py-5">
                    <div className="flex h-[4.5rem] w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-white text-black">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-black/55">{dp?.month}</span>
                      <span className="font-display text-3xl leading-none">{dp?.day}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      {slots.length > 1 && (
                        <p className="text-[10px] uppercase tracking-[0.25em] text-white/45">
                          {i === 0 ? t("success.appointment") : t("success.secondAppointment")}
                        </p>
                      )}
                      <p className="truncate text-base font-semibold capitalize text-white">{dp?.weekday}</p>
                      <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-white">
                        {s.time}
                        <span className="text-white/40"> – {endTime(s.time, s.duration)}</span>
                      </p>
                      <p className="mt-1 truncate text-sm text-white/65">
                        {s.barber ? t("success.withBarber", { barber: s.barber }) : ""}
                        {s.bookedFor ? ` · ${t("success.forPerson", { name: s.bookedFor })}` : ""}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 border-t border-white/10 px-5 py-3 text-sm text-white/60 transition hover:bg-white/[0.04] hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
              {t("success.location")}
            </a>
          </section>
        )}

        <div className={`mt-6 grid gap-3 transition-all delay-300 duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          {slots.length > 0 && (
            <button
              type="button"
              onClick={downloadIcs}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-black transition hover:bg-white/90"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
                <path d="M3 9.5h18M8 3v3M16 3v3M12 12.5v5M9.5 15h5" strokeLinecap="round" />
              </svg>
              {t("success.addToCalendar")}
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 items-center justify-center rounded-xl border border-white/20 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t("success.directions")}
            </a>
            <a
              href={PHONE_TEL}
              className="flex h-12 items-center justify-center rounded-xl border border-white/20 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t("success.call")}
            </a>
          </div>
          <Link
            href="/"
            className="mt-1 text-center text-sm text-white/60 underline-offset-4 transition hover:text-white hover:underline"
          >
            {t("success.backHome")}
          </Link>
        </div>

        <p className="mx-auto mt-8 max-w-sm text-center text-xs leading-relaxed text-white/45">
          {t("success.cancelNote")}
        </p>
      </main>
    </div>
  );
}

export default function SuccessPage() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<main className="mx-auto max-w-lg p-6 pt-28 text-center text-white/70">{t("success.loading")}</main>}>
      <SuccessContent />
    </Suspense>
  );
}
