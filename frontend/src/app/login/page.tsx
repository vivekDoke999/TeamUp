
"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { loginUser } from "@/lib/auth";
import { waitForBackend } from "@/lib/backend";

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

      // Wait for Render to finish waking up.
      const isBackendReady = await waitForBackend();

      if (!isBackendReady) {
        setError(
          "The server is taking longer than expected to start. Please try again."
        );
        return;
      }

      setConnectionStatus("Server connected. Signing you in...");

      // Send the login request once the backend is ready.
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
          setError(
            "Unable to connect to the server. Please check your connection and try again."
          );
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
    <main className="flex min-h-screen bg-white">
      <section className="hidden w-[46%] flex-col justify-between bg-[#252932] p-12 text-white lg:flex">
        <Link href="/" className="text-xl font-semibold tracking-tight">
          TeamUp<span className="text-[#a5b8d5]">.</span>
        </Link>

        <div className="max-w-md">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[2px] text-[#a5b8d5]">
            Project collaboration
          </p>

          <h1 className="text-4xl font-semibold leading-[1.2] tracking-tight">
            Good work happens when teams work together.
          </h1>

          <p className="mt-6 text-sm leading-7 text-[#b9bdc7]">
            Bring projects, tasks, and people together in one organized
            workspace.
          </p>

          <div className="mt-12 border-l-2 border-[#7187a9] pl-4">
            <p className="text-sm leading-6 text-[#d6d9df]">
              A clearer way to plan work, keep track of progress, and
              move projects forward.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#8f949f]">
          © 2026 TeamUp. All rights reserved.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[390px]">
          <div className="mb-10 lg:hidden">
            <Link href="/" className="text-xl font-semibold text-[#252932]">
              TeamUp<span className="text-[#526b91]">.</span>
            </Link>
          </div>

          <div className="mb-8">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[#858b96]">
              Welcome back
            </p>

            <h2 className="text-[29px] font-semibold tracking-tight text-[#252932]">
              Sign in to your account
            </h2>

            <p className="mt-2 text-sm text-[#858b96]">
              Enter your details to access your workspace.
            </p>

            {registered && (
              <p className="mt-4 rounded-md bg-green-50 px-3 py-3 text-sm text-green-700">
                Account created successfully. Please sign in.
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-sm font-medium text-[#424854]"
              >
                Username
              </label>

              <div className="flex h-11 items-center gap-3 rounded-md border border-[#e2e4e8] px-3 focus-within:border-[#7187a9]">
                <UserRound size={17} className="text-[#9297a1]" />

                <input
                  id="username"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#b0b4bc]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-[#424854]"
              >
                Password
              </label>

              <div className="flex h-11 items-center gap-3 rounded-md border border-[#e2e4e8] px-3 focus-within:border-[#7187a9]">
                <LockKeyhole size={17} className="text-[#9297a1]" />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#b0b4bc]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="text-[#9297a1] hover:text-[#424854]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md bg-[#fdf0ef] px-3 py-2 text-xs text-[#a33d35]"
              >
                {error}
              </p>
            )}

            {connectionStatus && (
              <p
                className="text-center text-xs text-[#7187a9]"
                role="status"
              >
                {connectionStatus}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#252932] text-sm font-medium text-white transition hover:bg-[#3b424e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Connecting..." : "Sign in"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-[#858b96]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-[#526b91] hover:underline"
            >
              Create account
            </Link>
          </p>

          <p className="mt-12 text-center text-xs text-[#a0a4ac]">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-white text-sm text-[#858b96]">
          Loading...
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
