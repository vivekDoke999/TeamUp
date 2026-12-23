
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserRound,
} from "lucide-react";

import { registerUser } from "@/lib/auth";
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

export default function RegisterPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await registerUser({
        username: username.trim(),
        email: email.trim(),
        password,
      });

      router.push("/login?registered=true");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;

        if (status === 409) {
          setError("Username or email already exists.");
        } else if (status === 422) {
          setError("Please check your username, email and password.");
        } else if (!err.response) {
          setError("Cannot connect to the server. Please try again.");
        } else {
          setError(err.response.data?.detail || "Registration failed.");
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F5] px-4 py-10 text-[#1D211F] transition-colors dark:bg-[#111214] dark:text-white">
      <ThemeToggle />

      <section className="w-full max-w-[420px] rounded-2xl border border-[#E4E6E3] bg-white p-7 shadow-sm sm:p-10 dark:border-[#2A2B2E] dark:bg-[#17181B] dark:shadow-none">
        <TeamUpLogo />

        <div className="mb-7 mt-9">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#8E9299]">
            Get started
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Create your account
          </h1>

          <p className="mt-2 text-sm text-[#6B7280] dark:text-[#8E9299]">
            Create your account and bring your team together.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-xs font-medium"
            >
              Username
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#E4E6E3] bg-white px-3.5 transition focus-within:border-[#8FA89B] focus-within:ring-1 focus-within:ring-[#8FA89B]/40 dark:border-[#2A2B2E] dark:bg-[#111214]">
              <UserRound size={16} className="shrink-0 text-[#9297A1]" />

              <input
                id="username"
                type="text"
                required
                minLength={3}
                maxLength={30}
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#A0A4AC]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium"
            >
              Email address
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#E4E6E3] bg-white px-3.5 transition focus-within:border-[#8FA89B] focus-within:ring-1 focus-within:ring-[#8FA89B]/40 dark:border-[#2A2B2E] dark:bg-[#111214]">
              <Mail size={16} className="shrink-0 text-[#9297A1]" />

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#A0A4AC]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium"
            >
              Password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#E4E6E3] bg-white px-3.5 transition focus-within:border-[#8FA89B] focus-within:ring-1 focus-within:ring-[#8FA89B]/40 dark:border-[#2A2B2E] dark:bg-[#111214]">
              <Lock size={16} className="shrink-0 text-[#9297A1]" />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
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

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-xs font-medium"
            >
              Confirm password
            </label>

            <div className="flex h-12 items-center gap-3 rounded-lg border border-[#E4E6E3] bg-white px-3.5 transition focus-within:border-[#8FA89B] focus-within:ring-1 focus-within:ring-[#8FA89B]/40 dark:border-[#2A2B2E] dark:bg-[#111214]">
              <Lock size={16} className="shrink-0 text-[#9297A1]" />

              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter password again"
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#A0A4AC]"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                className="flex h-10 w-10 shrink-0 items-center justify-center text-[#9297A1] hover:text-current"
              >
                {showConfirmPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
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

          <button
            type="submit"
            disabled={loading}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1D211F] text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-[#111214] dark:hover:bg-neutral-200"
          >
            {loading ? "Creating account..." : "Create account"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6B7280] dark:text-[#8E9299]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1D211F] underline underline-offset-4 dark:text-[#8FA89B] dark:no-underline"
          >
            Sign in
          </Link>
        </p>

        <p className="mt-6 text-center text-[11px] leading-5 text-[#6B7280]/80 dark:text-[#8E9299]/80">
          By creating an account, you agree to our Terms of Service and
          Privacy Policy.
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
