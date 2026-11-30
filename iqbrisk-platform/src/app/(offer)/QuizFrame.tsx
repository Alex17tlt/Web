import { Manrope } from "next/font/google";
import styles from "./upsell/upsell.module.css";

const manrope = Manrope({
  subsets: ["latin", "latin-ext", "cyrillic", "greek"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export function QuizFrame({ progress, children }: { progress: string; children: React.ReactNode }) {
  return (
    <div className={`${styles.frame} ${manrope.className}`}>
      <header className={styles.hd}>
        <div className={styles.hdi}>
          <button className={styles.back} type="button" hidden aria-hidden="true" tabIndex={-1}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#17142B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <div className={styles.logo}>
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <defs>
                <linearGradient id="upsellLogo" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#6D3DF2" />
                  <stop offset=".6" stopColor="#5D49EE" />
                  <stop offset="1" stopColor="#17C3A2" />
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="9" fill="url(#upsellLogo)" />
              <path d="M18 6l-8 11h6l-2 9 8-11h-6z" fill="#fff" />
            </svg>
            <span>
              IQ<b>Brisk</b>
            </span>
          </div>
          <div className={styles.cnt} />
        </div>
        <div className={styles.bar} aria-hidden="true">
          <i style={{ width: progress }} />
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
