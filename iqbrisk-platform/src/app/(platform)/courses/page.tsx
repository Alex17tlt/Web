import { ComingSoon } from "@/components/ComingSoon";
import { requireMember } from "@/lib/auth/session";

export default async function CoursesPage() {
  await requireMember();
  return <ComingSoon section="courses" />;
}
