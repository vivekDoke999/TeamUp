
"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import api from "@/lib/api";
import { UserRound, LockKeyhole, Save, Loader2 } from "lucide-react";

interface UserProfile {
  id: number;
  username: string;
  email: string;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { detail?: string } | undefined;
    return data?.detail || fallback;
  }

  return fallback;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const profileChanged =
    !!profile &&
    (username !== profile.username || email !== profile.email);

  const passwordChanged =
    currentPassword.length > 0 &&
    newPassword.length > 0 &&
    confirmPassword.length > 0;

  useEffect(() => {
    let cancelled = false;

    async function fetchProfile() {
      try {
        const response = await api.get<UserProfile>("/users/me");

        if (!cancelled) {
          setProfile(response.data);
          setUsername(response.data.username);
          setEmail(response.data.email);
        }
      } catch (error) {
        console.error("Unable to load profile:", error);

        if (!cancelled) {
          setProfileError(
            getErrorMessage(error, "Unable to load your profile.")
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleProfileUpdate(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setProfileMessage("");
    setProfileError("");

    if (!username.trim() || !email.trim()) {
      setProfileError("Username and email are required.");
      return;
    }

    try {
      setSavingProfile(true);

      const response = await api.patch<UserProfile>("/users/me", {
        username: username.trim(),
        email: email.trim(),
      });

      setProfile(response.data);
      setUsername(response.data.username);
      setEmail(response.data.email);
      setProfileMessage("Profile updated successfully.");
    } catch (error) {
      setProfileError(
        getErrorMessage(error, "Unable to update your profile.")
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordUpdate(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError("New password must be different.");
      return;
    }

    try {
      setSavingPassword(true);

      const response = await api.post("/users/me/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });

      setPasswordMessage(
        response.data.message || "Password updated successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(
        getErrorMessage(error, "Unable to change your password.")
      );
    } finally {
      setSavingPassword(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2.5 text-sm text-[#20242c] outline-none transition placeholder:text-[#a0a5ae] focus:border-[#777e89] focus:ring-2 focus:ring-[#e8e9ec]";

  const labelClass = "text-sm font-medium text-[#454b55]";

  const buttonClass =
    "inline-flex items-center gap-2 rounded-lg bg-[#20242c] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#363c46] disabled:cursor-not-allowed disabled:bg-[#e9eaec] disabled:text-[#9297a1] disabled:opacity-100";

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f9fb] px-6 py-10 md:px-10">
        <div className="mx-auto max-w-4xl text-center text-sm text-[#777e89]">
          <Loader2 className="mx-auto mb-3 animate-spin" size={22} />
          Loading settings...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#9297a1]">
            SETTINGS
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#20242c]">
            Settings
          </h1>

          <p className="mt-2 text-sm text-[#777e89]">
            Manage your account information and security.
          </p>
        </div>

        {/* Profile settings */}
        <section className="mb-6 rounded-lg border border-[#e8e9ec] bg-white p-6">
          <div className="mb-6 flex items-center gap-3 border-b border-[#f0f0f2] pb-5">
            <div className="rounded-lg bg-[#f4f5f6] p-2.5 text-[#555c66]">
              <UserRound size={19} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-[#20242c]">
                Profile information
              </h2>
              <p className="mt-1 text-xs text-[#858b95]">
                Update your account details.
              </p>
            </div>
          </div>

          {profileError && (
            <p className="mb-4 rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p className="mb-4 rounded-md bg-green-50 px-3 py-2.5 text-sm text-green-700">
              {profileMessage}
            </p>
          )}

          <form onSubmit={handleProfileUpdate} className="space-y-5">
            <div>
              <label htmlFor="username" className={labelClass}>
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                minLength={3}
                maxLength={30}
                required
                className={inputClass}
                placeholder="Enter username"
              />
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className={inputClass}
                placeholder="Enter email address"
              />
            </div>

            <div className="flex justify-end border-t border-[#f0f0f2] pt-5">
              <button
                type="submit"
                disabled={
                  savingProfile || !profile || !profileChanged
                }
                className={buttonClass}
              >
                {savingProfile ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {savingProfile ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>

        {/* Password settings */}
        <section className="rounded-lg border border-[#e8e9ec] bg-white p-6">
          <div className="mb-6 flex items-center gap-3 border-b border-[#f0f0f2] pb-5">
            <div className="rounded-lg bg-[#f4f5f6] p-2.5 text-[#555c66]">
              <LockKeyhole size={19} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-[#20242c]">
                Change password
              </h2>
              <p className="mt-1 text-xs text-[#858b95]">
                Choose a strong password for your account.
              </p>
            </div>
          </div>

          {passwordError && (
            <p className="mb-4 rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className="mb-4 rounded-md bg-green-50 px-3 py-2.5 text-sm text-green-700">
              {passwordMessage}
            </p>
          )}

          <form onSubmit={handlePasswordUpdate} className="space-y-5">
            <div>
              <label htmlFor="currentPassword" className={labelClass}>
                Current password
              </label>
              <input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                maxLength={128}
                className={inputClass}
                placeholder="Enter current password"
                autoComplete="current-password"
              />
            </div>

            <div>
              <label htmlFor="newPassword" className={labelClass}>
                New password
              </label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={8}
                maxLength={128}
                className={inputClass}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={8}
                maxLength={128}
                className={inputClass}
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />
            </div>

            <div className="flex justify-end border-t border-[#f0f0f2] pt-5">
              <button
                type="submit"
                disabled={savingPassword || !passwordChanged}
                className={buttonClass}
              >
                {savingPassword ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <LockKeyhole size={16} />
                )}
                {savingPassword ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
