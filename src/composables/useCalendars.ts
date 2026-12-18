import { cloneDeep, isEqual } from "lodash-es";
import { watch, type Ref } from "vue";
import type { CalendarConfig, GanttStatic } from "../GanttCore";
import type { WrapperCalendar } from "../types/types";

type CalendarInput = WrapperCalendar | CalendarConfig;

function buildDaysConfig(days: WrapperCalendar["days"] | undefined) {
  const weekConfig: Record<string | number, string[] | number | boolean | undefined> = {};
  for (let i = 0; i < 7; i += 1) {
    weekConfig[i] = days?.weekdays?.[i as 0 | 1 | 2 | 3 | 4 | 5 | 6];
  }

  if (days?.dates) {
    Object.entries(days.dates).forEach(([date, setting]) => {
      weekConfig[new Date(date).valueOf()] = setting;
    });
  }

  return weekConfig;
}

function transformToGanttConfig(calendar: CalendarInput): CalendarConfig {
  if ("worktime" in calendar) {
    return cloneDeep(calendar);
  }

  const wrapperCalendar = calendar as WrapperCalendar;
  const defaultHours = wrapperCalendar.hours || ["00:00-24:00"];
  const config: any = {
    id: wrapperCalendar.id,
    worktime: {
      hours: defaultHours,
      dates: buildDaysConfig(wrapperCalendar.days)
    }
  };

  if (wrapperCalendar.customWeeks) {
    const customWeeks: Record<string, any> = {};
    Object.entries(wrapperCalendar.customWeeks).forEach(([name, week]) => {
      customWeeks[name] = {
        from: week.from,
        to: week.to,
        hours: week.hours || defaultHours,
        dates: buildDaysConfig(week.days)
      };
    });
    config.worktime.customWeeks = customWeeks;
  }

  return config;
}

export function applyCalendars(gantt: GanttStatic, calendars: CalendarInput[] | null | undefined) {
  if (!gantt || !Array.isArray(calendars)) {
    return;
  }

  const existingCalendarIds = new Set(gantt.getCalendars().map(c => c.id));
  const nextCalendarIds = new Set(calendars.map(c => c.id));

  calendars.forEach(calendar => {
    const existing = gantt.getCalendar(calendar.id);
    const nextConfig = transformToGanttConfig(calendar);
    const nextCalendar = gantt.createCalendar(nextConfig as any);

    if (!existing || !isEqual((existing as any)._worktime, (nextCalendar as any)._worktime)) {
      if (existing) {
        gantt.deleteCalendar(calendar.id);
      }
      (nextCalendar as any).id = calendar.id;
      gantt.addCalendar(nextCalendar as any);
    }
  });

  existingCalendarIds.forEach(id => {
    if (!nextCalendarIds.has(id)) {
      gantt.deleteCalendar(id);
    }
  });
}

export function useCalendars(
  instanceRef: Ref<GanttStatic | null>,
  calendarsRef: Ref<CalendarInput[] | null | undefined>
) {
  watch(
    calendarsRef,
    nextCalendars => {
      const gantt = instanceRef.value;
      if (!gantt) {
        return;
      }
      applyCalendars(gantt, nextCalendars);
    },
    { deep: true, immediate: true }
  );
}
