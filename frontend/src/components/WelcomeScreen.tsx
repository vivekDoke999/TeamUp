
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { waitForBackend } from "@/lib/backend";

export default function WelcomeScreen() {
  const router = useRouter();

  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    // Returning users skip the welcome screen.
    if (token) {
      router.replace("/dashboard");
      return;
    }

    // Start waking Render in the background.
    void waitForBackend();

    const animationTimer = window.setTimeout(() => {
      setVisible(true);
    }, 100);

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 3500);

    const redirectTimer = window.setTimeout(() => {
      router.replace("/login");
    }, 4200);

    return () => {
      window.clearTimeout(animationTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <main
      className={`relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f7f5] px-6 transition-all duration-700 ${
        exiting
          ? "scale-[1.02] opacity-0"
          : "scale-100 opacity-100"
      }`}
    >
      {/* Subtle background details */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e9ece6]/40 blur-3xl" />

      <div
        className={`relative flex flex-col items-center text-center transition-all duration-[1200ms] ease-out ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-5 scale-[0.96] opacity-0"
        }`}
      >
        {/* Logo */}
        <div
          className={`mb-7 transition-all duration-[1100ms] ease-out ${
            visible
              ? "translate-y-0 rotate-0 scale-100 opacity-100"
              : "translate-y-4 rotate-[-5deg] scale-90 opacity-0"
          }`}
        >
          <Image
            src="/teamup-logo.png"
            alt="TeamUp logo"
            width={110}
            height={110}
            priority
            className="h-[110px] w-[110px] object-contain"
          />
        </div>

        {/* Brand name */}
        <h1
          className={`text-[42px] font-semibold tracking-[-2px] text-[#252932] transition-all delay-200 duration-1000 ease-out ${
            visible
              ? "translate-y-0 opacity-100"
              : "translate-y-3 opacity-0"
          }`}
        >
          TeamUp<span className="text-[#899b83]">.</span>
        </h1>

        {/* Tagline */}
        <p
          className={`mt-3 text-base font-medium tracking-[-0.3px] text-[#555c55] transition-all delay-500 duration-1000 ease-out ${
            visible
              ? "translate-y-0 opacity-100"
              : "translate-y-3 opacity-0"
          }`}
        >
          Plan together. Build together.
        </p>

        {/* Animated connected dots */}
        <div className="mt-9 flex items-center gap-2.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className={`h-2 w-2 rounded-full bg-[#899b83] transition-all duration-500 ${
                visible
                  ? "scale-100 opacity-100"
                  : "scale-0 opacity-0"
              }`}
              style={{
                transitionDelay: `${700 + dot * 180}ms`,
                animation: visible
                  ? `teamupPulse 1.2s ease-in-out ${1.2 + dot * 0.2}s infinite`
                  : "none",
              }}
            />
          ))}
        </div>

        {/* Supporting text */}
        <p
          className={`mt-7 text-[11px] font-medium tracking-[1.8px] text-[#92978e] transition-all delay-[1100ms] duration-1000 ${
            visible
              ? "translate-y-0 opacity-100"
              : "translate-y-2 opacity-0"
          }`}
        >
          A BETTER WAY TO MOVE WORK FORWARD
        </p>
      </div>

      <style jsx>{`
        @keyframes teamupPulse {
          0%,
          100% {
            opacity: 0.45;
            transform: scale(0.85);
          }
          50% {
            opacity: 1;
            transform: scale(1.25);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
