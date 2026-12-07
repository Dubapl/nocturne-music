"use client";

import { useEffect, useState } from "react";
import { greetingForHour } from "@/lib/format";

/** Time-aware greeting rendered client-side to avoid server/client drift. */
export function Greeting({ name }: { name: string }) {
  const [greeting, setGreeting] = useState("Late night");

  useEffect(() => {
    setGreeting(greetingForHour(new Date().getHours()));
  }, []);

  return (
    <span>
      {greeting}
      {name ? `, ${name.split(" ")[0]}` : ""}
    </span>
  );
}

export function TodayLabel() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    );
  }, []);
  return <span suppressHydrationWarning>{label || "Tonight"}</span>;
}
