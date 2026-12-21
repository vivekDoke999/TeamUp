
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }

  return context;
}

export default function ToastProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = Date.now() + Math.random();

      setToasts((current) => [
        ...current,
        { id, message, type },
      ]);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((current) =>
      current.filter((toast) => toast.id !== id)
    );
  }, []);

  useEffect(() => {
    const timers = toasts.map((toast) =>
      setTimeout(() => dismissToast(toast.id), 3500)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [toasts, dismissToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-5 top-5 z-[100] flex w-[calc(100%-40px)] max-w-[360px] flex-col gap-3"
      >
        {toasts.map((toast) => {
          const styles = {
            success: {
              icon: <CheckCircle2 size={19} />,
              container: "border-[#dce9df] bg-white text-[#53775e]",
            },
            error: {
              icon: <XCircle size={19} />,
              container: "border-[#eadada] bg-white text-[#a34f4f]",
            },
            info: {
              icon: <Info size={19} />,
              container: "border-[#dce3ed] bg-white text-[#526b91]",
            },
          };

          const style = styles[toast.type];

          return (
            <div
              key={toast.id}
              role={toast.type === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg ${style.container}`}
            >
              <span className="mt-0.5 shrink-0">
                {style.icon}
              </span>

              <p className="flex-1 text-sm leading-5 text-[#424854]">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 text-[#9297a1] transition hover:text-[#252932]"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
