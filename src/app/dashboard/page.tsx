import { getSessionUserEmail } from "@/modules/auth/server";
import { DashboardView } from "@/modules/dashboard";

export default async function DashboardPage() {
  const userEmail = await getSessionUserEmail();

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text relative overflow-x-hidden selection:bg-brand selection:text-brand-fg">
      <div
        className="fixed inset-0 pointer-events-none -z-10 select-none overflow-hidden text-border"
        aria-hidden="true"
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-90 dark:opacity-65 [mask-image:radial-gradient(ellipse_85%_80%_at_50%_50%,#000_55%,transparent_100%)]"
          width="100%"
          height="100%"
        >
          <defs>
            <pattern id="grid-dots-pattern" width="56" height="56" patternUnits="userSpaceOnUse">
              <path d="M 56 0 L 0 0 0 56" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
              <circle cx="0" cy="0" r="2" fill="currentColor" fillOpacity="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid-dots-pattern)" />
        </svg>
      </div>

      <DashboardView userEmail={userEmail} />
    </div>
  );
}
