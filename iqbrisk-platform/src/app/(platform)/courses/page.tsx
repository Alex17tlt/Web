import { getTranslations } from "next-intl/server";
import { requireMember } from "@/lib/auth/session";
import { COURSES } from "@/lib/courses";

const ICONS: Record<(typeof COURSES)[number]["slug"], React.ReactNode> = {
  "beyond-iq": (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  "sharp-mind": (
    <>
      <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
    </>
  ),
  "independent-mind": (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
    </>
  ),
  "hidden-psychology-of-justice": (
    <>
      <path d="M12 3v2" />
      <path d="M6 7h12" />
      <path d="M12 7v14" />
      <path d="M8 21h8" />
      <path d="M6 7l-3 6a3 3 0 0 0 6 0z" />
      <path d="M18 7l-3 6a3 3 0 0 0 6 0z" />
    </>
  ),
  "eastern-mind": (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4c2.5 2.2 4 5 4 8s-1.5 5.8-4 8c-2.5-2.2-4-5-4-8s1.5-5.8 4-8z" />
    </>
  ),
};

export default async function CoursesPage() {
  await requireMember();
  const t = await getTranslations("courses");
  const tn = await getTranslations("nav");

  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{tn("courses")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        {COURSES.map((course) => (
          // Full HTML document. A client-side link would request an app payload instead of the course.
          <a
            key={course.slug}
            href={`/courses/${course.slug}/index.html`}
            className="card flex flex-col p-5 sm:p-6 md:p-8"
          >
            <span className="icon-tile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[course.slug]}
              </svg>
            </span>
            <h2 className="mt-4 text-xl font-extrabold">{t(`${course.msg}.name`)}</h2>
            <p className="mt-2 flex-1 text-muted">{t(`${course.msg}.description`)}</p>
            <p className="mt-4 text-sm font-semibold">{t("lessons", { n: course.lessons })}</p>
            <span className="btn btn-primary btn-block mt-5 sm:w-auto sm:self-start">{t("open")}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
