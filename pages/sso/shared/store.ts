import { useSyncExternalStore } from 'react';

/**
 * Tiny in-memory store for the SSO admin mock data. State lives at module level,
 * so it survives navigation between SSO pages (resets on full reload). No backend.
 */
export interface MockStore<T> {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createMockStore<T>(initial: T): MockStore<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: next => {
      state = typeof next === 'function' ? (next as (prev: T) => T)(state) : next;
      listeners.forEach(l => l());
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useMockStore<T>(store: MockStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
