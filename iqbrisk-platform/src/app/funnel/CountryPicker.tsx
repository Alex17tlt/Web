"use client";

import { useRouter } from "next/navigation";

type Props = {
  activeCountry: string;
  activeFlow: string;
  section: "funnel" | "revenue" | "members";
  range?: string | null;
  from?: string;
  to?: string;
  fromHour?: number;
  toHour?: number;
  availableCountries: { code: string; name: string }[];
};

export function CountryPicker({
  activeCountry,
  activeFlow,
  section,
  range,
  from,
  to,
  fromHour,
  toHour,
  availableCountries,
}: Props) {
  const router = useRouter();

  function handleChange(country: string) {
    const p = new URLSearchParams();
    if (activeFlow && activeFlow !== "all") p.set("flow", activeFlow);
    if (country && country !== "all") p.set("country", country);
    if (section !== "funnel") p.set("section", section);
    if (range && range !== "all") p.set("range", range);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (fromHour != null && toHour != null && !(fromHour === 0 && toHour === 24)) {
      p.set("fromHour", String(fromHour));
      p.set("toHour", String(toHour));
    }
    const q = p.toString();
    router.push(q ? `/funnel?${q}` : "/funnel");
  }

  return (
    <div className="flex items-center gap-1.5 text-xs">
      <span className="font-bold uppercase tracking-wider text-muted mr-1">Гео:</span>
      <select
        aria-label="Фильтр по стране"
        value={activeCountry}
        onChange={(e) => handleChange(e.target.value)}
        className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs font-bold text-ink shadow-xs transition hover:bg-surface-3 focus:border-brand focus:outline-none cursor-pointer"
      >
        <option value="all">🌍 Все страны</option>
        {availableCountries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} — {c.name}
          </option>
        ))}
      </select>
      {activeCountry !== "all" && (
        <button
          type="button"
          onClick={() => handleChange("all")}
          className="rounded-lg bg-surface-2 px-2 py-1 text-xs text-muted hover:text-ink hover:bg-surface-3 transition"
          title="Сбросить фильтр страны"
        >
          ✕
        </button>
      )}
    </div>
  );
}
