import quizFile from "../../../../content/quiz.json";
import { corsHeaders, preflight } from "@/lib/cors";

type QuizQuestion = { correct?: string };
type QuizFile = { questions?: QuizQuestion[] };

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** Quiz content for the browser. The correct answer stays in content/quiz.json. */
export function GET(req: Request) {
  const quiz = quizFile as QuizFile & Record<string, unknown>;
  const questions = (quiz.questions ?? []).map(({ correct: _correct, ...rest }) => rest);
  return Response.json(
    { ...quiz, questions },
    { headers: { ...corsHeaders(req), "Cache-Control": "private, no-store" } },
  );
}
