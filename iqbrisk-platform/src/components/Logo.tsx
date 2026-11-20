import Link from "next/link";

export function Logo({ href }: { href?: string }) {
  const className = "inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-ink";
  const content = (
    <>
      <span className="brand-mark">IQ</span>
      <span>IQBrisk</span>
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <span className={className}>{content}</span>
  );
}