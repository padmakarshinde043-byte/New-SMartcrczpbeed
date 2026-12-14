export type AdminLevel = 'cluster' | 'taluka';

export type StudioMode = 'data_collection' | 'dashboard_report';

export type SchoolTypeOption =
  | 'जिल्हा परिषद शाळा'
  | 'खाजगी अनुदानित'
  | 'खाजगी विनाअनुदानित'
  | 'इंग्लिश स्कूल'
  | 'नगरपालिका / मनपा शाळा'
  | 'आश्रमशाळा / इतर';

export interface VisibilityConfig {
  showOfficerName: boolean;
  showMobile: boolean;
  showEmail: boolean;
  showLocation: boolean;
  showStudentTotals: boolean;
}

export interface OfficerProfile {
  level: AdminLevel;
  taluka: string;
  clusterName: string;
  officerName: string;
  designation: string;
  whatsappMobile: string;
  email: string;
  manualTotalSchools: number;
  manualTotalBoys: number;
  manualTotalGirls: number;
  visibility: VisibilityConfig;
  updatedAt: string;
}

export interface SchoolRecord {
  id: string;
  srNo: number;
  taluka: string;
  cluster: string;
  udise: string;
  schoolNameEn: string;
  schoolType: string;
  classesRange: string;
  hmName: string;
  mobile: string;
  email: string;
  teacherCount: number;
  boys: number;
  girls: number;
}

export interface TeacherRecord {
  id: string;
  srNo: number;
  taluka: string;
  cluster: string;
  udise: string;
  schoolName: string;
  teacherName: string;
  designation: string;
  mobile: string;
  email: string;
}

export type ColumnFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'dropdown'
  | 'yesno'
  | 'mobile'
  | 'class_grade';

export interface StudioColumn {
  id: string;
  name: string;
  type: ColumnFieldType;
  opts: string[];
  req: boolean;
}

export type FormulaKind = 'add' | 'percent' | 'multiply';

export interface SmartFormula {
  id: string;
  label: string;
  kind: FormulaKind;
  colA: string;
  colB: string;
  rate: number;
}

export interface ThemeOption {
  hex: string;
  accent: string;
  name: string;
}

export interface StudioProjectConfig {
  id: string;
  mode: StudioMode;
  title: string;
  sub: string;
  purpose: string;
  theme: ThemeOption;
  headerPosition: 'below' | 'above' | 'right';
  logoDataUrl: string;
  // Mode 1 options
  dataSource: 'master_cascading' | 'open_entry';
  includeTeacherSelector: boolean;
  upsertEnabled: boolean;
  pendingTrackerEnabled: boolean;
  totalRowEnabled: boolean;
  reportPinEnabled: boolean;
  reportPinValue: string;
  waReminderMsg: string;
  cols: StudioColumn[];
  formulas: SmartFormula[];
  // Mode 2 options
  reportKpiEnabled: boolean;
  reportGroupByEnabled: boolean;
  defaultGroupByField: string;
  schoolUdiseDrilldownEnabled: boolean;
  factorFilterEnabled: boolean;
  factorFilterColumns: string[];
  showBoysGirlsSplit: boolean;
  sourceSheetTabName: string;
}

export interface SavedDraft {
  id: string;
  title: string;
  mode: StudioMode;
  updatedAt: string;
  config: StudioProjectConfig;
}

export type OfficerDesignation =
  | 'गटशिक्षणाधिकारी'
  | 'शिक्षण विस्तार अधिकारी'
  | 'केंद्रप्रमुख';

export interface PreLoginInfo {
  fullName: string;
  mobile: string;
  designation: OfficerDesignation;
}

export interface UserAccountDoc {
  uid: string;
  email: string;
  displayName?: string;
  mobile?: string;
  designation?: string;
  role: 'user';
  masterSheetId?: string;
  masterSheetTitle?: string;
  setupCompleted: boolean;
  lastSyncedAt?: string;
  lastLoginAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  details: string[];
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => Promise<void> | void;
}
