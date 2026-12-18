import type { Component, PropType } from "vue";
import type { CalendarConfig, GanttConfigOptions, GanttPlugins, GanttStatic, GanttTemplates, HtmlTemplatePolicy } from "./GanttCore";
import type { VueGanttBaseProps, VueGanttEvents } from "./types/types";

export const DEFAULT_LOCALE = "en";
export const DEFAULT_THEME = "terrace";

export const emits = {
  ready: (instance: GanttStatic) => Boolean(instance)
};

export const sharedProps = {
  tasks: {
    type: Array as PropType<VueGanttBaseProps["tasks"]>,
    default: () => []
  },
  links: {
    type: Array as PropType<VueGanttBaseProps["links"]>,
    default: () => []
  },
  calendars: {
    type: Array as PropType<(any | CalendarConfig)[] | null>,
    default: null
  },
  config: {
    type: Object as PropType<Partial<GanttConfigOptions>>,
    default: () => ({})
  },
  plugins: {
    type: Object as PropType<GanttPlugins>,
    default: () => ({})
  },
  templates: {
    type: Object as PropType<Partial<GanttTemplates>>,
    default: () => ({})
  },
  locale: {
    type: [String, Object] as PropType<string | Record<string, any>>,
    default: DEFAULT_LOCALE
  },
  theme: {
    type: String,
    default: DEFAULT_THEME
  },
  filter: {
    type: Function as PropType<VueGanttBaseProps["filter"]>,
    default: null
  },
  modals: {
    type: Object as PropType<VueGanttBaseProps["modals"]>,
    default: null
  },
  inlineEditors: {
    type: Object as PropType<Record<string, Component>>,
    default: () => ({})
  },
  customLightbox: {
    type: [Object, Function] as PropType<Component | null>,
    default: null
  },
  templateWrapper: {
    type: Function as PropType<VueGanttBaseProps["templateWrapper"]>,
    default: null
  },
  htmlTemplatePolicy: {
    type: [String, Object] as PropType<HtmlTemplatePolicy>,
    default: "basic-sanitize"
  },
  events: {
    type: Object as PropType<VueGanttEvents>,
    default: () => ({})
  },
  allowRawHTML: {
    type: Boolean,
    default: false
  }
};
