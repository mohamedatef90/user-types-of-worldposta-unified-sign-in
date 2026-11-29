import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, FormField, Icon, Modal } from '@/components/ui';
import { useAuth } from '@/context';
import { LEGAL_HOLD_FILTERS, LEGAL_HOLD_SCOPES, LegalHold, LegalHoldFilter, legalHoldsStore } from './data';
import { useMockStore } from './shared/store';
import { TABLE, badgeClass, formatDate, mockId } from './shared/ui';
import { ConfirmDialog, EmptyRow, ModalFooter, RefreshButton, SsoPageHeader } from './shared/components';

const REASON_MAX = 500;

const PlaceHoldModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onPlace: (v: { reason: string; reference: string }) => void;
}> = ({ isOpen, onClose, onPlace }) => {
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setReference('');
    setSubmitted(false);
  }, [isOpen]);

  const reasonError = submitted && !reason.trim() ? 'Enter why this data is being held.' : undefined;

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    if (!reason.trim()) {
      requestAnimationFrame(() => document.getElementById('lh-reason')?.focus());
      return;
    }
    onPlace({ reason: reason.trim(), reference: reference.trim() });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Place Legal Hold"
      size="lg"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="place-hold-form" leftIconName="fas fa-gavel">Place Hold</Button>
        </ModalFooter>
      }
    >
      <form id="place-hold-form" onSubmit={submit} noValidate className="pt-2">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Placing a hold prevents deletion of the selected resource until released.</p>
        <FormField id="lh-scope" label="What do you want to hold?" as="select" value="tenant" onChange={() => undefined}>
          {LEGAL_HOLD_SCOPES.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </FormField>
        <FormField
          id="lh-reason"
          label="Reason"
          as="textarea"
          rows={3}
          required
          maxLength={REASON_MAX}
          placeholder="e.g. Legal investigation case #12345"
          value={reason}
          onChange={e => setReason(e.target.value)}
          error={reasonError}
          hint={
            reasonError ? undefined : (
              <span className="flex justify-between gap-2">
                <span>Shown in the hold list and the audit log.</span>
                <span className="tabular-nums">{reason.length}/{REASON_MAX}</span>
              </span>
            )
          }
        />
        <FormField
          id="lh-reference"
          label="External Reference (optional — case number, ticket ID)"
          placeholder="e.g. CASE-2026-001"
          maxLength={100}
          value={reference}
          onChange={e => setReference(e.target.value)}
        />
      </form>
    </Modal>
  );
};

/** Right-side filter drawer, same pattern as the production "Filter Holds" panel. */
const FilterDrawer: React.FC<{
  isOpen: boolean;
  value: LegalHoldFilter;
  onClose: () => void;
  onApply: (v: LegalHoldFilter) => void;
}> = ({ isOpen, value, onClose, onApply }) => {
  const [draft, setDraft] = useState<LegalHoldFilter>(value);
  useEffect(() => {
    if (isOpen) setDraft(value);
  }, [isOpen, value]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-labelledby="lh-filter-title" className="absolute top-0 right-0 h-full w-full max-w-sm bg-[#f8f8f8] dark:bg-slate-800 shadow-2xl flex flex-col">
        <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
          <h2 id="lh-filter-title" className="flex items-center gap-2 text-lg font-semibold text-[#293c51] dark:text-gray-100">
            <Icon name="fas fa-filter" /> Filter Holds
          </h2>
          <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <Icon name="fas fa-times" />
          </Button>
        </header>
        <div className="flex-1 p-4 overflow-y-auto">
          <FormField id="lh-filter-status" label="Status" as="select" value={draft} onChange={e => setDraft(e.target.value as LegalHoldFilter)}>
            {LEGAL_HOLD_FILTERS.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </FormField>
        </div>
        <footer className="flex justify-end gap-2 p-4 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700">
          <Button variant="outline" onClick={() => onApply('active')}>Clear Filter</Button>
          <Button onClick={() => onApply(draft)}>Apply Filter</Button>
        </footer>
      </div>
    </div>
  );
};

export const SsoLegalHoldsPage: React.FC = () => {
  const holds = useMockStore(legalHoldsStore);
  const { user } = useAuth();
  const [status, setStatus] = useState<LegalHoldFilter>('active');
  const [filterOpen, setFilterOpen] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [releasing, setReleasing] = useState<LegalHold | null>(null);

  const actor = user?.fullName || user?.displayName || 'Admin';
  const visible = useMemo(() => {
    const sorted = [...holds].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
    return status === 'all' ? sorted : sorted.filter(h => h.status === status);
  }, [holds, status]);
  const activeCount = holds.filter(h => h.status === 'active').length;
  const filterLabel = LEGAL_HOLD_FILTERS.find(f => f.value === status)?.label ?? '';

  const place = (v: { reason: string; reference: string }) => {
    legalHoldsStore.set(list => [
      { id: mockId('lh'), scope: 'tenant', reason: v.reason, reference: v.reference, placedAt: new Date().toISOString(), placedBy: actor, status: 'active' },
      ...list,
    ]);
    setPlaceOpen(false);
    if (status === 'released') setStatus('active');
  };

  const emptyTitle = status === 'released' ? 'No released holds' : status === 'active' ? 'No active legal holds' : 'No legal holds';

  return (
    <Card>
      <SsoPageHeader
        title="Legal Holds"
        description="Keep data from being deleted while a legal or audit case is open."
        actions={
          <>
            <Button variant="outline" leftIconName="fas fa-filter" onClick={() => setFilterOpen(true)} className="relative" aria-label={`Filters, showing ${filterLabel}`}>
              Filters
              {status !== 'active' && <span className="ml-2 w-2 h-2 rounded-full bg-[#679a41] dark:bg-emerald-400" aria-hidden="true" />}
            </Button>
            <Button leftIconName="fas fa-gavel" onClick={() => setPlaceOpen(true)}>Place Hold</Button>
            <RefreshButton />
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 mb-4 text-sm text-gray-600 dark:text-gray-300">
        <span>
          Showing <strong className="text-[#293c51] dark:text-gray-100">{filterLabel}</strong>
        </span>
        {status !== 'active' && (
          <button type="button" onClick={() => setStatus('active')} className="font-medium text-[#679a41] dark:text-emerald-400 hover:underline">
            Reset
          </button>
        )}
        <span className="ml-auto" aria-live="polite">
          {activeCount} active {activeCount === 1 ? 'hold' : 'holds'}
        </span>
      </div>

      <div className={TABLE.wrap}>
        <table className={TABLE.table}>
          <thead className={TABLE.thead}>
            <tr>
              <th className={TABLE.th}>Scope</th>
              <th className={TABLE.th}>Reason</th>
              <th className={TABLE.th}>Reference</th>
              <th className={TABLE.th}>Placed</th>
              <th className={TABLE.th}>Status</th>
              <th className={TABLE.thRight}>Actions</th>
            </tr>
          </thead>
          <tbody className={TABLE.tbody}>
            {visible.map(h => (
              <tr key={h.id}>
                <td className={`${TABLE.tdStrong} whitespace-nowrap`}>{LEGAL_HOLD_SCOPES.find(s => s.value === h.scope)?.label}</td>
                <td className={`${TABLE.td} max-w-md`}>{h.reason}</td>
                <td className={TABLE.td}>{h.reference ? <code className="font-mono text-xs">{h.reference}</code> : <span className="text-gray-400">—</span>}</td>
                <td className={`${TABLE.td} whitespace-nowrap`}>
                  {formatDate(h.placedAt)}
                  <span className="block text-xs text-gray-500 dark:text-gray-400">by {h.placedBy}</span>
                </td>
                <td className={`${TABLE.td} whitespace-nowrap`}>
                  {h.status === 'active' ? (
                    <span className={badgeClass('amber')}><Icon name="fas fa-lock" className="text-[10px]" /> Active</span>
                  ) : (
                    <>
                      <span className={badgeClass('gray')}>Released</span>
                      {h.releasedAt && <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1">{formatDate(h.releasedAt)}</span>}
                    </>
                  )}
                </td>
                <td className={TABLE.tdRight}>
                  {h.status === 'active' ? (
                    <Button variant="ghost" size="sm" leftIconName="fas fa-lock-open" className="!text-red-600 dark:!text-red-400" onClick={() => setReleasing(h)} aria-label={`Release hold: ${h.reason}`}>
                      Release
                    </Button>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <EmptyRow
                colSpan={6}
                icon="fas fa-gavel"
                title={emptyTitle}
                text={status !== 'released' ? 'Place a hold to stop data from being deleted during a case.' : undefined}
                action={status !== 'released' ? <Button leftIconName="fas fa-gavel" onClick={() => setPlaceOpen(true)}>Place Hold</Button> : undefined}
              />
            )}
          </tbody>
        </table>
      </div>

      <PlaceHoldModal isOpen={placeOpen} onClose={() => setPlaceOpen(false)} onPlace={place} />
      <FilterDrawer
        isOpen={filterOpen}
        value={status}
        onClose={() => setFilterOpen(false)}
        onApply={v => {
          setStatus(v);
          setFilterOpen(false);
        }}
      />
      <ConfirmDialog
        isOpen={!!releasing}
        title="Release legal hold?"
        message={
          <>
            After release, data covered by this hold can be deleted again by users and retention policies.
            <span className="block mt-2">Reason: <strong>{releasing?.reason}</strong></span>
          </>
        }
        confirmLabel="Release Hold"
        onClose={() => setReleasing(null)}
        onConfirm={() => {
          const h = releasing;
          if (h) {
            legalHoldsStore.set(list =>
              list.map(x => (x.id === h.id ? { ...x, status: 'released', releasedAt: new Date().toISOString(), releasedBy: actor } : x))
            );
          }
          setReleasing(null);
        }}
      />
    </Card>
  );
};
