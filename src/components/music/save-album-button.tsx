"use client";

import { useState } from "react";
import { CheckIcon, PlusIcon } from "@/components/ui/icons";
import { ApiClientError, api } from "@/lib/client/api";
import { classNames } from "@/lib/format";
import { toast } from "@/store/ui";

export function SaveAlbumButton({ albumId, initialSaved }: { albumId: string; initialSaved: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);

  const toggle = async () => {
    if (pending) return;
    setPending(true);
    const optimistic = !saved;
    setSaved(optimistic);
    try {
      const result = await api<{ saved: boolean }>(`/api/albums/${albumId}/save`, { method: "POST" });
      setSaved(result.saved);
      toast(result.saved ? "Saved to your library" : "Removed from saved albums", { tone: "success" });
    } catch (error) {
      setSaved(!optimistic);
      toast(error instanceof ApiClientError && error.status === 401 ? "Sign in to save albums" : "Could not save that album", {
        tone: "error",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      className={classNames(
        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] transition-colors",
        saved ? "border-sage/40 bg-sage/10 text-sage" : "border-line text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {saved ? <CheckIcon size={14} /> : <PlusIcon size={14} />}
      {saved ? "Saved" : "Save album"}
    </button>
  );
}
