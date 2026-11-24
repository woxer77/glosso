import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { updateMastery } from "@/modules/vocabulary/server";

const updateMasterySchema = z.object({
  mastery: z.enum(["weak", "medium", "strong"]),
});

async function extractSessionToken(request: NextRequest): Promise<string | null> {
  const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieValue) {
    return cookieValue;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      return token;
    }
  } catch {
    // cookies() may throw outside Next.js request lifecycle
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const parsed = updateMasterySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid mastery payload", parsed.error.flatten());
    }

    const updated = await updateMastery(session.userId, id, parsed.data.mastery);

    return NextResponse.json({ ...updated, item: updated }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
