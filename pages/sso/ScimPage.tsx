import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, FormField, Icon, Modal } from '@/components/ui';
import { AppProvisioningGuides, ScimReceiveGuide } from './guides';
import {
  APP_TYPE_OPTIONS,
  ConnectionState,
  DIRECTORY_USERS,
  ProvisionedApp,
  ProvisionedAppType,
  PUSH_SCOPE_OPTIONS,
  PushScope,
  RemovalAction,
  SCIM_BASE_URL,
  ScimToken,
  parseGoogleKey,
  provisionedAppsStore,
  removalOptions,
  scimTokensStore,
} from './data';
import { useMockStore } from './shared/store';
import { BadgeTone, TABLE, badgeClass, delay, focusFirstError, formatDate, formatDateTime, mockId, mockSecret, parseUrl } from './shared/ui';
import { ConfirmDialog, EmptyRow, ModalFooter, OneTimeSecretModal, RefreshButton, RowAction } from './shared/components';

/* =============================== Receive users =============================== */

const TokensPanel: React.FC = () => {
  const tokens = useMockStore(scimTokensStore);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [created, setCreated] = useState<{ label: string; value: string }[] | null>(null);
  const [revoking, setRevoking] = useState<ScimToken | null>(null);

  const sorted = useMemo(() => [...tokens].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [tokens]);
  const nameError = touched && !name.trim() ? 'Enter a name.' : undefined;

  const openCreate = () => {
    setName('');
    setTouched(false);
    setCreateOpen(true);
  };

  const create = (e?: React.FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (!name.trim()) {
      requestAnimationFrame(() => document.getElementById('st-name')?.focus());
      return;
    }
    scimTokensStore.set(list => [{ id: mockId('st'), name: name.trim(), createdAt: new Date().toISOString() }, ...list]);
    setCreateOpen(false);
    setCreated([
      { label: 'SCIM token', value: mockSecret(32) },
      { label: 'SCIM base URL (Tenant URL)', value: SCIM_BASE_URL },
    ]);
  };

  return (
    <>
      <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#293c51] dark:text-gray-100">SCIM Tokens</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Your identity provider (Okta, Microsoft Entra…) uses a token to create, update and disable users here.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button leftIconName="fas fa-plus" onClick={openCreate}>Create Token</Button>
          <RefreshButton label="Refresh tokens" />
        </div>
      </div>
      <div className="mb-5">
        <ScimReceiveGuide />
      </div>
      <div className={TABLE.wrap}>
        <table className={TABLE.table}>
          <thead className={TABLE.thead}>
            <tr>
              <th className={TABLE.th}>Name</th>
              <th className={TABLE.th}>Created</th>
              <th className={TABLE.th}>Last used</th>
              <th className={TABLE.thRight}>Actions</th>
            </tr>
          </thead>
          <tbody className={TABLE.tbody}>
            {sorted.map(t => (
              <tr key={t.id}>
                <td className={TABLE.tdStrong}>{t.name}</td>
                <td className={`${TABLE.td} whitespace-nowrap`}>{formatDate(t.createdAt)}</td>
                <td className={`${TABLE.td} whitespace-nowrap`}>{t.lastUsedAt ? formatDateTime(t.lastUsedAt) : <span className="text-gray-400">Never</span>}</td>
                <td className={TABLE.tdRight}>
                  <Button variant="ghost" size="sm" leftIconName="fas fa-ban" className="!text-red-600 dark:!text-red-400" onClick={() => setRevoking(t)} aria-label={`Revoke token ${t.name}`}>
                    Revoke
                  </Button>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <EmptyRow
                colSpan={4}
                icon="fas fa-key"
                title="No SCIM tokens"
                text="Create a token, then paste it into your identity provider."
                action={<Button leftIconName="fas fa-plus" onClick={openCreate}>Create Token</Button>}
              />
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create SCIM Token"
        size="md"
        footer={
          <ModalFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="scim-token-form">Create</Button>
          </ModalFooter>
        }
      >
        <form id="scim-token-form" onSubmit={create} noValidate className="pt-3">
          <FormField
            id="st-name"
            label="Name"
            required
            maxLength={100}
            placeholder="Token name, e.g. Okta production"
            value={name}
            onChange={e => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            error={nameError}
            hint={nameError ? undefined : 'Helps you recognise where the token is used. The token is shown once.'}
          />
        </form>
      </Modal>
      <OneTimeSecretModal
        isOpen={!!created}
        title="SCIM token created"
        fields={created ?? []}
        warning="Copy this token now. It is shown only once. Anyone with it can manage your users, so store it securely."
        onClose={() => setCreated(null)}
      />
      <ConfirmDialog
        isOpen={!!revoking}
        title="Revoke SCIM token?"
        message={<>Your identity provider stops syncing users with <strong>{revoking?.name}</strong> immediately. This cannot be undone.</>}
        confirmLabel="Revoke"
        onClose={() => setRevoking(null)}
        onConfirm={() => {
          if (revoking) scimTokensStore.set(list => list.filter(t => t.id !== revoking.id));
          setRevoking(null);
        }}
      />
    </>
  );
};

/* ============================ Send users to apps ============================ */

interface AppForm {
  type: ProvisionedAppType;
  name: string;
  scimUrl: string;
  credential: string;
  pushScope: PushScope;
  onRemove: RemovalAction;
}

const EMPTY_APP: AppForm = { type: 'scim', name: '', scimUrl: '', credential: '', pushScope: 'all', onRemove: 'deactivate' };
const APP_FIELD_ORDER = ['name', 'scimUrl', 'credential'];

function validateApp(f: AppForm, keepsCredential: boolean): Record<string, string | undefined> {
  const url = parseUrl(f.scimUrl);
  const google = f.type === 'google';
  return {
    name: !f.name.trim() ? 'Enter a name.' : undefined,
    scimUrl: google
      ? undefined
      : !f.scimUrl.trim()
        ? "Enter the app's SCIM URL."
        : !url || url.protocol !== 'https:'
          ? 'Enter the full https:// address from the app.'
          : undefined,
    credential: !f.credential.trim()
      ? keepsCredential
        ? undefined
        : google
          ? 'Paste the service account JSON key.'
          : 'Paste the token from the app.'
      : google
        ? parseGoogleKey(f.credential).error
        : undefined,
  };
}

type TestResult = { ok: boolean; error?: string };

/** Simulates checking a credential before it is saved. */
async function checkCredential(f: AppForm): Promise<TestResult> {
  await delay(1000);
  if (f.type === 'google') {
    const parsed = parseGoogleKey(f.credential);
    return parsed.error ? { ok: false, error: parsed.error } : { ok: true };
  }
  return f.credential.trim().length < 16 ? { ok: false, error: 'The app rejected the token (401 Unauthorized).' } : { ok: true };
}

const AppFormModal: React.FC<{
  isOpen: boolean;
  app: ProvisionedApp | null;
  onClose: () => void;
  onSave: (f: AppForm, connection?: ConnectionState) => void;
}> = ({ isOpen, app, onClose, onSave }) => {
  const [form, setForm] = useState<AppForm>(EMPTY_APP);
  const [submitted, setSubmitted] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setTesting(false);
    setResult(null);
    setForm(app ? { type: app.type, name: app.name, scimUrl: app.scimUrl, credential: '', pushScope: app.pushScope, onRemove: app.onRemove } : EMPTY_APP);
  }, [isOpen, app]);

  const keepsCredential = !!app?.hasCredential;
  const google = form.type === 'google';
  const errors = validateApp(form, keepsCredential);
  const err = (k: string) => (submitted ? errors[k] : undefined);
  const set = <K extends keyof AppForm>(key: K, value: AppForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    // Connection details changed, so an earlier test result no longer applies.
    if (key === 'credential' || key === 'scimUrl' || key === 'type') setResult(null);
  };

  const test = async () => {
    if (!form.credential.trim()) {
      setResult({ ok: false, error: keepsCredential ? 'Paste the credential again to test it here, or save and use Test on the list.' : errors.credential });
      return;
    }
    if (errors.scimUrl || errors.credential) {
      setSubmitted(true);
      return;
    }
    setTesting(true);
    setResult(null);
    setResult(await checkCredential(form));
    setTesting(false);
  };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) {
      focusFirstError(APP_FIELD_ORDER, errors, 'pa-');
      return;
    }
    onSave(form, result ? (result.ok ? 'connected' : 'failed') : undefined);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={app ? 'Edit App' : 'Add App'}
      size="lg"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="outline" onClick={test} disabled={testing}>Test connection</Button>
          <Button type="submit" form="provisioned-app-form">Save</Button>
        </ModalFooter>
      }
    >
      <form id="provisioned-app-form" onSubmit={submit} noValidate className="pt-3">
        <FormField
          id="pa-type"
          label="Type of app"
          as="select"
          disabled={!!app}
          value={form.type}
          onChange={e => setForm(prev => ({ ...prev, type: e.target.value as ProvisionedAppType, credential: '' }))}
          hint={app ? 'The type cannot be changed. Delete the app and add it again to switch.' : 'Choose Google for apps people sign in to with "Sign in with Google".'}
        >
          {APP_TYPE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </FormField>
        <FormField id="pa-name" label="Name" required maxLength={100} placeholder={google ? 'e.g. Google' : 'e.g. Datadog'} value={form.name} onChange={e => set('name', e.target.value)} error={err('name')} />
        {!google ? (
          <>
            <FormField
              id="pa-scimUrl"
              label="App's SCIM URL"
              type="url"
              required
              placeholder="https://app.example.com/scim/v2"
              value={form.scimUrl}
              onChange={e => set('scimUrl', e.target.value)}
              error={err('scimUrl')}
              hint={err('scimUrl') ? undefined : "Shown in the app's SCIM / provisioning settings. Must be https."}
            />
            <FormField
              id="pa-credential"
              label="App's SCIM token"
              type="password"
              required={!keepsCredential}
              placeholder={keepsCredential ? 'Leave blank to keep the current token' : 'Paste the token from the app'}
              value={form.credential}
              onChange={e => set('credential', e.target.value)}
              error={err('credential')}
              hint={err('credential') ? undefined : 'Stored encrypted. It is never shown again.'}
            />
          </>
        ) : (
          <FormField
            id="pa-credential"
            label="Google service account key"
            as="textarea"
            rows={5}
            required={!keepsCredential}
            inputClassName="font-mono text-xs"
            placeholder={keepsCredential ? 'Leave blank to keep the current key' : 'Paste the whole JSON key file: { "type": "service_account", … }'}
            value={form.credential}
            onChange={e => set('credential', e.target.value)}
            error={err('credential')}
            hint={
              err('credential')
                ? undefined
                : app?.serviceAccountEmail
                  ? `Current key: ${app.serviceAccountEmail}. Stored encrypted.`
                  : 'Stored encrypted. It is never shown again. See the Google setup guide for how to create it.'
            }
          />
        )}
        <FormField
          id="pa-pushScope"
          label="Who is pushed"
          as="select"
          value={form.pushScope}
          onChange={e => set('pushScope', e.target.value as PushScope)}
          hint={form.pushScope === 'selected' ? 'After saving, choose the users with Select users on the list.' : undefined}
        >
          {PUSH_SCOPE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </FormField>
        <FormField
          id="pa-onRemove"
          label="When a user is disabled here, removed, or unselected"
          as="select"
          value={form.onRemove}
          onChange={e => set('onRemove', e.target.value as RemovalAction)}
          hint={`${google ? 'Suspending' : 'Deactivating'} can be undone; deleting can't. A disabled user is always ${google ? 'suspended' : 'deactivated'}, never deleted.`}
        >
          {removalOptions(form.type).map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </FormField>
        <div aria-live="polite">
          {testing ? (
            <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"><Icon name="fas fa-circle-notch fa-spin" /> Testing connection…</p>
          ) : result ? (
            <p className={`flex items-start gap-2 text-sm rounded-md px-3 py-2 ${result.ok ? 'bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300' : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`}>
              <Icon name={result.ok ? 'fas fa-check-circle' : 'fas fa-times-circle'} className="mt-0.5" />
              <span>{result.ok ? 'Connected. Save, then turn the connection on.' : result.error}</span>
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
};

const SelectUsersModal: React.FC<{
  app: ProvisionedApp | null;
  onClose: () => void;
  onSave: (ids: string[]) => void;
}> = ({ app, onClose, onSave }) => {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!app) return;
    setSearch('');
    setSelected(new Set(app.selectedUserIds));
  }, [app]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? DIRECTORY_USERS.filter(u => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)) : DIRECTORY_USERS;
  }, [search]);

  const toggle = (id: string) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const setVisible = (on: boolean) =>
    setSelected(prev => {
      const next = new Set(prev);
      visible.forEach(u => (on ? next.add(u.id) : next.delete(u.id)));
      return next;
    });

  return (
    <Modal
      isOpen={!!app}
      onClose={onClose}
      title={`Select users for ${app?.name ?? ''}`}
      size="lg"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave([...selected])}>Save selection</Button>
        </ModalFooter>
      }
    >
      <div className="pt-3 space-y-3">
        <div className="relative">
          <Icon name="fas fa-search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search users"
            className="w-full pl-9 pr-3 py-2 border rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#679a41] sm:text-sm"
          />
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-300" aria-live="polite">{selected.size} of {DIRECTORY_USERS.length} selected</span>
          <span className="flex gap-3">
            <button type="button" onClick={() => setVisible(true)} className="font-medium text-[#679a41] dark:text-emerald-400 hover:underline">Select all shown</button>
            <button type="button" onClick={() => setVisible(false)} className="font-medium text-gray-600 dark:text-gray-300 hover:underline">Clear shown</button>
          </span>
        </div>
        <fieldset className="max-h-72 overflow-y-auto rounded-md border border-gray-200 dark:border-slate-700 divide-y divide-gray-100 dark:divide-slate-700">
          <legend className="sr-only">Users</legend>
          {visible.map(u => (
            <label key={u.id} className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700/50">
              <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)} className="h-4 w-4 rounded border-gray-300 text-[#679a41] focus:ring-[#679a41]" />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#293c51] dark:text-gray-200">{u.name}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{u.email}</span>
              </span>
            </label>
          ))}
          {visible.length === 0 && <p className="px-3 py-6 text-center text-sm text-gray-500 dark:text-gray-400">No users match “{search}”.</p>}
        </fieldset>
      </div>
    </Modal>
  );
};

function appStatus(app: ProvisionedApp): { label: string; tone: BadgeTone; icon: string } {
  if (app.connection === 'failed') return { label: 'Error', tone: 'red', icon: 'fas fa-triangle-exclamation' };
  if (app.enabled) return { label: 'On', tone: 'green', icon: 'fas fa-circle' };
  if (app.connection === 'untested') return { label: 'Off · not tested', tone: 'gray', icon: 'far fa-circle' };
  return { label: 'Off', tone: 'gray', icon: 'far fa-circle' };
}

const pushedCount = (app: ProvisionedApp) => (app.pushScope === 'all' ? DIRECTORY_USERS.length : app.selectedUserIds.length);

const AppProvisioningPanel: React.FC = () => {
  const apps = useMockStore(provisionedAppsStore);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProvisionedApp | null>(null);
  const [selectingFor, setSelectingFor] = useState<ProvisionedApp | null>(null);
  const [deleting, setDeleting] = useState<ProvisionedApp | null>(null);
  const [checking, setChecking] = useState<Set<string>>(new Set());

  const sorted = useMemo(() => [...apps].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [apps]);
  const update = (id: string, patch: (a: ProvisionedApp) => Partial<ProvisionedApp>) =>
    provisionedAppsStore.set(list => list.map(a => (a.id === id ? { ...a, ...patch(a) } : a)));

  const openForm = (app: ProvisionedApp | null) => {
    setEditing(app);
    setFormOpen(true);
  };

  const save = (f: AppForm, connection?: ConnectionState) => {
    setFormOpen(false);
    const now = new Date().toISOString();
    if (editing) {
      update(editing.id, a => {
        const credentialChanged = !!f.credential || (a.type === 'scim' && a.scimUrl !== f.scimUrl.trim());
        const next = connection ?? (credentialChanged ? 'untested' : a.connection);
        return {
          name: f.name.trim(),
          scimUrl: a.type === 'scim' ? f.scimUrl.trim() : '',
          serviceAccountEmail: a.type === 'google' && f.credential ? parseGoogleKey(f.credential).email ?? '' : a.serviceAccountEmail,
          pushScope: f.pushScope,
          onRemove: f.onRemove,
          connection: next,
          lastCheckAt: connection ? now : a.lastCheckAt,
          lastError: next === 'failed' ? a.lastError : undefined,
          // A connection that no longer passes cannot stay on.
          enabled: next === 'connected' ? a.enabled : false,
        };
      });
      return;
    }
    const app: ProvisionedApp = {
      id: mockId('pa'),
      type: f.type,
      name: f.name.trim(),
      scimUrl: f.type === 'scim' ? f.scimUrl.trim() : '',
      serviceAccountEmail: f.type === 'google' ? parseGoogleKey(f.credential).email ?? '' : '',
      hasCredential: true,
      pushScope: f.pushScope,
      selectedUserIds: [],
      onRemove: f.onRemove,
      // New connections start off; turn them on after a successful test.
      enabled: false,
      connection: connection ?? 'untested',
      lastCheckAt: connection ? now : undefined,
      createdAt: now,
    };
    provisionedAppsStore.set(list => [app, ...list]);
    // "Only users I select" needs a selection before anything is pushed.
    if (app.pushScope === 'selected') setSelectingFor(app);
  };

  /** Simulates re-testing a saved connection. */
  const test = async (app: ProvisionedApp) => {
    setChecking(prev => new Set(prev).add(app.id));
    await delay(1000);
    update(app.id, a => ({
      connection: a.hasCredential ? 'connected' : 'failed',
      lastCheckAt: new Date().toISOString(),
      lastError: a.hasCredential ? undefined : 'No credential stored.',
      enabled: a.hasCredential ? a.enabled : false,
    }));
    setChecking(prev => {
      const next = new Set(prev);
      next.delete(app.id);
      return next;
    });
  };

  return (
    <>
      <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#293c51] dark:text-gray-100">App Provisioning</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">WorldPosta creates and updates your users' accounts in other apps.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Add App</Button>
          <RefreshButton label="Refresh apps" />
        </div>
      </div>
      <div className="mb-5">
        <AppProvisioningGuides />
      </div>
      <div className={TABLE.wrap}>
        <table className={TABLE.table}>
          <thead className={TABLE.thead}>
            <tr>
              <th className={TABLE.th}>App</th>
              <th className={TABLE.th}>Who</th>
              <th className={TABLE.th}>Status</th>
              <th className={TABLE.th}>Users</th>
              <th className={TABLE.th}>Last check</th>
              <th className={TABLE.thRight}>Actions</th>
            </tr>
          </thead>
          <tbody className={TABLE.tbody}>
            {sorted.map(app => {
              const st = appStatus(app);
              const isChecking = checking.has(app.id);
              const canTurnOn = app.connection === 'connected';
              return (
                <tr key={app.id}>
                  <td className={TABLE.tdStrong}>
                    <span className="flex items-center gap-2">
                      <Icon name={app.type === 'google' ? 'fab fa-google' : 'fas fa-cubes'} className="text-gray-400" fixedWidth />
                      {app.name}
                    </span>
                    <span className="block text-xs font-normal text-gray-500 dark:text-gray-400 mt-0.5 truncate max-w-[18rem]">
                      {app.type === 'google' ? app.serviceAccountEmail || 'Google' : app.scimUrl}
                    </span>
                  </td>
                  <td className={`${TABLE.td} whitespace-nowrap`}>{app.pushScope === 'all' ? 'All users' : 'Selected users'}</td>
                  <td className={`${TABLE.td} whitespace-nowrap`}>
                    {isChecking ? (
                      <span className={badgeClass('blue')}><Icon name="fas fa-circle-notch fa-spin" className="text-[10px]" /> Testing…</span>
                    ) : (
                      <>
                        <span className={badgeClass(st.tone)} title={app.lastError}><Icon name={st.icon} className="text-[8px]" /> {st.label}</span>
                        {app.lastError && <span className="block text-xs text-red-600 dark:text-red-400 mt-1">{app.lastError}</span>}
                      </>
                    )}
                  </td>
                  <td className={`${TABLE.td} tabular-nums`}>
                    {pushedCount(app)}
                    {app.pushScope === 'selected' && pushedCount(app) === 0 && (
                      <button type="button" onClick={() => setSelectingFor(app)} className="block text-xs font-medium text-[#679a41] dark:text-emerald-400 hover:underline">
                        Select users
                      </button>
                    )}
                  </td>
                  <td className={`${TABLE.td} whitespace-nowrap`}>{app.lastCheckAt ? formatDateTime(app.lastCheckAt) : <span className="text-gray-400">Never</span>}</td>
                  <td className={TABLE.tdRight}>
                    <RowAction icon={isChecking ? 'fas fa-circle-notch' : 'fas fa-plug'} spin={isChecking} label="Test connection" disabled={isChecking} onClick={() => test(app)} />
                    {app.enabled ? (
                      <RowAction icon="fas fa-toggle-on" label="Turn off" onClick={() => update(app.id, () => ({ enabled: false }))} />
                    ) : (
                      <RowAction icon="fas fa-toggle-off" label={canTurnOn ? 'Turn on' : 'Turn on (test the connection first)'} disabled={!canTurnOn} onClick={() => update(app.id, () => ({ enabled: true }))} />
                    )}
                    {app.pushScope === 'selected' && <RowAction icon="fas fa-user-check" label="Select users" onClick={() => setSelectingFor(app)} />}
                    <RowAction icon="fas fa-pencil-alt" label="Edit" onClick={() => openForm(app)} />
                    <RowAction icon="fas fa-trash-alt" label="Delete" danger onClick={() => setDeleting(app)} />
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <EmptyRow
                colSpan={6}
                icon="fas fa-share-from-square"
                title="No apps connected yet"
                text={'Connect an app that supports SCIM 2.0, or Google for "Sign in with Google".'}
                action={<Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Add App</Button>}
              />
            )}
          </tbody>
        </table>
      </div>

      <AppFormModal isOpen={formOpen} app={editing} onClose={() => setFormOpen(false)} onSave={save} />
      <SelectUsersModal
        app={selectingFor}
        onClose={() => setSelectingFor(null)}
        onSave={ids => {
          if (selectingFor) update(selectingFor.id, () => ({ selectedUserIds: ids }));
          setSelectingFor(null);
        }}
      />
      <ConfirmDialog
        isOpen={!!deleting}
        title="Delete app connection?"
        message={<>Syncing to <strong>{deleting?.name}</strong> stops. Accounts already in the app stay as they are.</>}
        confirmLabel="Delete"
        confirmText={deleting?.name}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) provisionedAppsStore.set(list => list.filter(a => a.id !== deleting.id));
          setDeleting(null);
        }}
      />
    </>
  );
};

/* ================================== Page ================================== */

const TABS = [
  { id: 'receive', label: 'Receive users', hint: 'from Okta, Microsoft Entra, …', icon: 'fas fa-right-to-bracket' },
  { id: 'send', label: 'Send users to apps', hint: 'Datadog, GitLab, Vultr, …', icon: 'fas fa-share-from-square' },
] as const;

export const SsoScimPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  // The tab lives in the URL (?tab=send) so it survives reloads and can be linked to.
  const active = params.get('tab') === 'send' ? 'send' : 'receive';

  const select = (id: 'receive' | 'send') => {
    const next = new URLSearchParams(params);
    if (id === 'send') next.set('tab', 'send');
    else next.delete('tab');
    setParams(next, { replace: true });
  };

  /** Arrow keys move between tabs (WAI-ARIA tabs pattern). */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = active === 'send' ? 'receive' : 'send';
    select(next);
    requestAnimationFrame(() => document.getElementById(`scim-tab-${next}`)?.focus());
  };

  return (
    <Card>
      <div className="pb-4 mb-5 border-b border-gray-200 dark:border-slate-700">
        <h1 className="text-2xl font-bold text-[#293c51] dark:text-gray-100">SCIM</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Keep user accounts in sync automatically, into WorldPosta and out to other apps.</p>
      </div>
      <div role="tablist" aria-label="SCIM direction" className="flex flex-wrap gap-3 mb-6" onKeyDown={onKeyDown}>
        {TABS.map(tab => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              id={`scim-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`scim-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => select(tab.id)}
              className={`text-left rounded-lg border px-4 py-2.5 min-w-[12rem] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#679a41] ${
                isActive
                  ? 'border-[#679a41] bg-[#679a41]/5 dark:border-emerald-400 dark:bg-emerald-400/10 shadow-[inset_0_-3px_0_#679a41]'
                  : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <span className={`flex items-center gap-2 font-semibold ${isActive ? 'text-[#537d34] dark:text-emerald-400' : 'text-[#293c51] dark:text-gray-200'}`}>
                <Icon name={tab.icon} /> {tab.label}
              </span>
              <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">{tab.hint}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`scim-panel-${active}`} aria-labelledby={`scim-tab-${active}`}>
        {active === 'send' ? <AppProvisioningPanel /> : <TokensPanel />}
      </div>
    </Card>
  );
};
