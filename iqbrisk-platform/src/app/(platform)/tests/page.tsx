import { ComingSoon } from "@/components/ComingSoon";
import { requireMember } from "@/lib/auth/session";

export default async function TestsPage() {
  await requireMember();
  return <ComingSoon section="tests" />;
}
