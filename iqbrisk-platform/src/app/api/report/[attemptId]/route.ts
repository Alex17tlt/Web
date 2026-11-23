import { requireMember } from "@/lib/auth/session";
import { getOwnedAttempt } from "@/lib/certificate";
import { renderReportPdf } from "@/lib/pdf/report";
import { buildReport } from "@/lib/report";

type Ctx = { params: Promise<{ attemptId: string }> };

/** Private: members can only download reports for their own attempts. */
export async function GET(_req: Request, { params }: Ctx) {
  const { user } = await requireMember();
  const { attemptId } = await params;
  const attempt = getOwnedAttempt(user.id, attemptId);
  if (!attempt) return new Response("Not found", { status: 404 });

  const data = await buildReport(user, attempt);
  const pdf = await renderReportPdf(data);

  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="IQBrisk-report-${data.code}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}