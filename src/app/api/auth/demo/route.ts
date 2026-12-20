import { NextResponse } from "next/server";
import { startSession } from "@/lib/auth";
import { logEvent } from "@/lib/matches";
import { DEMO_PLAYER_ID } from "@/lib/demo-ids";

/**
 * POST /api/auth/demo → Figma tasarımındaki örnek oyuncu "Atahan" olarak giriş yapar.
 * Hocanın ve ekip arkadaşlarının kayıt olmadan uygulamayı denemesi için.
 */

export async function POST() {
  await startSession(DEMO_PLAYER_ID);
  await logEvent(DEMO_PLAYER_ID, "user_logged_in", undefined, { demo: true });
  return NextResponse.json({ id: DEMO_PLAYER_ID });
}
