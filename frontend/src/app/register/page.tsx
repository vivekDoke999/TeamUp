
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerUser } from "@/lib/auth";
import axios from "axios";

export default function RegisterPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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
    <main className="min-h-screen grid md:grid-cols-2 bg-white">
      <section className="hidden md:flex flex-col justify-between bg-[#252932] p-12 text-white">
        <h1 className="text-2xl font-semibold">TeamUp</h1>

        <div className="max-w-md">
          <p className="text-4xl font-semibold leading-tight">
            Good work happens when teams work together.
          </p>
          <p className="mt-5 text-sm text-gray-400">
            Create your workspace and bring your projects into one place.
          </p>
        </div>

        <p className="text-xs text-gray-500">
          TeamUp · Project management
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h2 className="text-3xl font-semibold text-[#252932]">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Get started with your TeamUp workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Username
              </label>
              <input
                required
                minLength={3}
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
                className="w-full rounded-md border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#526b91]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Email address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#526b91]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Password
              </label>
              <input
                required
                type="password"
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-md border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#526b91]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Confirm password
              </label>
              <input
                required
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter password again"
                className="w-full rounded-md border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#526b91]"
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#252932] py-3 text-sm font-medium text-white hover:bg-[#343a46] disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#526b91]">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
