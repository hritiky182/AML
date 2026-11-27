import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAegis } from '@/store/AegisContext';
import { ModuleKey } from '@/types';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CustomersPage } from '@/features/customers/CustomersPage';
import { CustomerDetailPage } from '@/features/customers/CustomerDetailPage';
import { CustomerRiskReviewsPage } from '@/features/customers/CustomerRiskReviewsPage';
import { KycPage } from '@/features/kyc/KycPage';
import { EddPage } from '@/features/edd/EddPage';
import { BeneficialOwnershipPage } from '@/features/beneficial-ownership/BeneficialOwnershipPage';
import { TransactionMonitoringPage } from '@/features/transaction-monitoring/TransactionMonitoringPage';
import { ScreeningPage } from '@/features/screening/ScreeningPage';
import { WatchlistsPage } from '@/features/screening/WatchlistsPage';
import { AlertsPage } from '@/features/alerts/AlertsPage';
import { InvestigationsPage } from '@/features/investigations/InvestigationsPage';
import { CaseDetailPage } from '@/features/investigations/CaseDetailPage';
import { StrReportingPage } from '@/features/reporting/StrReportingPage';
import { CtrReportingPage } from '@/features/reporting/CtrReportingPage';
import { ReportingHistoryPage } from '@/features/reporting/ReportingHistoryPage';
import { EnterpriseRiskPage } from '@/features/risk-management/EnterpriseRiskPage';
import { TrainingPage } from '@/features/training/TrainingPage';
import { AuditTrailPage } from '@/features/audit/AuditTrailPage';
import { ReportsAnalyticsPage } from '@/features/reporting/ReportsAnalyticsPage';
import { AdHocReportBuilderPage } from '@/features/reporting/AdHocReportBuilderPage';
import { IntegrationsPage } from '@/features/integrations/IntegrationsPage';
import { DataQualityPage } from '@/features/integrations/DataQualityPage';
import {
  RolesPermissionsPage,
  SystemConfigPage,
  UserManagementPage,
} from '@/features/administration/AdminPages';

const RoleGuard: React.FC<{ module: ModuleKey; children: React.ReactNode }> = ({
  module,
  children,
}) => {
  const { getPermission } = useAegis();
  if (getPermission(module) === 'None') {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center max-w-lg mx-auto mt-10">
        <ShieldAlert className="h-8 w-8 text-amber-600 mx-auto mb-2" />
        <h2 className="text-sm font-bold text-slate-900">Access Restricted for Current Demo Role</h2>
        <p className="text-xs text-slate-600 mt-1">
          Your active role persona does not have permission to access this module. Switch roles via the top-right profile menu to inspect this area.
        </p>
      </div>
    );
  }
  return <>{children}</>;
};

export const AppRouter: React.FC = () => {
  const { currentUser } = useAegis();

  if (!currentUser) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<RoleGuard module="dashboard"><DashboardPage /></RoleGuard>} />
        <Route path="/customers" element={<RoleGuard module="customers"><CustomersPage /></RoleGuard>} />
        <Route path="/customers/:id" element={<RoleGuard module="customers"><CustomerDetailPage /></RoleGuard>} />
        <Route path="/kyc" element={<RoleGuard module="kyc"><KycPage /></RoleGuard>} />
        <Route path="/edd" element={<RoleGuard module="edd"><EddPage /></RoleGuard>} />
        <Route path="/beneficial-ownership" element={<RoleGuard module="beneficial_ownership"><BeneficialOwnershipPage /></RoleGuard>} />
        <Route path="/risk-reviews" element={<RoleGuard module="customers"><CustomerRiskReviewsPage /></RoleGuard>} />

        <Route path="/monitoring" element={<RoleGuard module="transaction_monitoring"><TransactionMonitoringPage /></RoleGuard>} />
        <Route path="/screening" element={<RoleGuard module="screening"><ScreeningPage /></RoleGuard>} />
        <Route path="/screening/history" element={<RoleGuard module="screening"><ScreeningPage historyMode /></RoleGuard>} />
        <Route path="/watchlists" element={<RoleGuard module="screening"><WatchlistsPage /></RoleGuard>} />
        <Route path="/alerts" element={<RoleGuard module="alerts"><AlertsPage /></RoleGuard>} />

        <Route path="/investigations" element={<RoleGuard module="investigations"><InvestigationsPage viewMode="all" /></RoleGuard>} />
        <Route path="/investigations/assignments" element={<RoleGuard module="investigations"><InvestigationsPage viewMode="assignments" /></RoleGuard>} />
        <Route path="/investigations/evidence" element={<RoleGuard module="investigations"><InvestigationsPage viewMode="evidence" /></RoleGuard>} />
        <Route path="/investigations/:id" element={<RoleGuard module="investigations"><CaseDetailPage /></RoleGuard>} />

        <Route path="/reporting/str" element={<RoleGuard module="reporting"><StrReportingPage /></RoleGuard>} />
        <Route path="/reporting/ctr" element={<RoleGuard module="reporting"><CtrReportingPage /></RoleGuard>} />
        <Route path="/reporting/history" element={<RoleGuard module="reporting"><ReportingHistoryPage /></RoleGuard>} />

        <Route path="/enterprise-risk" element={<RoleGuard module="risk_management"><EnterpriseRiskPage /></RoleGuard>} />
        <Route path="/enterprise-risk/assessments" element={<RoleGuard module="risk_management"><EnterpriseRiskPage assessmentsMode /></RoleGuard>} />
        <Route path="/training" element={<RoleGuard module="training"><TrainingPage /></RoleGuard>} />
        <Route path="/audit" element={<RoleGuard module="audit"><AuditTrailPage /></RoleGuard>} />

        <Route path="/reports" element={<RoleGuard module="reports_analytics"><ReportsAnalyticsPage /></RoleGuard>} />
        <Route path="/reports/adhoc" element={<RoleGuard module="reports_analytics"><AdHocReportBuilderPage /></RoleGuard>} />

        <Route path="/integrations" element={<RoleGuard module="integrations"><IntegrationsPage /></RoleGuard>} />
        <Route path="/data-quality" element={<RoleGuard module="integrations"><DataQualityPage /></RoleGuard>} />
        <Route path="/admin/users" element={<RoleGuard module="administration"><UserManagementPage /></RoleGuard>} />
        <Route path="/admin/roles" element={<RoleGuard module="administration"><RolesPermissionsPage /></RoleGuard>} />
        <Route path="/admin/config" element={<RoleGuard module="administration"><SystemConfigPage /></RoleGuard>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};
