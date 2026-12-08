/** Heading + blurb on the left, content on the right (stacked on mobile). */
export function ReportSection({
  title,
  blurb,
  children,
}: {
  title: string;
  blurb?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)] lg:gap-10">
      <div>
        <h2 className="text-2xl font-extrabold">{title}</h2>
        {blurb && <p className="mt-3 text-muted">{blurb}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}
