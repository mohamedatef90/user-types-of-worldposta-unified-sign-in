import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, FormField, Modal } from '@/components/ui';
import { SamlGuide } from './guides';
import { NAME_ID_FORMATS, SamlServiceProvider, samlSpsStore } from './data';
import { useMockStore } from './shared/store';
import { TABLE, badgeClass, focusFirstError, formatDate, mockId, parseUrl } from './shared/ui';
import { ConfirmDialog, EmptyRow, ModalFooter, RefreshButton, RowAction, SearchInput, SsoPageHeader } from './shared/components';

interface FormState {
  name: string;
  entityId: string;
  acsUrl: string;
  audienceUri: string;
  nameIdFormat: string;
  spCertificate: string;
  enabled: boolean;
}

const EMPTY: FormState = { name: '', entityId: '', acsUrl: '', audienceUri: '', nameIdFormat: '', spCertificate: '', enabled: true };
const FIELD_ORDER = ['name', 'entityId', 'acsUrl', 'spCertificate'];

function validate(f: FormState, list: SamlServiceProvider[], editingId?: string): Record<string, string | undefined> {
  const acs = parseUrl(f.acsUrl);
  const cert = f.spCertificate.trim();
  const taken = list.some(sp => sp.entityId === f.entityId.trim() && sp.id !== editingId);
  return {
    name: !f.name.trim() ? 'Enter a name.' : undefined,
    entityId: !f.entityId.trim()
      ? 'Enter the Entity ID from your application.'
      : taken
        ? 'This Entity ID is already registered. Each Entity ID can be registered once.'
        : undefined,
    acsUrl: !f.acsUrl.trim()
      ? 'Enter the ACS URL from your application.'
      : !acs || !['https:', 'http:'].includes(acs.protocol)
        ? 'Enter a full URL, e.g. https://app.example.com/saml/acs'
        : undefined,
    spCertificate:
      cert && !/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(cert)
        ? 'Paste the whole certificate, from -----BEGIN CERTIFICATE----- to -----END CERTIFICATE-----.'
        : undefined,
  };
}

const SamlSpFormModal: React.FC<{
  isOpen: boolean;
  sp: SamlServiceProvider | null;
  all: SamlServiceProvider[];
  onClose: () => void;
  onSave: (f: FormState) => void;
}> = ({ isOpen, sp, all, onClose, onSave }) => {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setForm(sp ? { ...sp } : EMPTY);
  }, [isOpen, sp]);

  const errors = validate(form, all, sp?.id);
  const err = (k: string) => (submitted ? errors[k] : undefined);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(prev => ({ ...prev, [key]: value }));

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) {
      focusFirstError(FIELD_ORDER, errors, 'sp-');
      return;
    }
    onSave(form);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={sp ? 'Edit SAML Service Provider' : 'Add SAML Service Provider'}
      size="lg"
      footer={
        <ModalFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="saml-sp-form">{sp ? 'Save' : 'Create'}</Button>
        </ModalFooter>
      }
    >
      <form id="saml-sp-form" onSubmit={submit} noValidate className="pt-3">
        <FormField id="sp-name" label="Name" required placeholder="e.g. My SP" maxLength={100} value={form.name} onChange={e => set('name', e.target.value)} error={err('name')} />
        <FormField
          id="sp-entityId"
          label="Entity ID"
          required
          placeholder="e.g. https://my-app.example.com/saml"
          value={form.entityId}
          onChange={e => set('entityId', e.target.value)}
          error={err('entityId')}
          hint={err('entityId') ? undefined : 'Also called SP Entity ID or Audience in your application.'}
        />
        <FormField
          id="sp-acsUrl"
          label="ACS URL"
          type="url"
          required
          placeholder="https://..."
          value={form.acsUrl}
          onChange={e => set('acsUrl', e.target.value)}
          error={err('acsUrl')}
          hint={err('acsUrl') ? undefined : 'Also called Reply URL or Assertion Consumer Service URL.'}
        />
        <FormField
          id="sp-audienceUri"
          label="Audience URI (optional, defaults to the Entity ID)"
          placeholder="Leave empty to use the Entity ID"
          value={form.audienceUri}
          onChange={e => set('audienceUri', e.target.value)}
        />
        <FormField id="sp-nameIdFormat" label="Name ID Format (optional, defaults to email)" as="select" value={form.nameIdFormat} onChange={e => set('nameIdFormat', e.target.value)}>
          {NAME_ID_FORMATS.map(f => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </FormField>
        <FormField
          id="sp-spCertificate"
          label="SP Certificate (PEM) (optional)"
          as="textarea"
          rows={4}
          placeholder="-----BEGIN CERTIFICATE-----"
          inputClassName="font-mono text-xs"
          value={form.spCertificate}
          onChange={e => set('spCertificate', e.target.value)}
          error={err('spCertificate')}
        />
        {sp && <FormField id="sp-enabled" label="Enabled" type="checkbox" checked={form.enabled} onChange={e => set('enabled', (e.target as HTMLInputElement).checked)} />}
      </form>
    </Modal>
  );
};

export const SsoSamlServiceProvidersPage: React.FC = () => {
  const sps = useMockStore(samlSpsStore);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SamlServiceProvider | null>(null);
  const [deleting, setDeleting] = useState<SamlServiceProvider | null>(null);

  const visible = useMemo(() => {
    const sorted = [...sps].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const term = search.trim().toLowerCase();
    return term ? sorted.filter(sp => sp.name.toLowerCase().includes(term) || sp.entityId.toLowerCase().includes(term)) : sorted;
  }, [sps, search]);

  const openForm = (sp: SamlServiceProvider | null) => {
    setEditing(sp);
    setFormOpen(true);
  };

  const save = (f: FormState) => {
    const values = {
      name: f.name.trim(),
      entityId: f.entityId.trim(),
      acsUrl: f.acsUrl.trim(),
      audienceUri: f.audienceUri.trim(),
      nameIdFormat: f.nameIdFormat,
      spCertificate: f.spCertificate.trim(),
    };
    if (editing) samlSpsStore.set(list => list.map(sp => (sp.id === editing.id ? { ...sp, ...values, enabled: f.enabled } : sp)));
    else samlSpsStore.set(list => [{ ...values, id: mockId('sp'), enabled: true, createdAt: new Date().toISOString() }, ...list]);
    setFormOpen(false);
  };

  return (
    <Card>
      <SsoPageHeader
        title="SAML Service Providers"
        description="Let SAML applications such as Salesforce or Zendesk use WorldPosta sign-in."
        actions={
          <>
            <Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Add SP</Button>
            <RefreshButton />
          </>
        }
      />
      <div className="mb-5">
        <SamlGuide />
      </div>
      {sps.length > 0 && <SearchInput value={search} onChange={setSearch} placeholder="Search by name or Entity ID" label="Search service providers" />}

      <div className={TABLE.wrap}>
        <table className={TABLE.table}>
          <thead className={TABLE.thead}>
            <tr>
              <th className={TABLE.th}>Name</th>
              <th className={TABLE.th}>Entity ID</th>
              <th className={TABLE.th}>ACS URL</th>
              <th className={TABLE.th}>Enabled</th>
              <th className={TABLE.th}>Created</th>
              <th className={TABLE.thRight}>Actions</th>
            </tr>
          </thead>
          <tbody className={TABLE.tbody}>
            {visible.map(sp => (
              <tr key={sp.id}>
                <td className={TABLE.tdStrong}>{sp.name}</td>
                <td className={TABLE.td}><code className="block max-w-[15rem] truncate font-mono text-xs" title={sp.entityId}>{sp.entityId}</code></td>
                <td className={TABLE.td}><code className="block max-w-[15rem] truncate font-mono text-xs" title={sp.acsUrl}>{sp.acsUrl}</code></td>
                <td className={TABLE.td}><span className={badgeClass(sp.enabled ? 'green' : 'gray')}>{sp.enabled ? 'Enabled' : 'Disabled'}</span></td>
                <td className={`${TABLE.td} whitespace-nowrap`}>{formatDate(sp.createdAt)}</td>
                <td className={TABLE.tdRight}>
                  <RowAction icon="fas fa-pencil-alt" label="Edit" onClick={() => openForm(sp)} />
                  <RowAction
                    icon={sp.enabled ? 'fas fa-toggle-on' : 'fas fa-toggle-off'}
                    label={sp.enabled ? 'Disable' : 'Enable'}
                    onClick={() => samlSpsStore.set(list => list.map(x => (x.id === sp.id ? { ...x, enabled: !x.enabled } : x)))}
                  />
                  <RowAction icon="fas fa-trash-alt" label="Delete" danger onClick={() => setDeleting(sp)} />
                </td>
              </tr>
            ))}
            {visible.length === 0 &&
              (sps.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  icon="fas fa-id-card"
                  title="No SAML service providers"
                  text="Add an application that signs users in with SAML."
                  action={<Button leftIconName="fas fa-plus" onClick={() => openForm(null)}>Add SP</Button>}
                />
              ) : (
                <EmptyRow colSpan={6} icon="fas fa-search" title={`No service providers match “${search}”`} action={<Button variant="ghost" onClick={() => setSearch('')}>Clear search</Button>} />
              ))}
          </tbody>
        </table>
      </div>

      <SamlSpFormModal isOpen={formOpen} sp={editing} all={sps} onClose={() => setFormOpen(false)} onSave={save} />
      <ConfirmDialog
        isOpen={!!deleting}
        title="Delete service provider?"
        message={<>Users won't be able to sign in to <strong>{deleting?.name}</strong> through WorldPosta anymore. This cannot be undone.</>}
        confirmLabel="Delete"
        confirmText={deleting?.name}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) samlSpsStore.set(list => list.filter(sp => sp.id !== deleting.id));
          setDeleting(null);
        }}
      />
    </Card>
  );
};
