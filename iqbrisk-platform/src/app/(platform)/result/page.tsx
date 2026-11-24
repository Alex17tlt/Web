import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { CertificatePreview } from "@/components/CertificatePreview";
import { ShareButton } from "@/components/ShareButton";
import { requireMember } from "@/lib/auth/session";
import { buildCertificate } from "@/lib/certificate";
import { getLatestAttempt } from "@/lib/queries";

export default async function ResultPage() {
  const { user } = await requireMember();
  const attempt = getLatestAttempt(user.id);
  if (!attempt) redirect("/dashboard");

  const cert = await buildCertificate(user, attempt);
  const t = await getTranslations("certificate.page");
  const tr = await getTranslations("result");

  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{t("eyebrow")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      <CertificatePreview cert={cert} />

      <div className="flex flex-wrap gap-3">
        <a href={`/api/certificate/${attempt.id}`} className="btn btn-primary">
          {t("download")}
        </a>
        <ShareButton
          url={cert.verifyUrl}
          text={tr("shareText", { iq: attempt.iqScore })}
          label={tr("share")}
          copiedLabel={tr("copied")}
        />
        <a href={cert.verifyUrl} target="_blank" rel="noopener" className="btn btn-ghost">
          {t("viewPublic")}
        </a>
      </div>

      <p className="text-sm text-muted">
        {t("nameHint", { name: cert.name })}{" "}
        <Link href="/account" className="font-semibold text-brand hover:underline">
          {t("editName")}
        </Link>
      </p>
    </div>
  );
}