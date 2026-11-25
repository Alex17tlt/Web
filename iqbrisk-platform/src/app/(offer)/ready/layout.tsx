import { requireMember } from "@/lib/auth/session";
import { QuizFrame } from "../QuizFrame";

export default async function ReadyLayout({ children }: { children: React.ReactNode }) {
  await requireMember();
  return <QuizFrame progress="100%">{children}</QuizFrame>;
}
