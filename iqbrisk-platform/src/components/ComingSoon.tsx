import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function ComingSoon({ section }: { section: "courses" | "tests" }) {
  const t = await getTranslations(section);
  const tn = await getTranslations("nav");
  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{tn(section)}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>
      <div className="card p-8 text-center md:p-12">
        <p className="mx-auto max-w-md text-muted">{t("soon")}</p>
        <Link href="/games" className="btn btn-primary mt-6">
          {t("cta")}
        </Link>
      </div>
    </div>
  );
}
