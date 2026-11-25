import { requireMember } from "@/lib/auth/session";
import { QuizFrame } from "../QuizFrame";

export default async function UpsellLayout({ children }: { children: React.ReactNode }) {
  await requireMember();
  return <QuizFrame progress="98.11%">{children}</QuizFrame>;
}
