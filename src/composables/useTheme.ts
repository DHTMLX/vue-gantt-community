import { watch, type Ref } from "vue";
import type { GanttStatic } from "../GanttCore";

export function applyTheme(gantt: GanttStatic, theme: string, render = true): boolean {
  const themeValue = theme || "terrace";
  if ((gantt as any).skin === themeValue) {
    return false;
  }

  (gantt as any).setSkin(themeValue);
  if (render) {
    (gantt as any).render();
  }
  return true;
}

export function useTheme(
  instanceRef: Ref<GanttStatic | null>,
  themeRef: Ref<string>,
  render: () => void
) {
  watch(themeRef, nextTheme => {
    const gantt = instanceRef.value as any;
    if (!gantt || gantt.$destroyed) {
      return;
    }

    if (applyTheme(gantt, nextTheme, false)) {
      render();
    }
  });
}
