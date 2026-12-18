import type {
  GanttConfigOptions,
  GanttTemplates
} from "../GanttCore";
import type { Component } from "vue";
import type { VueGanttEvents } from "../types/types";

export function defineGanttConfig<T extends Partial<GanttConfigOptions>>(config: T): T {
  return config;
}

export function defineGanttTemplates<T extends Partial<GanttTemplates>>(templates: T): T {
  return templates;
}

export function defineGanttEvents<T extends VueGanttEvents>(events: T): T {
  return events;
}

export function defineInlineEditors<T extends Record<string, Component>>(inlineEditors: T): T {
  return inlineEditors;
}
