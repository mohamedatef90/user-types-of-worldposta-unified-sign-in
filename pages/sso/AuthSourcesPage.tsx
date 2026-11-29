import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, FormField, Icon, Modal } from '@/components/ui';
import { AuthSourcesGuide } from './guides';
import { AuthSource, BIND_FORMAT_OPTIONS, BindUsernameFormat, authSourcesStore } from './data';
import { useMockStore } from './shared/store';
import { TABLE, badgeClass, delay, focusFirstError, formatDateTime, mockId } from './shared/ui';
import { ConfirmDialog, EmptyRow, ModalFooter, RefreshButton, RowAction, SearchInput, SsoPageHeader } from './shared/components';

interface FormState {
  name: string;
  ldapUrl: string;
  baseDn: string;
  serviceDn: string;
  servicePassword: string;
  bindUsernameFormat: BindUsernameFormat | '';
  priority: string;
  enabled: boolean;
  skipTlsVerify: boolean;
  autoCreateUsers: boolean;
}

const EMPTY: FormState = {
  name: '',
  ldapUrl: '',
  baseDn: '',
  serviceDn: '',
  servicePassword: '',
  bindUsernameFormat: '',
  priority: '0',
  enabled: true,
  skipTlsVerify: false,
  autoCreateUsers: true,
};

const FIELD_ORDER = ['name', 'ldapUrl', 'baseDn', 'serviceDn', 'servicePassword', 'bindUsernameFormat', 'priority'];
const LDAP_URL = /^ldaps?:\/\/[^\s/:]+(:\d{1,5})?\/?$/i;

function validate(f: FormState, keepsPassword: boolean): Record<string, string | undefined> {
  const priority = Number(f.priority);
  return {
    name: !f.name.trim() ? 'Enter a name.' : undefined,
    ldapUrl: !f.ldapUrl.trim()
      ? 'Enter the LDAP URL.'
      : !LDAP_URL.test(f.ldapUrl.trim())
        ? 'Use the form ldaps://host:636 (a domain controller address).'
        : undefined,
    baseDn: !f.baseDn.trim()
      ? 'Enter the Base DN.'
      : f.baseDn.includes('@') || !/(^|,)\s*DC=[^,]+/i.test(f.baseDn)
        ? 'Use DC=… form, not an e-mail domain.'
        : undefined,
    serviceDn: !f.serviceDn.trim() ? 'Enter the service account.' : undefined,
    servicePassword: !keepsPassword && !f.servicePassword ? 'Enter the service account password.' : undefined,
    bindUsernameFormat: !f.bindUsernameFormat ? 'Choose how usernames are sent to the directory.' : undefined,
    priority: !Number.isInteger(priority) || priority < 0 || priority > 999 ? 'Use a whole number from 0 to 999.' : undefined,
  };
}

const AuthSourceFormModal: React.FC<{
  isOpen: boolean;
  source: AuthSource | null;
  onClose: () => void;
  onSave: (f: FormState) => void;
}> = ({ isOpen, source, onClose, onSave }) => {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setForm(
      source
        ? {
            name: source.name,
            ldapUrl: source.ldapUrl,
            baseDn: source.baseDn,
            serviceDn: source.serviceDn,
            servicePassword: '',
            bindUsernameFormat: source.bindUsernameFormat,
            priority: String(source.priority),
            enabled: source.enabled,
            skipTlsVerify: source.skipTlsVerify,
            autoCreateUsers: source.autoCreateUsers,
          }
        : EMPTY
    );
  }, [isOpen, source]);

  const keepsPassword = !!source?.hasServicePassword;
  const errors = validate(form, keepsPassword);
  const err = (k: string) => (submitted ? errors[k] : undefined);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(prev => ({ ...prev, [key]: value }));
  const isPlainLdap = form.ldapUrl.trim().toLowerCase().startsWith('ldap://');
  const bindHint = BIND_FORMAT_OPTIONS.find(o => o.value === form.bindUsernameFormat)?.hint;

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) {
      focusFirstError(FIELD_ORDER, errors, 'as-');
      return;
    }
    onSave(form);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={source ? 'Edit Auth Source' : 'Create Auth Source'}
      size="2xl"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="auth-source-form">{source ? 'Save' : 'Create'}</Button>
        </ModalFooter>
      }
    >
      <form id="auth-source-form" onSubmit={submit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 pt-3">
        <FormField id="as-name" label="Name" required placeholder="e.g. Company AD" maxLength={100} value={form.name} onChange={e => set('name', e.target.value)} error={err('name')} />
        <FormField id="as-type" label="Type" as="select" disabled value="ad" onChange={() => undefined}>
          <option value="ad">Active Directory / LDAP</option>
        </FormField>
        <FormField
          id="as-ldapUrl"
          label="LDAP URL"
          required
          placeholder="ldaps://dc01.yourcompany.com:636"
          value={form.ldapUrl}
          onChange={e => set('ldapUrl', e.target.value)}
          error={err('ldapUrl')}
          hint={
            !err('ldapUrl') && isPlainLdap ? (
              <span className="text-amber-700 dark:text-amber-300">
                <Icon name="fas fa-triangle-exclamation" className="mr-1" />
                Plain LDAP sends passwords unencrypted. Use ldaps://…:636.
              </span>
            ) : undefined
          }
        />
        <FormField
          id="as-baseDn"
          label="Base DN"
          required
          placeholder="DC=yourcompany,DC=com"
          value={form.baseDn}
          onChange={e => set('baseDn', e.target.value)}
          error={err('baseDn')}
          hint={err('baseDn') ? undefined : 'Where your users live, e.g. DC=yourcompany,DC=com'}
        />
        <FormField id="as-serviceDn" label="Service DN" required placeholder="svc-worldposta@yourcompany.com" value={form.serviceDn} onChange={e => set('serviceDn', e.target.value)} error={err('serviceDn')} />
        <FormField
          id="as-servicePassword"
          label="Service Password"
          type="password"
          showPasswordToggle
          required={!keepsPassword}
          placeholder={keepsPassword ? 'Leave blank to keep the current password' : 'Enter service password'}
          value={form.servicePassword}
          onChange={e => set('servicePassword', e.target.value)}
          error={err('servicePassword')}
        />
        <FormField
          id="as-bindUsernameFormat"
          label="Bind Username Format"
          as="select"
          required
          value={form.bindUsernameFormat}
          onChange={e => set('bindUsernameFormat', e.target.value as BindUsernameFormat)}
          error={err('bindUsernameFormat')}
          hint={err('bindUsernameFormat') ? undefined : bindHint}
        >
          <option value="" disabled>Select a format</option>
          {BIND_FORMAT_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </FormField>
        <FormField
          id="as-priority"
          label="Priority"
          type="number"
          min={0}
          max={999}
          step={1}
          value={form.priority}
          onChange={e => set('priority', e.target.value)}
          error={err('priority')}
          hint={err('priority') ? undefined : 'Lower numbers are tried first.'}
        />
        <fieldset className="sm:col-span-2">
          <legend className="sr-only">Options</legend>
          <div className="flex flex-wrap gap-x-8">
            <FormField id="as-enabled" label="Enabled" type="checkbox" checked={form.enabled} onChange={e => set('enabled', (e.target as HTMLInputElement).checked)} />
            <FormField id="as-skipTls" label="Skip TLS Verify" type="checkbox" checked={form.skipTlsVerify} onChange={e => set('skipTlsVerify', (e.target as HTMLInputElement).checked)} />
            <FormField id="as-autoCreate" label="Auto Create Users" type="checkbox" checked={form.autoCreateUsers} onChange={e => set('autoCreateUsers', (e.target as HTMLInputElement).checked)} />
          </div>
          {form.skipTlsVerify && (
            <p className="-mt-2 mb-2 text-xs text-amber-700 dark:text-amber-300">
              <Icon name="fas fa-triangle-exclamation" className="mr-1" />
              For testing only. It turns off protection against an impostor server.
            </p>
          )}
        </fieldset>
      </form>
    </Modal>
  );
};

export const SsoAuthSourcesPage: React.FC = () => {
  const sources = useMockStore(authSourcesStore);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AuthSource | null>(null);
  const [deleting, setDeleting] = useState<AuthSource | null>(null);
  const [testing, setTesting] = useState<Set<string>>(new Set());

  const sorted = useMemo(
    () => [...sources].sort((a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt)),
    [sources]
  );
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? sorted.filter(s => s.name.toLowerCase().includes(term) || s.ldapUrl.toLowerCase().includes(term)) : sorted;
  }, [sorted, search]);

  const openForm = (source: AuthSource | null) => {
    setEditing(source);
    setFormOpen(true);
  };

  const save = (f: FormState) => {
    const values = {
      name: f.name.trim(),
      ldapUrl: f.ldapUrl.trim(),
      baseDn: f.baseDn.trim(),
      serviceDn: f.serviceDn.trim(),
      bindUsernameFormat: f.bindUsernameFormat as BindUsernameFormat,
      priority: Number(f.priority),
      enabled: f.enabled,
      skipTlsVerify: f.skipTlsVerify,
      autoCreateUsers: f.autoCreateUsers,
    };
    if (editing) {
      authSourcesStore.set(list =>
        list.map(s => {
          if (s.id !== editing.id) return s;
          const connectionChanged = s.ldapUrl !== values.ldapUrl || s.serviceDn !== values.serviceDn || !!f.servicePassword;
          return { ...s, ...values, hasServicePassword: s.hasServicePassword || !!f.servicePassword, lastTest: connectionChanged ? undefined : s.lastTest };
        })
      );
    } else {
      authSourcesStore.set(list => [...list, { ...values, id: mockId('as'), hasServicePassword: !!f.servicePassword, createdAt: new Date().toISOString() }]);
    }
    setFormOpen(false);
  };

  /** Simulates POST /auth-sources/{id}/test. */
  const test = async (s: AuthSource) => {
    setTesting(prev => new Set(prev).add(s.id));
    await delay(1200);
    const lastTest = s.ldapUrl.toLowerCase().startsWith('ldap://')
      ? { ok: false, at: new Date().toISOString(), error: 'Plain LDAP is blocked. Use LDAPS (ldaps://…:636).' }
      : s.hasServicePassword
        ? { ok: true, at: new Date().toISOString() }
        : { ok: false, at: new Date().toISOString(), error: 'No service credentials configured.' };
    authSourcesStore.set(list => list.map(x => (x.id === s.id ? { ...x, lastTest } : x)));
    setTesting(prev => {
      const next = new Set(prev);
      next.delete(s.id);
      return next;
    });
  };

  return (
    <Card>
      <SsoPageHeader
        title="Auth Sources"
        description="Let users sign in with their company Active Directory or LDAP password."
        actions={
          <>
            <Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Add Source</Button>
            <RefreshButton />
          </>
        }
      />
      <div className="mb-5">
        <AuthSourcesGuide />
      </div>
      {sources.length > 0 && <SearchInput value={search} onChange={setSearch} placeholder="Search by name or LDAP URL" label="Search auth sources" />}

      <div className={TABLE.wrap}>
        <table className={TABLE.table}>
          <thead className={TABLE.thead}>
            <tr>
              <th className={TABLE.th}>Name</th>
              <th className={TABLE.th}>Type</th>
              <th className={TABLE.th}>Enabled</th>
              <th className={TABLE.th}>Priority</th>
              <th className={TABLE.th}>LDAP URL</th>
              <th className={TABLE.th}>Last test</th>
              <th className={TABLE.thRight}>Actions</th>
            </tr>
          </thead>
          <tbody className={TABLE.tbody}>
            {visible.map(s => (
              <tr key={s.id}>
                <td className={`${TABLE.tdStrong} min-w-[11rem]`}>
                  {s.name}
                  {s.skipTlsVerify && (
                    <span className={`${badgeClass('amber')} ml-2`} title="TLS verification is off">
                      <Icon name="fas fa-unlock" className="text-[10px]" /> TLS off
                    </span>
                  )}
                </td>
                <td className={`${TABLE.td} whitespace-nowrap`} title="Active Directory / LDAP">AD / LDAP</td>
                <td className={TABLE.td}>
                  <span className={badgeClass(s.enabled ? 'green' : 'gray')}>{s.enabled ? 'Enabled' : 'Disabled'}</span>
                </td>
                <td className={`${TABLE.td} tabular-nums`}>{s.priority}</td>
                <td className={TABLE.td}>
                  <code className="block max-w-[13rem] truncate font-mono text-xs" title={s.ldapUrl}>{s.ldapUrl}</code>
                </td>
                <td className={`${TABLE.td} min-w-[9rem]`}>
                  {testing.has(s.id) ? (
                    <span className={badgeClass('blue')}><Icon name="fas fa-circle-notch fa-spin" className="text-[10px]" /> Testing…</span>
                  ) : s.lastTest ? (
                    <>
                      <span className={badgeClass(s.lastTest.ok ? 'green' : 'red')}>
                        <Icon name={s.lastTest.ok ? 'fas fa-check' : 'fas fa-times'} className="text-[10px]" />
                        {s.lastTest.ok ? 'Connected' : 'Failed'}
                      </span>
                      <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1 whitespace-nowrap">{formatDateTime(s.lastTest.at)}</span>
                      {s.lastTest.error && <span className="block text-xs text-red-600 dark:text-red-400 mt-0.5 max-w-[11rem]">{s.lastTest.error}</span>}
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">Not tested</span>
                  )}
                </td>
                <td className={TABLE.tdRight}>
                  <RowAction icon={testing.has(s.id) ? 'fas fa-circle-notch' : 'fas fa-plug'} spin={testing.has(s.id)} label="Test connection" disabled={testing.has(s.id)} onClick={() => test(s)} />
                  <RowAction icon="fas fa-pencil-alt" label="Edit" onClick={() => openForm(s)} />
                  <RowAction
                    icon={s.enabled ? 'fas fa-toggle-on' : 'fas fa-toggle-off'}
                    label={s.enabled ? 'Disable' : 'Enable'}
                    onClick={() => authSourcesStore.set(list => list.map(x => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)))}
                  />
                  <RowAction icon="fas fa-trash-alt" label="Delete" danger onClick={() => setDeleting(s)} />
                </td>
              </tr>
            ))}
            {visible.length === 0 &&
              (sources.length === 0 ? (
                <EmptyRow
                  colSpan={7}
                  icon="fas fa-server"
                  title="No auth sources configured"
                  text="Connect your Active Directory so users sign in with their company password."
                  action={<Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Add Source</Button>}
                />
              ) : (
                <EmptyRow colSpan={7} icon="fas fa-search" title={`No sources match “${search}”`} action={<Button variant="ghost" onClick={() => setSearch('')}>Clear search</Button>} />
              ))}
          </tbody>
        </table>
      </div>

      <AuthSourceFormModal isOpen={formOpen} source={editing} onClose={() => setFormOpen(false)} onSave={save} />
      <ConfirmDialog
        isOpen={!!deleting}
        title="Delete auth source?"
        message={<>Users who sign in only through <strong>{deleting?.name}</strong> will lose access. This cannot be undone.</>}
        confirmLabel="Delete"
        confirmText={deleting?.name}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) authSourcesStore.set(list => list.filter(s => s.id !== deleting.id));
          setDeleting(null);
        }}
      />
    </Card>
  );
};
