import { NextResponse } from "next/server";
import { getBackendBaseUrl } from "../../../../lib/backend";
import { AUTH_DISABLED } from "../../../../lib/auth";

// Sends the SMS code that a new account needs before signup.
export async function POST(request) {
  if (AUTH_DISABLED) {
    return NextResponse.json({ message: "Auth disabled" }, { status: 200 });
  }
  try {
    const body = await request.json();
    const phone = String(body?.phone || body?.phoneNumber || "").replace(/\s+/g, "");
    const username = String(body?.name || body?.username || "").trim();
    if (!phone) {
      return NextResponse.json({ error: "Missing phone number" }, { status: 400 });
    }
    const base = getBackendBaseUrl();
    if (!base) {
      return NextResponse.json({ error: "Backend unavailable" }, { status: 503 });
    }
    const res = await fetch(`${base}/api/public-auth/signup/otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber: phone, username }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          error: data?.message || data?.error || "Failed to send OTP",
          code: data?.code,
          retryAfterSec: data?.retryAfterSec,
        },
        { status: res.status }
      );
    }
    return NextResponse.json({
      message: data?.message || "OTP sent",
      resendAfterSec: data?.resendAfterSec || 60,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Unable to send OTP" },
      { status: 500 }
    );
  }
}
