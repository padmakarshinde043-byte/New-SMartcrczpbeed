import { StudioProjectConfig, ThemeOption } from '../types';
import { makeId } from './digits';

export const THEME_OPTIONS: ThemeOption[] = [
  { hex: '#0f172a', accent: '#fbbf24', name: 'Official Navy Slate' },
  { hex: '#1e3a8a', accent: '#93c5fd', name: 'Administrative Indigo' },
  { hex: '#064e3b', accent: '#fde047', name: 'Forest Gov Green' },
  { hex: '#334155', accent: '#f59e0b', name: 'Classic Charcoal' },
];

export interface StudioTemplatePreset {
  id: string;
  mode: 'data_collection' | 'dashboard_report';
  label: string;
  description: string;
  patch: Partial<StudioProjectConfig>;
}

export const STUDIO_TEMPLATES: StudioTemplatePreset[] = [
  {
    id: 'tpl_pat_mdm',
    mode: 'data_collection',
    label: 'दैनंदिन / मासिक पट व MDM संकलन',
    description: 'शाळा निवडताच UDISE आपोआप भरेल + मुले/मुली ऑटो बेरीज + प्रलंबित शाळा WhatsApp ट्रॅकर.',
    patch: {
      mode: 'data_collection',
      title: 'मासिक शालेय पटसंख्या व पोषण आहार अहवाल',
      dataSource: 'master_cascading',
      includeTeacherSelector: false,
      upsertEnabled: true,
      pendingTrackerEnabled: true,
      totalRowEnabled: true,
      cols: [
        { id: makeId('col'), name: 'मुले पटसंख्या', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'मुली पटसंख्या', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'MDM लाभार्थी संख्या', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'अहवाल दिनांक', type: 'date', opts: [], req: true },
      ],
      formulas: [
        {
          id: makeId('frm'),
          label: 'एकूण पटसंख्या',
          kind: 'add',
          colA: 'मुले पटसंख्या',
          colB: 'मुली पटसंख्या',
          rate: 0,
        },
      ],
    },
  },
  {
    id: 'tpl_gunvatta',
    mode: 'data_collection',
    label: 'इयत्तानिहाय गुणवत्ता व अध्ययन स्तर नोंद',
    description: 'इयत्ता ड्रॉपडाऊन, मुले-मुली स्वतंत्र प्रगत विद्यार्थी संख्या व टक्केवारी गणना.',
    patch: {
      mode: 'data_collection',
      title: 'इयत्तानिहाय विद्यार्थी गुणवत्ता व वाचन-गणित स्तर संकलन',
      dataSource: 'master_cascading',
      includeTeacherSelector: true,
      upsertEnabled: false,
      pendingTrackerEnabled: true,
      totalRowEnabled: true,
      cols: [
        {
          id: makeId('col'),
          name: 'इयत्ता',
          type: 'class_grade',
          opts: ['1 ली', '2 री', '3 री', '4 थी', '5 वी', '6 वी', '7 वी', '8 वी'],
          req: true,
        },
        { id: makeId('col'), name: 'एकूण मुले', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'एकूण मुली', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'प्रगत मुले', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'प्रगत मुली', type: 'number', opts: [], req: true },
        {
          id: makeId('col'),
          name: 'स्तर शेरा',
          type: 'dropdown',
          opts: ['अ श्रेणी', 'ब श्रेणी', 'क श्रेणी'],
          req: true,
        },
      ],
      formulas: [
        {
          id: makeId('frm'),
          label: 'एकूण विद्यार्थी',
          kind: 'add',
          colA: 'एकूण मुले',
          colB: 'एकूण मुली',
          rate: 0,
        },
        {
          id: makeId('frm'),
          label: 'एकूण प्रगत विद्यार्थी',
          kind: 'add',
          colA: 'प्रगत मुले',
          colB: 'प्रगत मुली',
          rate: 0,
        },
      ],
    },
  },
  {
    id: 'tpl_facilities',
    mode: 'data_collection',
    label: 'भौतिक सुविधा व शिक्षक स्थिती सर्वेक्षण',
    description: 'पिण्याचे पाणी, स्वच्छतागृह, इंटरनेट, वर्गखोल्या व शिक्षकांची उपलब्धता संकलन.',
    patch: {
      mode: 'data_collection',
      title: 'शाळा भौतिक सुविधा व पायाभूत सोयी सर्वेक्षण',
      dataSource: 'master_cascading',
      includeTeacherSelector: false,
      upsertEnabled: true,
      pendingTrackerEnabled: true,
      totalRowEnabled: true,
      cols: [
        { id: makeId('col'), name: 'सुस्थितीत वर्गखोल्या', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'पिण्याच्या पाण्याची सुविधा', type: 'yesno', opts: [], req: true },
        { id: makeId('col'), name: 'मुलींचे स्वतंत्र स्वच्छतागृह', type: 'yesno', opts: [], req: true },
        { id: makeId('col'), name: 'डिजिटल / इंटरनेट सुविधा', type: 'yesno', opts: [], req: true },
        {
          id: makeId('col'),
          name: 'इमारत सद्यस्थिती',
          type: 'dropdown',
          opts: ['उत्तम', 'किरकोळ दुरुस्ती आवश्यक', 'निर्लेखन / नवीन बांधकाम आवश्यक'],
          req: true,
        },
      ],
      formulas: [],
    },
  },
  {
    id: 'tpl_blank_collect',
    mode: 'data_collection',
    label: 'कोरा कस्टम डेटा संकलन (Blank)',
    description: 'तुमच्या गरजेनुसार स्वतःचे रकाने व गणना तयार करण्यासाठी कोरा साचा.',
    patch: {
      mode: 'data_collection',
      title: 'कस्टम शालेय माहिती संकलन पोर्टल',
      dataSource: 'master_cascading',
      includeTeacherSelector: false,
      upsertEnabled: true,
      pendingTrackerEnabled: true,
      totalRowEnabled: true,
      cols: [
        { id: makeId('col'), name: 'मुले संख्या', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'मुली संख्या', type: 'number', opts: [], req: true },
        { id: makeId('col'), name: 'शेरा / विशेष नोंद', type: 'text', opts: [], req: false },
      ],
      formulas: [],
    },
  },
  {
    id: 'tpl_crc_dashboard',
    mode: 'dashboard_report',
    label: 'संपूर्ण केंद्र / तालुका डॅशबोर्ड व UDISE रिपोर्ट',
    description: 'गटानुसार चार्ट, UDISE नुसार स्वतंत्र शाळा प्रोफाइल व प्रकार/इयत्तानिहाय फॅक्टर रिपोर्ट.',
    patch: {
      mode: 'dashboard_report',
      title: 'केंद्र / तालुका शालेय डेटा इंटरप्रिटेशन व रिपोर्ट डॅशबोर्ड',
      reportKpiEnabled: true,
      reportGroupByEnabled: true,
      defaultGroupByField: 'शाळा प्रकार',
      schoolUdiseDrilldownEnabled: true,
      factorFilterEnabled: true,
      factorFilterColumns: ['तालुका', 'केंद्र', 'शाळा प्रकार', 'इयत्ता'],
      showBoysGirlsSplit: true,
      sourceSheetTabName: 'Responses',
    },
  },
  {
    id: 'tpl_type_analysis',
    mode: 'dashboard_report',
    label: 'शाळा प्रकारनिहाय व मुले-मुली तुलनात्मक रिपोर्ट',
    description: 'इंग्लिश स्कूल, जि.प. शाळा, खाजगी अनुदानित इ. नुसार स्वतंत्र मुले-मुली आकडेवारी व प्रिंट.',
    patch: {
      mode: 'dashboard_report',
      title: 'शाळा प्रकारनिहाय पटसंख्या व गुणवत्ता इंटरप्रिटेशन अहवाल',
      reportKpiEnabled: true,
      reportGroupByEnabled: true,
      defaultGroupByField: 'केंद्र',
      schoolUdiseDrilldownEnabled: true,
      factorFilterEnabled: true,
      factorFilterColumns: ['शाळा प्रकार', 'केंद्र', 'तालुका'],
      showBoysGirlsSplit: true,
      sourceSheetTabName: 'Responses',
    },
  },
];

export function createDefaultStudioConfig(
  taluka: string,
  clusterName: string,
  level: 'cluster' | 'taluka'
): StudioProjectConfig {
  const subParts = [];
  if (level === 'cluster' && clusterName) subParts.push(`समूह साधन केंद्र ${clusterName}`);
  if (taluka) subParts.push(`ता. ${taluka}`);
  return {
    id: makeId('proj'),
    mode: 'data_collection',
    title: 'मासिक शालेय पटसंख्या व पोषण आहार अहवाल',
    sub: subParts.join(', ') || 'पंचायत समिती शिक्षण विभाग',
    purpose: '',
    theme: THEME_OPTIONS[0],
    headerPosition: 'below',
    logoDataUrl: '',
    dataSource: 'master_cascading',
    includeTeacherSelector: false,
    upsertEnabled: true,
    pendingTrackerEnabled: true,
    totalRowEnabled: true,
    reportPinEnabled: false,
    reportPinValue: '2026',
    waReminderMsg: 'नमस्कार, कृपया आपल्या शाळेची माहिती पोर्टलवर त्वरित भरावी.',
    cols: [
      { id: makeId('col'), name: 'मुले पटसंख्या', type: 'number', opts: [], req: true },
      { id: makeId('col'), name: 'मुली पटसंख्या', type: 'number', opts: [], req: true },
      { id: makeId('col'), name: 'MDM लाभार्थी संख्या', type: 'number', opts: [], req: true },
      { id: makeId('col'), name: 'अहवाल दिनांक', type: 'date', opts: [], req: true },
    ],
    formulas: [
      {
        id: makeId('frm'),
        label: 'एकूण पटसंख्या',
        kind: 'add',
        colA: 'मुले पटसंख्या',
        colB: 'मुली पटसंख्या',
        rate: 0,
      },
    ],
    reportKpiEnabled: true,
    reportGroupByEnabled: true,
    defaultGroupByField: 'शाळा प्रकार',
    schoolUdiseDrilldownEnabled: true,
    factorFilterEnabled: true,
    factorFilterColumns: ['तालुका', 'केंद्र', 'शाळा प्रकार', 'इयत्ता'],
    showBoysGirlsSplit: true,
    sourceSheetTabName: 'Responses',
  };
}
