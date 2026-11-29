
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, Outlet, useSearchParams, Link } from 'react-router-dom';
import { AuthProvider, ThemeProvider, useAuth, AppLayoutContext } from '@/context';
import type { User, AuthContextType, NavItem, UserGroup, ApplicationCardData } from '@/types';
import { Navbar, Sidebar, BillingSidebar, SsoSidebar, Spinner, Breadcrumbs, Footer, Icon, Button, Chatbot, FloatingChatWidget, FeedbackSystem } from '@/components/ui'; 
import { getMockUserById } from '@/data';
import { getAppLauncherItems } from '@/lib/appLauncher';
import { PackagesManagementPage } from '@/pages/admin/billing/PackagesManagementPage';
import { PackageFormPage } from '@/pages/admin/billing/PackageFormPage';
import { AdminSubscriptionsPage } from '@/pages/admin/billing/AdminSubscriptionsPage';
import { AdminInvoicesPage } from '@/pages/admin/billing/AdminInvoicesPage';
import { AdminReportsPage } from '@/pages/admin/billing/AdminReportsPage';
import { SsoAuthSourcesPage, SsoScimPage, SsoOAuthClientsPage, SsoSamlServiceProvidersPage, SsoLegalHoldsPage } from '@/pages/sso';
import { 
    LandingPage, 
    LoginPage, 
    SignupPage, 
    EmailVerificationPage, 
    DashboardPage,
    AdminDashboardPage,
    ResellerDashboardPage,
    UserManagementPage,
    AddCustomerPage,
    ResellerCustomersPage,
    StaffManagementPage,
    AdminRouterPage,
    InvoiceRouterPage,
    SettingsRouterPage,
    ProfilePage,
    AccountSettingsPage,
    SecuritySettingsPage,
    BillingSettingsPage,
    EmailConfigurationsPage,
    InvoiceHistoryPage,
    InvoiceDetailPage,
    ActionLogsPage,
    CustomerTeamManagementPage,
    AddTeamUserPage,
    EditTeamUserPage,
    ResellerProgramPage,
    SupportPage,
    NotFoundPage,
    AllNotificationsPage,
    CloudEdgeLayout,
    CloudEdgeDashboardPage,
    EmailAdminSubscriptionsPage,
    CloudEdgeConfigurationsPage,
    AddCloudEdgeConfigurationPage,
    PostaPricingPage,
    CreateTicketPage,
    EmailAdminSmtpLogsPage,
    EmailAdminSidebar,
    EmailAdminSuiteDashboardPage,
    PlaceholderPage,
    OrgsAndDomainsPage,
    MailboxesPage,
    EditMailboxPage,
    DistributionListsPage,
    EditDistributionListPage,
    SharedContactsPage,
    EditSharedContactPage,
    RulesPage,
    RuleDetailsPage,
    AccountStatisticsPage,
    PstLogsPage,
    BulkModulePage,
    RunningTasksPage,
    OldVersionPage,
    KubernetesPage,
    NetworkingPage,
    StoragePage,
    MonitoringPage,
    BackupPage,
    DemoBillingPage,
    DistributedFirewallPage,
    GatewayFirewallPage,
    GroupsPage,
    PoliciesPage,
    ServicesPage,
    IdsIpsMalwarePreventionPage,
    BlogsCenterPage,
    OsImagesPage,
    BlogDetailsPage,
    ManageSubscriptionPage,
    SubscriptionsListView,
    PaymentAndDetailsView,
    AdminToolsView,
    EmailMigrationPage,
    PostaGateSidebar,
    PostaGateMailLogPage,
    PostaGateForensicsPage,
    PostaGatePolicyBuilderPage,
    PostaGateQuarantinePage,
    PostaGateReportsPage,
    PostaGateGetStartedPage,
    PostaGateMSPConsolePage,
    PostaGateSettingsPage
} from '@/pages';


const BillingBillingRedirect: React.FC<{ user: User | null }> = ({ user }) => {
    if (user?.role === 'super_admin') {
        return <Navigate to="admin-packages" replace />;
    }
    return <Navigate to="subscriptions" replace />;
};

const ProtectedRoute: React.FC<{
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    allowedRoles?: User['role'][];
    children?: React.ReactNode;
}> = ({ user, isAuthenticated, isLoading, allowedRoles, children }) => {
    const location = useLocation();

    if (isLoading) {
        return (
            <div className="w-full h-screen flex justify-center items-center bg-gray-100 dark:bg-slate-900">
                <Spinner size="lg" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }
    
    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
        return <Navigate to="/app/dashboard" replace />;
    }

    return children ? <>{children}</> : <Outlet />;
};

const getNavItems = (role: User['role']): NavItem[] => {
  switch (role) {
    case 'super_admin':
      return [
        { name: 'Dashboard', path: '/app/admin-dashboard', iconName: 'fas fa-home' },
        { name: 'Admins Management', path: '/app/admin/staff', iconName: 'fas fa-user-tie' },
        { name: 'Customers', path: '/app/admin/users', iconName: 'fas fa-users' },
        { name: 'SSO', path: '/app/sso', iconName: 'fas fa-shield-halved' },
        { name: 'Billings', path: '/app/billing', iconName: 'fas fa-file-invoice-dollar' },
        { name: 'Support Center', path: '/app/admin/support', iconName: 'fas fa-headset' },
      ];
    case 'admin':
      return [
        { name: 'Dashboard', path: '/app/admin-dashboard', iconName: 'fas fa-home' },
        { name: 'Admins Management', path: '/app/admin/staff', iconName: 'fas fa-user-tie' },
        { name: 'Customers', path: '/app/admin/users', iconName: 'fas fa-users' },
        { name: 'SSO', path: '/app/sso', iconName: 'fas fa-shield-halved' },
        { name: 'Billings', path: '/app/billing', iconName: 'fas fa-file-invoice-dollar' },
        { name: 'Support Center', path: '/app/admin/support', iconName: 'fas fa-headset' },
      ];
    case 'reseller':
      return [
        { name: 'Dashboard', path: '/app/reseller-dashboard', iconName: 'fas fa-tachometer-alt' },
        { name: 'My Customers', path: '/app/reseller/customers', iconName: 'fas fa-user-friends' },
        { name: 'My Program', path: '/app/reseller/program', iconName: 'fas fa-award' },
        { name: 'Subscriptions', path: '/app/billing', iconName: 'fas fa-file-invoice-dollar' },
        { name: 'Support', path: '/app/support', iconName: 'fas fa-headset' },
      ];
    case 'customer':
    default:
      return [
        { name: 'Dashboard', path: '/app/dashboard', iconName: 'fas fa-home' },
        { name: 'Users Management', path: '/app/team-management', iconName: 'fas fa-users-cog' },
        { name: 'Billing and Subscriptions', path: '/app/billing', iconName: 'fas fa-wallet' },
      ];
  }
};

const AppLayout: React.FC = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [isDesktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(() => {
        const isEmailAdmin = location.pathname.startsWith('/app/email-admin-suite');
        const isBilling = location.pathname.startsWith('/app/billing');
        const isPosta = location.pathname.startsWith('/app/posta-gate');
        const isSso = location.pathname.startsWith('/app/sso');
        const storageKey = isEmailAdmin ? 'emailAdminSidebarCollapsed' : isBilling ? 'billingSidebarCollapsed' : isPosta ? 'postaGateSidebarCollapsed' : isSso ? 'ssoSidebarCollapsed' : 'sidebarCollapsed';
        return localStorage.getItem(storageKey) === 'true';
    });
    const [isSearchPanelOpen, setSearchPanelOpen] = useState(false);

    const isEmailAdminSuite = location.pathname.startsWith('/app/email-admin-suite');
    const isBillingCenter = location.pathname.startsWith('/app/billing');
    const isPostaGate = location.pathname.startsWith('/app/posta-gate');
    const isSsoCenter = location.pathname.startsWith('/app/sso');
    const isNewDemoUser = user?.email === 'new.user@worldposta.com';
    
    const [isStatusBannerVisible, setStatusBannerVisible] = useState(true);
    const [domainStatus, setDomainStatus] = useState({ isDomainVerified: false, isMxSpfVerified: false });
    const [planSelectionVersion, setPlanSelectionVersion] = useState(0);

    useEffect(() => {
        const handlePlanSelected = () => {
            setPlanSelectionVersion(v => v + 1);
        };
        window.addEventListener('planSelectedForDemo', handlePlanSelected);
        return () => {
            window.removeEventListener('planSelectedForDemo', handlePlanSelected);
        };
    }, []);
    
    const planSelectedForDemo = useMemo(() => {
        if (isNewDemoUser) {
            return sessionStorage.getItem('demoUserPlanSelected') === 'true';
        }
        return true; 
    }, [isNewDemoUser, planSelectionVersion]);

    const showStatusBar = isEmailAdminSuite && isStatusBannerVisible && isNewDemoUser && planSelectedForDemo;

    const updateBannerStatus = useCallback(() => {
        if (isNewDemoUser) {
            try {
                const storedDomains = localStorage.getItem('demoUserDomains');
                if (storedDomains) {
                    const domains = JSON.parse(storedDomains);
                    if (domains.length > 0) {
                        const firstDomain = domains[0];
                        setDomainStatus({
                            isDomainVerified: firstDomain.isDomainVerified,
                            isMxSpfVerified: firstDomain.isMxVerified,
                        });
                    } else {
                        setDomainStatus({ isDomainVerified: false, isMxSpfVerified: false });
                    }
                } else {
                    setDomainStatus({ isDomainVerified: false, isMxSpfVerified: false });
                }
            } catch (e) {
                console.error("Failed to parse domains from localStorage", e);
                setDomainStatus({ isDomainVerified: false, isMxSpfVerified: false });
            }
        }
    }, [isNewDemoUser]);

    useEffect(() => {
        updateBannerStatus(); 
    
        window.addEventListener('domainStateChange', updateBannerStatus);
        
        return () => {
            window.removeEventListener('domainStateChange', updateBannerStatus);
        };
    }, [location, updateBannerStatus]);

    useEffect(() => {
        const storageKey = isEmailAdminSuite ? 'emailAdminSidebarCollapsed' : isBillingCenter ? 'billingSidebarCollapsed' : isPostaGate ? 'postaGateSidebarCollapsed' : isSsoCenter ? 'ssoSidebarCollapsed' : 'sidebarCollapsed';
        localStorage.setItem(storageKey, String(isDesktopSidebarCollapsed));
    }, [isDesktopSidebarCollapsed, isEmailAdminSuite, isBillingCenter, isPostaGate, isSsoCenter]);

    const viewAsUserId = searchParams.get('viewAsUser');
    const returnToPath = searchParams.get('returnTo');
    const viewedUser = viewAsUserId ? getMockUserById(viewAsUserId) : null;
    const isViewAsMode = !!(viewAsUserId && returnToPath && viewedUser && user && (user.role === 'admin' || user.role === 'super_admin' || user.role === 'reseller'));
    const isCustomerView = useMemo(() => user?.role === 'customer' && !isViewAsMode, [user, isViewAsMode]);

    
    const navItems = useMemo(() => {
        return user ? getNavItems(user.role) : [];
    }, [user]);
    
    const appLauncherItems = useMemo(() => getAppLauncherItems(user?.role), [user]);

    const breadcrumbItems = useMemo(() => {
        const viewAsUserId = searchParams.get('viewAsUser');
        const returnToPath = searchParams.get('returnTo');
        const pathnames = location.pathname.split('/').filter(x => x);

        const BREADCRUMB_LABELS: { [key: string]: string } = {
            'super_admin': 'Super Admin',
            'admin': 'Admin',
            'users': 'Customer Management',
            'staff': 'Admins Management',
            'system': 'System Settings',
            'team-management': 'Users Management',
            'add': 'Add User',
            'edit': 'Edit User',
            'billing': 'Billing and Subscriptions',
            'email-subscriptions': 'Email Subscriptions',
            'email-configurations': 'Email Configurations',
            'cloudedge-configurations': 'CloudEdge Configurations',
            'invoices': 'Invoices',
            'subscriptions': 'My Subscriptions',
            'provisioning': 'CloudEdge Provisioning',
            'posta': 'Posta Subscriptions',
            'wallet': 'Payment & Wallet',
            'action-logs': 'Action Logs',
            'support': 'Support Center',
            'create': 'Create Ticket',
            'settings': 'Settings',
            'account': 'Account Settings',
            'security': 'Security Settings',
            'notifications': 'Notifications',
            'reseller': 'Reseller',
            'customers': 'My Customers',
            'program': 'My Program',
            'email-admin-suite': 'Email Admin Suite',
            'kubernetes': 'Kubernetes',
            'networking': 'Networking',
            'storage': 'Storage',
            'monitoring': 'Monitoring & Security',
            'backup': 'Backup & DR',
            'mailboxes': 'Mailboxes',
            'distribution-lists': 'Distribution Lists',
            'shared-contacts': 'Shared Contacts',
            'rules': 'Rules',
            'bulk-module': 'Bulk Module',
            'blogs-center': 'Blogs Center',
            'manage': 'Manage',
            'orgs-and-domains': 'Orgs And Domains',
            'sso': 'SSO',
            'auth-sources': 'Auth Sources',
            'scim': 'SCIM',
            'oauth-clients': 'OAuth Clients',
            'saml-service-providers': 'SAML Service Providers',
            'legal-holds': 'Legal Holds',
            'migrations': 'Migrations'
        };
        
        const getLabel = (value: string) => {
            return BREADCRUMB_LABELS[value] || value.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        };

        if (viewAsUserId && returnToPath && user && (user.role === 'admin' || user.role === 'reseller')) {
            const viewedUser = getMockUserById(viewAsUserId);
            if (!viewedUser) return [];

            const adminHomePath = user.role === 'admin' ? '/app/admin-dashboard' : '/app/reseller-dashboard';
            const crumbs: { label: string; path?: string }[] = [{ label: 'Dashboard', path: adminHomePath }];

            let returnLabel = getLabel(returnToPath.split('/').pop() || '');
            crumbs.push({ label: returnLabel, path: returnToPath });
            
            const customerDashboardPath = `/app/dashboard?viewAsUser=${viewAsUserId}&returnTo=${encodeURIComponent(returnToPath)}`;
            crumbs.push({ label: viewedUser.fullName, path: customerDashboardPath });
            
            let segmentsToProcess = pathnames.slice(1);
            if (
                segmentsToProcess.length === 3 &&
                segmentsToProcess[0] === 'team-management' &&
                segmentsToProcess[1] === 'edit'
            ) {
                segmentsToProcess = segmentsToProcess.slice(0, 2);
            }

            segmentsToProcess.forEach((value, index) => {
                if (value === 'dashboard') return; 

                const to = `/app/${pathnames.slice(1, index + 2).join('/')}?viewAsUser=${viewAsUserId}&returnTo=${encodeURIComponent(returnToPath)}`;
                let label = getLabel(value);
                if (value === 'add' && segmentsToProcess[index - 1] === 'cloudedge-configurations') {
                    label = 'Add Configuration';
                }
                crumbs.push({ label, path: to });
            });
            
            if (crumbs.length > 1) {
                delete crumbs[crumbs.length - 1].path;
            }

            return crumbs;
        }

        if (pathnames[0] !== 'app') return [];

        let homePath = '/app/dashboard';
        if (user?.role === 'super_admin' || user?.role === 'admin') homePath = '/app/admin-dashboard';
        if (user?.role === 'reseller') homePath = '/app/reseller-dashboard';
        if (isEmailAdminSuite) homePath = '/app/email-admin-suite';

        const crumbs: { label: string; path?: string }[] = [{ label: 'Home', path: homePath }];
        
        let segmentsToProcess = pathnames.slice(1);
        if (
            (segmentsToProcess.length === 3 &&
            segmentsToProcess[0] === 'team-management' &&
            segmentsToProcess[1] === 'edit') ||
            (segmentsToProcess.length === 5 && segmentsToProcess[3] === 'edit') ||
             (segmentsToProcess.length > 2 && segmentsToProcess[segmentsToProcess.length - 2] === 'edit')
        ) {
            segmentsToProcess = segmentsToProcess.slice(0, -1);
        }

        segmentsToProcess.forEach((value, index) => {
            if (value === 'admin' || value.endsWith('-dashboard')) return;

            if (isEmailAdminSuite && (value === 'exchange' || value === 'admin') && index < segmentsToProcess.length - 1) {
                return;
            }

            const to = `/app/${pathnames.slice(1, index + 2).join('/')}`;
            let label = getLabel(value);
            if (value === 'add' && segmentsToProcess[index - 1] === 'cloudedge-configurations') {
                label = 'Add Configuration';
            }
            if (label !== 'Dashboard' && label !== 'App' && label !== 'Home') {
                 crumbs.push({ label, path: to });
            }
        });

        if (location.pathname.endsWith('orgs-and-domains') && searchParams.get('view') === 'dns') {
            crumbs.push({ label: 'DNS Configuration' });
        }

        if (crumbs.length > 1) {
            delete crumbs[crumbs.length - 1].path;
        }

        return crumbs;
    }, [location, user, searchParams, isEmailAdminSuite, isBillingCenter]);

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (location.pathname.startsWith('/app/cloud-edge')) {
        return (
            <CloudEdgeLayout>
                <Outlet />
            </CloudEdgeLayout>
        );
    }
    
    const appLayoutContextValue = {
        setSearchPanelOpen,
        isDomainVerifiedForDemo: domainStatus.isDomainVerified,
    };

    return (
        <AppLayoutContext.Provider value={appLayoutContextValue}>
            <div className={`flex h-screen bg-gray-100 dark:bg-slate-900 overflow-hidden`}>
                {isBillingCenter ? (
                    <BillingSidebar 
                         isCollapsed={isDesktopSidebarCollapsed}
                         isOpen={isMobileSidebarOpen} 
                         onClose={() => setMobileSidebarOpen(false)}
                    />
                ) : isEmailAdminSuite ? (
                    <EmailAdminSidebar 
                         isCollapsed={isDesktopSidebarCollapsed}
                         isOpen={isMobileSidebarOpen} 
                         onClose={() => setMobileSidebarOpen(false)}
                    />
                ) : isPostaGate ? (
                    <PostaGateSidebar 
                         isCollapsed={isDesktopSidebarCollapsed}
                         isOpen={isMobileSidebarOpen} 
                         onClose={() => setMobileSidebarOpen(false)}
                    />
                ) : isSsoCenter ? (
                    <SsoSidebar
                         isCollapsed={isDesktopSidebarCollapsed}
                         isOpen={isMobileSidebarOpen}
                         onClose={() => setMobileSidebarOpen(false)}
                    />
                ) : (
                    <Sidebar 
                        navItems={navItems}
                        isOpen={isMobileSidebarOpen}
                        isCollapsed={isDesktopSidebarCollapsed}
                        onClose={() => setMobileSidebarOpen(false)}
                    />
                )}
                <div className="flex-1 flex flex-col overflow-hidden">
                    <Navbar
                        user={user}
                        onLogout={logout}
                        onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
                        onToggleDesktopSidebar={() => setDesktopSidebarCollapsed(prev => !prev)}
                        sidebarCollapsed={isDesktopSidebarCollapsed}
                        navItems={navItems}
                        appItems={appLauncherItems}
                        isViewAsMode={isViewAsMode}
                        viewedUser={viewedUser}
                        returnToPath={returnToPath}
                    />
                    <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
                        {showStatusBar && (!domainStatus.isDomainVerified || !domainStatus.isMxSpfVerified) && (
                            <div className={`p-4 mb-4 rounded-md flex items-start justify-between ${
                                !domainStatus.isDomainVerified
                                    ? 'bg-red-50 border border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-700/50 dark:text-red-300'
                                    : 'bg-yellow-50 border border-yellow-200 text-yellow-800 dark:bg-yellow-900/30 dark:border-yellow-700/50 dark:text-yellow-300'
                            }`}>
                                <div className="flex items-start">
                                    <Icon name={!domainStatus.isDomainVerified ? 'fas fa-exclamation-circle' : 'fas fa-exclamation-triangle'} className="mr-3 mt-1" />
                                    <div>
                                    <p className="font-semibold">
                                        {!domainStatus.isDomainVerified ? 'Action Required: Domain setup is incomplete' : 'Action Required: Configure mail flow'}
                                    </p>
                                    <p className="text-sm">
                                        {!domainStatus.isDomainVerified
                                        ? 'Verify your domain to start using email services.'
                                        : 'Your domain is verified, but mail flow is not configured. Finish your setup to receive emails.'}
                                        {' '}
                                        <Link to="/app/email-admin-suite/orgs-and-domains" className="font-semibold underline hover:no-underline">
                                        {!domainStatus.isDomainVerified ? 'Verify Now' : 'Configure Now'}
                                        </Link>
                                    </p>
                                    </div>
                                </div>
                                <button onClick={() => setStatusBannerVisible(false)} className="ml-4 -mt-1 -mr-1 p-1 rounded-md hover:bg-black/10">
                                    <Icon name="fas fa-times" className="text-sm" />
                                </button>
                            </div>
                        )}
                        {location.pathname !== '/app/admin-dashboard' && 
                         location.pathname !== '/app/email-admin-suite' && 
                         location.pathname !== '/app/billing' && 
                         <Breadcrumbs items={breadcrumbItems} />}
                        <Outlet />
                    </main>
                </div>
                {isCustomerView && !isEmailAdminSuite && !isBillingCenter && <FeedbackSystem position="raised" />}
                <FloatingChatWidget />
            </div>
        </AppLayoutContext.Provider>
    );
};


const AppIndexRedirect: React.FC = () => {
    const { user } = useAuth();
  
    if (!user) {
      return <Navigate to="/login" replace />; 
    }
  
    switch (user.role) {
      case 'super_admin':
      case 'admin':
        return <Navigate to="/app/admin-dashboard" replace />;
      case 'reseller':
        return <Navigate to="/app/reseller-dashboard" replace />;
      case 'customer':
      default:
        return <Navigate to="/app/dashboard" replace />;
    }
};

const AppRoutes: React.FC = () => {
    const { user, isAuthenticated, isLoading } = useAuth();

    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={!isAuthenticated ? <LoginPage /> : <Navigate to="/app" replace />} />
            <Route path="/signup" element={!isAuthenticated ? <SignupPage /> : <Navigate to="/app" replace />} />
            <Route path="/email-verification" element={<EmailVerificationPage />} />
            <Route path="/posta-pricing" element={<PostaPricingPage />} />

            <Route path="/app" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} />}>
                <Route index element={<AppIndexRedirect />} />
                <Route element={<AppLayout />}>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="team-management" element={<CustomerTeamManagementPage />} />
                    <Route path="team-management/add" element={<AddTeamUserPage />} />
                    <Route path="team-management/edit/:userId" element={<EditTeamUserPage />} />
                    
                    {/* Billing Center Standalone App */}
                    <Route path="billing">
                        <Route index element={<BillingBillingRedirect user={user} />} />
                        <Route path="subscriptions" element={<SubscriptionsListView />} />
                        <Route path="invoices" element={<InvoiceHistoryPage />} />
                        <Route path="provisioning" element={<CloudEdgeConfigurationsPage />} />
                        <Route path="posta" element={<EmailAdminSubscriptionsPage />} />
                        <Route path="wallet" element={<PaymentAndDetailsView />} />
                        <Route path="admin" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['admin', 'super_admin']}><AdminToolsView /></ProtectedRoute>} />
                        
                        {/* Super Admin Billing Routes */}
                        <Route path="admin-packages" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['super_admin']}><PackagesManagementPage /></ProtectedRoute>} />
                        <Route path="admin-packages/new" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['super_admin']}><PackageFormPage /></ProtectedRoute>} />
                        <Route path="admin-packages/edit/:pkgId" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['super_admin']}><PackageFormPage /></ProtectedRoute>} />
                        <Route path="admin-subscriptions" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['super_admin']}><AdminSubscriptionsPage /></ProtectedRoute>} />
                        <Route path="admin-invoices" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['super_admin']}><AdminInvoicesPage /></ProtectedRoute>} />
                        <Route path="admin-reports" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['super_admin']}><AdminReportsPage /></ProtectedRoute>} />
                        
                        <Route path="cloudedge-configurations" element={<Navigate to="../provisioning" replace />} />
                        <Route path="cloudedge-configurations/add" element={<AddCloudEdgeConfigurationPage />} />
                        <Route path="cloudedge-configurations/edit/:configId" element={<AddCloudEdgeConfigurationPage />} />
                        <Route path="cloudedge-configurations/os-images" element={<OsImagesPage />} />
                        <Route path="subscriptions/manage/:subscriptionId" element={<ManageSubscriptionPage />} />
                        <Route path="email-subscriptions" element={<Navigate to="../posta" replace />} />
                    </Route>

                    <Route path="invoices" element={<Navigate to="/app/billing/invoices" replace />} />
                    <Route path="invoices/:invoiceId" element={<InvoiceDetailPage />} />
                    <Route path="action-logs" element={<ActionLogsPage />} />
                    <Route path="support" element={<SupportPage />} />
                    <Route path="notifications" element={<AllNotificationsPage />} />
                    <Route path="blogs-center" element={<BlogsCenterPage />} />
                    <Route path="blogs-center/:blogId" element={<BlogDetailsPage />} />
                    
                    <Route path="admin-dashboard" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['admin', 'super_admin']}><AdminDashboardPage /></ProtectedRoute>} />
                    <Route path="admin" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['admin', 'super_admin']}><AdminRouterPage /></ProtectedRoute>}>
                        <Route path="staff" element={<StaffManagementPage />} />
                        <Route path="users" element={<UserManagementPage />} />
                        <Route path="users/add" element={<AddCustomerPage />} />
                        <Route path="support" element={<SupportPage />} />
                        <Route path="support/create" element={<CreateTicketPage />} />
                    </Route>

                    {/* Admin › SSO: identity settings (UX prototype, mock data) */}
                    <Route path="sso" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['admin', 'super_admin']} />}>
                        <Route index element={<Navigate to="auth-sources" replace />} />
                        <Route path="auth-sources" element={<SsoAuthSourcesPage />} />
                        <Route path="scim" element={<SsoScimPage />} />
                        <Route path="oauth-clients" element={<SsoOAuthClientsPage />} />
                        <Route path="saml-service-providers" element={<SsoSamlServiceProvidersPage />} />
                        <Route path="legal-holds" element={<SsoLegalHoldsPage />} />
                    </Route>

                    <Route path="reseller-dashboard" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['reseller']}><ResellerDashboardPage /></ProtectedRoute>} />
                    <Route path="reseller/customers" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['reseller']}><ResellerCustomersPage /></ProtectedRoute>} />
                    <Route path="reseller/program" element={<ProtectedRoute user={user} isAuthenticated={isAuthenticated} isLoading={isLoading} allowedRoles={['reseller']}><ResellerProgramPage /></ProtectedRoute>} />

                    <Route path="kubernetes" element={<KubernetesPage />} />
                    <Route path="networking" element={<NetworkingPage />} />
                    <Route path="storage" element={<StoragePage />} />
                    <Route path="monitoring" element={<MonitoringPage />} />
                    <Route path="backup" element={<BackupPage />} />

                    <Route path="settings" element={<SettingsRouterPage />}>
                        <Route index element={<Navigate to="account" replace />} />
                        <Route path="account" element={<AccountSettingsPage />} />
                        <Route path="security" element={<SecuritySettingsPage />} />
                        <Route path="notifications" element={<PlaceholderPage />} />
                    </Route>

                    <Route path="email-admin-suite">
                        <Route index element={<EmailAdminSuiteDashboardPage />} />
                        <Route path="orgs-and-domains" element={<OrgsAndDomainsPage />} />
                        <Route path="exchange/mailboxes" element={<MailboxesPage />} />
                        <Route path="exchange/mailboxes/edit/:mailboxId" element={<EditMailboxPage />} />
                        <Route path="exchange/distribution-lists" element={<DistributionListsPage />} />
                        <Route path="exchange/distribution-lists/edit/:dlId" element={<EditDistributionListPage />} />
                        <Route path="exchange/shared-contacts" element={<SharedContactsPage />} />
                        <Route path="exchange/shared-contacts/edit/:contactId" element={<EditSharedContactPage />} />
                        <Route path="exchange/rules" element={<RulesPage />} />
                        <Route path="exchange/rules/add" element={<RuleDetailsPage />} />
                        <Route path="exchange/rules/edit/:ruleId" element={<RuleDetailsPage />} />
                        <Route path="exchange/account-statistics" element={<AccountStatisticsPage />} />
                        <Route path="exchange/smtp-logs" element={<EmailAdminSmtpLogsPage />} />
                        <Route path="exchange/pst-logs" element={<PstLogsPage />} />
                        <Route path="exchange/bulk-module" element={<BulkModulePage />} />
                        <Route path="exchange/running-tasks" element={<RunningTasksPage />} />
                        <Route path="exchange/mailbox-plans" element={<PlaceholderPage />} />
                        <Route path="admin/background-tasks" element={<PlaceholderPage />} />
                        <Route path="admin/lists" element={<PlaceholderPage />} />
                        <Route path="admin/sister-companies" element={<PlaceholderPage />} />
                        <Route path="admin/ip-lists" element={<PlaceholderPage />} />
                        <Route path="migrations" element={<EmailMigrationPage />} />
                        <Route path="old-version" element={<OldVersionPage />} />
                    </Route>

                    <Route path="cloud-edge">
                        <Route index element={<CloudEdgeDashboardPage />} />
                        <Route path="firewall/groups" element={<GroupsPage />} />
                        <Route path="firewall/services" element={<ServicesPage />} />
                        <Route path="firewall/policies" element={<PoliciesPage />} />
                        <Route path="security/distributed-firewall" element={<DistributedFirewallPage />} />
                        <Route path="security/gateway-firewall" element={<GatewayFirewallPage />} />
                        <Route path="security/ids-ips-malware-prevention" element={<IdsIpsMalwarePreventionPage />} />
                        <Route path="administration/organizations" element={<PlaceholderPage />} />
                        <Route path="security/ids-ips" element={<PlaceholderPage />} />
                        <Route path="security/suspicious-traffic" element={<PlaceholderPage />} />
                        <Route path="security/filtering-analysis" element={<PlaceholderPage />} />
                    </Route>

                    <Route path="posta-gate">
                        <Route index element={<EmailAdminSmtpLogsPage />} />
                        <Route path="mail-log" element={<PostaGateMailLogPage />} />
                        <Route path="forensics" element={<PostaGateForensicsPage />} />
                        <Route path="policies" element={<PostaGatePolicyBuilderPage />} />
                        <Route path="quarantine" element={<PostaGateQuarantinePage />} />
                        <Route path="reports" element={<PostaGateReportsPage />} />
                        <Route path="get-started" element={<PostaGateGetStartedPage />} />
                        <Route path="msp" element={<PostaGateMSPConsolePage />} />
                        <Route path="settings" element={<PostaGateSettingsPage />} />
                    </Route>
                </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
};

const MainApp: React.FC = () => (
    <ThemeProvider>
        <AuthProvider>
            <AppRoutes />
        </AuthProvider>
    </ThemeProvider>
);

export default MainApp;
