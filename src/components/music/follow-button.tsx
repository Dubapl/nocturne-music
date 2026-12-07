"use client";

import { useState } from "react";
import { CheckIcon, PlusIcon } from "@/components/ui/icons";
import { ApiClientError, api } from "@/lib/client/api";
import { classNames } from "@/lib/format";
import { toast } from "@/store/ui";

export function FollowButton({
  artistId,
  initialFollowed,
  followers,
}: {
  artistId: string;
  initialFollowed: boolean;
  followers: number;
}) {
  const [followed, setFollowed] = useState(initialFollowed);
  const [count, setCount] = useState(followers);
  const [pending, setPending] = useState(false);

  const toggle = async () => {
    if (pending) return;
    setPending(true);
    try {
      const result = await api<{ followed: boolean }>(`/api/artists/${artistId}/follow`, { method: "POST" });
      setFollowed(result.followed);
      setCount((value) => Math.max(0, value + (result.followed ? 1 : -1)));
      toast(result.followed ? "Following" : "Unfollowed", { tone: "success" });
    } catch (error) {
      toast(error instanceof ApiClientError && error.status === 401 ? "Sign in to follow artists" : "Could not update follow", {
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
        followed ? "border-sage/40 bg-sage/10 text-sage" : "border-line text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {followed ? <CheckIcon size={14} /> : <PlusIcon size={14} />}
      {followed ? "Following" : "Follow"} · {count}
    </button>
  );
}
