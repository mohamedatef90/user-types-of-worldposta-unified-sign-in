/** Shared class strings and helpers for the SSO admin pages. Mirrors the app's existing table/badge styles. */

export const TABLE = {
  wrap: 'overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-700',
  table: 'min-w-full bg-white dark:bg-slate-800',
  thead: 'bg-gray-50 dark:bg-slate-700',
  th: 'px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider whitespace-nowrap',
  thRight: 'px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider',
  tbody: 'divide-y divide-gray-200 dark:divide-gray-700',
  td: 'px-4 py-3 text-sm text-gray-600 dark:text-gray-300 align-middle',
  tdStrong: 'px-4 py-3 text-sm font-medium text-[#293c51] dark:text-white align-middle',
  tdRight: 'px-4 py-3 text-right text-sm align-middle whitespace-nowrap',
};

export type BadgeTone = 'green' | 'gray' | 'red' | 'amber' | 'blue';

const TONES: Record<BadgeTone, string> = {
  green: 'bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300',
  gray: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300',
};

export const badgeClass = (tone: BadgeTone) =>
  `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${TONES[tone]}`;

/** Splits a comma/space/newline separated list into trimmed, de-duplicated values. */
export const splitList = (value: string): string[] =>
  [...new Set(value.split(/[\s,]+/).map(v => v.trim()).filter(Boolean))];

/** Mock credential (hex). Real secrets come from the backend. */
export function mockSecret(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
}

export const mockId = (prefix: string) => `${prefix}-${mockSecret(4)}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

/** Simulated network delay for mock actions (test connection, etc.). */
export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Returns the URL if it parses, else null. */
export function parseUrl(value: string): URL | null {
  try {
    return new URL(value.trim());
  } catch {
    return null;
  }
}

/** Focus the first field (by element id) that has an error, after React renders the messages. */
export function focusFirstError(order: string[], errors: Record<string, string | undefined>, idPrefix: string) {
  const first = order.find(key => errors[key]);
  if (first) requestAnimationFrame(() => document.getElementById(`${idPrefix}${first}`)?.focus());
}
