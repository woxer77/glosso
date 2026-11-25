import { getSessionUserEmail } from "@/modules/auth/server";
import { WorkspaceView } from "@/modules/workspace";

interface WorkspacePageProps {
  params: Promise<{
    courseId: string;
    lessonId: string;
  }>;
}

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const [{ courseId, lessonId }, userEmail] = await Promise.all([
    params,
    getSessionUserEmail(),
  ]);
  return <WorkspaceView courseId={courseId} lessonId={lessonId} userEmail={userEmail} />;
}
