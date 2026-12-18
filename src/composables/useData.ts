import { cloneDeep, isEqual } from "lodash-es";
import { ref, watch, type Ref } from "vue";
import type { GanttStatic, Link, Task, SerializedLink, SerializedTask } from "../GanttCore";
import type { GroupTasks } from "../types/types";
import {
  diffById,
  findRemovedItems,
  mergeArrays,
  patchStore,
  shouldReset,
  sortAddedByParentFirst,
  type DiffByIdResult
} from "./dataHelpers/diffById";
import { useProData } from "../mit/proData";
import { preventTaskDisplay, shouldGroupTasks } from "../mit/useGroupTasks";

function normalizeCollection<T>(collection: T[] | null | undefined): T[] {
  return Array.isArray(collection) ? collection : [];
}

type ItemWithId = { id: string | number };
type ControlledTask = Task | SerializedTask;
type ControlledLink = Link | SerializedLink;

interface UseDataParams {
  instanceRef: Ref<GanttStatic | null>;
  tasksRef: Ref<ControlledTask[] | undefined>;
  linksRef: Ref<ControlledLink[] | undefined>;
  resourcesRef: Ref<any[] | null | undefined>;
  resourceAssignmentsRef: Ref<any[] | null | undefined>;
  baselinesRef: Ref<any[] | null | undefined>;
  groupTasksRef: Ref<GroupTasks>;
  previousGroupTasksRef: Ref<GroupTasks>;
  render: () => void;
}

export function useData({
  instanceRef,
  tasksRef,
  linksRef,
  resourcesRef,
  resourceAssignmentsRef,
  baselinesRef,
  groupTasksRef,
  previousGroupTasksRef,
  render
}: UseDataParams) {
  const previousTasksRef = ref<ControlledTask[] | null>(null);
  const previousLinksRef = ref<ControlledLink[] | null>(null);
  const { prepare, previousResourcesRef, previousResourceAssignmentsRef, previousBaselinesRef } = useProData();

  const syncData = (
    nextTasksValue: ControlledTask[] | null | undefined,
    nextLinksValue: ControlledLink[] | null | undefined,
    nextResourcesValue: any[] | null | undefined,
    nextResourceAssignmentsValue: any[] | null | undefined,
    nextBaselinesValue: any[] | null | undefined
  ) => {
    const gantt = instanceRef.value as any;
    if (!gantt || gantt.$destroyed) {
      return;
    }

    const nextTasks = normalizeCollection(nextTasksValue);
    const nextLinks = normalizeCollection(nextLinksValue);
    const proData = prepare(nextResourcesValue, nextResourceAssignmentsValue, nextBaselinesValue);

    const tasksChanged = !isEqual(previousTasksRef.value, nextTasks);
    const linksChanged = !isEqual(previousLinksRef.value, nextLinks);

    if (!(tasksChanged || linksChanged || proData.changed)) {
      return;
    }

    let resetTasks = false;
    let resetLinks = false;
    const previousTasksById = new Map((previousTasksRef.value || []).map(task => [task.id, task]));

    let tasksDiff: DiffByIdResult<ItemWithId> = { added: [], removed: [], updated: [] };
    let linksDiff: DiffByIdResult<ItemWithId> = { added: [], removed: [], updated: [] };

    if (tasksChanged) {
      tasksDiff = diffById(previousTasksRef.value as any, nextTasks as any) as DiffByIdResult<ItemWithId>;
      const localRemovedTasks = findRemovedItems(gantt.$data.tasksStore.getItems(), nextTasks as any);
      if (localRemovedTasks.length) {
        tasksDiff.removed = mergeArrays(tasksDiff.removed, localRemovedTasks as ItemWithId[]);
      }
      resetTasks = shouldReset(previousTasksRef.value as any, nextTasks as any, tasksDiff);
    }

    if (linksChanged) {
      linksDiff = diffById(previousLinksRef.value as any, nextLinks as any) as DiffByIdResult<ItemWithId>;
      const localRemovedLinks = findRemovedItems(gantt.$data.linksStore.getItems(), nextLinks as any);
      if (localRemovedLinks.length) {
        linksDiff.removed = mergeArrays(linksDiff.removed, localRemovedLinks as ItemWithId[]);
      }
      resetLinks = shouldReset(previousLinksRef.value as any, nextLinks as any, linksDiff);
    }

    previousTasksRef.value = nextTasks;
    previousLinksRef.value = nextLinks;
    proData.remember();

    const willGroupTasks = () => shouldGroupTasks(groupTasksRef.value, previousGroupTasksRef);
    const suppressTaskDisplay = (callback: () => void) => preventTaskDisplay(gantt, callback);

    // the secondary stores below are synced after the tasks/links, so the repaint has to
    // happen after them as well - otherwise the chart shows their previous content
    let repaintPending = false;

    if (tasksChanged || linksChanged) {
      if (resetTasks) {
        gantt.$data.tasksStore.clearAll();
      }
      if (resetLinks) {
        gantt.$data.linksStore.clearAll();
      }

      if (resetTasks || resetLinks) {
        const dataset: { tasks?: ControlledTask[]; links?: ControlledLink[] } = {};
        if (resetTasks) {
          dataset.tasks = nextTasks;
        }
        if (resetLinks) {
          dataset.links = nextLinks;
        }

        if (willGroupTasks()) {
          suppressTaskDisplay(() => gantt.parse(dataset));
        } else {
          gantt.parse(dataset);
        }
      }

      if (!resetTasks || !resetLinks) {
        gantt.batchUpdate(() => {
          gantt.silent(() => {
            if (tasksChanged && !resetTasks) {
              const taskStore = gantt.getDatastore("task");
              const initTask = taskStore.$initItem.bind(taskStore);
              // same rule as on load
              const getOpenOnLoad = (open: any) => (open !== undefined ? open : gantt.config.open_tree_initially);
              // like on load, a defined `open` counts by its truthiness
              const toOpenState = (open: any) => (open === undefined ? undefined : !!open);
              const prepareTaskForUpdate = (task: ControlledTask & ItemWithId) => {
                const taskClone = cloneDeep(task) as any;
                const previousTask = previousTasksById.get(task.id) as any;
                if (!gantt.isTaskExists(task.id)) {
                  // addTask() runs $initItem itself
                  if (!previousTask) taskClone.$open = getOpenOnLoad(taskClone.open);
                  return taskClone;
                }

                const nextOpen = toOpenState(taskClone.open);
                const preparedTask = initTask(taskClone) as any;
                const liveTask = gantt.getTask(task.id) as any;
                // $initItem resets the link references, and silent link updates don't rebuild them
                preparedTask.$source = Array.isArray(liveTask.$source) ? [...liveTask.$source] : [];
                preparedTask.$target = Array.isArray(liveTask.$target) ? [...liveTask.$target] : [];
                // the prop's `open` applies when it is new or changed; otherwise the user's state stays
                const isOpenCommand = nextOpen !== undefined && (!previousTask || nextOpen !== toOpenState(previousTask.open));
                preparedTask.$open = isOpenCommand ? nextOpen : liveTask.$open;
                return preparedTask;
              };
              const selectedTask = gantt.getSelectedId();
              let selectedIndex = -1;
              if (selectedTask !== null && selectedTask !== undefined) {
                selectedIndex = gantt.getGlobalTaskIndex(selectedTask);
              }

              tasksDiff.added = sortAddedByParentFirst(tasksDiff.added);
              patchStore(tasksDiff as DiffByIdResult<ControlledTask & ItemWithId>, {
                add: task => {
                  if (!gantt.isTaskExists(task.id)) {
                    gantt.addTask(prepareTaskForUpdate(task), (task as any).parent);
                    return;
                  }
                  gantt.updateTask(task.id, prepareTaskForUpdate(task));
                },
                update: task => {
                  if (!gantt.isTaskExists(task.id)) {
                    gantt.addTask(cloneDeep(task), (task as any).parent);
                    return;
                  }
                  gantt.updateTask(task.id, prepareTaskForUpdate(task));
                },
                remove: id => {
                  if (gantt.isTaskExists(id)) {
                    gantt.deleteTask(id);
                  }
                }
              });

              if (
                selectedTask !== null &&
                selectedTask !== undefined &&
                !gantt.isTaskExists(selectedTask) &&
                selectedIndex !== -1
              ) {
                const replacementTask = gantt.getTaskByIndex(selectedIndex);
                if (replacementTask) {
                  gantt.selectTask(replacementTask.id);
                }
              }
            }

            if (linksChanged && !resetLinks) {
              const linkStore = gantt.getDatastore("link");
              const initLink = linkStore.$initItem.bind(linkStore);

              patchStore(linksDiff as DiffByIdResult<ControlledLink & ItemWithId>, {
                add: link => {
                  if (!gantt.isLinkExists(link.id)) {
                    gantt.addLink(cloneDeep(link));
                    return;
                  }
                  gantt.updateLink(link.id, initLink(cloneDeep(link)));
                },
                update: link => {
                  if (!gantt.isLinkExists(link.id)) {
                    gantt.addLink(cloneDeep(link));
                    return;
                  }
                  gantt.updateLink(link.id, initLink(cloneDeep(link)));
                },
                remove: id => {
                  if (gantt.isLinkExists(id)) {
                    gantt.deleteLink(id);
                  }
                }
              });
            }
          });
        });
      }
    } else {
      repaintPending = true;
    }

    const repaintBaselines = proData.apply(gantt);
    if (repaintPending || repaintBaselines) {
      render();
    }
  };

  watch(
    [tasksRef, linksRef, resourcesRef, resourceAssignmentsRef, baselinesRef],
    ([nextTasks, nextLinks, nextResources, nextAssignments, nextBaselines]) => {
      syncData(nextTasks, nextLinks, nextResources, nextAssignments, nextBaselines);
    },
    { deep: true }
  );

  return {
    syncData,
    previousTasksRef,
    previousLinksRef,
    previousResourcesRef,
    previousResourceAssignmentsRef,
    previousBaselinesRef
  };
}

