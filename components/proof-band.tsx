"use client";

/**
 * Home proof band — variant C ("Instrument"), built from dtg-proof-band-variants.html.
 *
 * SSR-HONEST: the final values are rendered in the server markup (the JSX below). The page must
 * NEVER render "0" as its proof. JS resets to 0 ONLY at the moment animation starts (when the band
 * scrolls into view) — so with no JS, a crawler, or a failed hydration, the real figures still show.
 *
 * ONE rAF LOOP → ONE eased progress value (easeOutCubic, 1400ms) → all three numbers formatted from
 * it AND all three track fills set to (progress × 100)%. Never per-figure timers: the single
 * progress value is what guarantees identical start and finish across the three figures.
 *
 * ── FIGURE HONESTY (verbatim from the spec) ──
 * · 150,000+ alarms reviewed and triaged. Canonical figure.
 * · 15,000+ = monitoring hours DELIVERED. Basis changed 2026-12-17: this is no longer the derived
 *   "elapsed coverage since 1 May 2025" figure (24h × days), which was capped by the calendar and
 *   had to be labelled COVERAGE because the centre was then staffed out-of-hours only. With
 *   24/7/365 coverage confirmed (Dec 2026 capability statement + director sign-off) the figure is
 *   delivered monitoring hours and the label says DELIVERED. Do not reinstate the elapsed-days
 *   derivation or the 10,000 / 9,600 snapshots it produced.
 * · 10+ years = PEOPLE experience (principal's monitoring leadership). NEVER company age.
 * · 24/7 = Remote Monitoring Centre coverage. STATIC — not a count-up (see `static` below). The
 *   24/7 claim was sign-off gated until Dec 2026 and is now approved; see app/contact/page.tsx.
 *
 * The track carries NO axis, NO ticks, NO scale numbers — it is a motion accent, not a measurement.
 * A full bar with a scale reads as a fabricated chart (see the 950 km ScaleBar fix).
 */

import { useEffect, useRef } from "react";

type Figure = {
  label: string;
  to: number;
  fmt: "comma" | "plain";
  /** the "+" is a static suffix, never animated */
  final: string;
  unit: string;
  desc: string;
  /**
   * A figure that is a ratio, not a quantity ("24/7"). It carries NO "+" suffix and is NOT
   * counted up — counting to 24/7 would be meaningless and the rAF loop would have to format a
   * string it cannot interpolate. Its track still draws, so the row stays visually in sync.
   */
  static?: boolean;
};

const FIGURES: Figure[] = [
  {
    label: "Alarm review",
    to: 150000,
    fmt: "comma",
    final: "150,000",
    unit: "alarms reviewed",
    desc: "Operational alarm records reviewed and triaged with the discipline needed for clearer escalation.",
  },
  {
    label: "Monitoring delivered",
    to: 15000,
    fmt: "comma",
    final: "15,000",
    unit: "hours of monitoring delivered",
    desc: "Monitoring hours delivered across active operating conditions, independently reviewed.",
  },
  {
    label: "Experience",
    to: 10,
    fmt: "plain",
    final: "10",
    unit: "years of monitoring leadership",
    desc: "Deep operational experience across international monitoring programs.",
  },
  {
    label: "Centre coverage",
    to: 0,
    fmt: "plain",
    final: "24/7",
    unit: "monitoring centre coverage",
    desc: "Remote Monitoring Centre coverage every hour of every day, year round.",
    static: true,
  },
];

const DURATION = 1400;
const format = (v: number, f: Figure["fmt"]) =>
  f === "comma" ? Math.round(v).toLocaleString("en-AU") : String(Math.round(v));

export function ProofBand() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const vals = Array.from(root.querySelectorAll<HTMLElement>("[data-pb-val]"));
    const draws = Array.from(root.querySelectorAll<HTMLElement>("[data-pb-draw]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Reduced motion: leave the numbers at their final (already-rendered) values and snap the
    // decorative fills full. No loop.
    if (reduce) {
      draws.forEach((d) => (d.style.width = "100%"));
      return;
    }

    let frame = 0;
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    function animate() {
      // Reset to 0 ONLY here, at animation start — never on mount, so SSR/no-JS keep the real values.
      vals.forEach((el) => (el.textContent = format(0, el.dataset.pbFmt as Figure["fmt"])));
      draws.forEach((d) => (d.style.width = "0%"));

      let start: number | null = null;
      const step = (now: number) => {
        if (start === null) start = now;
        const p = Math.min((now - start) / DURATION, 1);
        const e = easeOutCubic(p);
        vals.forEach((el) => {
          const to = Number(el.dataset.pbTo);
          el.textContent = format(to * e, el.dataset.pbFmt as Figure["fmt"]);
        });
        draws.forEach((d) => (d.style.width = `${(e * 100).toFixed(2)}%`));
        if (p < 1) {
          frame = requestAnimationFrame(step);
        } else {
          // land exactly on the final formatted strings
          vals.forEach((el) => (el.textContent = format(Number(el.dataset.pbTo), el.dataset.pbFmt as Figure["fmt"])));
          draws.forEach((d) => (d.style.width = "100%"));
        }
      };
      frame = requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      animate();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            io.unobserve(entry.target);
            animate();
          }
        });
      },
      { threshold: 0.35 },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={ref}
      id="proof"
      className="pb"
      aria-labelledby="proof-title"
    >
      <div className="site-container">
        <div className="pb__head">
          <div className="pb__rule" aria-hidden="true" />
          <h2 id="proof-title" className="pb__h">
            Proven in live conditions
          </h2>
          <p className="pb__lede">
            Every figure below is a record from active operations — traceable to work actually done.
          </p>
        </div>

        <div className="pb__grid">
          {FIGURES.map((f) => (
            <div className="pb__fig" key={f.label}>
              <span className="pb__lbl">{f.label}</span>
              <p className="pb__n tnum">
                {/* ticker is aria-hidden; a visually-hidden static final value carries the SR truth */}
                <span
                  className="pb__val"
                  aria-hidden="true"
                  {...(f.static ? {} : { "data-pb-val": true, "data-pb-to": f.to, "data-pb-fmt": f.fmt })}
                >
                  {f.final}
                </span>
                {!f.static && (
                  <span className="pb__sfx" aria-hidden="true">
                    +
                  </span>
                )}
                <span className="sr-only">
                  {f.final}
                  {f.static ? "" : "+"} {f.unit}
                </span>
              </p>
              {/* motion accent only — no axis, no ticks, no scale (a scaled bar reads as a fake chart) */}
              <div className="pb__track" aria-hidden="true">
                <span className="pb__draw" data-pb-draw />
              </div>
              <span className="pb__unit">{f.unit}</span>
              <p className="pb__desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
