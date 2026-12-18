import { isEqual } from "lodash-es";
import { watch, type Ref } from "vue";
import type { GanttStatic } from "../GanttCore";

export type GanttLocale = string | Record<string, any>;

export function applyLocale(gantt: GanttStatic, locale: GanttLocale, render = true): boolean {
  const localeValue = locale || "en";

  const apply = () => {
    (gantt.i18n as any).setLocale(localeValue);
    if (render) {
      (gantt as any).render();
    }
    return true;
  };

  if (typeof localeValue === "string") {
    if (!isEqual((gantt as any).locale, (gantt.i18n as any).getLocale(localeValue))) {
      return apply();
    }
    return false;
  }

  if (!isEqual((gantt as any).locale, localeValue)) {
    return apply();
  }

  return false;
}

export function useLocale(
  instanceRef: Ref<GanttStatic | null>,
  localeRef: Ref<GanttLocale>,
  render: () => void
) {
  watch(
    localeRef,
    nextLocale => {
      const gantt = instanceRef.value as any;
      if (!gantt || gantt.$destroyed) {
        return;
      }

      if (applyLocale(gantt, nextLocale, false)) {
        render();
      }
    },
    { deep: true }
  );
}
