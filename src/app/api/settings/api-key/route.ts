import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import {
  generateUserPersonalApiKey,
  revokeUserPersonalApiKey,
} from "@/modules/settings/server";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const result = await generateUserPersonalApiKey(session.userId);

    return NextResponse.json(
      {
        ...result,
        hasPersonalApiKey: true,
      },
      { status: 201 }
    );
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    await revokeUserPersonalApiKey(session.userId);

    return NextResponse.json(
      {
        hasPersonalApiKey: false,
        personalApiKeyPrefix: null,
      },
      { status: 200 }
    );
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
