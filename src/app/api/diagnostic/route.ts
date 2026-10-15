import { NextRequest, NextResponse } from "next/server";
import { isProductionRuntime } from "@/lib/env";

/**
 * Fire-and-forget client diagnostics from the booking form, which only posts
 * here under the Playwright flags. Anyone could otherwise write arbitrary
 * strings into the production function logs, so the route does not exist
 * there (JSM audit B2/B5).
 */
export async function POST(req: NextRequest) {
  if (isProductionRuntime()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    console.warn(`[client-diagnostic] ${body.event}`, body.payload);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
