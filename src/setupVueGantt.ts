import { Fragment, h, onBeforeUnmount, onMounted, ref, toRef, type HTMLAttributes, type Ref, type SetupContext } from "vue";
import { Gantt, type GanttStatic, type Task } from "./GanttCore";
import { DEFAULT_LOCALE, DEFAULT_THEME, type emits } from "./props";
import { useEditionNotices } from "./mit/editionNotices";
import { InlineEditorsManager } from "./InlineEditorsManager";
import { PortalRegistry } from "./PortalRegistry";
import { TemplatePortalManager } from "./TemplatePortalManager";
import {
  applyConfig,
  useConfig,
  type GanttConfig
} from "./composables/useConfig";
import { applyCalendars, useCalendars } from "./composables/useCalendars";
import { useCustomLightbox } from "./composables/useCustomLightbox";
import { useData } from "./composables/useData";
import { useDataCallbacks } from "./composables/useDataCallbacks";
import { useEvents } from "./composables/useEvents";
import { useFilters } from "./composables/useFilters";
import { applyGroupTasks, useGroupTasks } from "./mit/useGroupTasks";
import { useInlineEditors } from "./composables/useInlineEditors";
import { applyLocale, useLocale } from "./composables/useLocale";
import { applyMarkers, useMarkers } from "./mit/useMarkers";
import { useModals } from "./composables/useModals";
import { useResourceFilters } from "./mit/useResourceFilters";
import { applyTemplates, useTemplates, type GanttTemplatesConfig } from "./composables/useTemplates";
import { applyTheme, useTheme } from "./composables/useTheme";
import createTemplateInterceptor from "./templateInterceptor";
import type { ActiveInlineEditor, Marker, VueGanttExpose, VueGanttProps } from "./types/types";

interface ProRefs {
  resources: Ref<VueGanttProps["resources"]>;
  resourceAssignments: Ref<VueGanttProps["resourceAssignments"]>;
  baselines: Ref<VueGanttProps["baselines"]>;
  markers: Ref<VueGanttProps["markers"]>;
  resourceFilter: Ref<VueGanttProps["resourceFilter"]>;
  groupTasks: Ref<VueGanttProps["groupTasks"]>;
}

export function setupVueGantt(
  props: VueGanttProps,
  { attrs, expose, emit }: SetupContext<typeof emits>,
  pro: ProRefs,
  containerAttrs: (attrs: Record<string, unknown>) => HTMLAttributes = attrs => attrs
) {
  useEditionNotices(props);
  const ganttContainer = ref<HTMLDivElement | null>(null);
  const instanceRef = ref<GanttStatic | null>(null);

  const activeEditors = ref<ActiveInlineEditor[]>([]);
  const portalRegistry = new PortalRegistry();
  const templatesProxifier = ref<{ unmountVueComponents: () => void } | null>(null);

  const previousConfigRef = ref<GanttConfig>(props.config || {});
  const previousTemplatesRef = ref<GanttTemplatesConfig>(props.templates || {});
  const previousMarkersRef = ref<Marker[] | null>(null);
  const previousFilterRef = ref<VueGanttProps["filter"]>(null);
  const previousResourceFilterRef = ref<VueGanttProps["resourceFilter"]>(null);
  const previousGroupTasksRef = ref<VueGanttProps["groupTasks"]>(null);

  const renderGantt = () => {
    const gantt = instanceRef.value as any;
    if (!gantt || gantt.$destroyed) {
      return;
    }
    gantt.render();
  };

  const reinitGantt = () => {
    const gantt = instanceRef.value as any;
    const container = ganttContainer.value;
    if (!gantt || gantt.$destroyed || !container || !container.isConnected) {
      return;
    }
    gantt.init(container);
  };

  const openEditor = (placeholder: HTMLElement, editorType: string, initialValue: any, task: Task) => {
    return new Promise<void>(resolve => {
      const id = `inline-editor-${Date.now()}-${Math.random()}`;
      activeEditors.value = [...activeEditors.value, { id, placeholder, editorType, initialValue, task, onMount: resolve }];
    });
  };

  const closeEditor = (placeholder: HTMLElement) => {
    activeEditors.value = activeEditors.value.filter(editor => editor.placeholder !== placeholder);
  };

  const { syncData } = useData({
    instanceRef,
    tasksRef: toRef(props, "tasks"),
    linksRef: toRef(props, "links"),
    resourcesRef: pro.resources,
    resourceAssignmentsRef: pro.resourceAssignments,
    baselinesRef: pro.baselines,
    groupTasksRef: pro.groupTasks,
    previousGroupTasksRef,
    render: renderGantt
  });

  const { initDataCallbacks, destroyDataProcessor } = useDataCallbacks(instanceRef, toRef(props, "data"));
  const { applyEvents, detachAllEvents } = useEvents(instanceRef, toRef(props, "events"));
  const { applyModals, restoreModals } = useModals(instanceRef, toRef(props, "modals"));
  const { lightboxData, applyCustomLightbox, restoreLightbox, onSave, onCancel, onDelete } = useCustomLightbox(
    instanceRef,
    toRef(props, "customLightbox")
  );

  useConfig(instanceRef, toRef(props, "config"), previousConfigRef, renderGantt, reinitGantt);
  useTemplates(instanceRef, toRef(props, "templates"), previousTemplatesRef, renderGantt);
  useLocale(instanceRef, toRef(props, "locale"), renderGantt);
  useTheme(instanceRef, toRef(props, "theme"), renderGantt);
  useGroupTasks(instanceRef, previousGroupTasksRef, pro.groupTasks);
  useMarkers(instanceRef, previousMarkersRef, pro.markers, renderGantt);
  useCalendars(instanceRef, toRef(props, "calendars"));
  useFilters(instanceRef, previousFilterRef, toRef(props, "filter"), renderGantt);
  useResourceFilters(instanceRef, previousResourceFilterRef, pro.resourceFilter, renderGantt);
  useInlineEditors(instanceRef, openEditor, closeEditor, toRef(props, "inlineEditors"));

  const exposed: VueGanttExpose = {
    get instance() {
      return instanceRef.value;
    }
  };
  expose(exposed);

  onMounted(async () => {
    const gantt = Gantt.getGanttInstance();
    (gantt.config as any).deepcopy_on_parse = true;
    instanceRef.value = gantt;

    templatesProxifier.value = createTemplateInterceptor(portalRegistry)(gantt, props.templateWrapper, instanceRef, toRef(props, "htmlTemplatePolicy"));

    gantt.plugins(props.plugins || {});
    applyConfig(gantt, props.config || {}, {}, false);
    previousConfigRef.value = props.config || {};

    applyTemplates(gantt, props.templates || {}, {});
    previousTemplatesRef.value = props.templates || {};
    applyLocale(gantt, props.locale || DEFAULT_LOCALE, false);
    applyTheme(gantt, props.theme || DEFAULT_THEME, false);
    applyModals(props.modals);
    applyCustomLightbox();
    applyEvents(props.events || {});

    if (props.calendars) {
      applyCalendars(gantt, props.calendars);
    }
    if (pro.markers.value) {
      applyMarkers(gantt, pro.markers.value, previousMarkersRef);
    }

    if (ganttContainer.value) {
      gantt.init(ganttContainer.value);
    }

    await initDataCallbacks();
    syncData(
      props.tasks || [],
      props.links || [],
      pro.resources.value || [],
      pro.resourceAssignments.value,
      pro.baselines.value || []
    );
    applyGroupTasks(gantt as any, previousGroupTasksRef, pro.groupTasks.value);
    emit("ready", gantt);
  });

  onBeforeUnmount(() => {
    detachAllEvents();
    destroyDataProcessor();
    restoreModals();
    restoreLightbox();
    templatesProxifier.value?.unmountVueComponents();
    activeEditors.value = [];

    const gantt = instanceRef.value as any;
    if (gantt && !gantt.$destroyed) {
      gantt.destructor();
    }

    instanceRef.value = null;
    previousConfigRef.value = {};
    previousTemplatesRef.value = {};
  });

  return () => {
    const divAttrs = containerAttrs(attrs);
    const nodes = [
      h("div", {
        ...divAttrs,
        ref: ganttContainer,
        class: ["dhx-vue-gantt", divAttrs.class],
        style: [{ width: "100%", height: "100%" }, divAttrs.style],
        "data-dhx-vue-gantt-placeholder": "true"
      }),
      h(TemplatePortalManager, { registry: portalRegistry }),
      h(InlineEditorsManager, {
        activeEditors: activeEditors.value,
        inlineEditors: props.inlineEditors || {},
        closeEditor,
        ganttInstance: instanceRef.value
      })
    ];

    if (props.customLightbox && lightboxData.value && instanceRef.value) {
      nodes.push(
        h(props.customLightbox as any, {
          data: lightboxData.value.task,
          onSave,
          onCancel,
          onDelete,
          ganttInstance: instanceRef.value
        })
      );
    }

    return h(Fragment, {}, nodes);
  };
}
