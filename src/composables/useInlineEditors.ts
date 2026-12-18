import { watch, type Component, type Ref } from "vue";
import type { GanttStatic, Task } from "../GanttCore";

export function useInlineEditors(
  instanceRef: Ref<GanttStatic | null>,
  openEditor: (placeholder: HTMLElement, editorType: string, initialValue: any, task: Task) => Promise<void>,
  closeEditor: (placeholder: HTMLElement) => void,
  inlineEditorsRef: Ref<Record<string, Component> | undefined>
) {
  const applyInlineEditors = (inlineEditors: Record<string, Component> | undefined) => {
    const gantt = instanceRef.value as any;
    if (!gantt || gantt.$destroyed || !inlineEditors) {
      return;
    }

    if (!gantt.config?.editor_types) {
      gantt.config.editor_types = {};
    }

    Object.keys(inlineEditors).forEach(key => {
      gantt.config.editor_types[key] = {
        show(id: string | number, column: any, _config: any, placeholder: HTMLElement) {
          const task = gantt.getTask(id);
          const initialValue = column.editor.map_to === "auto" ? null : task[column.editor.map_to];
          return openEditor(placeholder, key, initialValue, task);
        },
        hide(node: HTMLElement) {
          closeEditor(node);
        },
        set_value(value: any, _id: string | number, _column: any, node: any) {
          node?._editorRef?.setValue?.(value);
        },
        get_value(_id: string | number, _column: any, node: any) {
          return node?._editorRef?.getValue?.();
        },
        is_changed(value: any, _id: string | number, _column: any, node: any) {
          return node?._editorRef?.isChanged?.(value) ?? true;
        },
        is_valid(_value: any, _id: string | number, _column: any, node: any) {
          return node?._editorRef?.isValid?.() ?? true;
        },
        save(_id: string | number, _column: any, node: any) {
          node?._editorRef?.save?.();
        },
        focus(node: any) {
          node?._editorRef?.focus?.();
        }
      };
    });
  };

  watch(
    inlineEditorsRef,
    inlineEditors => {
      applyInlineEditors(inlineEditors);
    },
    { deep: true, immediate: true }
  );

  watch(
    instanceRef,
    () => {
      applyInlineEditors(inlineEditorsRef.value);
    },
    { immediate: true }
  );
}
