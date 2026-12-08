export function StatCard({
  title,
  value,
  body,
  highlight = false,
}: {
  title: string;
  value: string;
  body: string;
  highlight?: boolean;
}) {
  return (
    <div className={`card p-6 ${highlight ? "bg-brand-soft" : ""}`}>
      <p className="text-lg font-bold">{title}</p>
      <p className="mt-2 text-4xl font-extrabold text-brand tabular-nums">{value}</p>
      <p className="mt-3 text-sm text-muted">{body}</p>
    </div>
  );
}
