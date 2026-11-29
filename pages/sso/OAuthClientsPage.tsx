import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, FormField, Modal } from '@/components/ui';
import { OAuthClientsGuide } from './guides';
import { OAuthClient, SUPPORTED_SCOPES, oauthClientsStore } from './data';
import { useMockStore } from './shared/store';
import { TABLE, badgeClass, focusFirstError, formatDate, mockId, mockSecret, parseUrl, splitList } from './shared/ui';
import { ConfirmDialog, CopyValue, EmptyRow, ModalFooter, OneTimeSecretModal, RefreshButton, RowAction, SearchInput, SsoPageHeader } from './shared/components';

interface FormState {
  name: string;
  redirectUris: string;
  scopes: string;
  enabled: boolean;
  firstParty: boolean;
  crossTenant: boolean;
}

const EMPTY: FormState = { name: '', redirectUris: '', scopes: '', enabled: true, firstParty: false, crossTenant: false };
const FIELD_ORDER = ['name', 'redirectUris', 'scopes'];

/** Each redirect URI must be https://, or http://localhost for development. */
const badRedirects = (value: string) =>
  splitList(value).filter(u => {
    const url = parseUrl(u);
    return !url || !(url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)));
  });

function validate(f: FormState): Record<string, string | undefined> {
  const bad = badRedirects(f.redirectUris);
  const badScopes = splitList(f.scopes).filter(s => !SUPPORTED_SCOPES.includes(s));
  return {
    name: !f.name.trim() ? 'Enter a name.' : undefined,
    redirectUris: !splitList(f.redirectUris).length
      ? 'Enter at least one redirect URI.'
      : bad.length
        ? `Must start with https:// (http://localhost is allowed for development): ${bad.join(', ')}`
        : undefined,
    scopes: badScopes.length ? `Not supported: ${badScopes.join(', ')}. Use ${SUPPORTED_SCOPES.join(', ')}.` : undefined,
  };
}

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'app';

const OAuthClientFormModal: React.FC<{
  isOpen: boolean;
  client: OAuthClient | null;
  onClose: () => void;
  onSave: (f: FormState) => void;
}> = ({ isOpen, client, onClose, onSave }) => {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setForm(
      client
        ? {
            name: client.name,
            redirectUris: client.redirectUris.join(', '),
            scopes: client.scopes.join(', '),
            enabled: client.enabled,
            firstParty: client.firstParty,
            crossTenant: client.crossTenant,
          }
        : EMPTY
    );
  }, [isOpen, client]);

  const errors = validate(form);
  const err = (k: string) => (submitted ? errors[k] : undefined);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(prev => ({ ...prev, [key]: value }));

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) {
      focusFirstError(FIELD_ORDER, errors, 'oc-');
      return;
    }
    onSave(form);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={client ? 'Edit OAuth Client' : 'Create OAuth Client'}
      size="lg"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="oauth-client-form">{client ? 'Save' : 'Create'}</Button>
        </ModalFooter>
      }
    >
      <form id="oauth-client-form" onSubmit={submit} noValidate className="pt-3">
        {client && (
          <div className="mb-4">
            <p className="block text-sm font-medium text-[#293c51] dark:text-gray-300 mb-1">Client ID</p>
            <CopyValue value={client.clientId} label="Client ID" block />
          </div>
        )}
        <FormField id="oc-name" label="Name" required placeholder="Client name" maxLength={100} value={form.name} onChange={e => set('name', e.target.value)} error={err('name')} />
        <FormField
          id="oc-redirectUris"
          label="Redirect URIs (comma-separated)"
          required
          placeholder="https://example.com/callback"
          value={form.redirectUris}
          onChange={e => set('redirectUris', e.target.value)}
          error={err('redirectUris')}
          hint={err('redirectUris') ? undefined : 'Where WorldPosta sends users back after sign-in. Must match exactly.'}
        />
        <FormField
          id="oc-scopes"
          label="Scopes (comma-separated)"
          placeholder="openid, profile, email"
          value={form.scopes}
          onChange={e => set('scopes', e.target.value)}
          error={err('scopes')}
          hint={err('scopes') ? undefined : 'Leave empty to use openid, profile, email.'}
        />
        <fieldset>
          <legend className="sr-only">Options</legend>
          {client && (
            <FormField id="oc-enabled" label="Enabled" type="checkbox" checked={form.enabled} onChange={e => set('enabled', (e.target as HTMLInputElement).checked)} wrapperClassName="!mb-3" />
          )}
          <FormField id="oc-firstParty" label="First Party" type="checkbox" checked={form.firstParty} onChange={e => set('firstParty', (e.target as HTMLInputElement).checked)} wrapperClassName="!mb-0" />
          <p className="ml-6 mb-3 text-xs text-gray-500 dark:text-gray-400">Skips the "allow access" screen. Only for your own trusted applications.</p>
          <FormField id="oc-crossTenant" label="Cross-Tenant" type="checkbox" checked={form.crossTenant} onChange={e => set('crossTenant', (e.target as HTMLInputElement).checked)} wrapperClassName="!mb-0" />
          <p className="ml-6 mb-2 text-xs text-gray-500 dark:text-gray-400">Lets users from other WorldPosta organisations sign in. Leave it off unless you need it.</p>
        </fieldset>
      </form>
    </Modal>
  );
};

export const SsoOAuthClientsPage: React.FC = () => {
  const clients = useMockStore(oauthClientsStore);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OAuthClient | null>(null);
  const [rotating, setRotating] = useState<OAuthClient | null>(null);
  const [deleting, setDeleting] = useState<OAuthClient | null>(null);
  const [secret, setSecret] = useState<{ title: string; fields: { label: string; value: string }[] } | null>(null);

  const visible = useMemo(() => {
    const sorted = [...clients].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const term = search.trim().toLowerCase();
    return term ? sorted.filter(c => c.name.toLowerCase().includes(term) || c.clientId.toLowerCase().includes(term)) : sorted;
  }, [clients, search]);

  const openForm = (client: OAuthClient | null) => {
    setEditing(client);
    setFormOpen(true);
  };

  const save = (f: FormState) => {
    const scopes = splitList(f.scopes);
    const values = {
      name: f.name.trim(),
      redirectUris: splitList(f.redirectUris),
      scopes: scopes.length ? scopes : [...SUPPORTED_SCOPES],
      firstParty: f.firstParty,
      crossTenant: f.crossTenant,
    };
    setFormOpen(false);
    if (editing) {
      oauthClientsStore.set(list => list.map(c => (c.id === editing.id ? { ...c, ...values, enabled: f.enabled } : c)));
      return;
    }
    const client: OAuthClient = { ...values, id: mockId('oc'), clientId: `${slugify(values.name)}-${mockSecret(4)}`, enabled: true, createdAt: new Date().toISOString() };
    oauthClientsStore.set(list => [client, ...list]);
    setSecret({
      title: `Client created: ${client.name}`,
      fields: [
        { label: 'Client ID', value: client.clientId },
        { label: 'Client Secret', value: mockSecret(32) },
      ],
    });
  };

  return (
    <Card>
      <SsoPageHeader
        title="OAuth Clients"
        description={'Let your own applications offer "Sign in with WorldPosta" using OpenID Connect.'}
        actions={
          <>
            <Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Create Client</Button>
            <RefreshButton />
          </>
        }
      />
      <div className="mb-5">
        <OAuthClientsGuide />
      </div>
      {clients.length > 0 && <SearchInput value={search} onChange={setSearch} placeholder="Search by name or client ID" label="Search OAuth clients" />}

      <div className={TABLE.wrap}>
        <table className={TABLE.table}>
          <thead className={TABLE.thead}>
            <tr>
              <th className={TABLE.th}>Name</th>
              <th className={TABLE.th}>Client ID</th>
              <th className={TABLE.th}>Enabled</th>
              <th className={TABLE.th}>First Party</th>
              <th className={TABLE.th}>Created</th>
              <th className={TABLE.thRight}>Actions</th>
            </tr>
          </thead>
          <tbody className={TABLE.tbody}>
            {visible.map(c => (
              <tr key={c.id}>
                <td className={TABLE.tdStrong}>
                  {c.name}
                  {c.crossTenant && <span className={`${badgeClass('amber')} ml-2`}>Cross-Tenant</span>}
                  <span className="block text-xs font-normal text-gray-500 dark:text-gray-400 mt-0.5 truncate max-w-[18rem]" title={c.redirectUris.join(', ')}>
                    {c.redirectUris[0]}
                    {c.redirectUris.length > 1 && ` +${c.redirectUris.length - 1} more`}
                  </span>
                </td>
                <td className={TABLE.td}><CopyValue value={c.clientId} label="Client ID" /></td>
                <td className={TABLE.td}><span className={badgeClass(c.enabled ? 'green' : 'gray')}>{c.enabled ? 'Enabled' : 'Disabled'}</span></td>
                <td className={TABLE.td}>{c.firstParty ? 'Yes' : 'No'}</td>
                <td className={`${TABLE.td} whitespace-nowrap`}>{formatDate(c.createdAt)}</td>
                <td className={TABLE.tdRight}>
                  <RowAction icon="fas fa-pencil-alt" label="Edit" onClick={() => openForm(c)} />
                  <RowAction icon="fas fa-rotate" label="Rotate secret" onClick={() => setRotating(c)} />
                  <RowAction
                    icon={c.enabled ? 'fas fa-toggle-on' : 'fas fa-toggle-off'}
                    label={c.enabled ? 'Disable' : 'Enable'}
                    onClick={() => oauthClientsStore.set(list => list.map(x => (x.id === c.id ? { ...x, enabled: !x.enabled } : x)))}
                  />
                  <RowAction icon="fas fa-trash-alt" label="Delete" danger onClick={() => setDeleting(c)} />
                </td>
              </tr>
            ))}
            {visible.length === 0 &&
              (clients.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  icon="fas fa-lock"
                  title="No OAuth clients"
                  text="Register an application to let users sign in with WorldPosta."
                  action={<Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Create Client</Button>}
                />
              ) : (
                <EmptyRow colSpan={6} icon="fas fa-search" title={`No clients match “${search}”`} action={<Button variant="ghost" onClick={() => setSearch('')}>Clear search</Button>} />
              ))}
          </tbody>
        </table>
      </div>

      <OAuthClientFormModal isOpen={formOpen} client={editing} onClose={() => setFormOpen(false)} onSave={save} />
      <OneTimeSecretModal
        isOpen={!!secret}
        title={secret?.title ?? ''}
        fields={secret?.fields ?? []}
        warning="Copy the client secret now. It is shown only once. If it is lost, rotate it."
        onClose={() => setSecret(null)}
      />
      <ConfirmDialog
        isOpen={!!rotating}
        title="Rotate client secret?"
        message={<>The current secret for <strong>{rotating?.name}</strong> stops working immediately. Update your application with the new secret right away.</>}
        confirmLabel="Rotate Secret"
        onClose={() => setRotating(null)}
        onConfirm={() => {
          const c = rotating;
          setRotating(null);
          if (c) setSecret({ title: `New secret for ${c.name}`, fields: [{ label: 'Client Secret', value: mockSecret(32) }] });
        }}
      />
      <ConfirmDialog
        isOpen={!!deleting}
        title="Delete OAuth client?"
        message={<>Users will no longer be able to sign in through <strong>{deleting?.name}</strong>. This cannot be undone.</>}
        confirmLabel="Delete"
        confirmText={deleting?.name}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) oauthClientsStore.set(list => list.filter(c => c.id !== deleting.id));
          setDeleting(null);
        }}
      />
    </Card>
  );
};
