import { watch, type Ref } from "vue";
import type { GanttStatic } from "../GanttCore";
import type { TaskFilter } from "../types/types";

export function useFilters(
  instanceRef: Ref<GanttStatic | null>,
  previousFilterRef: Ref<TaskFilter>,
  filterRef: Ref<TaskFilter>,
  render: () => void
) {
  const attachFilter = (gantt: any) => {
    if (gantt.$_filterAttached) {
      return;
    }

    gantt.$_filterAttached = true;
    gantt.attachEvent("onBeforeTaskDisplay", (_id: string | number, task: any) => {
      if (previousFilterRef.value) {
        return previousFilterRef.value(task);
      }
      return true;
    });
  };

  const canRender = (gantt: any) => Boolean(gantt && !gantt.$destroyed && gantt.$layout && gantt.$container);

  const applyFilter = (nextFilter: TaskFilter) => {
    const gantt = instanceRef.value as any;
    if (!gantt || gantt.$destroyed) {
      return;
    }

    attachFilter(gantt);

    const renderNeeded = previousFilterRef.value !== nextFilter;
    previousFilterRef.value = nextFilter;
    if (renderNeeded && canRender(gantt)) {
      render();
    }
  };

  watch(
    filterRef,
    nextFilter => {
      applyFilter(nextFilter);
    },
    { immediate: true }
  );

  watch(
    instanceRef,
    () => {
      applyFilter(filterRef.value);
    },
    { immediate: true }
  );
}
