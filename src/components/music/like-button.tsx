"use client";

import { useEffect, useState, useTransition } from "react";
import { ApiClientError, api } from "@/lib/client/api";
import { HeartIcon } from "@/components/ui/icons";
import { classNames } from "@/lib/format";
import { toast } from "@/store/ui";

type Props = {
  trackId: string;
  initialLiked: boolean;
  title: string;
  size?: number;
  className?: string;
  labels?: boolean;
};

export function LikeButton({ trackId, initialLiked, title, size = 17, className, labels = false }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [pending, startTransition] = useTransition();

  useEffect(() => setLiked(initialLiked), [initialLiked, trackId]);

  const toggle = () => {
    if (pending) return;
    const optimistic = !liked;
    setLiked(optimistic);
    startTransition(async () => {
      try {
        if (optimistic) {
          await api("/api/likes", { method: "POST", json: { trackId } });
        } else {
          await api(`/api/likes?trackId=${trackId}`, { method: "DELETE" });
        }
      } catch (error) {
        setLiked(!optimistic);
        if (error instanceof ApiClientError && error.status === 401) {
          toast("Sign in to save music", { description: "Your likes live in your library.", tone: "error" });
        } else {
          toast("Could not update your likes", { tone: "error" });
        }
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? `Remove ${title} from liked songs` : `Like ${title}`}
      className={classNames(
        "group inline-flex items-center gap-2 rounded-full text-muted transition-colors hover:text-ink",
        liked && "text-rose",
        className,
      )}
    >
      <HeartIcon
        size={size}
        filled={liked}
        className={classNames("transition-transform group-active:scale-90", liked && "scale-105")}
      />
      {labels && <span className="text-sm">{liked ? "Liked" : "Like"}</span>}
    </button>
  );
}
