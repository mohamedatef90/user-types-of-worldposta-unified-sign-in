import React from 'react';
import { CopyValue, GuideNote, GuideTable, SetupGuide } from './shared/components';
import { OIDC_ENDPOINTS, SAML_IDP_DETAILS, SCIM_BASE_URL, WORLDPOSTA_SAML } from './data';

/* Guide copy mirrors the production WorldPosta admin help panels. */

export const AuthSourcesGuide: React.FC = () => (
  <SetupGuide title="Active Directory / LDAP setup guide">
    <h3>What an Auth Source does</h3>
    <p>
      Connects your company's Active Directory (or LDAP directory) so your users sign in to WorldPosta with their{' '}
      <strong>normal company password</strong>. At every sign-in WorldPosta checks the password directly against your directory. It
      doesn't keep a separate password for these users.
    </p>
    <h3>Before you start</h3>
    <ul>
      <li><strong>Network access:</strong> WorldPosta's servers must be able to reach your domain controller on port <strong>636 (LDAPS)</strong>. This usually means a firewall rule that allows WorldPosta's addresses, or a site-to-site VPN. Contact WorldPosta support for the addresses to allow.</li>
      <li><strong>Use LDAPS</strong> (<code>ldaps://…:636</code>). Plain LDAP on port 389 sends passwords unencrypted, and password changes only work over LDAPS.</li>
      <li><strong>A trusted certificate</strong> on the domain controller. Skip TLS Verify is for testing only, because it turns off protection against an impostor server.</li>
      <li><strong>A service account</strong> in your directory that WorldPosta uses to look users up. It only needs to read users. If users should be able to change their password from WorldPosta, it also needs the <strong>Reset password</strong> permission on those users.</li>
    </ul>
    <h3>Fields</h3>
    <GuideTable
      rows={[
        { label: 'LDAP URL', value: <><code>ldaps://dc01.yourcompany.com:636</code>. Use the address of a domain controller, not of a mail or file server.</> },
        { label: 'Base DN', value: <>Where your users live; everything below it is searched. Usually your domain root, for example <code>DC=yourcompany,DC=com</code>. It must be in <code>DC=…</code> form, not an e-mail domain.</> },
        { label: 'Service DN / Password', value: <>The service account, for example <code>svc-worldposta@yourcompany.com</code> or <code>CN=svc-worldposta,OU=Service Accounts,DC=yourcompany,DC=com</code>.</> },
        {
          label: 'Bind Username Format',
          value: (
            <>
              <strong>UPN</strong>: users sign in with an email that equals their AD userPrincipalName (most common).<br />
              <strong>sAMAccountName</strong>: the part before @ is their Windows logon name.<br />
              <strong>DN</strong>: for non-AD LDAP servers (<code>{'uid=<email>,<Base DN>'}</code>).
            </>
          ),
        },
        { label: 'Priority', value: 'With several sources, lower numbers are tried first.' },
        { label: 'Enabled', value: 'Turn a source off without deleting it.' },
      ]}
    />
    <h3>Steps</h3>
    <ol>
      <li>Click <strong>Add Source</strong>, fill in the fields and save.</li>
      <li>Click <strong>Test Connection</strong> on the new source. It checks the network path and the service account.</li>
      <li>In <strong>User Management</strong>, open each user and set <strong>Authentication</strong> to <strong>External (Customer AD/LDAP)</strong>, then choose this source.</li>
      <li>The user signs in with their company email and company password.</li>
    </ol>
    <h3>Limitations</h3>
    <ul>
      <li>Users must already exist in WorldPosta (add them in User Management, or automatically with SCIM). Auto Create Users is not active yet.</li>
      <li>If your domain controller can't be reached, directory users can't sign in until it's back.</li>
      <li>Wrong passwords count toward your directory's own account-lockout policy.</li>
      <li>Active Directory and standard LDAP only.</li>
    </ul>
  </SetupGuide>
);

export const ScimReceiveGuide: React.FC = () => (
  <SetupGuide title="SCIM setup guide">
    <h3>What SCIM does</h3>
    <p>
      SCIM lets your identity provider (Microsoft Entra ID / Azure AD, Okta, …) <strong>automatically create, update and disable your users</strong>{' '}
      in WorldPosta, so you never add or remove them by hand. SCIM only keeps the user list in sync. It does not sign anyone in.
    </p>
    <h3>Connection details</h3>
    <GuideTable
      rows={[
        { label: 'SCIM base URL (Tenant URL)', value: <CopyValue value={SCIM_BASE_URL} label="SCIM base URL" /> },
        { label: 'Authentication', value: <>Bearer token: click <strong>Create Token</strong> above. The token is shown <strong>once</strong>.</> },
        { label: 'Unique user identifier', value: <><code>userName</code>, which must be the user's <strong>email address</strong></> },
      ]}
    />
    <h3>Set up in Microsoft Entra ID (Azure AD)</h3>
    <ol>
      <li>Entra admin center → <strong>Enterprise applications</strong> → <strong>New application</strong> → <strong>Create your own application</strong> → "Integrate any other application you don't find in the gallery".</li>
      <li>Open the app → <strong>Provisioning</strong> → <strong>Get started</strong> → Provisioning Mode: <strong>Automatic</strong>.</li>
      <li>Tenant URL: the SCIM base URL above. Secret Token: your SCIM token. Click <strong>Test Connection</strong>, then <strong>Save</strong>.</li>
      <li>Under <strong>Mappings</strong>: keep <em>Provision Microsoft Entra ID Users</em> and <strong>disable <em>Provision Microsoft Entra ID Groups</em></strong> (groups are not supported). Make sure <code>userName</code> is mapped to the user's email (usually <code>userPrincipalName</code> or <code>mail</code>).</li>
      <li><strong>Users and groups</strong>: assign the people who should get WorldPosta, then <strong>Start provisioning</strong>.</li>
    </ol>
    <h3>Set up in Okta</h3>
    <ol>
      <li>Create (or open) an app integration and enable <strong>SCIM provisioning</strong> on its General tab.</li>
      <li><strong>Provisioning → Integration</strong>: SCIM connector base URL = the SCIM base URL above. Unique identifier field for users = <code>userName</code>. Supported actions: <strong>Push New Users</strong> and <strong>Push Profile Updates</strong> (not Push Groups). Authentication Mode: <strong>HTTP Header</strong> with your SCIM token. Test, then Save.</li>
      <li><strong>Provisioning → To App</strong>: enable <strong>Create Users</strong>, <strong>Update User Attributes</strong>, <strong>Deactivate Users</strong> and <strong>Sync Password</strong> (so users sign in to WorldPosta with the same password).</li>
      <li><strong>Assignments</strong>: assign the people who should get WorldPosta.</li>
    </ol>
    <h3>Passwords (important)</h3>
    <ul>
      <li>A SCIM user's password is owned by your directory. It <strong>cannot be changed or reset inside WorldPosta</strong> (no "Forgot password", no profile change, no admin reset). Users change it in your directory, and the new one is sent to WorldPosta automatically.</li>
      <li><strong>Okta with Sync Password</strong>: users sign in with their Okta password, and changes are sent to WorldPosta automatically.</li>
      <li><strong>Microsoft Entra ID never sends passwords</strong> (Microsoft's design). Entra users can sign in to WorldPosta only if your company's Active Directory is connected under <strong>Auth Sources</strong>, using their normal company password. Without that, they cannot sign in yet.</li>
      <li>Passwords sent by your directory must meet the WorldPosta password policy: at least 8 characters, with an upper-case letter, a lower-case letter, a digit and a symbol.</li>
    </ul>
    <h3>What gets synced</h3>
    <ul>
      <li>Email (<code>userName</code>), display name, active / inactive, and the password (Okta only).</li>
      <li>New users are added to your organisation with the <strong>Default User</strong> permission group. Change their permissions in User Management.</li>
      <li>Deactivated or removed in your directory → the WorldPosta account is <strong>disabled</strong> (not deleted) and signed out immediately. Reactivating it restores access.</li>
    </ul>
    <h3>Limitations</h3>
    <ul>
      <li>Users only. Groups are not supported.</li>
      <li>An email that already belongs to another organisation in WorldPosta is rejected and never taken over.</li>
      <li>Your organisation's owner/admin account is never deactivated or removed by SCIM.</li>
      <li>If someone gets your token, they can manage your users. Store it securely, and revoke it here immediately if it leaks.</li>
    </ul>
  </SetupGuide>
);

/** UX prototype: downloads a placeholder. In production the real public certificate comes from the server. */
function downloadCertificatePlaceholder() {
  const url = URL.createObjectURL(
    new Blob(['# Placeholder for the WorldPosta IdP signing certificate (UX prototype).\n'], { type: 'application/x-pem-file' })
  );
  const link = Object.assign(document.createElement('a'), { href: url, download: 'worldposta-idp-certificate.pem' });
  link.click();
  URL.revokeObjectURL(url);
}

export const AppProvisioningGuides: React.FC = () => (
  <div className="space-y-3">
    <SetupGuide title="How App Provisioning works" icon="fas fa-circle-info">
      <p className="mt-3">
        WorldPosta <strong>creates your users' accounts in other apps</strong> (for example Datadog, GitLab or Vultr), keeps their name and email
        up to date, and deactivates the account when a user is disabled or removed here. It uses the SCIM 2.0 standard, the same one Okta,
        Microsoft Entra and Google use.
      </p>
      <ol>
        <li>In the other app's admin settings, turn on SCIM provisioning and copy its <strong>SCIM URL</strong> and <strong>token</strong>.</li>
        <li>Click <strong>Add App</strong>, paste them, choose who should be pushed, and save.</li>
        <li>Click <strong>Test</strong>. When it says <strong>Connected</strong>, turn the connection <strong>On</strong>.</li>
        <li>Open <strong>Users</strong> to see each user's status. Changes reach the app within seconds.</li>
      </ol>
      <ul>
        <li>Users sign in to the app with WorldPosta SSO (set it up under <strong>SAML Service Providers</strong> or <strong>OAuth Clients</strong>). Passwords are never sent to the app.</li>
        <li>The app must support SCIM 2.0. Many apps only allow it on paid plans.</li>
        <li>If an account with the same email already exists in the app, it is linked, not duplicated.</li>
        <li>Groups and teams are not pushed.</li>
        <li>Deleting a connection stops the syncing; accounts already in the app stay as they are.</li>
      </ul>
      <p><strong>Apps with "Sign in with Google"</strong>: choose <strong>Google</strong> as the type of app. The Google setup guide below walks you through every step.</p>
    </SetupGuide>

    <SetupGuide title='Google setup guide (for apps with "Sign in with Google")'>
      <h3>What this does</h3>
      <p>
        For apps that offer "Sign in with Google" (for example Slack, Zoom, Notion or Canva). WorldPosta <strong>creates a Google account for each of
        your users</strong> and keeps it in sync. When a user clicks "Sign in with Google" and types their email, Google sends them{' '}
        <strong>to WorldPosta to sign in</strong> (password, MFA, passkey) and then back to the app. Your users never get or need a Google password,
        and you manage everyone from WorldPosta.
      </p>
      <h3>What you need</h3>
      <ul>
        <li>A <strong>Google account for your company</strong>: Google Cloud Identity Free (no cost, no Gmail or Drive), or Google Workspace if you already have it.</li>
        <li><strong>Your email domain</strong> (the one your WorldPosta users have) verified in that Google account. This needs access to your domain's DNS.</li>
        <li>Super admin access to the Google Admin console (admin.google.com). About 30 minutes.</li>
      </ul>
      <h3>Step 1: Create the Google account (skip if you already have Cloud Identity or Workspace)</h3>
      <ol>
        <li>Sign up for <strong>Google Cloud Identity Free</strong> with your company domain and create your first admin, for example <code>admin@yourcompany.com</code>.</li>
        <li>Verify your domain: Google gives you a <strong>TXT record</strong> to add at your DNS provider. Wait until <strong>Account → Domains</strong> in the Admin console shows it as Verified.</li>
        <li><strong>Do not change your domain's MX records</strong>, even if Google suggests "activate Gmail". That would move your company's email to Google. Only the TXT record is needed.</li>
        <li>The free edition starts with room for 50 users. If you have more, request a higher limit in the Admin console (free, decided by Google).</li>
      </ol>
      <h3>Step 2: Create a service account key (console.cloud.google.com)</h3>
      <p>WorldPosta uses a Google service account to create and update your users. Sign in as your Google admin.</p>
      <ol>
        <li>Create a project (for example <code>worldposta-provisioning</code>) and make sure it is selected at the top.</li>
        <li><strong>APIs &amp; Services → Library</strong> → search <strong>Admin SDK API</strong> → <strong>Enable</strong>.</li>
        <li><strong>IAM &amp; Admin → Service Accounts → Create service account</strong>. Name it <code>worldposta-provisioning</code>, skip the optional permission steps, click Done, and copy its email (<code>…@….iam.gserviceaccount.com</code>).</li>
        <li>Open the service account → <strong>Keys → Add key → Create new key → JSON</strong>. A file downloads. Keep it safe: anyone with this file can manage your Google users.</li>
      </ol>
      <p>If Google says <strong>"Service account key creation is disabled"</strong> (the default on new Google accounts):</p>
      <ul>
        <li>Switch the picker at the top to your <strong>organisation</strong> → <strong>IAM &amp; Admin → IAM → Grant access</strong> → your admin email → role <strong>Organization Policy Administrator</strong> → Save.</li>
        <li>Switch back to your project → <strong>IAM &amp; Admin → Organization Policies</strong> → search <code>disableServiceAccountKeyCreation</code> → open <code>iam.managed.disableServiceAccountKeyCreation</code> → <strong>Manage policy → Override parent's policy, Enforcement Off → Set policy</strong>. Do the same for <code>iam.disableServiceAccountKeyCreation</code> if it is listed as enforced. This only affects this project.</li>
        <li>Wait a few minutes (up to about 15), then create the key again.</li>
      </ul>
      <h3>Step 3: Allow the service account to manage users (admin.google.com)</h3>
      <ol>
        <li><strong>Account → Admin roles → User Management Admin → Admins → Assign service accounts</strong>.</li>
        <li>Paste the service account's email → <strong>Add → Assign role</strong>.</li>
      </ol>
      <h3>Step 4: Connect Google here</h3>
      <ol>
        <li>Click <strong>Add App</strong> above. Type of app: <strong>Google</strong>, Name: <strong>Google</strong>.</li>
        <li>Open the JSON key file in a text editor, copy all of it and paste it into <strong>Google service account key</strong>.</li>
        <li>Who is pushed: start with <strong>Only users I select</strong> and a few users, then switch to All users when you're happy. When a user is removed: <strong>Suspend</strong> (recommended).</li>
        <li><strong>Test connection</strong> → it should say Connected. <strong>Save</strong>, then <strong>Select users</strong> (if you chose that) and <strong>Turn on</strong>.</li>
        <li>Within seconds the users appear in admin.google.com → <strong>Directory → Users</strong> (reload the page). Then delete the key file from your computer: WorldPosta keeps it encrypted.</li>
      </ol>
      <h3>Step 5: Send Google sign-in to WorldPosta (admin.google.com)</h3>
      <GuideTable
        rows={[
          { label: 'IdP entity ID', value: <CopyValue value={WORLDPOSTA_SAML.entityId} label="IdP entity ID" /> },
          { label: 'Sign-in page URL', value: <CopyValue value={WORLDPOSTA_SAML.ssoUrl} label="Sign-in page URL" /> },
          { label: 'Sign-out page URL', value: <CopyValue value={WORLDPOSTA_SAML.signOutUrl} label="Sign-out page URL" /> },
          {
            label: 'Verification certificate',
            value: (
              <>
                <button
                  type="button"
                  onClick={downloadCertificatePlaceholder}
                  className="inline-flex items-center gap-2 rounded-md border border-[#679a41] px-3 py-1.5 text-sm font-medium text-[#679a41] dark:border-emerald-400 dark:text-emerald-400 hover:bg-[#679a41]/10 transition-colors"
                >
                  <i className="fas fa-download" aria-hidden="true"></i> Download certificate (.pem)
                </button>
                <GuideNote>Upload this file in Google. It is WorldPosta's public certificate, safe to share.</GuideNote>
              </>
            ),
          },
          { label: 'Login hints', value: "Don't use login hints" },
        ]}
      />
      <ol>
        <li><strong>Security → Authentication → SSO with third-party IdP → Add SAML profile</strong>. Name: <code>WorldPosta</code>. Enter the values above, upload the certificate, and Save.</li>
        <li>Google now shows <strong>SP details</strong>: an Entity ID and an ACS URL. Copy both.</li>
        <li>In WorldPosta, open <strong>SAML Service Providers → Add SP</strong>: Name <code>Google</code>, plus Google's Entity ID and ACS URL. Leave the other fields empty and Save.</li>
        <li>Back in Google: <strong>SSO with third-party IdPs → Manage SSO profile assignments</strong> → choose your organisation (or an organisational unit or group to start with) → SSO profile <strong>WorldPosta</strong> → Save. It can take a few minutes to apply.</li>
      </ol>
      <h3>Step 6: Test</h3>
      <ul>
        <li>Open a private browser window → accounts.google.com → type the email of a user WorldPosta pushed. You are sent to WorldPosta: sign in, and you come back signed in to Google.</li>
        <li>In any app with "Sign in with Google", choose Google with the same account. It works the same way.</li>
      </ul>
      <h3>Good to know</h3>
      <ul>
        <li><strong>Google super admins always sign in to Google with their Google password</strong>, never through WorldPosta (Google's rule). Keep one, so you can always get in if something is misconfigured.</li>
        <li>WorldPosta never changes, suspends or deletes Google admin accounts.</li>
        <li>Disable a user in WorldPosta → suspended in Google within seconds, which also ends their access to apps through Google. Enable them again → restored.</li>
        <li>Only users whose email domain is verified in your Google account can be created. Others show an error on the Users list.</li>
        <li>Google needs a first and last name. WorldPosta splits the display name ("Jane van Doe" → Jane / van Doe).</li>
        <li>Google can suspend an account itself if it suspects abuse (rare, mostly on brand-new Google accounts). WorldPosta can't lift that; restore it in admin.google.com.</li>
        <li>Passwords are never sent to Google. Groups are not pushed.</li>
        <li>If WorldPosta can't be reached, users can't sign in through Google (super admins still can).</li>
        <li>Changes can take a minute to appear in the Google Admin console.</li>
      </ul>
    </SetupGuide>
  </div>
);

export const OAuthClientsGuide: React.FC = () => (
  <SetupGuide title="OAuth / OpenID Connect setup guide">
    <h3>What OAuth / OpenID Connect does</h3>
    <p>
      Lets your own web applications offer <strong>"Sign in with WorldPosta"</strong> using the OpenID Connect standard. WorldPosta signs the
      user in (password, MFA, passkey) and gives your application an ID token (who the user is) and an access token. Your application never
      sees the password.
    </p>
    <h3>WorldPosta details for your application</h3>
    <GuideTable
      rows={[
        ...OIDC_ENDPOINTS.map(e => ({
          label: e.label,
          value: (
            <>
              <CopyValue value={e.value} label={e.label} />
              {e.note && <GuideNote>{e.note}</GuideNote>}
            </>
          ),
        })),
        {
          label: 'Supported',
          value: (
            <>
              Authorization Code flow (<code>response_type=code</code>) with PKCE S256 (recommended) · refresh tokens · scopes <code>openid</code>,{' '}
              <code>profile</code>, <code>email</code> · client authentication <code>client_secret_basic</code> or <code>client_secret_post</code> · ID
              tokens signed with RS256 (verify them with the JWKS) · access tokens valid for 1 hour
            </>
          ),
        },
      ]}
    />
    <h3>Steps</h3>
    <ol>
      <li>Click <strong>Create Client</strong>. Enter a name, your application's <strong>Redirect URI(s)</strong> (the address WorldPosta sends users back to after sign-in, comma-separated) and the scopes <code>openid, profile, email</code>.</li>
      <li>Copy the <strong>Client ID</strong> and <strong>Client Secret</strong>. The secret is shown <strong>once</strong>. If it is lost, use <strong>Rotate Secret</strong>: the old secret stops working immediately.</li>
      <li>In your application's OpenID Connect settings, enter the Issuer (or Discovery URL), Client ID, Client Secret, the same Redirect URI, response type <code>code</code> and scopes <code>openid profile email</code>.</li>
      <li>Test it: click your application's sign-in button. You are sent to WorldPosta, sign in, approve access the first time, and come back signed in.</li>
    </ol>
    <h3>Options</h3>
    <ul>
      <li><strong>First Party</strong>: skips the "allow access" screen. Use it only for your own trusted applications.</li>
      <li><strong>Cross-Tenant</strong>: lets users from other WorldPosta organisations sign in to this application. Leave it off unless you really need it.</li>
    </ul>
    <h3>Limitations</h3>
    <ul>
      <li>The Redirect URI must match exactly what is registered (scheme, host, port and path).</li>
      <li>A client secret is always required, so the token exchange must happen on your server. Never put the secret in a browser or mobile app.</li>
      <li>Only the Authorization Code flow. Implicit/hybrid flows and machine-to-machine (client_credentials) are not supported. Use API keys for server-to-server access.</li>
      <li>Only users of your organisation can sign in (unless Cross-Tenant is on), and they must already exist in WorldPosta.</li>
      <li>Each refresh returns a new refresh token, and the previous one stops working. Always store the latest one.</li>
      <li>There is no single sign-out endpoint: signing out of your application doesn't sign the user out of WorldPosta.</li>
    </ul>
  </SetupGuide>
);

export const SamlGuide: React.FC = () => (
  <SetupGuide title="SAML setup guide">
    <h3>What SAML does</h3>
    <p>
      SAML lets your own applications (for example Salesforce, Zendesk or your company portal) offer <strong>"Sign in with WorldPosta"</strong>.
      WorldPosta checks who the user is (password, MFA, passkey) and sends the application a signed confirmation. The application never sees the
      password. SAML does not create users, neither in WorldPosta nor in your application.
    </p>
    <h3>WorldPosta details to enter in your application</h3>
    <GuideTable
      rows={[
        ...SAML_IDP_DETAILS.map(d => ({
          label: d.label,
          value: (
            <>
              <CopyValue value={d.value} label={d.label} />
              {d.note && <GuideNote>{d.note}</GuideNote>}
            </>
          ),
        })),
        { label: 'Signing certificate', value: 'Included in the metadata (download it from the Metadata URL if your app asks for the certificate).' },
        {
          label: 'NameID (user identifier)',
          value: (
            <>
              The user's WorldPosta email address (format <code>emailAddress</code>)
              <GuideNote>
                Some applications match it case-sensitively, for example Salesforce's Federation ID, which must be exactly the WorldPosta email,
                with the same capital letters.
              </GuideNote>
            </>
          ),
        },
        { label: 'Attributes sent', value: <><code>email</code>, <code>name</code>, <code>tenant_id</code> (your organisation's ID)</> },
      ]}
    />
    <h3>Steps</h3>
    <ol>
      <li>In your application's SAML / SSO settings, import the <strong>Metadata URL</strong> above, or enter the Entity ID, SSO URL and certificate by hand.</li>
      <li>From your application, copy its <strong>Entity ID</strong> (also called SP Entity ID or Audience) and its <strong>ACS URL</strong> (also called Reply URL or Assertion Consumer Service URL).</li>
      <li>Here, click <strong>Add SP</strong> and enter a name, the Entity ID and the ACS URL. Audience URI, NameID format and certificate are optional: leave them empty unless your application asks for something specific.</li>
      <li>Test it: open your application and choose "Sign in with SSO". You are sent to WorldPosta, sign in, and come back signed in.</li>
    </ol>
    <h3>Limitations</h3>
    <ul>
      <li>Only users of your organisation can sign in to the applications you register here.</li>
      <li>Users must already exist in WorldPosta (add them in User Management, or automatically with SCIM). If your application doesn't create accounts on first sign-in, they must exist there too.</li>
      <li>Sign-in must start from your application (SP-initiated). Starting from WorldPosta (IdP-initiated), single logout and encrypted assertions are not supported.</li>
      <li>WorldPosta sends the confirmation only to the ACS URL registered here, never to another address. Each Entity ID can be registered once.</li>
      <li>Each confirmation is valid for 5 minutes, so your application's server clock must be accurate.</li>
      <li>If WorldPosta renews its signing certificate, re-import the metadata in your application.</li>
    </ul>
  </SetupGuide>
);
