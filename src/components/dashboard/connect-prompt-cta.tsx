"use client";

import Link from "next/link";
import { logConnectPromptClick } from "./connect-prompt-logger";

interface ConnectPromptCtaProps {
  triggerType: "no_show" | "day_7_fallback";
  className?: string;
  style?: React.CSSProperties;
}

export function ConnectPromptCta({ triggerType, className, style }: ConnectPromptCtaProps) {
  return (
    <Link
      href="/app/settings/stripe-connect"
      className={className}
      style={style}
      onClick={() => logConnectPromptClick(triggerType)}
    >
      Enable deposit protection
      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
    </Link>
  );
}
