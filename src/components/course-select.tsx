"use client";

import { bands } from "@/content/bands";
import { units } from "@/content/units";
import type { UnitId } from "@/content/types";
import { useCoursePreference } from "@/lib/course-preference";
import { useI18n } from "@/i18n/provider";

export function CourseSelect() {
  const { locale, t } = useI18n();
  const [unit, setUnit] = useCoursePreference();

  return (
    <select
      value={unit}
      onChange={(e) => setUnit(e.target.value as UnitId)}
      className="field small"
      aria-label={t("course.select")}
    >
      {bands.map((band) => (
        <optgroup key={band.id} label={`${band.from} → ${band.to}`}>
          {units
            .filter((u) => u.band === band.id)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.number}. {u.title[locale]}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}
