import { watch, type Ref } from "vue";
import type { GanttStatic } from "../GanttCore";
import type { GanttModals } from "../types/types";

export function useModals(instanceRef: Ref<GanttStatic | null>, modalsRef: Ref<GanttModals | null | undefined>) {
  let originalTaskDeleteConfirm: any = null;
  let originalLinkDeleteConfirm: any = null;

  const restoreModals = () => {
    const gantt = instanceRef.value as any;
    if (!gantt) {
      return;
    }

    if (originalTaskDeleteConfirm) {
      gantt._delete_task_confirm = originalTaskDeleteConfirm;
      originalTaskDeleteConfirm = null;
    }
    if (originalLinkDeleteConfirm) {
      gantt._delete_link_confirm = originalLinkDeleteConfirm;
      originalLinkDeleteConfirm = null;
    }
  };

  const applyModals = (modals: GanttModals | null | undefined) => {
    const gantt = instanceRef.value as any;
    if (!gantt) {
      return;
    }

    restoreModals();

    if (!modals) {
      return;
    }

    if (modals.onBeforeTaskDelete) {
      originalTaskDeleteConfirm = gantt._delete_task_confirm;
      gantt._delete_task_confirm = ({ task, message, title, callback }: any) => {
        modals.onBeforeTaskDelete?.({
          task,
          callback,
          message,
          title,
          ganttInstance: gantt
        });
      };
    }

    if (modals.onBeforeLinkDelete) {
      originalLinkDeleteConfirm = gantt._delete_link_confirm;
      gantt._delete_link_confirm = ({ link, message, title, callback }: any) => {
        modals.onBeforeLinkDelete?.({
          link,
          callback,
          message,
          title,
          ganttInstance: gantt
        });
      };
    }
  };

  watch(
    modalsRef,
    nextModals => {
      if (!instanceRef.value) {
        return;
      }
      applyModals(nextModals);
    },
    { deep: true, immediate: true }
  );

  return {
    applyModals,
    restoreModals
  };
}
