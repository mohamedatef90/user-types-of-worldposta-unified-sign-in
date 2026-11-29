/**
 * Mock data and stores for the SSO admin section (UX prototype, no backend).
 * Shapes follow the WorldPosta identity admin API so the screens can be wired later.
 */
import { createMockStore } from './shared/store';

const BASE = 'https://adminserver.worldposta.com';

/* ------------------------------ Auth Sources ------------------------------ */

export type BindUsernameFormat = 'upn' | 'samaccountname' | 'dn';

export interface ConnectionTest {
  ok: boolean;
  at: string;
  error?: string;
}

export interface AuthSource {
  id: string;
  name: string;
  ldapUrl: string;
  baseDn: string;
  serviceDn: string;
  hasServicePassword: boolean;
  bindUsernameFormat: BindUsernameFormat;
  priority: number;
  enabled: boolean;
  skipTlsVerify: boolean;
  autoCreateUsers: boolean;
  createdAt: string;
  lastTest?: ConnectionTest;
}

export const BIND_FORMAT_OPTIONS: { value: BindUsernameFormat; label: string; hint: string }[] = [
  { value: 'upn', label: 'UPN (user@yourcompany.com)', hint: 'Users sign in with an email equal to their AD userPrincipalName. Most common.' },
  { value: 'samaccountname', label: 'sAMAccountName', hint: 'The part before @ is their Windows logon name.' },
  { value: 'dn', label: 'DN (non-AD LDAP)', hint: 'For non-AD LDAP servers: uid=<email>,<Base DN>.' },
];

export const authSourcesStore = createMockStore<AuthSource[]>([
  {
    id: 'as-1',
    name: 'Head Office AD',
    ldapUrl: 'ldaps://dc01.example.com:636',
    baseDn: 'DC=example,DC=com',
    serviceDn: 'svc-worldposta@example.com',
    hasServicePassword: true,
    bindUsernameFormat: 'upn',
    priority: 10,
    enabled: true,
    skipTlsVerify: false,
    autoCreateUsers: true,
    createdAt: '2026-09-14T09:20:00Z',
    lastTest: { ok: true, at: '2026-11-27T08:02:00Z' },
  },
  {
    id: 'as-2',
    name: 'Branch LDAP (staging)',
    ldapUrl: 'ldaps://ldap.branch.example.com:636',
    baseDn: 'OU=Staff,DC=branch,DC=example,DC=com',
    serviceDn: 'CN=svc-worldposta,OU=Service Accounts,DC=branch,DC=example,DC=com',
    hasServicePassword: true,
    bindUsernameFormat: 'dn',
    priority: 20,
    enabled: false,
    skipTlsVerify: true,
    autoCreateUsers: false,
    createdAt: '2026-10-02T13:45:00Z',
  },
]);

/* ---------------------------------- SCIM ---------------------------------- */

export interface ScimToken {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt?: string;
}

export const SCIM_BASE_URL = `${BASE}/scim/v2`;

export const scimTokensStore = createMockStore<ScimToken[]>([
  { id: 'st-1', name: 'Okta production', createdAt: '2026-09-02T09:00:00Z', lastUsedAt: '2026-11-29T06:45:00Z' },
  { id: 'st-2', name: 'Entra ID pilot', createdAt: '2026-11-20T11:10:00Z' },
]);

export type ProvisionedAppType = 'scim' | 'google';
export type PushScope = 'all' | 'selected';
export type RemovalAction = 'deactivate' | 'delete';
export type ConnectionState = 'untested' | 'connected' | 'failed';

export interface ProvisionedApp {
  id: string;
  type: ProvisionedAppType;
  name: string;
  scimUrl: string;
  serviceAccountEmail: string;
  hasCredential: boolean;
  pushScope: PushScope;
  selectedUserIds: string[];
  onRemove: RemovalAction;
  enabled: boolean;
  connection: ConnectionState;
  lastCheckAt?: string;
  lastError?: string;
  createdAt: string;
}

export const APP_TYPE_OPTIONS: { value: ProvisionedAppType; label: string }[] = [
  { value: 'scim', label: 'SCIM app (Vultr, Datadog, GitLab…)' },
  { value: 'google', label: 'Google (Cloud Identity / Workspace)' },
];

export const PUSH_SCOPE_OPTIONS: { value: PushScope; label: string }[] = [
  { value: 'all', label: 'All users of the company' },
  { value: 'selected', label: 'Only users I select' },
];

export const removalOptions = (type: ProvisionedAppType): { value: RemovalAction; label: string }[] =>
  type === 'google'
    ? [
        { value: 'deactivate', label: 'Suspend in Google (recommended)' },
        { value: 'delete', label: 'Delete in Google' },
      ]
    : [
        { value: 'deactivate', label: 'Deactivate in the app (recommended)' },
        { value: 'delete', label: 'Delete in the app' },
      ];

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
}

export const DIRECTORY_USERS: DirectoryUser[] = [
  { id: 'u-1', name: 'Sara Hassan', email: 'sara.hassan@example.com' },
  { id: 'u-2', name: 'Omar Khaled', email: 'omar.khaled@example.com' },
  { id: 'u-3', name: 'Mona Adel', email: 'mona.adel@example.com' },
  { id: 'u-4', name: 'Youssef Nabil', email: 'youssef.nabil@example.com' },
  { id: 'u-5', name: 'Laila Farouk', email: 'laila.farouk@example.com' },
  { id: 'u-6', name: 'Karim Mostafa', email: 'karim.mostafa@example.com' },
  { id: 'u-7', name: 'Nour El-Din Samir', email: 'nour.samir@example.com' },
  { id: 'u-8', name: 'Hana Ibrahim', email: 'hana.ibrahim@example.com' },
];

export const provisionedAppsStore = createMockStore<ProvisionedApp[]>([
  {
    id: 'pa-1',
    type: 'scim',
    name: 'Datadog',
    scimUrl: 'https://app.datadoghq.com/api/scim/v2',
    serviceAccountEmail: '',
    hasCredential: true,
    pushScope: 'all',
    selectedUserIds: [],
    onRemove: 'deactivate',
    enabled: true,
    connection: 'connected',
    lastCheckAt: '2026-11-29T06:30:00Z',
    createdAt: '2026-10-05T10:00:00Z',
  },
  {
    id: 'pa-2',
    type: 'google',
    name: 'Google',
    scimUrl: '',
    serviceAccountEmail: 'worldposta-provisioning@example-project.iam.gserviceaccount.com',
    hasCredential: true,
    pushScope: 'selected',
    selectedUserIds: ['u-1', 'u-2', 'u-3'],
    onRemove: 'deactivate',
    enabled: false,
    connection: 'untested',
    createdAt: '2026-11-25T13:40:00Z',
  },
]);

/** Parses a Google service account JSON key. Returns the e-mail or an error. */
export function parseGoogleKey(json: string): { email?: string; error?: string } {
  try {
    const key = JSON.parse(json);
    if (key?.type !== 'service_account') return { error: 'This is not a service account key ("type" must be "service_account").' };
    if (!key.client_email || !key.private_key) return { error: 'The key is missing client_email or private_key.' };
    return { email: String(key.client_email) };
  } catch {
    return { error: 'Paste the whole JSON key file, from { to }.' };
  }
}

export const WORLDPOSTA_SAML = {
  entityId: `${BASE}/saml`,
  ssoUrl: `${BASE}/saml/sso`,
  signOutUrl: BASE,
};

/* ------------------------------ OAuth Clients ----------------------------- */

export interface OAuthClient {
  id: string;
  name: string;
  clientId: string;
  redirectUris: string[];
  scopes: string[];
  enabled: boolean;
  firstParty: boolean;
  crossTenant: boolean;
  createdAt: string;
}

export const SUPPORTED_SCOPES = ['openid', 'profile', 'email'];

export const OIDC_ENDPOINTS: { label: string; value: string; note?: string }[] = [
  { label: 'Issuer', value: BASE, note: 'Most libraries need only this (or the discovery URL) plus your client ID and secret.' },
  { label: 'Discovery URL', value: `${BASE}/.well-known/openid-configuration` },
  { label: 'Authorization endpoint', value: `${BASE}/oauth/authorize` },
  { label: 'Token endpoint', value: `${BASE}/oauth/token` },
  { label: 'UserInfo endpoint', value: `${BASE}/api/v1/userinfo` },
  { label: 'JWKS (signing keys)', value: `${BASE}/.well-known/jwks.json` },
  { label: 'Token revocation', value: `${BASE}/api/v1/auth/revoke` },
];

export const oauthClientsStore = createMockStore<OAuthClient[]>([
  {
    id: 'oc-1',
    name: 'HR Portal',
    clientId: 'hr-portal-3f9a1c2e',
    redirectUris: ['https://hr.example.com/auth/callback'],
    scopes: ['openid', 'profile', 'email'],
    enabled: true,
    firstParty: true,
    crossTenant: false,
    createdAt: '2026-08-21T10:15:00Z',
  },
  {
    id: 'oc-2',
    name: 'Partner Dashboard',
    clientId: 'partner-dashboard-b71d04aa',
    redirectUris: ['https://partners.example.com/oidc/callback', 'http://localhost:3000/callback'],
    scopes: ['openid', 'email'],
    enabled: false,
    firstParty: false,
    crossTenant: true,
    createdAt: '2026-10-11T08:00:00Z',
  },
]);

/* -------------------------- SAML Service Providers ------------------------ */

export interface SamlServiceProvider {
  id: string;
  name: string;
  entityId: string;
  acsUrl: string;
  audienceUri: string;
  nameIdFormat: string;
  spCertificate: string;
  enabled: boolean;
  createdAt: string;
}

/** Empty value means the server default (emailAddress). */
export const NAME_ID_FORMATS: { value: string; label: string }[] = [
  { value: '', label: 'Default (email address)' },
  { value: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress', label: 'Email address' },
  { value: 'urn:oasis:names:tc:SAML:2.0:nameid-format:persistent', label: 'Persistent' },
  { value: 'urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified', label: 'Unspecified' },
];

export const SAML_IDP_DETAILS: { label: string; value: string; note?: string }[] = [
  { label: 'Metadata URL', value: `${BASE}/saml/metadata`, note: 'Most applications can import everything from this address.' },
  { label: 'Entity ID / Issuer', value: `${BASE}/saml` },
  { label: 'Single Sign-On URL', value: `${BASE}/saml/sso`, note: 'HTTP-Redirect and HTTP-POST bindings.' },
];

export const samlSpsStore = createMockStore<SamlServiceProvider[]>([
  {
    id: 'sp-1',
    name: 'Salesforce',
    entityId: 'https://example.my.salesforce.com',
    acsUrl: 'https://example.my.salesforce.com?so=00D000000000001',
    audienceUri: '',
    nameIdFormat: '',
    spCertificate: '',
    enabled: true,
    createdAt: '2026-07-30T12:00:00Z',
  },
  {
    id: 'sp-2',
    name: 'Zendesk',
    entityId: 'https://example.zendesk.com',
    acsUrl: 'https://example.zendesk.com/access/saml',
    audienceUri: '',
    nameIdFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
    spCertificate: '',
    enabled: false,
    createdAt: '2026-10-19T15:30:00Z',
  },
]);

/* ------------------------------- Legal Holds ------------------------------ */

export type LegalHoldStatus = 'active' | 'released';
export type LegalHoldFilter = LegalHoldStatus | 'all';

export interface LegalHold {
  id: string;
  scope: 'tenant';
  reason: string;
  reference: string;
  placedAt: string;
  placedBy: string;
  status: LegalHoldStatus;
  releasedAt?: string;
  releasedBy?: string;
}

export const LEGAL_HOLD_SCOPES = [{ value: 'tenant' as const, label: 'All Data (entire tenant)' }];

export const LEGAL_HOLD_FILTERS: { value: LegalHoldFilter; label: string }[] = [
  { value: 'active', label: 'Active Holds' },
  { value: 'released', label: 'Released Holds' },
  { value: 'all', label: 'All Holds' },
];

export const legalHoldsStore = createMockStore<LegalHold[]>([
  {
    id: 'lh-1',
    scope: 'tenant',
    reason: 'Preserve all records for the vendor contract dispute.',
    reference: 'CASE-2026-014',
    placedAt: '2026-11-03T10:30:00Z',
    placedBy: 'Admin',
    status: 'active',
  },
  {
    id: 'lh-2',
    scope: 'tenant',
    reason: 'Internal audit for fiscal year 2025.',
    reference: '',
    placedAt: '2026-05-12T08:00:00Z',
    placedBy: 'Admin',
    status: 'released',
    releasedAt: '2026-08-01T14:20:00Z',
    releasedBy: 'Admin',
  },
]);
