export function shouldGroupTasks(..._args: unknown[]) {
  return false;
}

export function preventTaskDisplay(_gantt: unknown, callback: () => void) {
  callback();
}

export function applyGroupTasks(..._args: unknown[]) {}
export function useGroupTasks(..._args: unknown[]) {}
