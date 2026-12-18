import type { VNode } from "vue";

export class PortalRegistry {
  private portals: Map<string, VNode>;
  private listeners: Set<(entries: [string, VNode][]) => void>;

  constructor() {
    this.portals = new Map<string, VNode>();
    this.listeners = new Set<(entries: [string, VNode][]) => void>();
  }

  addListener(listener: (entries: [string, VNode][]) => void) {
    this.listeners.add(listener);
    listener([...this.portals.entries()]);
  }

  removeListener(listener: (entries: [string, VNode][]) => void) {
    this.listeners.delete(listener);
  }

  registerPortal(id: string, node: VNode) {
    this.portals.set(id, node);
    this.listeners.forEach(listener => listener([...this.portals.entries()]));
  }

  unregisterPortal(id: string) {
    this.portals.delete(id);
    this.listeners.forEach(listener => listener([...this.portals.entries()]));
  }

  getAllPortals() {
    return [...this.portals.entries()];
  }
}

