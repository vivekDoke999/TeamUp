
"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="fixed right-5 top-5 z-50 h-10 w-10 rounded-lg border border-[#E4E6E3] dark:border-[#2A2B2E]" />
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="fixed right-5 top-5 z-50 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E6E3] bg-white text-[#1D211F] transition hover:bg-[#F7F7F5] dark:border-[#2A2B2E] dark:bg-[#17181B] dark:text-white dark:hover:bg-[#222327]"
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
