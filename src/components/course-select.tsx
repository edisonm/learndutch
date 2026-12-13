"use client";

import { bandById } from "@/content/bands";
import { units, unitsByBand, unitById } from "@/content/units";
import type { UnitId } from "@/content/types";
import { useCoursePreference } from "@/lib/course-preference";
import { useI18n } from "@/i18n/provider";

export function CourseSelect() {
  const { locale, t } = useI18n();
  const [unit, setUnit] = useCoursePreference();

  // The band is chosen on the dashboard; this picker lists only that band's
  // units. If no band can be determined, fall back to all units.
  const current = unitById(unit);
  const band = current ? bandById(current.band) : undefined;
  const visibleUnits = band ? unitsByBand(band.id) : units;
  const label = band ? band.title[locale] : t("course.select");

  return (
    <select
      value={unit}
      onChange={(e) => setUnit(e.target.value as UnitId)}
      className="field small"
      aria-label={t("course.select")}
    >
      <optgroup label={label}>
        {visibleUnits.map((u) => (
          <option key={u.id} value={u.id}>
            {u.number}. {u.title[locale]}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
