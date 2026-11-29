import React, { useEffect, useId, useRef, useState } from 'react';
import { Button, Icon, Modal } from '@/components/ui';
import { TABLE } from './ui';

/* ------------------------------------------------------------------ */
/* Page header                                                        */
/* ------------------------------------------------------------------ */

export const SsoPageHeader: React.FC<{
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="flex flex-wrap justify-between items-start gap-4 pb-4 mb-5 border-b border-gray-200 dark:border-slate-700">
    <div>
      <h1 className="text-2xl font-bold text-[#293c51] dark:text-gray-100">{title}</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</p>
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

/** Mock refresh: data is local, so this only shows a short loading state. */
export const RefreshButton: React.FC<{ label?: string }> = ({ label = 'Refresh list' }) => {
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={label}
      title="Refresh"
      onClick={() => {
        setSpinning(true);
        timer.current = setTimeout(() => setSpinning(false), 600);
      }}
    >
      <Icon name={`fas fa-sync-alt ${spinning ? 'fa-spin' : ''}`} />
    </Button>
  );
};

/* ------------------------------------------------------------------ */
/* Setup guide (collapsible)                                          */
/* ------------------------------------------------------------------ */

const GUIDE_BODY =
  'px-5 pb-5 pt-1 border-t border-gray-100 dark:border-slate-700 text-sm text-gray-600 dark:text-gray-300 leading-relaxed ' +
  '[&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:font-semibold [&_h3]:text-[#293c51] dark:[&_h3]:text-gray-100 ' +
  '[&_p]:mb-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:ps-5 [&_ol]:ps-5 [&_ul]:mb-3 [&_ol]:mb-3 [&_li]:mb-1 ' +
  '[&_strong]:font-semibold [&_strong]:text-[#293c51] dark:[&_strong]:text-gray-100 ' +
  '[&_code]:font-mono [&_code]:text-[13px] [&_code]:text-[#c0265a] dark:[&_code]:text-pink-300';

export const SetupGuide: React.FC<{ title: string; icon?: string; children: React.ReactNode }> = ({
  title,
  icon = 'fas fa-book-open',
  children,
}) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <section className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800">
      <h2>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-controls={panelId}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left font-semibold text-[#293c51] dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-slate-700/50 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#679a41]"
        >
          <span className="flex items-center gap-3">
            <Icon name={icon} className="text-[#679a41] dark:text-emerald-400" />
            {title}
          </span>
          <Icon name={open ? 'fas fa-chevron-up' : 'fas fa-chevron-down'} className="text-gray-400 text-sm" />
        </button>
      </h2>
      {open && (
        <div id={panelId} className={GUIDE_BODY}>
          {children}
        </div>
      )}
    </section>
  );
};

/** Two-column key/value table used inside guides. */
export const GuideTable: React.FC<{ rows: { label: string; value: React.ReactNode }[] }> = ({ rows }) => (
  <table className="w-full my-1 mb-3 border-collapse">
    <tbody>
      {rows.map(r => (
        <tr key={r.label} className="border-b border-gray-200 dark:border-slate-700">
          <th scope="row" className="w-[30%] py-2.5 pe-3 text-left align-top font-semibold text-[#293c51] dark:text-gray-100">
            {r.label}
          </th>
          <td className="py-2.5 align-top">{r.value}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export const GuideNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="block mt-1 text-[13px] text-gray-500 dark:text-gray-400">{children}</span>
);

/* ------------------------------------------------------------------ */
/* Copy to clipboard                                                  */
/* ------------------------------------------------------------------ */

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Clipboard API can be blocked outside secure contexts; fall back to a hidden textarea.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
}

export const CopyValue: React.FC<{ value: string; label?: string; block?: boolean }> = ({ value, label = 'value', block }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onCopy = async () => {
    await copyText(value);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span className={`inline-flex items-center gap-2 max-w-full ${block ? 'w-full' : ''}`}>
      <code
        className={
          block
            ? 'flex-1 block font-mono text-[13px] break-all text-[#293c51] dark:text-gray-100 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-md px-3 py-2'
            : 'font-mono text-[13px] break-all text-[#c0265a] dark:text-pink-300'
        }
      >
        {value}
      </code>
      <button
        type="button"
        onClick={onCopy}
        aria-label={copied ? 'Copied' : `Copy ${label}`}
        className="flex-shrink-0 inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs font-medium text-[#679a41] dark:text-emerald-400 hover:bg-[#679a41]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#679a41]"
      >
        <Icon name={copied ? 'fas fa-check' : 'far fa-copy'} />
        {copied && <span>Copied</span>}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Dialogs                                                            */
/* ------------------------------------------------------------------ */

/** Footer layout for the app's Modal (its footer slot reverses order, so we wrap in one row). */
export const ModalFooter: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex w-full justify-end gap-2">{children}</div>
);

export const OneTimeSecretModal: React.FC<{
  isOpen: boolean;
  title: string;
  fields: { label: string; value: string }[];
  warning?: string;
  onClose: () => void;
}> = ({ isOpen, title, fields, warning = 'Copy this now. It is shown only once and cannot be shown again.', onClose }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    size="lg"
    footer={
      <ModalFooter>
        <Button onClick={onClose}>Done, I saved it</Button>
      </ModalFooter>
    }
  >
    <div className="space-y-4 py-2">
      <div role="alert" className="flex gap-3 rounded-md border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
        <Icon name="fas fa-triangle-exclamation" className="mt-0.5" />
        <p>{warning}</p>
      </div>
      {fields.map(f => (
        <div key={f.label}>
          <p className="block text-sm font-medium text-[#293c51] dark:text-gray-300 mb-1">{f.label}</p>
          <CopyValue value={f.value} label={f.label} block />
        </div>
      ))}
    </div>
  </Modal>
);

export const ConfirmDialog: React.FC<{
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  /** When set, the user must type this text to enable the confirm button. */
  confirmText?: string;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ isOpen, title, message, confirmLabel, tone = 'danger', confirmText, onConfirm, onClose }) => {
  const [typed, setTyped] = useState('');
  const inputId = useId();
  useEffect(() => {
    if (isOpen) setTyped('');
  }, [isOpen]);
  const blocked = !!confirmText && typed !== confirmText;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} disabled={blocked} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </ModalFooter>
      }
    >
      <div className="text-sm text-gray-600 dark:text-gray-300 py-2 space-y-3">
        <div>{message}</div>
        {confirmText && (
          <div>
            <label htmlFor={inputId} className="block text-sm font-medium text-[#293c51] dark:text-gray-300 mb-1">
              Type <strong>{confirmText}</strong> to confirm
            </label>
            <input
              id={inputId}
              value={typed}
              onChange={e => setTyped(e.target.value)}
              autoComplete="off"
              autoFocus
              className="w-full px-3 py-2 border rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#679a41]"
            />
          </div>
        )}
      </div>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Table helpers                                                      */
/* ------------------------------------------------------------------ */

export const SearchInput: React.FC<{ value: string; onChange: (v: string) => void; placeholder: string; label: string }> = ({
  value,
  onChange,
  placeholder,
  label,
}) => (
  <div className="relative w-full sm:max-w-xs mb-4">
    <Icon name="fas fa-search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    <input
      type="search"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      className="w-full pl-9 pr-3 py-2 border rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#679a41] sm:text-sm"
    />
  </div>
);

export const EmptyRow: React.FC<{
  colSpan: number;
  icon: string;
  title: string;
  text?: string;
  action?: React.ReactNode;
}> = ({ colSpan, icon, title, text, action }) => (
  <tr>
    <td colSpan={colSpan} className="text-center py-12 px-4">
      <Icon name={icon} className="text-3xl text-gray-300 dark:text-slate-600 mb-3" />
      <p className="font-semibold text-[#293c51] dark:text-gray-200">{title}</p>
      {text && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">{text}</p>}
      {action}
    </td>
  </tr>
);

/** Icon-only row action, matching the app's ghost icon buttons. */
export const RowAction: React.FC<{
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  spin?: boolean;
}> = ({ icon, label, onClick, danger, disabled, spin }) => (
  <Button size="icon" variant="ghost" onClick={onClick} title={label} aria-label={label} disabled={disabled}>
    <Icon name={`${icon} ${spin ? 'fa-spin' : ''}`} className={danger ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'} />
  </Button>
);

export { TABLE };
