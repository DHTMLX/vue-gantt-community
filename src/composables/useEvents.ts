import { watch, type Ref } from "vue";
import type { GanttStatic } from "../GanttCore";
import type { VueGanttEvents } from "../types/types";

interface AttachedEvent {
  eventId: string | number;
  handler: (...args: any[]) => any;
}

export function useEvents(
  instanceRef: Ref<GanttStatic | null>,
  eventsRef: Ref<VueGanttEvents>
) {
  const attachedEvents = new Map<string, AttachedEvent>();

  const detachEvent = (eventName: string) => {
    const gantt = instanceRef.value as any;
    const attached = attachedEvents.get(eventName);
    if (!gantt || !attached) {
      return;
    }

    gantt.detachEvent(attached.eventId);
    attachedEvents.delete(eventName);
  };

  const applyEvents = (nextEvents: VueGanttEvents = {}) => {
    const gantt = instanceRef.value as any;
    if (!gantt || gantt.$destroyed) {
      return;
    }

    const eventEntries = Object.entries(nextEvents || {});

    attachedEvents.forEach((attached, eventName) => {
      const nextHandler = nextEvents[eventName];
      if (typeof nextHandler !== "function" || nextHandler !== attached.handler) {
        detachEvent(eventName);
      }
    });

    eventEntries.forEach(([eventName, handler]) => {
      if (typeof handler !== "function") {
        detachEvent(eventName);
        return;
      }

      const existing = attachedEvents.get(eventName);
      if (existing && existing.handler === handler) {
        return;
      }

      if (existing) {
        detachEvent(eventName);
      }

      const eventId = gantt.attachEvent(eventName, handler);
      attachedEvents.set(eventName, {
        eventId,
        handler
      });
    });
  };

  const detachAllEvents = () => {
    Array.from(attachedEvents.keys()).forEach(eventName => {
      detachEvent(eventName);
    });
  };

  watch(
    eventsRef,
    nextEvents => {
      if (!instanceRef.value) {
        return;
      }
      applyEvents(nextEvents || {});
    },
    { deep: true }
  );

  return {
    applyEvents,
    detachAllEvents
  };
}
