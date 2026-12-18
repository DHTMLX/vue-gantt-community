import type {
  Baseline,
  CalendarConfig,
  GanttConfigOptions,
  GanttPlugins,
  GanttStatic,
  GanttTemplates,
  HtmlTemplatePolicy,
  Link,
  ResourceAssignment,
  RouterFunction,
  SerializedBaseline,
  SerializedLink,
  SerializedResourceAssignment,
  SerializedTask,
  Task
} from "../GanttCore";
import type { Component, VNode } from "vue";

export type { SerializedTask, SerializedLink, SerializedBaseline, SerializedResourceAssignment };

export interface VueKnownGanttEvents {
  onBeforeLightbox?: (taskId: string | number) => boolean | void;
  onTaskCreated?: (task: Task) => boolean | void;
  onAfterTaskAdd?: (id: string | number, task: Task) => void;
  onAfterTaskUpdate?: (id: string | number, task: Task) => void;
  onAfterTaskDelete?: (id: string | number, task: Task) => void;
  onAfterLinkAdd?: (id: string | number, link: Link) => void;
  onAfterLinkUpdate?: (id: string | number, link: Link) => void;
  onAfterLinkDelete?: (id: string | number, link: Link) => void;
}

export type VueGanttEvents = VueKnownGanttEvents & Record<string, (...args: any[]) => any>;

export interface VueGanttExpose {
  instance: GanttStatic | null;
}

export interface VueGanttRef {
  instance: GanttStatic | null;
}

export interface VueGanttEmits {
  ready: (instance: GanttStatic) => void;
}

export interface DataCallbackChange {
  entity: string;
  action: string;
  data: any;
  id: number | string;
}

export interface BatchChanges {
  tasks?: DataCallbackChange[];
  links?: DataCallbackChange[];
  resources?: DataCallbackChange[];
  resourceAssignments?: DataCallbackChange[];
}

export interface DataSet {
  tasks?: Array<Task | SerializedTask>;
  links?: Array<Link | SerializedLink>;
  resources?: any[];
  resourceAssignments?: Array<ResourceAssignment | SerializedResourceAssignment>;
  baselines?: Array<Baseline | SerializedBaseline>;
}

export interface VueGanttDataConfig {
  load?: string | ((gantt: GanttStatic) => DataSet | Promise<DataSet>);
  save?: string | RouterFunction;
  batchSave?: (changes: BatchChanges) => void;
}

export interface OnBeforeTaskDeleteConfirmArgs {
  task: Task;
  callback: () => void;
  message: string;
  title: string;
  ganttInstance: GanttStatic;
}

export interface OnBeforeLinkDeleteConfirmArgs {
  link: Link;
  callback: () => void;
  message: string;
  title: string;
  ganttInstance: GanttStatic;
}

export interface GanttModals {
  onBeforeTaskDelete?: (args: OnBeforeTaskDeleteConfirmArgs) => void;
  onBeforeLinkDelete?: (args: OnBeforeLinkDeleteConfirmArgs) => void;
}

export interface Marker {
  id?: string | number;
  start_date: Date;
  end_date?: Date;
  css?: string;
  text?: string | number | VNode | (() => VNode);
  title?: string | number;
}

export interface WrapperCalendar {
  id: string;
  hours?: string[];
  days?: {
    weekdays?: Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, string[] | boolean>>;
    dates?: Record<string, string[] | boolean>;
  };
  customWeeks?: Record<
    string,
    {
      from: Date;
      to: Date;
      hours?: string[];
      days?: {
        weekdays?: Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, string[] | boolean>>;
        dates?: Record<string, string[] | boolean>;
      };
    }
  >;
}

export type TaskFilter = ((task: Task) => boolean) | null;
export type ResourceFilter = ((resource: any) => boolean) | null;

export interface WrapperInlineEditorMethods {
  focus?: () => void;
  save?: () => void;
  setValue?: (value: any) => void;
  getValue?: () => any;
  isChanged?: (value: any) => boolean;
  isValid?: () => boolean;
}

export interface InlineEditorComponentProps {
  initialValue: any;
  task: Task;
  save: () => void;
  cancel: () => void;
  ganttInstance: GanttStatic;
}

export interface ActiveInlineEditor {
  id: string;
  placeholder: HTMLElement;
  editorType: string;
  initialValue: any;
  task: Task;
  onMount?: () => void;
}

export interface CustomLightboxProps {
  data: any;
  onSave: (updatedTask: any) => void;
  onCancel: () => void;
  onDelete: () => void;
  ganttInstance: GanttStatic;
}

export type TemplateWrapper = (node: VNode) => VNode;
export type GroupTasks = any;

export interface VueGanttBaseProps {
  tasks?: Array<Task | SerializedTask>;
  links?: Array<Link | SerializedLink>;
  calendars?: (WrapperCalendar | CalendarConfig)[] | null;
  config?: Partial<GanttConfigOptions>;
  plugins?: GanttPlugins;
  templates?: Partial<GanttTemplates>;
  locale?: string | Record<string, any>;
  theme?: string;
  filter?: TaskFilter;
  modals?: GanttModals | null;
  inlineEditors?: Record<string, Component>;
  customLightbox?: Component | null;
  templateWrapper?: TemplateWrapper | null;
  /**
   * Controls how string values returned from template functions are rendered
   * ("basic-sanitize" by default; "escape" | "unsafe-html" | a custom sanitizer).
   * Per-template control is available via the `allowRawHTML` helper.
   */
  htmlTemplatePolicy?: HtmlTemplatePolicy;
  events?: VueGanttEvents;
  [key: string]: any;
}

export interface VueGanttProps extends VueGanttBaseProps {
  resources?: any[] | null;
  resourceAssignments?: any[] | null;
  baselines?: any[] | null;
  markers?: Marker[] | null;
  data?: VueGanttDataConfig | null;
  resourceFilter?: ResourceFilter;
  groupTasks?: GroupTasks;
}
