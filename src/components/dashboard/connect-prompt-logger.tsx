"use client";

import { useEffect } from "react";

interface ConnectPromptLoggerProps {
  triggerType: "no_show" | "day_7_fallback";
}

export function ConnectPromptLogger({ triggerType }: ConnectPromptLoggerProps) {
  useEffect(() => {
    fetch("/api/connect-prompt-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "shown", triggerType }),
    }).catch(() => {});
  }, [triggerType]);

  return null;
}

export function logConnectPromptClick(triggerType: "no_show" | "day_7_fallback") {
  fetch("/api/connect-prompt-event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType: "clicked", triggerType }),
  }).catch(() => {});
}
