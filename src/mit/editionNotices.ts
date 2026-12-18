import { onMounted, watch } from "vue";
import type { VueGanttBaseProps } from "../types/types";
import { warnProFeature } from "./proFeatureWarning";

export const proPlugins = [
  "auto_scheduling", "critical_path", "grouping", "marker", "multiselect",
  "overlay", "task_form", "undo", "wbs"
];

export function useEditionNotices(props: VueGanttBaseProps): void {
  const check = () => {
    for (const key in props.plugins) {
      if (proPlugins.includes(key) && props.plugins[key]) warnProFeature(key);
    }
    if (props.calendars?.length) warnProFeature("calendars");
  };

  onMounted(check);
  watch([() => props.plugins, () => props.calendars], check, { deep: true });
}
