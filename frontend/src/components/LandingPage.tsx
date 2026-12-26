"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coins,
  FlaskConical,
  HeartPulse,
  Leaf,
  Milk,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wheat,
} from "lucide-react";
import { LOCALE_META, Locale } from "@/lib/i18n";
import { LANDING_COPY } from "@/lib/landing-i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { fetchPaymentContextApi } from "@/lib/api-client";

const LOCALE_KEY = "nutrirum_locale";
const LOCALE_MANUAL_KEY = "nutrirum_locale_manual";
const LEGACY_STATE_KEY = "nutrirum_adicales_state_v7";
const TOKEN_STORAGE_KEY = "nutrirum_auth_token";

const SLIDE_FALLBACK_STYLES = [
  "from-emerald-900 via-brand-800 to-slate-900",
  "from-brand-800 via-emerald-700 to-teal-900",
  "from-slate-900 via-emerald-900 to-brand-800",
  "from-teal-900 via-brand-800 to-slate-900",
];

const SLIDE_ICONS = [FlaskConical, Milk, Wheat, ShieldCheck];
const EDU_ICONS = [Coins, HeartPulse, TrendingUp, FlaskConical];

export function LandingPage() {
  const [locale, setLocale] = useState<Locale>("fr");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [heroVideoFailed, setHeroVideoFailed] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const [slideIndex, setSlideIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const slideImgRefs = useRef<Array<HTMLImageElement | null>>([]);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);

  const c = LANDING_COPY[locale];
  const dir = LOCALE_META[locale].dir;
  const totalSlides = c.slides.length;

  // Charger langue & état de connexion existants + auto-détection langue par IP si non choisie manuellement
  useEffect(() => {
    let cancelled = false;
    try {
      const isManual = localStorage.getItem(LOCALE_MANUAL_KEY) === "1";
      const savedLocale = localStorage.getItem(LOCALE_KEY);
      if (isManual && (savedLocale === "fr" || savedLocale === "ar" || savedLocale === "es" || savedLocale === "en")) {
        setLocale(savedLocale);
      } else {
        if (savedLocale === "fr" || savedLocale === "ar" || savedLocale === "es" || savedLocale === "en") {
          setLocale(savedLocale);
        } else {
          const legacyRaw = localStorage.getItem(LEGACY_STATE_KEY);
          if (legacyRaw) {
            const parsed = JSON.parse(legacyRaw);
            if (parsed.locale === "fr" || parsed.locale === "ar" || parsed.locale === "es" || parsed.locale === "en") {
              setLocale(parsed.locale);
            }
          }
        }
        fetchPaymentContextApi()
          .then((ctx) => {
            if (cancelled || !ctx.suggested_locale) return;
            if (localStorage.getItem(LOCALE_MANUAL_KEY) === "1") return;
            setLocale(ctx.suggested_locale);
          })
          .catch(() => {});
      }
      setIsLoggedIn(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
    } catch {
      // ignore storage errors
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectLocale = (next: Locale) => {
    setLocale(next);
    try {
      localStorage.setItem(LOCALE_MANUAL_KEY, "1");
      localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // ignore
    }
  };

  // Synchroniser <html dir & lang> + persister pour /login et /ration
  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale, dir]);

  // Détecte aussi les médias déjà en erreur avant l'hydratation React (évite l'icône d'image cassée)
  useEffect(() => {
    const failed: Record<number, boolean> = {};
    slideImgRefs.current.forEach((img, idx) => {
      if (img && img.complete && img.naturalWidth === 0) {
        failed[idx] = true;
      }
    });
    if (Object.keys(failed).length > 0) {
      setFailedSlides((prev) => ({ ...prev, ...failed }));
    }
    if (heroVideoRef.current?.error) {
      setHeroVideoFailed(true);
    }
  }, []);

  // Autoplay carrousel (toutes les 4.5s, pause au survol)
  useEffect(() => {
    if (carouselPaused) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % totalSlides);
    }, 4500);
    return () => window.clearInterval(id);
  }, [carouselPaused, totalSlides]);

  const goPrev = () => setSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setSlideIndex((prev) => (prev + 1) % totalSlides);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 45) {
      if (dir === "rtl") {
        if (delta > 0) goNext();
        else goPrev();
      } else {
        if (delta < 0) goNext();
        else goPrev();
      }
    }
    touchStartX.current = null;
  };

  const ctaHref = isLoggedIn ? "/ration" : "/login";

  return (
    <div dir={dir} className="min-h-screen bg-slate-50 text-slate-900">
      {/* 1. Barre de navigation supérieure (Header) */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/images/adicales-logo.png"
                alt="Sarl Adicales Algerie"
                className="h-9 w-auto shrink-0 object-contain sm:h-10"
              />
              <div className="hidden h-7 w-px bg-slate-200 sm:block" />
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-tight text-slate-900">
                  NutriRum <span className="text-brand-700">by ADICALES</span>
                </div>
                <div className="hidden text-[10px] font-medium text-slate-500 sm:block">
                  Sarl Adicales Algerie
                </div>
              </div>
            </Link>

            <div className="flex items-center gap-2 md:hidden">
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-brand-800"
              >
                {isLoggedIn ? c.navCtaLoggedIn : c.navCtaLoggedOut}
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 md:justify-end md:gap-4 md:border-t-0 md:pt-0">
            <nav className="flex items-center gap-1 text-xs font-semibold">
              <a
                href="#accueil"
                className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 hover:text-brand-800"
              >
                {c.navHome}
              </a>
              <Link
                href="/ration"
                className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 hover:text-brand-800"
              >
                {c.navCalculator}
              </Link>
            </nav>

            <LanguageSwitcher locale={locale} onChange={handleSelectLocale} />

            <Link
              href={ctaHref}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-800 md:inline-flex"
            >
              {isLoggedIn ? c.navCtaLoggedIn : c.navCtaLoggedOut}
              <ArrowRight className={`h-3.5 w-3.5 ${dir === "rtl" ? "rotate-180" : ""}`} />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section : vidéo MP4 prioritaire si déposée, sinon visuel HD animé (Ken Burns) */}
      <section
        id="accueil"
        className="relative isolate flex min-h-[78vh] items-center overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-brand-900 text-white"
      >
        {/* Visuel HD animé (effet drone fluide) affiché immédiatement et servant aussi de poster */}
        <img
          src="/landing/hero-adicales.jpg"
          alt="NutriRum by ADICALES"
          className="hero-ken-burns absolute inset-0 -z-20 h-full w-full object-cover"
        />

        {!heroVideoFailed && (
          <video
            ref={heroVideoRef}
            poster="/landing/hero-adicales.jpg"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setHeroVideoFailed(true)}
          >
            <source src="/landing/hero-adicales.mp4" type="video/mp4" />
          </video>
        )}

        {/* Overlay sombre léger pour la lisibilité du texte */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/55 to-slate-950/40" />

        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#77bc1f]/40 bg-[#77bc1f]/15 px-3.5 py-1 text-xs font-bold text-[#c7f483] backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{c.heroBadge}</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {c.heroTitle}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-xl">
              {c.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/ration"
                className="inline-flex items-center gap-2 rounded-xl bg-[#77bc1f] px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-105"
              >
                <span>{c.heroCtaPrimary}</span>
                <ArrowRight className={`h-4 w-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
              </Link>
              <a
                href="#decouvrir"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                <span>{c.heroCtaSecondary}</span>
              </a>
            </div>

            {/* Indicateurs clés */}
            <div className="mt-12 grid max-w-2xl grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
              {c.heroStats.map((stat, idx) =>
                stat.value === "DZD_NONE" ? (
                  <div key={idx} className="flex items-center">
                    <div className="text-sm font-extrabold text-[#a7ea4c] sm:text-base">
                      {stat.label}
                    </div>
                  </div>
                ) : (
                  <div key={idx}>
                    <div className="text-xl font-extrabold text-[#a7ea4c] sm:text-2xl">
                      {stat.value}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-300">{stat.label}</div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bandeau de texte défilant continu (Marquee / Ticker) */}
      <div className="marquee-container overflow-hidden border-y border-brand-800 bg-brand-800 py-3 text-white">
        <div className="marquee-track flex items-center gap-10 whitespace-nowrap text-xs font-semibold sm:text-sm">
          {[...c.marqueeItems, ...c.marqueeItems].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-3 px-2">
              <Leaf className="h-4 w-4 shrink-0 text-[#9ee146]" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 4. Carrousel publicitaire d'images auto-défilant */}
      <section id="decouvrir" className="mx-auto max-w-7xl px-4 py-14 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
              {c.carouselEyebrow}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {c.carouselTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">{c.carouselSubtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label={c.prevSlide}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-brand-600 hover:text-brand-700"
            >
              <ChevronLeft className={`h-5 w-5 ${dir === "rtl" ? "rotate-180" : ""}`} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={c.nextSlide}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-brand-600 hover:text-brand-700"
            >
              <ChevronRight className={`h-5 w-5 ${dir === "rtl" ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>

        <div
          className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 shadow-xl"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="relative h-[320px] w-full sm:h-[420px] lg:h-[480px]">
            {c.slides.map((slide, idx) => {
              const active = idx === slideIndex;
              const Icon = SLIDE_ICONS[idx % SLIDE_ICONS.length];
              const failed = Boolean(failedSlides[idx]);

              return (
                <div
                  key={slide.src}
                  aria-hidden={!active}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    active ? "z-10 opacity-100" : "z-0 pointer-events-none opacity-0"
                  }`}
                >
                  {!failed ? (
                    <img
                      ref={(el) => {
                        slideImgRefs.current[idx] = el;
                      }}
                      src={slide.src}
                      alt={slide.title}
                      loading={idx === 0 ? "eager" : "lazy"}
                      onError={() =>
                        setFailedSlides((prev) => ({ ...prev, [idx]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${SLIDE_FALLBACK_STYLES[idx % SLIDE_FALLBACK_STYLES.length]}`}
                    >
                      <div className="flex flex-col items-center gap-3 text-white/25">
                        <Icon className="h-24 w-24 sm:h-32 sm:w-32" strokeWidth={1.2} />
                        <span className="font-mono text-xs uppercase tracking-widest text-white/40">
                          {slide.src}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Overlay texte superposé */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                  <div className="absolute bottom-0 start-0 end-0 p-6 sm:p-10">
                    <span className="inline-flex rounded-full bg-[#77bc1f] px-3 py-1 text-[11px] font-extrabold text-slate-950">
                      {slide.badge}
                    </span>
                    <h3 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
                      {slide.title}
                    </h3>
                    <p className="mt-2 max-w-2xl text-sm text-slate-200 sm:text-lg">
                      {slide.caption}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Indicateurs (dots) */}
          <div className="absolute bottom-4 end-6 z-20 flex items-center gap-2 sm:bottom-8 sm:end-10">
            {c.slides.map((s, idx) => (
              <button
                key={s.src}
                type="button"
                aria-label={`${idx + 1} / ${totalSlides}`}
                onClick={() => setSlideIndex(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx === slideIndex
                    ? "w-8 bg-[#77bc1f]"
                    : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Section pédagogique : Pourquoi calculer une ration équilibrée ? */}
      <section className="border-t border-slate-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
              {c.eduEyebrow}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {c.eduTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600">{c.eduSubtitle}</p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.eduCards.map((card, idx) => {
              const Icon = EDU_ICONS[idx % EDU_ICONS.length];
              return (
                <div
                  key={card.title}
                  className="group rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:-translate-y-0.5 hover:border-brand-300 hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm transition group-hover:bg-[#77bc1f] group-hover:text-slate-950">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Appel à l'action final (CTA) */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-800 to-emerald-950 px-6 py-12 text-center text-white shadow-xl sm:px-12 sm:py-16">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {c.finalCtaTitle}
            </h2>
            <p className="mt-3 text-sm text-brand-100 sm:text-base">
              {c.finalCtaSubtitle}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/ration"
                className="inline-flex items-center gap-2 rounded-xl bg-[#77bc1f] px-7 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-105"
              >
                <span>{c.finalCtaButton}</span>
                <ArrowRight className={`h-4 w-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
              </Link>
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                {isLoggedIn ? c.navCtaLoggedIn : c.navCtaLoggedOut}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs text-slate-500 sm:flex-row sm:text-start">
          <div className="flex items-center gap-3">
            <img
              src="/images/adicales-logo.png"
              alt="Sarl Adicales Algerie"
              className="h-7 w-auto object-contain"
            />
            <span>{c.footerTagline}</span>
          </div>
          <div className="font-semibold text-slate-700">{c.footerCopyright}</div>
        </div>
      </footer>
    </div>
  );
}
