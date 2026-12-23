
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { waitForBackend } from "@/lib/backend";
import ThemeToggle from "@/components/ThemeToggle";

function TeamUpLogo() {
  return (
    <svg
      width="100"
      height="100"
      viewBox="0 0 36 36"
      fill="none"
      aria-label="TeamUp logo"
    >
      <path d="M5 25L12 18V29H5V25Z" fill="#8FA89B" />
      <path d="M14 28L23 7H29L20 28H14Z" fill="currentColor" />
      <path d="M22 28L29 14H34L27 28H22Z" fill="#8FA89B" />
    </svg>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();

  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [backendError, setBackendError] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    let mounted = true;
    let redirectTimer: number | undefined;

    const token = localStorage.getItem("access_token");

    setIsAuthenticated(!!token);

    const animationTimer = window.setTimeout(() => {
      if (mounted) setVisible(true);
    }, 100);

    if (token) {
      const preparationTimer = window.setTimeout(() => {
        if (mounted) setIsPreparing(true);
      }, 3500);

      async function prepareWorkspace() {
        const animationComplete = new Promise<void>((resolve) => {
          window.setTimeout(resolve, 3500);
        });

        const [ready] = await Promise.all([
          waitForBackend(),
          animationComplete,
        ]);

        if (!mounted) return;

        if (!ready) {
          setIsPreparing(true);
          setBackendError(true);
          return;
        }

        setExiting(true);

        redirectTimer = window.setTimeout(() => {
          router.replace("/dashboard");
        }, 700);
      }

      void prepareWorkspace();

      return () => {
        mounted = false;
        window.clearTimeout(animationTimer);
        window.clearTimeout(preparationTimer);

        if (redirectTimer !== undefined) {
          window.clearTimeout(redirectTimer);
        }
      };
    }

    // Warm up the backend while a new user views the welcome screen.
    void waitForBackend();

    const exitTimer = window.setTimeout(() => {
      if (mounted) setExiting(true);
    }, 3500);

    redirectTimer = window.setTimeout(() => {
      router.replace("/login");
    }, 4200);

    return () => {
      mounted = false;
      window.clearTimeout(animationTimer);
      window.clearTimeout(exitTimer);

      if (redirectTimer !== undefined) {
        window.clearTimeout(redirectTimer);
      }
    };
  }, [router]);

  async function handleRetry() {
    setRetrying(true);
    setBackendError(false);

    try {
      const ready = await waitForBackend();

      if (ready) {
        setExiting(true);

        window.setTimeout(() => {
          router.replace("/dashboard");
        }, 700);
      } else {
        setBackendError(true);
      }
    } finally {
      setRetrying(false);
    }
  }

  return (
    <main
      className={`relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F7F7F5] px-6 text-[#1D211F] transition-all duration-700 dark:bg-[#111214] dark:text-white ${
        exiting ? "scale-[1.02] opacity-0" : "scale-100 opacity-100"
      }`}
    >
      <ThemeToggle />

      <div
        className={`relative flex flex-col items-center text-center transition-all duration-[1200ms] ease-out ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-5 scale-[0.96] opacity-0"
        }`}
      >
        <div
          className={`mb-7 transition-all duration-[1100ms] ease-out ${
            visible
              ? "translate-y-0 rotate-0 scale-100 opacity-100"
              : "translate-y-4 rotate-[-5deg] scale-90 opacity-0"
          }`}
        >
          <TeamUpLogo />
        </div>

        <h1
          className={`text-[42px] font-semibold tracking-[-2px] transition-all delay-200 duration-1000 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          TeamUp<span className="text-[#8FA89B]">.</span>
        </h1>

        <p
          className={`mt-3 text-base font-medium tracking-tight text-[#6B7280] transition-all delay-500 duration-1000 dark:text-[#9CA3AF] ${
            visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          Plan together. Build together.
        </p>

        <div className="mt-9 flex items-center gap-2.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className={`h-2 w-2 rounded-full bg-[#8FA89B] ${
                visible ? "animate-pulse" : "opacity-0"
              }`}
              style={{ animationDelay: `${dot * 180}ms` }}
            />
          ))}
        </div>

        <p
          className={`mt-7 text-[11px] font-medium tracking-[1.8px] text-[#92978E] transition-all delay-1000 duration-1000 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
          }`}
        >
          A BETTER WAY TO MOVE WORK FORWARD
        </p>

        {isAuthenticated && isPreparing && (
          <div className="mt-9 max-w-sm transition-all duration-500">
            <h2 className="text-lg font-semibold tracking-tight">
              Getting your workspace ready
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#6B7280] dark:text-[#9CA3AF]">
              A better way to organize projects, manage tasks, and work
              together with your team.
            </p>

            <p className="mt-4 text-xs text-[#92978E]">
              {backendError
                ? "Your workspace is taking a little longer to prepare."
                : "Preparing your workspace..."}
            </p>

            {backendError && (
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="mt-4 rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#3b414d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {retrying ? "Trying again..." : "Try again"}
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
