import { ref } from "vue";

export function useProData() {
  return {
    prepare: (..._args: unknown[]) => ({
      changed: false,
      remember: () => {},
      apply: (..._args: unknown[]) => false
    }),
    previousResourcesRef: ref<any[] | null>(null),
    previousResourceAssignmentsRef: ref<any[] | null>(null),
    previousBaselinesRef: ref<any[] | null>(null)
  };
}
