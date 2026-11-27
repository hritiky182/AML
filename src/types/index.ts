export type UserRole =
  | 'compliance_admin'
  | 'aml_officer'
  | 'investigation_analyst'
  | 'risk_manager'
  | 'relationship_manager'
  | 'auditor';

export type PermissionLevel = 'Full' | 'Limited' | 'Assigned' | 'View' | 'None';

export type ModuleKey =
  | 'dashboard'
  | 'customers'
  | 'kyc'
  | 'edd'
  | 'beneficial_ownership'
  | 'transaction_monitoring'
  | 'screening'
  | 'alerts'
  | 'investigations'
  | 'reporting'
  | 'risk_management'
  | 'training'
  | 'reports_analytics'
  | 'integrations'
  | 'audit'
  | 'administration';

export type RolePermissionMatrix = Record<ModuleKey, Record<UserRole, PermissionLevel>>;

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  status: 'Active' | 'Inactive';
  lastLogin: string;
  title: string;
  avatarInitials: string;
}

export type CustomerType = 'Individual' | 'Corporate' | 'Partnership' | 'Other Organization';
export type RiskRating = 'Low' | 'Medium' | 'High' | 'Critical';
export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type KycStatus = 'Pending' | 'Verified' | 'Incomplete' | 'Expired' | 'Failed' | 'Under Review';

export interface CustomerDocument {
  id: string;
  documentType: string;
  referenceNumber: string;
  uploadedDate: string;
  expiryDate?: string;
  status: 'Verified' | 'Pending' | 'Expired' | 'Failed';
  notes?: string;
}

export interface CustomerRiskReview {
  id: string;
  customerId: string;
  reviewDate: string;
  nextReviewDate: string;
  previousRating: RiskRating;
  newRating: RiskRating;
  score: number;
  factors: string[];
  reviewer: string;
  notes: string;
  status: 'Completed' | 'Scheduled' | 'Overdue';
}

export interface CustomerActivityEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface Customer {
  id: string;
  name: string;
  type: CustomerType;
  segment: 'Retail' | 'Private Banking' | 'SME' | 'Corporate' | 'Cross-Border Trade' | 'NGO / Trust';
  nationality: string;
  countryOfResidence: string;
  onboardingDate: string;
  riskRating: RiskRating;
  riskScore: number;
  kycStatus: KycStatus;
  lastReviewDate: string;
  nextReviewDate: string;
  relationshipManager: string;
  email: string;
  phone: string;
  address: string;
  idNumber: string;
  accountNumbers: string[];
  occupationOrIndustry: string;
  expectedMonthlyVolume: number;
  currency: string;
  isPip: boolean;
  pipCategory?: string;
  archived: boolean;
  documents: CustomerDocument[];
  riskFactors: string[];
  activity: CustomerActivityEvent[];
}

export interface KycCase {
  id: string;
  customerId: string;
  customerName: string;
  customerType: CustomerType;
  assignedReviewer: string;
  status: KycStatus;
  identityVerified: boolean;
  addressVerified: boolean;
  profileVerified: boolean;
  dueDate: string;
  lastUpdated: string;
  comments: string;
  timeline: { id: string; timestamp: string; user: string; action: string; comment?: string }[];
}

export type EddStatus = 'Open' | 'In Review' | 'Awaiting Documents' | 'Escalated' | 'Approved' | 'Rejected';

export interface EddCase {
  id: string;
  customerId: string;
  customerName: string;
  riskCategory: RiskRating;
  reason: string;
  assignedOfficer: string;
  reviewDeadline: string;
  status: EddStatus;
  sourceOfFunds: string;
  sourceOfWealth: string;
  businessActivity: string;
  expectedTransactionBehavior: string;
  geographicExposure: string;
  ownershipSummary: string;
  screeningFindings: string;
  supportingDocs: string[];
  comments: { id: string; user: string; timestamp: string; text: string }[];
  finalDecision?: string;
  createdAt: string;
}

export interface BeneficialOwner {
  id: string;
  customerId: string;
  customerName: string;
  ownerName: string;
  entityType: 'Individual' | 'Holding Company';
  parentOwnerId?: string;
  level: number;
  ownershipPercentage: number;
  controlRelationship: string;
  nationality: string;
  idNumber: string;
  verificationStatus: 'Verified' | 'Pending' | 'Failed' | 'Expired';
  riskRating: RiskRating;
  isPip: boolean;
  notes: string;
  history: { id: string; date: string; user: string; change: string }[];
}

export type TransactionType = 'Wire Transfer' | 'Cash Deposit' | 'Cash Withdrawal' | 'RTGS' | 'Mobile Money' | 'Cheque' | 'FX Trade';

export interface Transaction {
  id: string;
  date: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  type: TransactionType;
  amount: number;
  currency: string;
  amountZmwEquivalent: number;
  counterparty: string;
  counterpartyAccount: string;
  originCountry: string;
  destinationCountry: string;
  channel: 'Branch' | 'Online Banking' | 'SWIFT' | 'ATM' | 'Mobile App';
  monitoringRuleId?: string;
  monitoringRuleName?: string;
  riskScore: number;
  riskLevel: RiskRating;
  status: 'Cleared' | 'Flagged' | 'Pending Review' | 'Under Investigation' | 'Escalated';
  flagReasons: string[];
  narrative: string;
}

export interface MonitoringRule {
  id: string;
  name: string;
  category: 'Structuring' | 'Volume Anomaly' | 'High-Risk Jurisdiction' | 'Cash Activity' | 'Rapid Movement' | 'Behavioral Deviation';
  description: string;
  riskLevel: RiskRating;
  segment: string;
  thresholdAmount: number;
  thresholdCount?: number;
  windowHours?: number;
  highRiskCountries?: string[];
  enabled: boolean;
  lastUpdated: string;
  hitsCount: number;
}

export type ScreeningCategory = 'Sanctions Screening' | 'PIP Screening' | 'Adverse Media Screening' | 'Local Watchlist Screening';
export type ScreeningStatus = 'Potential Match' | 'Confirmed Match' | 'False Positive' | 'Pending Review' | 'Escalated';

export interface ScreeningRecord {
  id: string;
  customerId: string;
  customerName: string;
  screeningType: ScreeningCategory;
  matchedEntity: string;
  matchedEntityAliases: string[];
  matchedEntityCountry: string;
  matchedEntityDob?: string;
  sourceList: string;
  matchScore: number;
  nameSimilarity: number;
  dobSimilarity?: number;
  countryMatch: boolean;
  riskLevel: RiskRating;
  screeningDate: string;
  status: ScreeningStatus;
  assignedOfficer: string;
  matchingFields: string[];
  notes: { id: string; user: string; timestamp: string; text: string }[];
  previousDecisions: string[];
}

export interface WatchlistSource {
  id: string;
  name: string;
  category: 'OFAC' | 'United Nations' | 'European Union' | 'Bank of Zambia' | 'Local Watchlists' | 'Internal Watchlists';
  sourceProvider: string;
  recordCount: number;
  lastUpdated: string;
  updateStatus: 'Up to Date' | 'Simulated Sync Pending' | 'Disabled';
  enabled: boolean;
  description: string;
  updateHistory: { id: string; date: string; summary: string; recordsAdded: number }[];
}

export interface WatchlistEntry {
  id: string;
  listId: string;
  listName: string;
  entityName: string;
  entityType: 'Individual' | 'Organization';
  category: 'Sanctions' | 'PIP' | 'Adverse Media' | 'Internal Blocklist';
  country: string;
  identifier: string;
  reason: string;
  addedDate: string;
  active: boolean;
}

export type AlertType = 'Transaction Monitoring' | 'Sanctions Screening' | 'PIP Screening' | 'Adverse Media' | 'Customer Risk Review';
export type AlertStatus = 'Open' | 'In Review' | 'Escalated' | 'False Positive' | 'Closed';

export interface Alert {
  id: string;
  type: AlertType;
  customerId: string;
  customerName: string;
  relatedTransactionId?: string;
  relatedScreeningId?: string;
  monitoringRuleId?: string;
  monitoringRuleName?: string;
  riskLevel: RiskRating;
  riskScore: number;
  triggerReason: string;
  indicators: string[];
  createdDate: string;
  dueDate: string;
  assignedAnalyst: string;
  status: AlertStatus;
  linkedCaseId?: string;
  timeline: { id: string; timestamp: string; user: string; action: string; notes?: string }[];
}

export type CaseStatus = 'New' | 'Assigned' | 'Under Investigation' | 'Pending Review' | 'Escalated' | 'Resolved' | 'Closed';

export interface EvidenceItem {
  id: string;
  title: string;
  category: 'Bank Statement' | 'ID Document' | 'SWIFT Message' | 'Corporate Registry' | 'Screening Output' | 'Interview Note';
  description: string;
  uploadedDate: string;
  addedBy: string;
  fileRef: string;
}

export interface CaseNote {
  id: string;
  user: string;
  role: string;
  timestamp: string;
  content: string;
}

export interface InvestigationCase {
  id: string;
  title: string;
  customerId: string;
  customerName: string;
  caseType: 'Structuring / Smurfing' | 'Sanctions Match' | 'PIP Exposure' | 'Unusual Cross-Border Wire' | 'Trade-Based ML' | 'Adverse Media';
  description: string;
  riskLevel: RiskRating;
  priority: PriorityLevel;
  assignedInvestigator: string;
  openedDate: string;
  dueDate: string;
  status: CaseStatus;
  linkedAlertIds: string[];
  linkedTransactionIds: string[];
  suspiciousIndicators: string[];
  relatedEntities: string[];
  evidence: EvidenceItem[];
  notes: CaseNote[];
  conclusion?: string;
  recommendedAction?: 'No Further Action' | 'Enhanced Monitoring' | 'Recommend STR' | 'Account Restriction' | 'Exit Relationship';
  reviewerComments?: string;
  linkedStrId?: string;
  timeline: { id: string; timestamp: string; user: string; action: string }[];
}

export type ReportApprovalStatus = 'Draft' | 'Pending Review' | 'Pending Approval' | 'Approved' | 'Returned for Correction';
export type ReportSubmissionStatus = 'Not Submitted' | 'Ready for Submission' | 'Submitted (Simulated)' | 'Rejected';

export interface StrReport {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  accountNumbers: string[];
  relatedCaseId: string;
  suspiciousActivityType: string;
  riskLevel: RiskRating;
  amountInvolved: number;
  currency: string;
  transactionRefs: string[];
  narrative: string;
  reportingRationale: string;
  relatedEntities: string;
  supportingEvidence: string[];
  createdDate: string;
  reportingOfficer: string;
  reviewer?: string;
  internalReviewNotes: string;
  approvalStatus: ReportApprovalStatus;
  submissionStatus: ReportSubmissionStatus;
  submissionHistory: { id: string; timestamp: string; user: string; status: string; notes: string }[];
}

export interface CtrReport {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  transactionRefs: string[];
  totalAmount: number;
  currency: string;
  reportingPeriod: string;
  transactionDate: string;
  branchOrChannel: string;
  reportingOfficer: string;
  createdDate: string;
  approvalStatus: ReportApprovalStatus;
  submissionStatus: ReportSubmissionStatus;
  notes: string;
  submissionHistory: { id: string; timestamp: string; user: string; status: string; notes: string }[];
}

export type EnterpriseRiskCategory = 'Cyber Risk' | 'Operational Risk' | 'Credit Risk' | 'Financial Risk';

export interface MitigationAction {
  id: string;
  action: string;
  owner: string;
  dueDate: string;
  status: 'Not Started' | 'In Progress' | 'Completed' | 'Overdue';
  progress: number;
}

export interface EnterpriseRisk {
  id: string;
  title: string;
  category: EnterpriseRiskCategory;
  businessUnit: string;
  description: string;
  rootCause: string;
  potentialImpact: string;
  likelihood: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  inherentScore: number;
  inherentRisk: RiskRating;
  existingControls: string;
  controlEffectiveness: 'Strong' | 'Adequate' | 'Partial' | 'Weak';
  residualLikelihood: 1 | 2 | 3 | 4 | 5;
  residualImpact: 1 | 2 | 3 | 4 | 5;
  residualScore: number;
  residualRisk: RiskRating;
  riskOwner: string;
  status: 'Open' | 'Mitigating' | 'Monitored' | 'Closed';
  reviewDate: string;
  mitigationActions: MitigationAction[];
  reviewHistory: { id: string; date: string; reviewer: string; summary: string }[];
}

export type TargetAudience = 'Frontline Employees' | 'Compliance Team' | 'Management' | 'Board / Senior Management';

export interface TrainingProgram {
  id: string;
  title: string;
  category: 'AML/CTF Fundamentals' | 'KYC & CDD' | 'Sanctions' | 'Transaction Monitoring' | 'STR/SAR Reporting' | 'Governance & Board';
  targetAudience: TargetAudience;
  durationHours: number;
  mandatory: boolean;
  frequency: 'Annual' | 'Onboarding' | 'Semi-Annual' | 'Ad Hoc';
  dueDate: string;
  description: string;
}

export interface EmployeeTrainingRecord {
  id: string;
  employeeName: string;
  department: string;
  roleTitle: string;
  audience: TargetAudience;
  programId: string;
  programTitle: string;
  assignedDate: string;
  dueDate: string;
  completionDate?: string;
  status: 'Completed' | 'In Progress' | 'Pending' | 'Overdue';
  assessmentScore?: number;
  certificateRef?: string;
}

export interface IntegrationSystem {
  id: string;
  name: string;
  category: 'Core Banking' | 'CRM' | 'Payment Systems' | 'BI & Analytics' | 'Data Exchange' | 'Cybersecurity & Data Protection';
  mode: 'Real-time Event Stream (Simulated)' | 'Scheduled Batch API (Simulated)' | 'SFTP / ISO 20022 Feed (Simulated)';
  status: 'Healthy' | 'Degraded' | 'Failed';
  lastSync: string;
  recordsProcessed: number;
  failedRecords: number;
  endpointPlaceholder: string;
  dataMappingSummary: string[];
  syncHistory: { id: string; timestamp: string; status: 'Success' | 'Failed'; records: number; failed: number; durationMs: number; message: string }[];
}

export interface DataQualityIssue {
  id: string;
  recordType: 'Customer' | 'Transaction' | 'Beneficial Owner' | 'KYC Document';
  recordReference: string;
  recordName: string;
  issueCategory: 'Missing Required Field' | 'Invalid Document' | 'Duplicate Record' | 'Failed Validation' | 'Incomplete Profile';
  severity: RiskRating;
  detectedDate: string;
  assignedUser: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  resolutionNote?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  module: string;
  action: string;
  recordReference: string;
  previousValue: string;
  newValue: string;
  ipAddress: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'Alert' | 'Case' | 'Review' | 'Report' | 'Integration' | 'Training';
  severity: 'info' | 'warning' | 'critical';
  timestamp: string;
  read: boolean;
  linkTo: string;
}

export interface SystemConfig {
  lowRiskMaxScore: number;
  mediumRiskMaxScore: number;
  highRiskMaxScore: number;
  ctrThresholdZmw: number;
  structuringWindowHours: number;
  highRiskReviewMonths: number;
  mediumRiskReviewMonths: number;
  lowRiskReviewMonths: number;
  alertSlaHoursCritical: number;
  alertSlaHoursHigh: number;
  enableAutoCaseOnConfirmedSanction: boolean;
  enableEmailDigestSimulation: boolean;
  highRiskJurisdictions: string[];
  institutionName: string;
  reportingCurrency: string;
}

export interface SavedAdHocReport {
  id: string;
  name: string;
  dataset: 'customers' | 'transactions' | 'alerts' | 'investigations' | 'strReports' | 'ctrReports' | 'enterpriseRisks' | 'trainingRecords';
  fields: string[];
  filterField?: string;
  filterValue?: string;
  sortField?: string;
  sortDir: 'asc' | 'desc';
  createdAt: string;
  createdBy: string;
}
