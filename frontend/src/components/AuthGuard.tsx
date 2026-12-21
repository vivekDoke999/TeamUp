
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, logoutUser } from "@/lib/auth";

export default function AuthGuard({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const [status, setStatus] = useState<
    "checking" | "authenticated" | "error"
  >("checking");

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const handleAuthExpired = () => {
      logoutUser();
      router.replace("/login");
    };

    window.addEventListener("auth:expired", handleAuthExpired);

    async function verifyAuthentication() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        await getCurrentUser();

        if (!cancelled) {
          setStatus("authenticated");
        }
      } catch (error) {
        const statusCode = (
          error as { response?: { status?: number } }
        )?.response?.status;

        if (statusCode === 401 || statusCode === 403) {
          logoutUser();
          router.replace("/login");
          return;
        }

        if (!cancelled) {
          setStatus("error");
        }
      }
    }

    verifyAuthentication();

    return () => {
      cancelled = true;
      window.removeEventListener(
        "auth:expired",
        handleAuthExpired
      );
    };
  }, [router, retryCount]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
        <p className="text-sm text-gray-500">
          Verifying your session...
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fafafa]">
        <p className="text-sm text-gray-600">
          Unable to verify your session. Please check your connection.
        </p>

        <button
          onClick={() => {
            setStatus("checking");
            setRetryCount((count) => count + 1);
          }}
          className="rounded-md bg-gray-900 px-5 py-2 text-sm text-white hover:bg-gray-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
