
"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  UserRound,
} from "lucide-react";

import { loginUser } from "@/lib/auth";
import { waitForBackend } from "@/lib/backend";
import ThemeToggle from "@/components/ThemeToggle";

function TeamUpLogo() {
  return (
    <div className="flex items-center justify-center gap-2.5">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        aria-label="TeamUp logo"
      >
        <path d="M5 25L12 18V29H5V25Z" fill="#8FA89B" />
        <path d="M14 28L23 7H29L20 28H14Z" fill="currentColor" />
        <path d="M22 28L29 14H34L27 28H22Z" fill="#8FA89B" />
      </svg>

      <span className="text-2xl font-bold tracking-tight">
        TeamUp<span className="text-[#8FA89B]">.</span>
      </span>
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const registered = searchParams.get("registered") === "true";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);
      setConnectionStatus("Connecting to TeamUp server...");

      const isBackendReady = await waitForBackend();

      if (!isBackendReady) {
        setError(
          "The server is taking longer than expected to start. Please try again."
        );
        return;
      }

      setConnectionStatus("Server connected. Signing you in...");

      await loginUser({
        username: username.trim(),
        password,
      });

      router.replace("/dashboard");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setError("Invalid username or password.");
        } else if (err.response?.status === 429) {
          setError("Too many login attempts. Please try again later.");
        } else if (!err.response) {
          setError("Unable to connect. Please check your connection.");
        } else {
          setError(
            err.response.data?.detail || "Login failed. Please try again."
          );
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
      setConnectionStatus("");
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F5] px-4 py-8 text-[#1D211F] transition-colors dark:bg-[#111214] dark:text-white">
      <ThemeToggle />

      <section className="w-full max-w-[400px] rounded-2xl border border-[#E4E6E3] bg-white p-7 shadow-sm sm:max-w-[420px] sm:p-10 dark:border-[#2A2B2E] dark:bg-[#17181B] dark:shadow-none">
        <TeamUpLogo />

        <div className="mb-8 mt-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#8E9299]">
            Welcome back
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Sign in to your account
          </h1>

          <p className="mt-2 text-sm text-[#6B7280] dark:text-[#8E9299]">
            Enter your details to access your workspace.
          </p>

          {registered && (
            <p className="mt-4 rounded-lg border border-[#8FA89B]/40 bg-[#8FA89B]/10 p-3 text-sm text-[#526B5D] dark:text-[#B5CDBF]">
              Account created successfully. Please sign in.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-xs font-medium"
            >
              Email or username
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#E4E6E3] bg-white px-3.5 transition focus-within:border-[#8FA89B] focus-within:ring-1 focus-within:ring-[#8FA89B]/40 dark:border-[#2A2B2E] dark:bg-[#111214]">
              <UserRound size={16} className="shrink-0 text-[#9297A1]" />

              <input
                id="username"
                type="text"
                required
                autoComplete="username"
                placeholder="shadow@teamup.com"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#A0A4AC]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-xs font-medium">
                Password
              </label>

              <Link
                href="/forgot-password"
                className="text-xs text-[#6B7280] hover:text-[#8FA89B] dark:text-[#8E9299]"
              >
                Forgot password?
              </Link>
            </div>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#E4E6E3] bg-white px-3.5 transition focus-within:border-[#8FA89B] focus-within:ring-1 focus-within:ring-[#8FA89B]/40 dark:border-[#2A2B2E] dark:bg-[#111214]">
              <Lock size={16} className="shrink-0 text-[#9297A1]" />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#A0A4AC]"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="flex h-10 w-10 shrink-0 items-center justify-center text-[#9297A1] hover:text-current"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-300/40 bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300"
            >
              {error}
            </p>
          )}

          {connectionStatus && (
            <p role="status" className="text-center text-xs text-[#8FA89B]">
              {connectionStatus}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1D211F] text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-[#111214] dark:hover:bg-neutral-200"
          >
            {loading ? "Connecting..." : "Sign in"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6B7280] dark:text-[#8E9299]">
          Don't have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#1D211F] underline underline-offset-4 dark:text-[#8FA89B] dark:no-underline"
          >
            Create account
          </Link>
        </p>

        <p className="mt-6 text-center text-[11px] leading-5 text-[#6B7280]/80 dark:text-[#8E9299]/80">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </section>

      <footer className="mt-7 text-center">
        <p className="text-xs font-medium text-[#6B7280] dark:text-[#8E9299]">
          Plan together. Build together.
        </p>
        <p className="mt-1 text-[10px] tracking-[0.16em] text-[#92978E]">
          A BETTER WAY TO MOVE WORK FORWARD
        </p>
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F7F7F5] text-sm text-[#6B7280] dark:bg-[#111214] dark:text-[#8E9299]">
          Loading...
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
