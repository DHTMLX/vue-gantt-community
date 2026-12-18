import {
  getCurrentScope,
  onScopeDispose,
  unref,
  watch,
  type MaybeRef,
  type Ref
} from "vue";
import type { GanttStatic } from "../GanttCore";
import type { VueGanttRef } from "../types/types";

type EventHandler = (...args: any[]) => any;

export function useGanttEvent(
  ganttRef: Ref<VueGanttRef | null | undefined>,
  eventName: MaybeRef<string>,
  handler: MaybeRef<EventHandler | null | undefined>
) {
  let attachedEventId: string | number | null = null;
  let attachedInstance: GanttStatic | null = null;

  const detach = () => {
    const gantt = attachedInstance as any;
    if (!gantt || attachedEventId === null) {
      attachedEventId = null;
      attachedInstance = null;
      return;
    }

    gantt.detachEvent(attachedEventId);
    attachedEventId = null;
    attachedInstance = null;
  };

  const attach = () => {
    const gantt = ganttRef.value?.instance as any;
    const nextEventName = unref(eventName);
    const nextHandler = unref(handler);

    if (!gantt || !nextEventName || typeof nextHandler !== "function") {
      return;
    }

    attachedEventId = gantt.attachEvent(nextEventName, nextHandler);
    attachedInstance = gantt;
  };

  const stopWatch = watch(
    () => [ganttRef.value?.instance, unref(eventName), unref(handler)] as const,
    () => {
      detach();
      attach();
    },
    { immediate: true }
  );

  if (getCurrentScope()) {
    onScopeDispose(() => {
      stopWatch();
      detach();
    });
  }

  return {
    detach
  };
}
