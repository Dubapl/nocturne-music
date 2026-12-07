"use client";

import { CheckIcon, XIcon } from "@/components/ui/icons";
import { useUiStore } from "@/store/ui";

export function Toaster() {
  const toasts = useUiStore((state) => state.toasts);
  const dismiss = useUiStore((state) => state.dismissToast);

  return (
    <div className="pointer-events-none fixed bottom-[150px] right-3 z-[70] flex w-[min(92vw,360px)] flex-col gap-2 lg:bottom-28 lg:right-6">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast-in pointer-events-auto flex items-start gap-3 rounded-xl glass-strong px-4 py-3 shadow-[var(--shadow-float)]"
        >
          <span
            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
              toast.tone === "error" ? "bg-rose/15 text-rose" : "bg-sage/15 text-sage"
            }`}
          >
            {toast.tone === "error" ? <XIcon size={13} /> : <CheckIcon size={13} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-ink">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-[11px] text-muted">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-faint transition-colors hover:text-ink"
          >
            <XIcon size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
