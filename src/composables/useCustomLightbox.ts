import { ref, watch, type Ref } from "vue";
import type { GanttStatic } from "../GanttCore";
import type { CustomLightboxProps } from "../types/types";
import { saveEditedTask } from "../helpers/saveEditedTask";

interface LightboxData {
  id: string | number;
  task: any;
}

export function useCustomLightbox(
  instanceRef: Ref<GanttStatic | null>,
  customLightboxRef: Ref<any>
) {
  const lightboxData = ref<LightboxData | null>(null);
  let originalShowLightbox: any = null;
  let originalHideLightbox: any = null;

  const restoreLightbox = () => {
    const gantt = instanceRef.value as any;
    if (!gantt) {
      return;
    }

    if (originalShowLightbox) {
      gantt.showLightbox = originalShowLightbox;
      originalShowLightbox = null;
    }
    if (originalHideLightbox) {
      gantt.hideLightbox = originalHideLightbox;
      originalHideLightbox = null;
    }
    lightboxData.value = null;
  };

  const applyCustomLightbox = () => {
    const gantt = instanceRef.value as any;
    if (!gantt) {
      return;
    }

    restoreLightbox();
    if (!customLightboxRef.value) {
      return;
    }

    originalShowLightbox = gantt.showLightbox;
    originalHideLightbox = gantt.hideLightbox;

    gantt.showLightbox = (id: string | number) => {
      const task = gantt.getTask(id);
      lightboxData.value = { id, task };
    };
    gantt.hideLightbox = () => {
      lightboxData.value = null;
    };
  };

  const onSave: CustomLightboxProps["onSave"] = updatedTask => {
    const gantt = instanceRef.value as any;
    const current = lightboxData.value;
    if (!gantt || !current) {
      return;
    }

    // the form's values decide whether the task is new, as they did when assigned first
    const isNew = updatedTask && "$new" in updatedTask ? !!updatedTask.$new : !!current.task.$new;
    if (isNew) {
      Object.assign(current.task, updatedTask);
      delete current.task.$new;
      gantt.addTask(current.task, current.task.parent);
    } else {
      saveEditedTask(gantt, current.task.id, () => {
        Object.assign(current.task, updatedTask);
        gantt.updateTask(current.task.id);
      });
    }
    gantt.hideLightbox();
  };

  const onCancel: CustomLightboxProps["onCancel"] = () => {
    const gantt = instanceRef.value as any;
    const current = lightboxData.value;
    if (!gantt || !current) {
      return;
    }

    if (current.task.$new) {
      gantt.deleteTask(current.task.id);
    }
    gantt.hideLightbox();
  };

  const onDelete: CustomLightboxProps["onDelete"] = () => {
    const gantt = instanceRef.value as any;
    const current = lightboxData.value;
    if (!gantt || !current) {
      return;
    }

    gantt.deleteTask(current.id);
    gantt.hideLightbox();
  };

  watch(
    customLightboxRef,
    () => {
      if (!instanceRef.value) {
        return;
      }
      applyCustomLightbox();
    },
    { immediate: true }
  );

  return {
    lightboxData,
    applyCustomLightbox,
    restoreLightbox,
    onSave,
    onCancel,
    onDelete
  };
}
