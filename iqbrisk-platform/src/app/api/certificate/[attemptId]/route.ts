import { requireMember } from "@/lib/auth/session";
import { buildCertificate, getOwnedAttempt } from "@/lib/certificate";
import { renderCertificatePdf } from "@/lib/pdf/certificate";

type Ctx = { params: Promise<{ attemptId: string }> };

/** Private: members can only download certificates for their own attempts. */
export async function GET(_req: Request, { params }: Ctx) {
  const { user } = await requireMember();
  const { attemptId } = await params;
  const attempt = getOwnedAttempt(user.id, attemptId);
  if (!attempt) return new Response("Not found", { status: 404 });

  const data = await buildCertificate(user, attempt);
  const pdf = await renderCertificatePdf(data);

  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="IQBrisk-certificate-${data.code}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}