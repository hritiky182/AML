import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Alert,
  AuditEvent,
  BeneficialOwner,
  CaseStatus,
  CtrReport,
  Customer,
  CustomerRiskReview,
  DataQualityIssue,
  EddCase,
  EddStatus,
  EmployeeTrainingRecord,
  EnterpriseRisk,
  IntegrationSystem,
  InvestigationCase,
  KycCase,
  KycStatus,
  ModuleKey,
  MonitoringRule,
  NotificationItem,
  PermissionLevel,
  RiskRating,
  RolePermissionMatrix,
  SavedAdHocReport,
  ScreeningCategory,
  ScreeningRecord,
  ScreeningStatus,
  StrReport,
  SystemConfig,
  TrainingProgram,
  Transaction,
  UserAccount,
  UserRole,
  WatchlistEntry,
  WatchlistSource,
} from '@/types';
import { ensureSeeded } from '@/data/seed';
import { STORAGE_KEYS, clearAegisStorage, readStorage, writeStorage } from '@/services/storage';
import { generateId } from '@/lib/utils';

export const ROLE_LABELS: Record<UserRole, string> = {
  compliance_admin: 'Compliance Administrator',
  aml_officer: 'AML Compliance Officer',
  investigation_analyst: 'Investigation Analyst',
  risk_manager: 'Risk Manager',
  relationship_manager: 'Relationship Manager',
  auditor: 'Management / Auditor',
};

interface MonitoringRunSummary {
  evaluatedTransactions: number;
  rulesApplied: number;
  newAlertsCreated: number;
  alerts: Alert[];
}

interface AegisContextValue {
  currentUser: UserAccount | null;
  login: (userId: string) => void;
  logout: () => void;
  getPermission: (module: ModuleKey) => PermissionLevel;
  canEdit: (module: ModuleKey) => boolean;

  users: UserAccount[];
  permissions: RolePermissionMatrix;
  systemConfig: SystemConfig;
  customers: Customer[];
  kycCases: KycCase[];
  eddCases: EddCase[];
  beneficialOwners: BeneficialOwner[];
  riskReviews: CustomerRiskReview[];
  transactions: Transaction[];
  monitoringRules: MonitoringRule[];
  screeningRecords: ScreeningRecord[];
  watchlistSources: WatchlistSource[];
  watchlistEntries: WatchlistEntry[];
  alerts: Alert[];
  investigationCases: InvestigationCase[];
  strReports: StrReport[];
  ctrReports: CtrReport[];
  enterpriseRisks: EnterpriseRisk[];
  trainingPrograms: TrainingProgram[];
  trainingRecords: EmployeeTrainingRecord[];
  integrations: IntegrationSystem[];
  dataQualityIssues: DataQualityIssue[];
  auditEvents: AuditEvent[];
  notifications: NotificationItem[];
  savedReports: SavedAdHocReport[];

  // Actions
  addCustomer: (customer: Omit<Customer, 'id' | 'activity'>, initialBos?: Omit<BeneficialOwner, 'id' | 'customerId' | 'customerName' | 'history'>[]) => Customer;
  updateCustomer: (customer: Customer, auditAction?: string) => void;
  archiveCustomer: (customerId: string) => void;
  addRiskReview: (review: Omit<CustomerRiskReview, 'id'>) => void;

  updateKycCase: (kycId: string, patch: Partial<KycCase>, actionLabel: string, comment?: string) => void;
  escalateKycToEdd: (customerId: string, reason: string) => EddCase;

  createEddCase: (edd: Omit<EddCase, 'id' | 'createdAt' | 'comments'>) => EddCase;
  updateEddCase: (eddId: string, patch: Partial<EddCase>, comment?: string) => void;

  addBeneficialOwner: (bo: Omit<BeneficialOwner, 'id' | 'history'>) => void;
  updateBeneficialOwner: (boId: string, patch: Partial<BeneficialOwner>, changeDesc: string) => void;

  updateMonitoringRule: (ruleId: string, patch: Partial<MonitoringRule>) => void;
  runTransactionMonitoring: () => MonitoringRunSummary;

  runSimulatedScreening: (customerId: string, category: ScreeningCategory) => ScreeningRecord;
  updateScreeningRecord: (screeningId: string, status: ScreeningStatus, note?: string, createCase?: boolean) => void;
  addWatchlistEntry: (entry: Omit<WatchlistEntry, 'id' | 'addedDate'>) => void;
  toggleWatchlistEntry: (entryId: string) => void;
  toggleWatchlistSource: (listId: string) => void;

  updateAlert: (alertId: string, patch: Partial<Alert>, actionLabel: string, note?: string) => void;
  createCaseFromAlert: (alertId: string, investigator: string, priority?: InvestigationCase['priority']) => InvestigationCase | null;

  createInvestigationCase: (data: Omit<InvestigationCase, 'id' | 'openedDate' | 'timeline' | 'evidence' | 'notes'>) => InvestigationCase;
  updateInvestigationCase: (caseId: string, patch: Partial<InvestigationCase>, actionLabel: string) => void;
  addCaseNote: (caseId: string, content: string) => void;
  addCaseEvidence: (caseId: string, item: Omit<InvestigationCase['evidence'][number], 'id' | 'uploadedDate' | 'addedBy'>) => void;
  recommendStrFromCase: (caseId: string) => StrReport | null;

  createStrReport: (report: Omit<StrReport, 'id' | 'reference' | 'createdDate' | 'submissionHistory'>) => StrReport;
  updateStrReport: (strId: string, patch: Partial<StrReport>, historyStatus?: string, historyNote?: string) => void;
  createCtrReport: (report: Omit<CtrReport, 'id' | 'reference' | 'createdDate' | 'submissionHistory'>) => CtrReport;
  updateCtrReport: (ctrId: string, patch: Partial<CtrReport>, historyStatus?: string, historyNote?: string) => void;

  createEnterpriseRisk: (risk: Omit<EnterpriseRisk, 'id' | 'reviewHistory'>) => EnterpriseRisk;
  updateEnterpriseRisk: (riskId: string, patch: Partial<EnterpriseRisk>, reviewNote?: string) => void;

  createTrainingProgram: (prog: Omit<TrainingProgram, 'id'>) => void;
  assignTraining: (rec: Omit<EmployeeTrainingRecord, 'id'>) => void;
  updateTrainingRecord: (recId: string, patch: Partial<EmployeeTrainingRecord>) => void;

  simulateIntegrationSync: (integrationId: string, mode: 'success' | 'fail') => void;
  updateDataQualityIssue: (issueId: string, patch: Partial<DataQualityIssue>) => void;

  addUser: (user: Omit<UserAccount, 'id' | 'lastLogin' | 'avatarInitials'>) => void;
  updateUser: (userId: string, patch: Partial<UserAccount>) => void;
  updatePermission: (module: ModuleKey, role: UserRole, level: PermissionLevel) => void;
  updateSystemConfig: (patch: Partial<SystemConfig>) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  saveAdHocReport: (rep: Omit<SavedAdHocReport, 'id' | 'createdAt' | 'createdBy'>) => void;
  deleteAdHocReport: (id: string) => void;
  resetDemoData: () => void;
}

const AegisContext = createContext<AegisContextValue | null>(null);

export const useAegis = () => {
  const ctx = useContext(AegisContext);
  if (!ctx) throw new Error('useAegis must be used inside AegisProvider');
  return ctx;
};

export const AegisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialized, setInitialized] = useState(false);

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [permissions, setPermissions] = useState<RolePermissionMatrix>({} as RolePermissionMatrix);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>({} as SystemConfig);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [kycCases, setKycCases] = useState<KycCase[]>([]);
  const [eddCases, setEddCases] = useState<EddCase[]>([]);
  const [beneficialOwners, setBeneficialOwners] = useState<BeneficialOwner[]>([]);
  const [riskReviews, setRiskReviews] = useState<CustomerRiskReview[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monitoringRules, setMonitoringRules] = useState<MonitoringRule[]>([]);
  const [screeningRecords, setScreeningRecords] = useState<ScreeningRecord[]>([]);
  const [watchlistSources, setWatchlistSources] = useState<WatchlistSource[]>([]);
  const [watchlistEntries, setWatchlistEntries] = useState<WatchlistEntry[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [investigationCases, setInvestigationCases] = useState<InvestigationCase[]>([]);
  const [strReports, setStrReports] = useState<StrReport[]>([]);
  const [ctrReports, setCtrReports] = useState<CtrReport[]>([]);
  const [enterpriseRisks, setEnterpriseRisks] = useState<EnterpriseRisk[]>([]);
  const [trainingPrograms, setTrainingPrograms] = useState<TrainingProgram[]>([]);
  const [trainingRecords, setTrainingRecords] = useState<EmployeeTrainingRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationSystem[]>([]);
  const [dataQualityIssues, setDataQualityIssues] = useState<DataQualityIssue[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [savedReports, setSavedReports] = useState<SavedAdHocReport[]>([]);

  const loadAllFromStorage = useCallback(() => {
    ensureSeeded(false);
    setUsers(readStorage(STORAGE_KEYS.USERS, []));
    setPermissions(readStorage(STORAGE_KEYS.PERMISSIONS, {} as RolePermissionMatrix));
    setSystemConfig(readStorage(STORAGE_KEYS.SYSTEM_CONFIG, {} as SystemConfig));
    setCurrentUserId(readStorage<string | null>(STORAGE_KEYS.AUTH_USER_ID, null));
    setCustomers(readStorage(STORAGE_KEYS.CUSTOMERS, []));
    setKycCases(readStorage(STORAGE_KEYS.KYC_CASES, []));
    setEddCases(readStorage(STORAGE_KEYS.EDD_CASES, []));
    setBeneficialOwners(readStorage(STORAGE_KEYS.BENEFICIAL_OWNERS, []));
    setRiskReviews(readStorage(STORAGE_KEYS.RISK_REVIEWS, []));
    setTransactions(readStorage(STORAGE_KEYS.TRANSACTIONS, []));
    setMonitoringRules(readStorage(STORAGE_KEYS.MONITORING_RULES, []));
    setScreeningRecords(readStorage(STORAGE_KEYS.SCREENING_RECORDS, []));
    setWatchlistSources(readStorage(STORAGE_KEYS.WATCHLIST_SOURCES, []));
    setWatchlistEntries(readStorage(STORAGE_KEYS.WATCHLIST_ENTRIES, []));
    setAlerts(readStorage(STORAGE_KEYS.ALERTS, []));
    setInvestigationCases(readStorage(STORAGE_KEYS.INVESTIGATION_CASES, []));
    setStrReports(readStorage(STORAGE_KEYS.STR_REPORTS, []));
    setCtrReports(readStorage(STORAGE_KEYS.CTR_REPORTS, []));
    setEnterpriseRisks(readStorage(STORAGE_KEYS.ENTERPRISE_RISKS, []));
    setTrainingPrograms(readStorage(STORAGE_KEYS.TRAINING_PROGRAMS, []));
    setTrainingRecords(readStorage(STORAGE_KEYS.TRAINING_RECORDS, []));
    setIntegrations(readStorage(STORAGE_KEYS.INTEGRATIONS, []));
    setDataQualityIssues(readStorage(STORAGE_KEYS.DATA_QUALITY_ISSUES, []));
    setAuditEvents(readStorage(STORAGE_KEYS.AUDIT_EVENTS, []));
    setNotifications(readStorage(STORAGE_KEYS.NOTIFICATIONS, []));
    setSavedReports(readStorage(STORAGE_KEYS.SAVED_REPORTS, []));
    setInitialized(true);
  }, []);

  useEffect(() => {
    loadAllFromStorage();
  }, [loadAllFromStorage]);

  const currentUser = users.find((u) => u.id === currentUserId) || null;

  const logAudit = useCallback(
    (module: string, action: string, recordReference: string, previousValue: string, newValue: string) => {
      const event: AuditEvent = {
        id: generateId('AUD'),
        timestamp: new Date().toISOString(),
        user: currentUser?.name || 'System Demo User',
        role: currentUser ? ROLE_LABELS[currentUser.role] : 'System',
        module,
        action,
        recordReference,
        previousValue,
        newValue,
        ipAddress: '10.24.18.105',
      };
      setAuditEvents((prev) => {
        const next = [event, ...prev];
        writeStorage(STORAGE_KEYS.AUDIT_EVENTS, next);
        return next;
      });
    },
    [currentUser]
  );

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      const n: NotificationItem = {
        ...item,
        id: generateId('NOT'),
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        const next = [n, ...prev];
        writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
        return next;
      });
    },
    []
  );

  const login = (userId: string) => {
    setCurrentUserId(userId);
    writeStorage(STORAGE_KEYS.AUTH_USER_ID, userId);
    const u = users.find((x) => x.id === userId);
    if (u) {
      const now = new Date().toISOString();
      setUsers((prev) => {
        const next = prev.map((item) => (item.id === userId ? { ...item, lastLogin: now } : item));
        writeStorage(STORAGE_KEYS.USERS, next);
        return next;
      });
      const event: AuditEvent = {
        id: generateId('AUD'),
        timestamp: now,
        user: u.name,
        role: ROLE_LABELS[u.role],
        module: 'Authentication',
        action: 'Demo Session Login',
        recordReference: u.id,
        previousValue: 'Signed Out',
        newValue: 'Signed In',
        ipAddress: '10.24.18.105',
      };
      setAuditEvents((prev) => {
        const next = [event, ...prev];
        writeStorage(STORAGE_KEYS.AUDIT_EVENTS, next);
        return next;
      });
    }
  };

  const logout = () => {
    setCurrentUserId(null);
    writeStorage(STORAGE_KEYS.AUTH_USER_ID, null);
  };

  const getPermission = (module: ModuleKey): PermissionLevel => {
    if (!currentUser) return 'None';
    return permissions[module]?.[currentUser.role] || 'None';
  };

  const canEdit = (module: ModuleKey): boolean => {
    const level = getPermission(module);
    return level === 'Full' || level === 'Limited' || level === 'Assigned';
  };

  // --- Customer & KYC & EDD & BO ---
  const addCustomer = (
    data: Omit<Customer, 'id' | 'activity'>,
    initialBos?: Omit<BeneficialOwner, 'id' | 'customerId' | 'customerName' | 'history'>[]
  ): Customer => {
    const newCustomer: Customer = {
      ...data,
      id: generateId('CUS'),
      activity: [
        {
          id: generateId('ACT'),
          timestamp: new Date().toISOString(),
          actor: currentUser?.name || 'System',
          action: 'Customer Onboarded',
          details: `Profile created with ${data.riskRating} initial risk rating (${data.kycStatus} KYC).`,
        },
      ],
    };

    setCustomers((prev) => {
      const next = [newCustomer, ...prev];
      writeStorage(STORAGE_KEYS.CUSTOMERS, next);
      return next;
    });

    // Auto-create KYC Case
    const kyc: KycCase = {
      id: generateId('KYC'),
      customerId: newCustomer.id,
      customerName: newCustomer.name,
      customerType: newCustomer.type,
      assignedReviewer: 'Mutale Sichone',
      status: newCustomer.kycStatus,
      identityVerified: newCustomer.kycStatus === 'Verified',
      addressVerified: newCustomer.kycStatus === 'Verified',
      profileVerified: newCustomer.kycStatus === 'Verified',
      dueDate: newCustomer.nextReviewDate,
      lastUpdated: new Date().toISOString(),
      comments: 'Generated automatically during customer onboarding workflow.',
      timeline: [
        {
          id: generateId('KT'),
          timestamp: new Date().toISOString(),
          user: currentUser?.name || 'System',
          action: 'Onboarding KYC Created',
        },
      ],
    };
    setKycCases((prev) => {
      const next = [kyc, ...prev];
      writeStorage(STORAGE_KEYS.KYC_CASES, next);
      return next;
    });

    // Add Beneficial Owners if corporate/partnership
    if (initialBos && initialBos.length > 0) {
      const createdBos: BeneficialOwner[] = initialBos.map((b) => ({
        ...b,
        id: generateId('BO'),
        customerId: newCustomer.id,
        customerName: newCustomer.name,
        history: [
          {
            id: generateId('BH'),
            date: new Date().toISOString().slice(0, 10),
            user: currentUser?.name || 'System',
            change: 'Recorded during onboarding',
          },
        ],
      }));
      setBeneficialOwners((prev) => {
        const next = [...createdBos, ...prev];
        writeStorage(STORAGE_KEYS.BENEFICIAL_OWNERS, next);
        return next;
      });
    }

    // Auto-create EDD case if High or Critical risk
    if (newCustomer.riskRating === 'High' || newCustomer.riskRating === 'Critical' || newCustomer.isPip) {
      const edd: EddCase = {
        id: generateId('EDD'),
        customerId: newCustomer.id,
        customerName: newCustomer.name,
        riskCategory: newCustomer.riskRating,
        reason: newCustomer.isPip ? 'PIP status identified during onboarding' : `${newCustomer.riskRating} onboarding risk score (${newCustomer.riskScore})`,
        assignedOfficer: 'Mutale Sichone',
        reviewDeadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        status: 'Open',
        sourceOfFunds: 'Declared during onboarding — awaiting verification',
        sourceOfWealth: 'Pending supporting declaration',
        businessActivity: newCustomer.occupationOrIndustry,
        expectedTransactionBehavior: `Expected ${newCustomer.currency} ${newCustomer.expectedMonthlyVolume.toLocaleString()}/month`,
        geographicExposure: newCustomer.countryOfResidence,
        ownershipSummary: newCustomer.type === 'Individual' ? 'Individual sole holder' : 'See Beneficial Ownership tab',
        screeningFindings: 'Initial simulated screening queued',
        supportingDocs: newCustomer.documents.map((d) => d.documentType),
        comments: [],
        createdAt: new Date().toISOString(),
      };
      setEddCases((prev) => {
        const next = [edd, ...prev];
        writeStorage(STORAGE_KEYS.EDD_CASES, next);
        return next;
      });
    }

    logAudit('Customer Directory', 'Customer Created', newCustomer.id, 'None', `${newCustomer.name} (${newCustomer.riskRating})`);
    return newCustomer;
  };

  const updateCustomer = (updated: Customer, auditAction = 'Customer Updated') => {
    const prevCust = customers.find((c) => c.id === updated.id);
    setCustomers((prev) => {
      const next = prev.map((c) => (c.id === updated.id ? updated : c));
      writeStorage(STORAGE_KEYS.CUSTOMERS, next);
      return next;
    });
    logAudit(
      'Customer Directory',
      auditAction,
      updated.id,
      prevCust ? `${prevCust.riskRating} / ${prevCust.kycStatus}` : 'Previous',
      `${updated.riskRating} / ${updated.kycStatus}`
    );
  };

  const archiveCustomer = (customerId: string) => {
    setCustomers((prev) => {
      const next = prev.map((c) => (c.id === customerId ? { ...c, archived: true } : c));
      writeStorage(STORAGE_KEYS.CUSTOMERS, next);
      return next;
    });
    logAudit('Customer Directory', 'Customer Archived', customerId, 'Active', 'Archived');
  };

  const addRiskReview = (review: Omit<CustomerRiskReview, 'id'>) => {
    const fullReview: CustomerRiskReview = { ...review, id: generateId('RR') };
    setRiskReviews((prev) => {
      const next = [fullReview, ...prev];
      writeStorage(STORAGE_KEYS.RISK_REVIEWS, next);
      return next;
    });
    setCustomers((prev) => {
      const next = prev.map((c) =>
        c.id === review.customerId
          ? {
              ...c,
              riskRating: review.newRating,
              riskScore: review.score,
              lastReviewDate: review.reviewDate,
              nextReviewDate: review.nextReviewDate,
              riskFactors: review.factors,
              activity: [
                {
                  id: generateId('ACT'),
                  timestamp: new Date().toISOString(),
                  actor: review.reviewer,
                  action: 'Risk Review Completed',
                  details: `Rating ${review.previousRating} -> ${review.newRating} (Score ${review.score})`,
                },
                ...c.activity,
              ],
            }
          : c
      );
      writeStorage(STORAGE_KEYS.CUSTOMERS, next);
      return next;
    });
    logAudit('Customer Risk Reviews', 'Risk Rating Updated', review.customerId, review.previousRating, `${review.newRating} (${review.score})`);
  };

  const updateKycCase = (kycId: string, patch: Partial<KycCase>, actionLabel: string, comment?: string) => {
    let targetCustomerId = '';
    let prevStatus = '';
    setKycCases((prev) => {
      const next = prev.map((k) => {
        if (k.id !== kycId) return k;
        targetCustomerId = k.customerId;
        prevStatus = k.status;
        return {
          ...k,
          ...patch,
          lastUpdated: new Date().toISOString(),
          comments: comment ?? k.comments,
          timeline: [
            {
              id: generateId('KT'),
              timestamp: new Date().toISOString(),
              user: currentUser?.name || 'Compliance Officer',
              action: actionLabel,
              comment,
            },
            ...k.timeline,
          ],
        };
      });
      writeStorage(STORAGE_KEYS.KYC_CASES, next);
      return next;
    });

    if (patch.status && targetCustomerId) {
      setCustomers((prev) => {
        const next = prev.map((c) =>
          c.id === targetCustomerId
            ? {
                ...c,
                kycStatus: patch.status as KycStatus,
                lastReviewDate: new Date().toISOString().slice(0, 10),
                activity: [
                  {
                    id: generateId('ACT'),
                    timestamp: new Date().toISOString(),
                    actor: currentUser?.name || 'Compliance Officer',
                    action: `KYC ${actionLabel}`,
                    details: comment || `Status updated to ${patch.status}`,
                  },
                  ...c.activity,
                ],
              }
            : c
        );
        writeStorage(STORAGE_KEYS.CUSTOMERS, next);
        return next;
      });
      logAudit('KYC & CDD', actionLabel, kycId, prevStatus, patch.status);
    }
  };

  const escalateKycToEdd = (customerId: string, reason: string): EddCase => {
    const cust = customers.find((c) => c.id === customerId);
    const edd: EddCase = {
      id: generateId('EDD'),
      customerId,
      customerName: cust?.name || customerId,
      riskCategory: cust?.riskRating || 'High',
      reason,
      assignedOfficer: 'Mutale Sichone',
      reviewDeadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'Open',
      sourceOfFunds: 'Requires EDD verification',
      sourceOfWealth: 'Requires EDD verification',
      businessActivity: cust?.occupationOrIndustry || 'Unknown',
      expectedTransactionBehavior: cust ? `ZMW ${cust.expectedMonthlyVolume.toLocaleString()}/month` : 'Pending',
      geographicExposure: cust?.countryOfResidence || 'Zambia',
      ownershipSummary: cust?.type === 'Individual' ? 'Individual' : 'Refer to Beneficial Ownership registry',
      screeningFindings: 'Escalated from KYC review',
      supportingDocs: cust?.documents.map((d) => d.documentType) || [],
      comments: [],
      createdAt: new Date().toISOString(),
    };
    setEddCases((prev) => {
      const next = [edd, ...prev];
      writeStorage(STORAGE_KEYS.EDD_CASES, next);
      return next;
    });
    logAudit('EDD', 'Escalated from KYC to EDD', edd.id, customerId, reason);
    return edd;
  };

  const createEddCase = (data: Omit<EddCase, 'id' | 'createdAt' | 'comments'>): EddCase => {
    const edd: EddCase = {
      ...data,
      id: generateId('EDD'),
      createdAt: new Date().toISOString(),
      comments: [],
    };
    setEddCases((prev) => {
      const next = [edd, ...prev];
      writeStorage(STORAGE_KEYS.EDD_CASES, next);
      return next;
    });
    logAudit('EDD', 'EDD Case Created', edd.id, 'None', edd.status);
    return edd;
  };

  const updateEddCase = (eddId: string, patch: Partial<EddCase>, comment?: string) => {
    const existing = eddCases.find((e) => e.id === eddId);
    setEddCases((prev) => {
      const next = prev.map((e) => {
        if (e.id !== eddId) return e;
        const comments = comment
          ? [
              {
                id: generateId('EC'),
                user: currentUser?.name || 'Compliance Officer',
                timestamp: new Date().toISOString(),
                text: comment,
              },
              ...e.comments,
            ]
          : e.comments;
        return { ...e, ...patch, comments };
      });
      writeStorage(STORAGE_KEYS.EDD_CASES, next);
      return next;
    });
    if (patch.status && existing) {
      logAudit('EDD', `EDD ${patch.status}`, eddId, existing.status, patch.status);
    }
  };

  const addBeneficialOwner = (bo: Omit<BeneficialOwner, 'id' | 'history'>) => {
    const newBo: BeneficialOwner = {
      ...bo,
      id: generateId('BO'),
      history: [
        {
          id: generateId('BH'),
          date: new Date().toISOString().slice(0, 10),
          user: currentUser?.name || 'Compliance Officer',
          change: `Added ${bo.ownershipPercentage}% ${bo.controlRelationship}`,
        },
      ],
    };
    setBeneficialOwners((prev) => {
      const next = [newBo, ...prev];
      writeStorage(STORAGE_KEYS.BENEFICIAL_OWNERS, next);
      return next;
    });
    logAudit('Beneficial Ownership', 'BO Added', newBo.id, 'None', `${newBo.ownerName} (${newBo.ownershipPercentage}%)`);
  };

  const updateBeneficialOwner = (boId: string, patch: Partial<BeneficialOwner>, changeDesc: string) => {
    setBeneficialOwners((prev) => {
      const next = prev.map((b) =>
        b.id === boId
          ? {
              ...b,
              ...patch,
              history: [
                {
                  id: generateId('BH'),
                  date: new Date().toISOString().slice(0, 10),
                  user: currentUser?.name || 'Compliance Officer',
                  change: changeDesc,
                },
                ...b.history,
              ],
            }
          : b
      );
      writeStorage(STORAGE_KEYS.BENEFICIAL_OWNERS, next);
      return next;
    });
    logAudit('Beneficial Ownership', 'BO Updated', boId, 'Previous', changeDesc);
  };

  // --- Transaction Monitoring ---
  const updateMonitoringRule = (ruleId: string, patch: Partial<MonitoringRule>) => {
    const prevRule = monitoringRules.find((r) => r.id === ruleId);
    setMonitoringRules((prev) => {
      const next = prev.map((r) =>
        r.id === ruleId ? { ...r, ...patch, lastUpdated: new Date().toISOString().slice(0, 10) } : r
      );
      writeStorage(STORAGE_KEYS.MONITORING_RULES, next);
      return next;
    });
    logAudit('Transaction Monitoring', 'Monitoring Rule Updated', ruleId, prevRule?.name || ruleId, JSON.stringify(patch));
  };

  const runTransactionMonitoring = (): MonitoringRunSummary => {
    const activeRules = monitoringRules.filter((r) => r.enabled);
    const createdAlerts: Alert[] = [];
    const existingKeys = new Set(
      alerts
        .filter((a) => a.relatedTransactionId && a.monitoringRuleId)
        .map((a) => `${a.relatedTransactionId}::${a.monitoringRuleId}`)
    );

    const updatedTxns = [...transactions];

    activeRules.forEach((rule) => {
      transactions.forEach((tx, txIdx) => {
        const key = `${tx.id}::${rule.id}`;
        if (existingKeys.has(key)) return;

        let matched = false;
        let reason = '';
        const cust = customers.find((c) => c.id === tx.customerId);

        if (rule.category === 'Structuring' && tx.type === 'Cash Deposit') {
          if (tx.amountZmwEquivalent >= rule.thresholdAmount && tx.amountZmwEquivalent < systemConfig.ctrThresholdZmw) {
            matched = true;
            reason = `Simulated Structuring Hit: Cash deposit ZMW ${tx.amountZmwEquivalent.toLocaleString()} falls in near-CTR band.`;
          }
        } else if (rule.category === 'High-Risk Jurisdiction') {
          const hrCountries = rule.highRiskCountries || systemConfig.highRiskJurisdictions;
          if (
            (hrCountries.includes(tx.originCountry) || hrCountries.includes(tx.destinationCountry)) &&
            tx.amountZmwEquivalent >= rule.thresholdAmount
          ) {
            matched = true;
            reason = `Simulated Jurisdiction Hit: Transfer involves ${tx.originCountry !== 'Zambia' ? tx.originCountry : tx.destinationCountry}.`;
          }
        } else if (rule.category === 'Volume Anomaly' && cust) {
          if (tx.amountZmwEquivalent > cust.expectedMonthlyVolume * 1.5 && tx.amountZmwEquivalent >= rule.thresholdAmount) {
            matched = true;
            reason = `Simulated Volume Anomaly: Transaction exceeds 150% of customer's expected monthly volume.`;
          }
        } else if (rule.category === 'Cash Activity' && (tx.type === 'Cash Deposit' || tx.type === 'Cash Withdrawal')) {
          if (tx.amountZmwEquivalent >= rule.thresholdAmount) {
            matched = true;
            reason = `Simulated Cash Spike: Cash transaction ZMW ${tx.amountZmwEquivalent.toLocaleString()} >= threshold ZMW ${rule.thresholdAmount.toLocaleString()}.`;
          }
        } else if (rule.category === 'Behavioral Deviation' && cust?.isPip && tx.type === 'Wire Transfer') {
          if (tx.amountZmwEquivalent >= rule.thresholdAmount) {
            matched = true;
            reason = `Simulated PIP Wire Alert: PIP outbound/inbound wire ZMW ${tx.amountZmwEquivalent.toLocaleString()}.`;
          }
        }

        if (matched) {
          existingKeys.add(key);
          const alert: Alert = {
            id: generateId('ALT'),
            type: 'Transaction Monitoring',
            customerId: tx.customerId,
            customerName: tx.customerName,
            relatedTransactionId: tx.id,
            monitoringRuleId: rule.id,
            monitoringRuleName: rule.name,
            riskLevel: rule.riskLevel,
            riskScore: rule.riskLevel === 'Critical' ? 90 : rule.riskLevel === 'High' ? 76 : 58,
            triggerReason: reason,
            indicators: [rule.category, `Rule ${rule.id}`],
            createdDate: new Date().toISOString(),
            dueDate: new Date(Date.now() + 24 * 3600000).toISOString(),
            assignedAnalyst: 'Unassigned',
            status: 'Open',
            timeline: [
              {
                id: generateId('AT'),
                timestamp: new Date().toISOString(),
                user: 'Simulated Rule Engine',
                action: `Triggered by ${rule.name}`,
              },
            ],
          };
          createdAlerts.push(alert);

          updatedTxns[txIdx] = {
            ...tx,
            status: tx.status === 'Cleared' ? 'Flagged' : tx.status,
            monitoringRuleId: tx.monitoringRuleId || rule.id,
            monitoringRuleName: tx.monitoringRuleName || rule.name,
            flagReasons: tx.flagReasons.includes(reason) ? tx.flagReasons : [...tx.flagReasons, reason],
          };
        }
      });
    });

    if (createdAlerts.length > 0) {
      setAlerts((prev) => {
        const next = [...createdAlerts, ...prev];
        writeStorage(STORAGE_KEYS.ALERTS, next);
        return next;
      });
      setTransactions(updatedTxns);
      writeStorage(STORAGE_KEYS.TRANSACTIONS, updatedTxns);
      setMonitoringRules((prev) => {
        const next = prev.map((r) => {
          const hits = createdAlerts.filter((a) => a.monitoringRuleId === r.id).length;
          return hits > 0 ? { ...r, hitsCount: r.hitsCount + hits } : r;
        });
        writeStorage(STORAGE_KEYS.MONITORING_RULES, next);
        return next;
      });
      pushNotification({
        title: `Monitoring Run Generated ${createdAlerts.length} Alert(s)`,
        message: `Simulated rule engine evaluated ${transactions.length} transactions across ${activeRules.length} active rules.`,
        category: 'Alert',
        severity: 'warning',
        linkTo: '/alerts',
      });
    }

    logAudit(
      'Transaction Monitoring',
      'Simulated Monitoring Run Executed',
      `${activeRules.length} Rules`,
      `${transactions.length} Txns`,
      `${createdAlerts.length} New Alerts`
    );

    return {
      evaluatedTransactions: transactions.length,
      rulesApplied: activeRules.length,
      newAlertsCreated: createdAlerts.length,
      alerts: createdAlerts,
    };
  };

  // --- Screening & Watchlists ---
  const runSimulatedScreening = (customerId: string, category: ScreeningCategory): ScreeningRecord => {
    const cust = customers.find((c) => c.id === customerId);
    const custName = cust?.name || customerId;
    const matchedWl = watchlistEntries.find((w) =>
      custName.toLowerCase().includes(w.entityName.toLowerCase().split(' ')[0])
    );

    const score = matchedWl ? 91 : cust?.riskRating === 'Critical' ? 83 : cust?.riskRating === 'High' ? 74 : 52;
    const status: ScreeningStatus = score >= 75 ? 'Potential Match' : 'False Positive';
    const riskLevel: RiskRating = score >= 88 ? 'Critical' : score >= 75 ? 'High' : 'Low';

    const rec: ScreeningRecord = {
      id: generateId('SCR'),
      customerId,
      customerName: custName,
      screeningType: category,
      matchedEntity: matchedWl
        ? `${matchedWl.entityName} (Demo Match)`
        : `${custName.split(' ')[0]} Demo Watchlist Candidate`,
      matchedEntityAliases: [],
      matchedEntityCountry: matchedWl?.country || cust?.countryOfResidence || 'Zambia',
      sourceList:
        matchedWl?.listName ||
        (category === 'PIP Screening'
          ? 'Zambia Domestic PIP & Local Watchlist (Demo)'
          : category === 'Adverse Media Screening'
          ? 'Simulated Adverse Media Feed (Demo)'
          : 'OFAC SDN & Consolidated Sanctions (Demo)'),
      matchScore: score,
      nameSimilarity: Math.min(99, score + 4),
      countryMatch: Boolean(matchedWl || cust?.countryOfResidence !== 'Zambia'),
      riskLevel,
      screeningDate: new Date().toISOString(),
      status,
      assignedOfficer: currentUser?.name || 'Sepiso Kaluba',
      matchingFields: matchedWl ? ['Name', 'Identifier', 'Country'] : ['Name Token Similarity'],
      notes: [],
      previousDecisions: [],
    };

    setScreeningRecords((prev) => {
      const next = [rec, ...prev];
      writeStorage(STORAGE_KEYS.SCREENING_RECORDS, next);
      return next;
    });

    if (status === 'Potential Match') {
      const newAlert: Alert = {
        id: generateId('ALT'),
        type:
          category === 'PIP Screening'
            ? 'PIP Screening'
            : category === 'Adverse Media Screening'
            ? 'Adverse Media'
            : 'Sanctions Screening',
        customerId,
        customerName: custName,
        relatedScreeningId: rec.id,
        riskLevel,
        riskScore: score,
        triggerReason: `Simulated ${category} produced ${score}% match against ${rec.sourceList}.`,
        indicators: ['Simulated Screening Hit', rec.sourceList],
        createdDate: new Date().toISOString(),
        dueDate: new Date(Date.now() + 24 * 3600000).toISOString(),
        assignedAnalyst: 'Sepiso Kaluba',
        status: 'Open',
        timeline: [{ id: generateId('AT'), timestamp: new Date().toISOString(), user: 'Screening Engine', action: 'Alert Generated' }],
      };
      setAlerts((prev) => {
        const next = [newAlert, ...prev];
        writeStorage(STORAGE_KEYS.ALERTS, next);
        return next;
      });
    }

    logAudit('Sanctions Screening', `Simulated ${category}`, rec.id, 'None', `${status} (${score}%)`);
    return rec;
  };

  const updateScreeningRecord = (
    screeningId: string,
    status: ScreeningStatus,
    note?: string,
    createCase = false
  ) => {
    const existing = screeningRecords.find((s) => s.id === screeningId);
    setScreeningRecords((prev) => {
      const next = prev.map((s) => {
        if (s.id !== screeningId) return s;
        return {
          ...s,
          status,
          notes: note
            ? [
                {
                  id: generateId('SN'),
                  user: currentUser?.name || 'Compliance Officer',
                  timestamp: new Date().toISOString(),
                  text: note,
                },
                ...s.notes,
              ]
            : s.notes,
          previousDecisions: [`${status} by ${currentUser?.name || 'Officer'} (${new Date().toISOString().slice(0, 10)})`, ...s.previousDecisions],
        };
      });
      writeStorage(STORAGE_KEYS.SCREENING_RECORDS, next);
      return next;
    });

    if (existing) {
      logAudit('Sanctions Screening', `Match Marked ${status}`, screeningId, existing.status, status);
      if (createCase || (status === 'Confirmed Match' && systemConfig.enableAutoCaseOnConfirmedSanction)) {
        const newCase = createInvestigationCase({
          title: `${existing.customerName} — ${existing.screeningType} (${status})`,
          customerId: existing.customerId,
          customerName: existing.customerName,
          caseType: existing.screeningType === 'PIP Screening' ? 'PIP Exposure' : existing.screeningType === 'Adverse Media Screening' ? 'Adverse Media' : 'Sanctions Match',
          description: `Escalated from screening record ${existing.id} (${existing.matchScore}% match on ${existing.sourceList}). ${note || ''}`,
          riskLevel: existing.riskLevel,
          priority: existing.riskLevel === 'Critical' ? 'Critical' : 'High',
          assignedInvestigator: 'Kabwe Lungu',
          dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
          status: 'Assigned',
          linkedAlertIds: [],
          linkedTransactionIds: [],
          suspiciousIndicators: [`${existing.screeningType} ${existing.matchScore}%`, existing.sourceList],
          relatedEntities: [existing.matchedEntity],
        });
        pushNotification({
          title: 'Investigation Case Created from Screening',
          message: `${newCase.id} opened for ${existing.customerName}.`,
          category: 'Case',
          severity: 'warning',
          linkTo: `/investigations/${newCase.id}`,
        });
      }
    }
  };

  const addWatchlistEntry = (entry: Omit<WatchlistEntry, 'id' | 'addedDate'>) => {
    const full: WatchlistEntry = {
      ...entry,
      id: generateId('WLE'),
      addedDate: new Date().toISOString().slice(0, 10),
    };
    setWatchlistEntries((prev) => {
      const next = [full, ...prev];
      writeStorage(STORAGE_KEYS.WATCHLIST_ENTRIES, next);
      return next;
    });
    logAudit('Watchlist Management', 'Watchlist Entry Added', full.id, 'None', full.entityName);
  };

  const toggleWatchlistEntry = (entryId: string) => {
    setWatchlistEntries((prev) => {
      const next = prev.map((e) => (e.id === entryId ? { ...e, active: !e.active } : e));
      writeStorage(STORAGE_KEYS.WATCHLIST_ENTRIES, next);
      return next;
    });
    logAudit('Watchlist Management', 'Watchlist Entry Toggled', entryId, 'Toggled', 'Updated active state');
  };

  const toggleWatchlistSource = (listId: string) => {
    setWatchlistSources((prev) => {
      const next = prev.map((w) =>
        w.id === listId
          ? { ...w, enabled: !w.enabled, updateStatus: (!w.enabled ? 'Up to Date' : 'Disabled') as WatchlistSource['updateStatus'] }
          : w
      );
      writeStorage(STORAGE_KEYS.WATCHLIST_SOURCES, next);
      return next;
    });
    logAudit('Watchlist Management', 'Watchlist Source Toggled', listId, 'Previous', 'Updated enabled state');
  };

  // --- Alerts & Investigations ---
  const updateAlert = (alertId: string, patch: Partial<Alert>, actionLabel: string, note?: string) => {
    const existing = alerts.find((a) => a.id === alertId);
    setAlerts((prev) => {
      const next = prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              ...patch,
              timeline: [
                {
                  id: generateId('AT'),
                  timestamp: new Date().toISOString(),
                  user: currentUser?.name || 'Analyst',
                  action: actionLabel,
                  notes: note,
                },
                ...a.timeline,
              ],
            }
          : a
      );
      writeStorage(STORAGE_KEYS.ALERTS, next);
      return next;
    });
    logAudit('Alert Management', actionLabel, alertId, existing?.status || 'Open', patch.status || patch.assignedAnalyst || actionLabel);
  };

  const createCaseFromAlert = (
    alertId: string,
    investigator: string,
    priority: InvestigationCase['priority'] = 'High'
  ): InvestigationCase | null => {
    const alert = alerts.find((a) => a.id === alertId);
    if (!alert) return null;

    const newCase = createInvestigationCase({
      title: `${alert.customerName} — ${alert.type} Investigation`,
      customerId: alert.customerId,
      customerName: alert.customerName,
      caseType:
        alert.type === 'Sanctions Screening'
          ? 'Sanctions Match'
          : alert.type === 'PIP Screening'
          ? 'PIP Exposure'
          : alert.type === 'Adverse Media'
          ? 'Adverse Media'
          : alert.monitoringRuleName?.includes('Structuring')
          ? 'Structuring / Smurfing'
          : 'Unusual Cross-Border Wire',
      description: `Investigation initiated from Alert ${alert.id}. Trigger: ${alert.triggerReason}`,
      riskLevel: alert.riskLevel,
      priority,
      assignedInvestigator: investigator || 'Kabwe Lungu',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: investigator && investigator !== 'Unassigned' ? 'Assigned' : 'New',
      linkedAlertIds: [alert.id],
      linkedTransactionIds: alert.relatedTransactionId ? [alert.relatedTransactionId] : [],
      suspiciousIndicators: alert.indicators,
      relatedEntities: [],
    });

    updateAlert(alertId, { status: 'Escalated', linkedCaseId: newCase.id }, `Escalated to Case ${newCase.id}`);
    return newCase;
  };

  const createInvestigationCase = (
    data: Omit<InvestigationCase, 'id' | 'openedDate' | 'timeline' | 'evidence' | 'notes'>
  ): InvestigationCase => {
    const newCase: InvestigationCase = {
      ...data,
      id: generateId('CASE'),
      openedDate: new Date().toISOString().slice(0, 10),
      evidence: [],
      notes: [],
      timeline: [
        {
          id: generateId('CT'),
          timestamp: new Date().toISOString(),
          user: currentUser?.name || 'Compliance Officer',
          action: 'Investigation Case Created',
        },
      ],
    };
    setInvestigationCases((prev) => {
      const next = [newCase, ...prev];
      writeStorage(STORAGE_KEYS.INVESTIGATION_CASES, next);
      return next;
    });
    logAudit('Investigations', 'Case Created', newCase.id, 'None', newCase.title);
    return newCase;
  };

  const updateInvestigationCase = (caseId: string, patch: Partial<InvestigationCase>, actionLabel: string) => {
    const existing = investigationCases.find((c) => c.id === caseId);
    setInvestigationCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              ...patch,
              timeline: [
                {
                  id: generateId('CT'),
                  timestamp: new Date().toISOString(),
                  user: currentUser?.name || 'Investigator',
                  action: actionLabel,
                },
                ...c.timeline,
              ],
            }
          : c
      );
      writeStorage(STORAGE_KEYS.INVESTIGATION_CASES, next);
      return next;
    });
    logAudit('Investigations', actionLabel, caseId, existing?.status || '', patch.status || actionLabel);
  };

  const addCaseNote = (caseId: string, content: string) => {
    setInvestigationCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              notes: [
                {
                  id: generateId('CN'),
                  user: currentUser?.name || 'Analyst',
                  role: currentUser ? ROLE_LABELS[currentUser.role] : 'Analyst',
                  timestamp: new Date().toISOString(),
                  content,
                },
                ...c.notes,
              ],
            }
          : c
      );
      writeStorage(STORAGE_KEYS.INVESTIGATION_CASES, next);
      return next;
    });
    logAudit('Investigations', 'Investigation Note Added', caseId, 'Notes', 'New note added');
  };

  const addCaseEvidence = (
    caseId: string,
    item: Omit<InvestigationCase['evidence'][number], 'id' | 'uploadedDate' | 'addedBy'>
  ) => {
    setInvestigationCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              evidence: [
                {
                  ...item,
                  id: generateId('EV'),
                  uploadedDate: new Date().toISOString().slice(0, 10),
                  addedBy: currentUser?.name || 'Analyst',
                },
                ...c.evidence,
              ],
            }
          : c
      );
      writeStorage(STORAGE_KEYS.INVESTIGATION_CASES, next);
      return next;
    });
    logAudit('Investigations', 'Evidence Attached', caseId, 'Evidence', item.title);
  };

  const recommendStrFromCase = (caseId: string): StrReport | null => {
    const c = investigationCases.find((x) => x.id === caseId);
    if (!c) return null;
    const cust = customers.find((x) => x.id === c.customerId);
    const linkedTxns = transactions.filter((t) => c.linkedTransactionIds.includes(t.id));
    const totalAmt = linkedTxns.reduce((sum, t) => sum + t.amountZmwEquivalent, 0);

    const str = createStrReport({
      customerId: c.customerId,
      customerName: c.customerName,
      accountNumbers: cust?.accountNumbers || ['100450000001'],
      relatedCaseId: c.id,
      suspiciousActivityType: c.caseType,
      riskLevel: c.riskLevel,
      amountInvolved: totalAmt || cust?.expectedMonthlyVolume || 0,
      currency: 'ZMW',
      transactionRefs: c.linkedTransactionIds,
      narrative: `${c.description}\n\nSuspicious Indicators:\n- ${c.suspiciousIndicators.join('\n- ')}`,
      reportingRationale: c.conclusion || `Recommended for STR escalation from investigation ${c.id}.`,
      relatedEntities: c.relatedEntities.join(', ') || 'None specified',
      supportingEvidence: c.evidence.map((e) => e.fileRef),
      reportingOfficer: currentUser?.name || 'Mutale Sichone',
      internalReviewNotes: 'Generated from Investigation Case workflow.',
      approvalStatus: 'Draft',
      submissionStatus: 'Not Submitted',
    });

    updateInvestigationCase(
      caseId,
      { recommendedAction: 'Recommend STR', linkedStrId: str.reference, status: 'Pending Review' },
      `Recommended STR (${str.reference})`
    );
    return str;
  };

  // --- STR & CTR Reporting ---
  const createStrReport = (
    data: Omit<StrReport, 'id' | 'reference' | 'createdDate' | 'submissionHistory'>
  ): StrReport => {
    const ref = `STR-2026-${String(strReports.length + 1).padStart(3, '0')}`;
    const str: StrReport = {
      ...data,
      id: generateId('STR'),
      reference: ref,
      createdDate: new Date().toISOString().slice(0, 10),
      submissionHistory: [
        {
          id: generateId('SH'),
          timestamp: new Date().toISOString(),
          user: currentUser?.name || 'Officer',
          status: data.approvalStatus,
          notes: 'STR record created (Demo)',
        },
      ],
    };
    setStrReports((prev) => {
      const next = [str, ...prev];
      writeStorage(STORAGE_KEYS.STR_REPORTS, next);
      return next;
    });
    logAudit('STR Reporting', 'STR Created', str.reference, 'None', str.approvalStatus);
    return str;
  };

  const updateStrReport = (strId: string, patch: Partial<StrReport>, historyStatus?: string, historyNote?: string) => {
    const existing = strReports.find((s) => s.id === strId);
    setStrReports((prev) => {
      const next = prev.map((s) => {
        if (s.id !== strId) return s;
        const submissionHistory = historyStatus
          ? [
              {
                id: generateId('SH'),
                timestamp: new Date().toISOString(),
                user: currentUser?.name || 'Officer',
                status: historyStatus,
                notes: historyNote || '',
              },
              ...s.submissionHistory,
            ]
          : s.submissionHistory;
        return { ...s, ...patch, submissionHistory };
      });
      writeStorage(STORAGE_KEYS.STR_REPORTS, next);
      return next;
    });
    if (existing) {
      logAudit(
        'STR Reporting',
        historyStatus || 'STR Updated',
        existing.reference,
        `${existing.approvalStatus} / ${existing.submissionStatus}`,
        `${patch.approvalStatus || existing.approvalStatus} / ${patch.submissionStatus || existing.submissionStatus}`
      );
    }
  };

  const createCtrReport = (
    data: Omit<CtrReport, 'id' | 'reference' | 'createdDate' | 'submissionHistory'>
  ): CtrReport => {
    const ref = `CTR-2026-${String(101 + ctrReports.length)}`;
    const ctr: CtrReport = {
      ...data,
      id: generateId('CTR'),
      reference: ref,
      createdDate: new Date().toISOString().slice(0, 10),
      submissionHistory: [
        {
          id: generateId('CSH'),
          timestamp: new Date().toISOString(),
          user: currentUser?.name || 'Officer',
          status: data.approvalStatus,
          notes: 'CTR record created (Demo)',
        },
      ],
    };
    setCtrReports((prev) => {
      const next = [ctr, ...prev];
      writeStorage(STORAGE_KEYS.CTR_REPORTS, next);
      return next;
    });
    logAudit('CTR Reporting', 'CTR Created', ctr.reference, 'None', ctr.approvalStatus);
    return ctr;
  };

  const updateCtrReport = (ctrId: string, patch: Partial<CtrReport>, historyStatus?: string, historyNote?: string) => {
    const existing = ctrReports.find((c) => c.id === ctrId);
    setCtrReports((prev) => {
      const next = prev.map((c) => {
        if (c.id !== ctrId) return c;
        const submissionHistory = historyStatus
          ? [
              {
                id: generateId('CSH'),
                timestamp: new Date().toISOString(),
                user: currentUser?.name || 'Officer',
                status: historyStatus,
                notes: historyNote || '',
              },
              ...c.submissionHistory,
            ]
          : c.submissionHistory;
        return { ...c, ...patch, submissionHistory };
      });
      writeStorage(STORAGE_KEYS.CTR_REPORTS, next);
      return next;
    });
    if (existing) {
      logAudit('CTR Reporting', historyStatus || 'CTR Updated', existing.reference, existing.submissionStatus, patch.submissionStatus || patch.approvalStatus || 'Updated');
    }
  };

  // --- Enterprise Risk Management ---
  const createEnterpriseRisk = (data: Omit<EnterpriseRisk, 'id' | 'reviewHistory'>): EnterpriseRisk => {
    const risk: EnterpriseRisk = {
      ...data,
      id: generateId('RSK'),
      reviewHistory: [
        {
          id: generateId('RH'),
          date: new Date().toISOString().slice(0, 10),
          reviewer: currentUser?.name || 'Risk Manager',
          summary: 'Initial enterprise risk assessment logged.',
        },
      ],
    };
    setEnterpriseRisks((prev) => {
      const next = [risk, ...prev];
      writeStorage(STORAGE_KEYS.ENTERPRISE_RISKS, next);
      return next;
    });
    logAudit('Enterprise Risk', 'Risk Created', risk.id, 'None', `${risk.title} (${risk.inherentRisk})`);
    return risk;
  };

  const updateEnterpriseRisk = (riskId: string, patch: Partial<EnterpriseRisk>, reviewNote?: string) => {
    const existing = enterpriseRisks.find((r) => r.id === riskId);
    setEnterpriseRisks((prev) => {
      const next = prev.map((r) => {
        if (r.id !== riskId) return r;
        const reviewHistory = reviewNote
          ? [
              {
                id: generateId('RH'),
                date: new Date().toISOString().slice(0, 10),
                reviewer: currentUser?.name || 'Risk Manager',
                summary: reviewNote,
              },
              ...r.reviewHistory,
            ]
          : r.reviewHistory;
        return { ...r, ...patch, reviewHistory };
      });
      writeStorage(STORAGE_KEYS.ENTERPRISE_RISKS, next);
      return next;
    });
    logAudit('Enterprise Risk', 'Risk Updated', riskId, existing?.status || '', patch.status || reviewNote || 'Assessment updated');
  };

  // --- Training ---
  const createTrainingProgram = (prog: Omit<TrainingProgram, 'id'>) => {
    const full: TrainingProgram = { ...prog, id: generateId('TRN') };
    setTrainingPrograms((prev) => {
      const next = [full, ...prev];
      writeStorage(STORAGE_KEYS.TRAINING_PROGRAMS, next);
      return next;
    });
    logAudit('Training', 'Program Created', full.id, 'None', full.title);
  };

  const assignTraining = (rec: Omit<EmployeeTrainingRecord, 'id'>) => {
    const full: EmployeeTrainingRecord = { ...rec, id: generateId('TR') };
    setTrainingRecords((prev) => {
      const next = [full, ...prev];
      writeStorage(STORAGE_KEYS.TRAINING_RECORDS, next);
      return next;
    });
    logAudit('Training', 'Training Assigned', full.id, 'None', `${full.employeeName} -> ${full.programTitle}`);
  };

  const updateTrainingRecord = (recId: string, patch: Partial<EmployeeTrainingRecord>) => {
    setTrainingRecords((prev) => {
      const next = prev.map((r) => (r.id === recId ? { ...r, ...patch } : r));
      writeStorage(STORAGE_KEYS.TRAINING_RECORDS, next);
      return next;
    });
    logAudit('Training', 'Completion Updated', recId, 'Previous', patch.status || 'Updated');
  };

  // --- Integrations & Data Quality ---
  const simulateIntegrationSync = (integrationId: string, mode: 'success' | 'fail') => {
    const now = new Date().toISOString();
    setIntegrations((prev) => {
      const next = prev.map((sys) => {
        if (sys.id !== integrationId) return sys;
        const recs = mode === 'success' ? Math.floor(250 + Math.random() * 1200) : Math.floor(100 + Math.random() * 300);
        const failed = mode === 'success' ? 0 : Math.floor(5 + Math.random() * 18);
        return {
          ...sys,
          status: mode === 'success' ? ('Healthy' as const) : ('Failed' as const),
          lastSync: now,
          recordsProcessed: sys.recordsProcessed + recs,
          failedRecords: mode === 'success' ? 0 : failed,
          syncHistory: [
            {
              id: generateId('SY'),
              timestamp: now,
              status: mode === 'success' ? ('Success' as const) : ('Failed' as const),
              records: recs,
              failed,
              durationMs: mode === 'success' ? 1120 : 4320,
              message:
                mode === 'success'
                  ? `Simulated synchronization completed cleanly (${recs} records).`
                  : `Simulated connection timeout / schema mismatch (${failed} failed records).`,
            },
            ...sys.syncHistory,
          ],
        };
      });
      writeStorage(STORAGE_KEYS.INTEGRATIONS, next);
      return next;
    });
    if (mode === 'fail') {
      pushNotification({
        title: `Integration Sync Failed (${integrationId})`,
        message: 'Simulated integration failure triggered for operational review.',
        category: 'Integration',
        severity: 'critical',
        linkTo: '/integrations',
      });
    }
    logAudit('Integrations', `Simulated Sync (${mode})`, integrationId, 'Previous', mode.toUpperCase());
  };

  const updateDataQualityIssue = (issueId: string, patch: Partial<DataQualityIssue>) => {
    setDataQualityIssues((prev) => {
      const next = prev.map((dq) => (dq.id === issueId ? { ...dq, ...patch } : dq));
      writeStorage(STORAGE_KEYS.DATA_QUALITY_ISSUES, next);
      return next;
    });
    logAudit('Data Quality', 'Issue Updated', issueId, 'Open', patch.status || 'Updated');
  };

  // --- Admin & Config ---
  const addUser = (u: Omit<UserAccount, 'id' | 'lastLogin' | 'avatarInitials'>) => {
    const initials = u.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
    const newUser: UserAccount = {
      ...u,
      id: generateId('USR'),
      lastLogin: 'Never',
      avatarInitials: initials || 'US',
    };
    setUsers((prev) => {
      const next = [newUser, ...prev];
      writeStorage(STORAGE_KEYS.USERS, next);
      return next;
    });
    logAudit('User Management', 'User Created', newUser.id, 'None', `${newUser.name} (${ROLE_LABELS[newUser.role]})`);
  };

  const updateUser = (userId: string, patch: Partial<UserAccount>) => {
    const existing = users.find((u) => u.id === userId);
    setUsers((prev) => {
      const next = prev.map((u) => (u.id === userId ? { ...u, ...patch } : u));
      writeStorage(STORAGE_KEYS.USERS, next);
      return next;
    });
    logAudit('User Management', 'User Updated', userId, existing?.role || '', patch.role || patch.status || 'Updated');
  };

  const updatePermission = (module: ModuleKey, role: UserRole, level: PermissionLevel) => {
    const prevLevel = permissions[module]?.[role] || 'None';
    setPermissions((prev) => {
      const next: RolePermissionMatrix = {
        ...prev,
        [module]: {
          ...prev[module],
          [role]: level,
        },
      };
      writeStorage(STORAGE_KEYS.PERMISSIONS, next);
      return next;
    });
    logAudit('Roles & Permissions', 'Permission Matrix Updated', `${module}.${role}`, prevLevel, level);
  };

  const updateSystemConfig = (patch: Partial<SystemConfig>) => {
    setSystemConfig((prev) => {
      const next = { ...prev, ...patch };
      writeStorage(STORAGE_KEYS.SYSTEM_CONFIG, next);
      return next;
    });
    logAudit('System Configuration', 'Configuration Saved', 'SYS-CONFIG', 'Previous', Object.keys(patch).join(', '));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
  };

  const saveAdHocReport = (rep: Omit<SavedAdHocReport, 'id' | 'createdAt' | 'createdBy'>) => {
    const full: SavedAdHocReport = {
      ...rep,
      id: generateId('REP'),
      createdAt: new Date().toISOString().slice(0, 10),
      createdBy: currentUser?.name || 'Compliance User',
    };
    setSavedReports((prev) => {
      const next = [full, ...prev];
      writeStorage(STORAGE_KEYS.SAVED_REPORTS, next);
      return next;
    });
    logAudit('Ad Hoc Reports', 'Report Saved', full.id, 'None', full.name);
  };

  const deleteAdHocReport = (id: string) => {
    setSavedReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      writeStorage(STORAGE_KEYS.SAVED_REPORTS, next);
      return next;
    });
  };

  const resetDemoData = () => {
    const keepUser = currentUserId;
    clearAegisStorage();
    ensureSeeded(true);
    if (keepUser) {
      writeStorage(STORAGE_KEYS.AUTH_USER_ID, keepUser);
    }
    loadAllFromStorage();
  };

  if (!initialized) return null;

  return (
    <AegisContext.Provider
      value={{
        currentUser,
        login,
        logout,
        getPermission,
        canEdit,
        users,
        permissions,
        systemConfig,
        customers,
        kycCases,
        eddCases,
        beneficialOwners,
        riskReviews,
        transactions,
        monitoringRules,
        screeningRecords,
        watchlistSources,
        watchlistEntries,
        alerts,
        investigationCases,
        strReports,
        ctrReports,
        enterpriseRisks,
        trainingPrograms,
        trainingRecords,
        integrations,
        dataQualityIssues,
        auditEvents,
        notifications,
        savedReports,
        addCustomer,
        updateCustomer,
        archiveCustomer,
        addRiskReview,
        updateKycCase,
        escalateKycToEdd,
        createEddCase,
        updateEddCase,
        addBeneficialOwner,
        updateBeneficialOwner,
        updateMonitoringRule,
        runTransactionMonitoring,
        runSimulatedScreening,
        updateScreeningRecord,
        addWatchlistEntry,
        toggleWatchlistEntry,
        toggleWatchlistSource,
        updateAlert,
        createCaseFromAlert,
        createInvestigationCase,
        updateInvestigationCase,
        addCaseNote,
        addCaseEvidence,
        recommendStrFromCase,
        createStrReport,
        updateStrReport,
        createCtrReport,
        updateCtrReport,
        createEnterpriseRisk,
        updateEnterpriseRisk,
        createTrainingProgram,
        assignTraining,
        updateTrainingRecord,
        simulateIntegrationSync,
        updateDataQualityIssue,
        addUser,
        updateUser,
        updatePermission,
        updateSystemConfig,
        markNotificationRead,
        markAllNotificationsRead,
        saveAdHocReport,
        deleteAdHocReport,
        resetDemoData,
      }}
    >
      {children}
    </AegisContext.Provider>
  );
};
