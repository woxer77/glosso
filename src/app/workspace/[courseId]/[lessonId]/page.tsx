import { WorkspaceView } from "@/modules/workspace";

interface WorkspacePageProps {
  params: Promise<{
    courseId: string;
    lessonId: string;
  }>;
}

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const { courseId, lessonId } = await params;
  return <WorkspaceView courseId={courseId} lessonId={lessonId} />;
}
