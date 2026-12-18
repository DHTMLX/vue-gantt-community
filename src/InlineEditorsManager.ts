import {
  Teleport,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  type Component,
  type PropType
} from "vue";
import type { GanttStatic } from "./GanttCore";
import type { ActiveInlineEditor } from "./types/types";

const InlineEditorBridge = defineComponent({
  name: "InlineEditorBridge",
  props: {
    editor: {
      type: Object as PropType<ActiveInlineEditor>,
      required: true
    },
    editorComponent: {
      type: Object as PropType<Component>,
      required: true
    },
    ganttInstance: {
      type: Object as PropType<GanttStatic | null>,
      required: false,
      default: null
    },
    closeEditor: {
      type: Function as PropType<(placeholder: HTMLElement) => void>,
      required: true
    }
  },
  setup(props) {
    const editorRef = ref<any>(null);

    const buildEditorRefApi = () => ({
      setValue: (value: any) => editorRef.value?.setValue?.(value),
      getValue: () => editorRef.value?.getValue?.(),
      isChanged: (value: any) => editorRef.value?.isChanged?.(value) ?? true,
      isValid: () => editorRef.value?.isValid?.() ?? true,
      save: () => editorRef.value?.save?.(),
      focus: () => editorRef.value?.focus?.()
    });

    onMounted(() => {
      const placeholder = props.editor.placeholder as any;
      placeholder._editorRef = buildEditorRefApi();
      props.editor.onMount?.();
      if (typeof placeholder._onReMount === "function") {
        placeholder._onReMount();
      }
    });

    onBeforeUnmount(() => {
      setTimeout(() => {
        const placeholder = props.editor.placeholder as any;
        if (!props.editor.placeholder.isConnected) {
          delete placeholder._editorRef;
          props.closeEditor(props.editor.placeholder);
        }
      }, 0);
    });

    return () =>
      h(
        Teleport,
        { to: props.editor.placeholder },
        h(props.editorComponent as any, {
          ref: editorRef,
          initialValue: props.editor.initialValue,
          task: props.editor.task,
          save: () => setTimeout(() => props.ganttInstance?.ext?.inlineEditors?.save?.(), 0),
          cancel: () => props.ganttInstance?.ext?.inlineEditors?.hide?.(),
          ganttInstance: props.ganttInstance
        })
      );
  }
});

export const InlineEditorsManager = defineComponent({
  name: "InlineEditorsManager",
  props: {
    activeEditors: {
      type: Array as PropType<ActiveInlineEditor[]>,
      required: true
    },
    inlineEditors: {
      type: Object as PropType<Record<string, Component>>,
      required: true
    },
    closeEditor: {
      type: Function as PropType<(placeholder: HTMLElement) => void>,
      required: true
    },
    ganttInstance: {
      type: Object as PropType<GanttStatic | null>,
      required: false,
      default: null
    }
  },
  setup(props) {
    return () =>
      h(
        "div",
        { style: "display:none" },
        props.activeEditors.map(editor => {
          const editorComponent = props.inlineEditors[editor.editorType];
          if (!editorComponent) {
            return null;
          }

          return h(InlineEditorBridge, {
            key: editor.id,
            editor,
            editorComponent,
            closeEditor: props.closeEditor,
            ganttInstance: props.ganttInstance
          });
        })
      );
  }
});
