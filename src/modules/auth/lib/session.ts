import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "../constants/constants";
import { verifySessionToken } from "./jwt";

/**
 * Reads and verifies the current session email from HTTP-only cookies in Server Components.
 */
export async function getSessionUserEmail(): Promise<string> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return "";
    }
    const session = await verifySessionToken(token);
    return session.email;
  } catch {
    return "";
  }
}
