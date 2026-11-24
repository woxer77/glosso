import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";

export default async function HomePage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  let isAuthenticated = false;
  if (sessionToken) {
    try {
      await verifySessionToken(sessionToken);
      isAuthenticated = true;
    } catch {
      isAuthenticated = false;
    }
  }

  if (isAuthenticated) {
    redirect("/dashboard");
  } else {
    redirect("/auth");
  }
}
