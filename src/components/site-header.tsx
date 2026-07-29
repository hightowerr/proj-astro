"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};

export function SiteHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSlid, setDrawerSlid] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const { data: session, isPending } = useSession();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const hasHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const effectivePending = isPending || !hasHydrated;

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 0);
  });

  const closeDrawer = useCallback(() => {
    setDrawerSlid(false);
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const raf = requestAnimationFrame(() => setDrawerSlid(true));

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer();
        return;
      }

      if (e.key !== "Tab") return;

      const drawer = drawerRef.current;
      if (!drawer) return;

      const focusable = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0] as HTMLElement | undefined;
      const last = focusable[focusable.length - 1] as HTMLElement | undefined;
      if (!first || !last) return;

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen, closeDrawer]);

  const navLinks = [
    { label: "How It Works", href: "#how-it-works" },
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ];

  const brandInk = scrolled ? "var(--al-primary)" : "#fff";
  const navInk = scrolled ? "var(--al-on-surface-variant)" : "rgba(255,255,255,.72)";
  const brandTileBg = scrolled ? "var(--al-gradient-cta)" : "rgba(255,255,255,.12)";
  const headerCtaShadow = scrolled
    ? "var(--al-shadow-cta)"
    : "0 6px 20px rgba(0,10,25,.45), inset 0 0 0 1px rgba(255,255,255,.22)";

  const drawerTransitionClass = reduceMotion ? "" : "transition-transform duration-300 ease-out";
  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--al-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]";

  const handleSignOut = async () => {
    await signOut();
    router.replace("/");
    router.refresh();
  };

  return (
    <>
      <a
        href="#main-content"
        className="focus:bg-[var(--al-surface-container)] sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:rounded-md focus:px-4 focus:py-2 focus:text-[var(--al-on-surface)]"
      >
        Skip to main content
      </a>

      <header
        className="fixed top-0 z-50 w-full"
        role="banner"
        style={{
          background: scrolled ? "rgba(249,249,247,.82)" : "transparent",
          borderBottom: `1px solid ${scrolled ? "var(--al-hairline-strong)" : "transparent"}`,
          backdropFilter: scrolled ? "blur(12px)" : "none",
          transition: "background 250ms ease, border-color 250ms ease",
        }}
      >
        <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className={cn("flex items-center gap-3", focusRing)}
            aria-label="ShowUp homepage"
          >
            <span
              className="grid place-items-center"
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: brandTileBg,
                transition: "background 250ms ease",
              }}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 19, color: "#fff", fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                dashboard_customize
              </span>
            </span>
            <span
              className="text-[15px] font-[800] tracking-[.16em] uppercase"
              style={{ color: brandInk, transition: "color 250ms ease" }}
            >
              ShowUp
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={cn("text-[14px] font-[500]", focusRing)}
                style={{ color: navInk, transition: "color 250ms ease" }}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {effectivePending ? null : session ? (
              <>
                <Link
                  href="/app"
                  className={cn("rounded-[10px] px-4 py-2 text-[14px] font-[700] hover:opacity-90", focusRing)}
                  style={{
                    background: "var(--al-gradient-cta)",
                    color: "var(--al-on-primary)",
                    boxShadow: headerCtaShadow,
                    transition: "box-shadow 250ms ease",
                  }}
                >
                  Open App
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className={cn("rounded-lg px-3 py-2 text-[14px] font-[500]", focusRing)}
                  style={{ color: navInk, transition: "color 250ms ease" }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn("rounded-lg px-3 py-2 text-[14px] font-[500]", focusRing)}
                  style={{ color: navInk, transition: "color 250ms ease" }}
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className={cn("rounded-[10px] px-4 py-2 text-[14px] font-[700] hover:opacity-90", focusRing)}
                  style={{
                    background: "var(--al-gradient-cta)",
                    color: "var(--al-on-primary)",
                    boxShadow: headerCtaShadow,
                    transition: "box-shadow 250ms ease",
                  }}
                >
                  Start Free Trial
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={cn("inline-flex items-center justify-center rounded-md p-2 md:hidden", focusRing)}
            style={{ color: brandInk, transition: "color 250ms ease" }}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">menu</span>
          </button>
        </nav>
      </header>

      {drawerOpen ? (
        <>
          <button
            type="button"
            aria-label="Close menu overlay"
            className={`fixed inset-0 z-40 bg-black/50 ${reduceMotion ? "" : "transition-opacity duration-300"} opacity-100`}
            onClick={closeDrawer}
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className={`fixed top-0 right-0 bottom-0 z-50 w-72 transform p-6 ${drawerSlid ? "translate-x-0" : "translate-x-full"} bg-[var(--al-surface-container)] ${drawerTransitionClass}`}
          >
            <div className="mb-8 flex items-center justify-between">
              <Link
                href="/"
                className={cn("flex items-center gap-3 rounded-md", focusRing)}
                onClick={() => setDrawerOpen(false)}
              >
                <span
                  className="grid place-items-center"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: "var(--al-gradient-cta)",
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 19, color: "#fff", fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    dashboard_customize
                  </span>
                </span>
                <span className="text-[15px] font-[800] tracking-[.16em] uppercase text-[var(--al-primary)]">
                  ShowUp
                </span>
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                className={cn("rounded-md p-2 text-[var(--al-on-surface)]", focusRing)}
                aria-label="Close menu"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-4">
              {navLinks.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn("text-[var(--al-on-surface-variant)] rounded-md text-[14px] font-[500] hover:text-[var(--al-on-surface)]", focusRing)}
                  onClick={() => setDrawerOpen(false)}
                >
                  {item.label}
                </Link>
              ))}

              {effectivePending ? null : session ? (
                <>
                  <Link
                    href="/app"
                    className={cn("inline-flex w-full justify-center rounded-[10px] px-4 py-2 text-[14px] font-[700] hover:opacity-90", focusRing)}
                    style={{
                      background: "var(--al-gradient-cta)",
                      color: "var(--al-on-primary)",
                      boxShadow: "var(--al-shadow-cta)",
                    }}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Open App
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setDrawerOpen(false);
                      await handleSignOut();
                    }}
                    className={cn("text-[var(--al-on-surface-variant)] inline-flex w-full justify-center rounded-lg border border-[var(--al-outline)] px-4 py-2 text-[14px] font-[500] hover:text-[var(--al-on-surface)]", focusRing)}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className={cn("text-[var(--al-on-surface-variant)] mt-2 inline-flex w-full justify-center rounded-lg border border-[var(--al-outline)] px-4 py-2 text-[14px] font-[500] hover:text-[var(--al-on-surface)]", focusRing)}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className={cn("inline-flex w-full justify-center rounded-[10px] px-4 py-2 text-[14px] font-[700] hover:opacity-90", focusRing)}
                    style={{
                      background: "var(--al-gradient-cta)",
                      color: "var(--al-on-primary)",
                      boxShadow: "var(--al-shadow-cta)",
                    }}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Start Free Trial
                  </Link>
                </>
              )}
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
