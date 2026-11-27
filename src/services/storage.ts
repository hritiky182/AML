export const STORAGE_PREFIX = 'aegis_compliance_v1_';

export const STORAGE_KEYS = {
  SEEDED: `${STORAGE_PREFIX}seeded`,
  AUTH_USER_ID: `${STORAGE_PREFIX}auth_user_id`,
  USERS: `${STORAGE_PREFIX}users`,
  PERMISSIONS: `${STORAGE_PREFIX}permissions`,
  CUSTOMERS: `${STORAGE_PREFIX}customers`,
  KYC_CASES: `${STORAGE_PREFIX}kyc_cases`,
  EDD_CASES: `${STORAGE_PREFIX}edd_cases`,
  BENEFICIAL_OWNERS: `${STORAGE_PREFIX}beneficial_owners`,
  RISK_REVIEWS: `${STORAGE_PREFIX}risk_reviews`,
  TRANSACTIONS: `${STORAGE_PREFIX}transactions`,
  MONITORING_RULES: `${STORAGE_PREFIX}monitoring_rules`,
  SCREENING_RECORDS: `${STORAGE_PREFIX}screening_records`,
  WATCHLIST_SOURCES: `${STORAGE_PREFIX}watchlist_sources`,
  WATCHLIST_ENTRIES: `${STORAGE_PREFIX}watchlist_entries`,
  ALERTS: `${STORAGE_PREFIX}alerts`,
  INVESTIGATION_CASES: `${STORAGE_PREFIX}investigation_cases`,
  STR_REPORTS: `${STORAGE_PREFIX}str_reports`,
  CTR_REPORTS: `${STORAGE_PREFIX}ctr_reports`,
  ENTERPRISE_RISKS: `${STORAGE_PREFIX}enterprise_risks`,
  TRAINING_PROGRAMS: `${STORAGE_PREFIX}training_programs`,
  TRAINING_RECORDS: `${STORAGE_PREFIX}training_records`,
  INTEGRATIONS: `${STORAGE_PREFIX}integrations`,
  DATA_QUALITY_ISSUES: `${STORAGE_PREFIX}data_quality_issues`,
  AUDIT_EVENTS: `${STORAGE_PREFIX}audit_events`,
  NOTIFICATIONS: `${STORAGE_PREFIX}notifications`,
  SYSTEM_CONFIG: `${STORAGE_PREFIX}system_config`,
  SAVED_REPORTS: `${STORAGE_PREFIX}saved_reports`,
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to persist to localStorage:', key, err);
  }
}

export function clearAegisStorage(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch (err) {
    console.error('Failed to clear storage:', err);
  }
}
