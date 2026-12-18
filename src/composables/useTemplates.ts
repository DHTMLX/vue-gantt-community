import { isEqual } from "lodash-es";
import { watch, type Ref } from "vue";
import type { GanttStatic, GanttTemplates } from "../GanttCore";

export type GanttTemplatesConfig = Partial<GanttTemplates>;

export function applyTemplates(
  gantt: GanttStatic,
  nextTemplates: GanttTemplatesConfig,
  prevTemplates: GanttTemplatesConfig
): boolean {
  const templates = nextTemplates || {};
  if (!Object.keys(templates).length || isEqual(prevTemplates || {}, templates)) {
    return false;
  }

  Object.entries(templates).forEach(([templateName, templateFunction]) => {
    (gantt.templates as any)[templateName] = templateFunction;
  });

  return true;
}

export function useTemplates(
  instanceRef: Ref<GanttStatic | null>,
  templatesRef: Ref<GanttTemplatesConfig>,
  previousTemplatesRef: Ref<GanttTemplatesConfig>,
  render: () => void
) {
  watch(
    templatesRef,
    nextTemplates => {
      const gantt = instanceRef.value as any;
      if (!gantt || gantt.$destroyed) {
        return;
      }

      const changed = applyTemplates(gantt, nextTemplates || {}, previousTemplatesRef.value || {});
      previousTemplatesRef.value = nextTemplates || {};

      if (changed) {
        render();
      }
    },
    { deep: true }
  );
}
