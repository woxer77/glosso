import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { getOrImportCourse } from "@/modules/youtube";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";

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
    // cookies() might throw if invoked outside Next.js request scope (e.g. In unit tests)
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const body = await request.json().catch(() => ({}));
    const playlistUrl = body.playlistUrl || body.url;

    if (!playlistUrl || typeof playlistUrl !== "string") {
      throw new ValidationError("Field 'playlistUrl' or 'url' is required");
    }

    const { course, isCached } = await getOrImportCourse(playlistUrl, session.userId);

    const status = isCached ? 200 : 201;
    return NextResponse.json({ course, isCached }, { status });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);

    const userCourses = await prisma.userCourse.findMany({
      where: { userId: session.userId },
      include: {
        course: {
          include: {
            lessons: {
              orderBy: { lessonNumber: "asc" },
            },
          },
        },
        lastWatchedLesson: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ courses: userCourses }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
