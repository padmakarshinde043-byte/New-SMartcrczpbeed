import React, { useMemo, useState } from 'react';
import {
  ColumnFieldType,
  FormulaKind,
  OfficerProfile,
  SavedDraft,
  SchoolRecord,
  SmartFormula,
  StudioColumn,
  StudioMode,
  StudioProjectConfig,
  TeacherRecord,
} from '../types';
import { STUDIO_TEMPLATES, THEME_OPTIONS } from '../lib/templates';
import { makeId, toEngDigits } from '../lib/digits';
import {
  BarChart3,
  BookmarkCheck,
  Calculator,
  ClipboardList,
  Code2,
  Mic,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

interface Props {
  config: StudioProjectConfig;
  profile: OfficerProfile;
  schools: SchoolRecord[];
  teachers: TeacherRecord[];
  drafts: SavedDraft[];
  onChange: (next: StudioProjectConfig) => void;
  onSaveDraft: (cfg: StudioProjectConfig) => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (draftId: string) => void;
  onGenerateCode: () => void;
  onEditMasterSetup: () => void;
  onToast: (msg: string) => void;
}

const COLUMN_TYPES: { val: ColumnFieldType; label: string }[] = [
  { val: 'text', label: 'मजकूर (Text)' },
  { val: 'number', label: 'संख्या (Number 0-9)' },
  { val: 'date', label: 'तारीख (Date)' },
  { val: 'dropdown', label: 'पर्याय यादी (Dropdown)' },
  { val: 'class_grade', label: 'इयत्ता / वर्ग Dropdown' },
  { val: 'yesno', label: 'होय / नाही (Yes/No)' },
  { val: 'mobile', label: 'मोबाईल (10-Digit 0-9)' },
];

export const StudioBuilderView: React.FC<Props> = ({
  config,
  profile,
  schools,
  teachers,
  drafts,
  onChange,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onGenerateCode,
  onEditMasterSetup,
  onToast,
}) => {
  const [listening, setListening] = useState(false);

  const modeTemplates = useMemo(
    () => STUDIO_TEMPLATES.filter((t) => t.mode === config.mode),
    [config.mode]
  );

  const switchMode = (mode: StudioMode) => {
    const firstTpl = STUDIO_TEMPLATES.find((t) => t.mode === mode);
    if (firstTpl) {
      onChange({
        ...config,
        ...firstTpl.patch,
        mode,
      });
    } else {
      onChange({ ...config, mode });
    }
  };

  const applyTemplate = (tplId: string) => {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    onChange({
      ...config,
      ...tpl.patch,
      mode: tpl.mode,
    });
    onToast(`नमुना लागू झाला: ${tpl.label}`);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onChange({ ...config, logoDataUrl: String(ev.target?.result || '') });
    };
    reader.readAsDataURL(file);
  };

  const addColumn = () => {
    const next: StudioColumn = {
      id: makeId('col'),
      name: `नवीन रकाना ${config.cols.length + 1}`,
      type: 'number',
      opts: [],
      req: true,
    };
    onChange({ ...config, cols: [...config.cols, next] });
  };

  const updateColumn = (id: string, patch: Partial<StudioColumn>) => {
    onChange({
      ...config,
      cols: config.cols.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeColumn = (id: string) => {
    onChange({
      ...config,
      cols: config.cols.filter((c) => c.id !== id),
    });
  };

  const addFormula = (preset?: 'sum' | 'mdm') => {
    const numCols = config.cols.filter((c) => c.type === 'number').map((c) => c.name);
    if (preset === 'sum') {
      const f: SmartFormula = {
        id: makeId('frm'),
        label: 'एकूण पटसंख्या',
        kind: 'add',
        colA: numCols[0] || 'मुले पटसंख्या',
        colB: numCols[1] || 'मुली पटसंख्या',
        rate: 0,
      };
      onChange({ ...config, formulas: [...config.formulas, f] });
      return;
    }
    if (preset === 'mdm') {
      const col = numCols[2] || numCols[0] || 'MDM लाभार्थी संख्या';
      const f1: SmartFormula = {
        id: makeId('frm'),
        label: 'अंदाजे तांदूळ (Kg)',
        kind: 'multiply',
        colA: col,
        colB: '',
        rate: 0.1,
      };
      const f2: SmartFormula = {
        id: makeId('frm'),
        label: 'इंधन व भाजीपाला खर्च (रु.)',
        kind: 'multiply',
        colA: col,
        colB: '',
        rate: 5.45,
      };
      onChange({ ...config, formulas: [...config.formulas, f1, f2] });
      return;
    }
    const f: SmartFormula = {
      id: makeId('frm'),
      label: `गणना ${config.formulas.length + 1}`,
      kind: 'add',
      colA: numCols[0] || '',
      colB: numCols[1] || '',
      rate: 1,
    };
    onChange({ ...config, formulas: [...config.formulas, f] });
  };

  const updateFormula = (id: string, patch: Partial<SmartFormula>) => {
    onChange({
      ...config,
      formulas: config.formulas.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const startVoiceMarathi = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onToast('तुमच्या ब्राउझरमध्ये मराठी व्हॉइस टायपिंग उपलब्ध नाही (Chrome वापरा).');
      return;
    }
    const rec = new Rec();
    rec.lang = 'mr-IN';
    setListening(true);
    rec.onresult = (ev) => {
      const txt = ev.results[0][0].transcript;
      onChange({
        ...config,
        purpose: (config.purpose ? config.purpose + ' ' : '') + txt,
      });
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const officerBadgeText = useMemo(() => {
    const parts: string[] = [];
    if (profile.visibility.showOfficerName) {
      parts.push(
        `${profile.officerName || 'संबंधित अधिकारी'}${
          profile.designation ? ` (${profile.designation})` : ''
        }`
      );
    }
    if (profile.visibility.showMobile && profile.whatsappMobile) {
      parts.push(`WhatsApp: ${profile.whatsappMobile}`);
    }
    if (profile.visibility.showEmail && profile.email) {
      parts.push(profile.email);
    }
    return parts.join(' | ');
  }, [profile]);

  const totalBoys =
    schools.reduce((a, s) => a + (s.boys || 0), 0) || profile.manualTotalBoys;
  const totalGirls =
    schools.reduce((a, s) => a + (s.girls || 0), 0) || profile.manualTotalGirls;
  const totalSchools = schools.length || profile.manualTotalSchools;

  return (
    <div className="space-y-5">
      {/* Saved Drafts Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700">माझे सेव्ह केलेले ड्राफ्ट्स:</span>
          {drafts.length === 0 ? (
            <span className="text-xs text-slate-400">अद्याप ड्राफ्ट सेव्ह केलेले नाहीत.</span>
          ) : (
            drafts.map((d) => (
              <span
                key={d.id}
                className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-indigo-50 border border-slate-300 text-slate-800 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer"
                onClick={() => onLoadDraft(d)}
              >
                <span className="text-indigo-800 font-bold">
                  {d.mode === 'data_collection' ? 'M1' : 'M2'}
                </span>
                <span>{d.title.slice(0, 28)}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteDraft(d.id);
                  }}
                  className="text-slate-400 hover:text-red-600 ml-0.5 cursor-pointer"
                  title="हटवा"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          )}
        </div>
        <button
          type="button"
          onClick={() => onSaveDraft(config)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg shrink-0 cursor-pointer"
        >
          <BookmarkCheck className="w-3.5 h-3.5" /> हा प्रकल्प ड्राफ्ट म्हणून सेव्ह करा
        </button>
      </div>

      {/* ONLY 2 MODES SELECTOR */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border-b-4 border-amber-400 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              फक्त 2 मोड निवडा (Single Studio Workspace)
            </h2>
            <p className="text-xs text-slate-300">
              तुमच्या One-Time Setup मधील {totalSchools} शाळा व {teachers.length} शिक्षक या दोन्ही मोडमध्ये आपोआप जोडलेले आहेत.
            </p>
          </div>
          <button
            type="button"
            onClick={onEditMasterSetup}
            className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer self-start sm:self-auto"
          >
            One-Time Setup बदला / तपासा
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => switchMode('data_collection')}
            className={`text-left p-4 rounded-xl border transition cursor-pointer ${
              config.mode === 'data_collection'
                ? 'bg-white text-slate-900 border-amber-400 shadow-sm'
                : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2.5 font-bold text-sm sm:text-base">
              <ClipboardList
                className={`w-5 h-5 ${
                  config.mode === 'data_collection' ? 'text-indigo-900' : 'text-amber-400'
                }`}
              />
              <span>मोड 1: डेटा संकलन व सारांश (Data Collection)</span>
            </div>
            <p
              className={`text-xs mt-1 ${
                config.mode === 'data_collection' ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              शाळा-UDISE ड्रॉपडाऊन फॉर्म, Excel शीटमध्ये थेट जतन, जमा विरुद्ध प्रलंबित शाळा सारांश आणि Excel/PDF डाउनलोड.
            </p>
          </button>

          <button
            type="button"
            onClick={() => switchMode('dashboard_report')}
            className={`text-left p-4 rounded-xl border transition cursor-pointer ${
              config.mode === 'dashboard_report'
                ? 'bg-white text-slate-900 border-amber-400 shadow-sm'
                : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2.5 font-bold text-sm sm:text-base">
              <BarChart3
                className={`w-5 h-5 ${
                  config.mode === 'dashboard_report' ? 'text-teal-700' : 'text-amber-400'
                }`}
              />
              <span>मोड 2: डॅशबोर्ड व डेटा इंटरप्रिटेशन रिपोर्ट</span>
            </div>
            <p
              className={`text-xs mt-1 ${
                config.mode === 'dashboard_report' ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              गटानुसार चार्ट-तक्ते, UDISE कोडनुसार स्वतंत्र शाळा डॅशबोर्ड आणि फॅक्टर निवडून संपूर्ण तालुका/केंद्र रिपोर्ट.
            </p>
          </button>
        </div>

        {/* Mode Templates */}
        <div className="pt-2 border-t border-slate-700/80 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 mr-1">तयार नमुने:</span>
          {modeTemplates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => applyTemplate(t.id)}
              className="px-3 py-1 rounded-md text-xs font-semibold bg-slate-800 hover:bg-amber-400 hover:text-slate-900 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: BRANDING, TITLE & VISIBILITY */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h3 className="text-base font-bold text-slate-900">
            1. शीर्षक, कार्यालय माहिती व रंगसंगती
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            One-Time Setup मधून अधिकारी माहिती आपोआप घेतली आहे
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              मुख्य शीर्षक (Web App / Dashboard Heading) *
            </label>
            <input
              type="text"
              value={config.title}
              onChange={(e) => onChange({ ...config, title: e.target.value })}
              placeholder="उदा. मासिक शालेय पटसंख्या व पोषण आहार अहवाल"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              उपशीर्षक (केंद्र / तालुका / वर्ष)
            </label>
            <input
              type="text"
              value={config.sub}
              onChange={(e) => onChange({ ...config, sub: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              अधिकारी नावाची हेडिंगमधील जागा
            </label>
            <select
              value={config.headerPosition}
              onChange={(e) =>
                onChange({
                  ...config,
                  headerPosition: e.target.value as StudioProjectConfig['headerPosition'],
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="below">मुख्य शीर्षकाखाली (Sub-header)</option>
              <option value="above">मुख्य शीर्षकाच्या वर (Top Strip)</option>
              <option value="right">उजव्या बाजूला (Right Box)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              कार्यालय / शाळा लोगो (ऐच्छिक PNG/JPG किंवा URL)
            </label>
            <div className="flex gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="w-1/2 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50"
              />
              <input
                type="text"
                value={config.logoDataUrl.startsWith('data:') ? '' : config.logoDataUrl}
                onChange={(e) => onChange({ ...config, logoDataUrl: e.target.value })}
                placeholder="किंवा Image URL..."
                className="w-1/2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            शासकीय रंगसंगती निवडा
          </label>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map((th) => (
              <button
                key={th.hex}
                type="button"
                onClick={() => onChange({ ...config, theme: th })}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  config.theme.hex === th.hex
                    ? 'border-slate-900 bg-slate-100 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: th.hex }} />
                <span>{th.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MODE 1 SETTINGS */}
      {config.mode === 'data_collection' && (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2.5">
              2. डेटा संकलन नियम व मास्टर लिंकिंग
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  शाळा निवड पद्धत
                </label>
                <select
                  value={config.dataSource}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      dataSource: e.target.value as StudioProjectConfig['dataSource'],
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="master_cascading">
                    One-Time Master यादी (तालुका → केंद्र → शाळा → ऑटो UDISE)
                  </option>
                  <option value="open_entry">मोकळी नोंद (Master यादीशिवाय थेट फॉर्म)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp रिमाइंडर संदेश
                </label>
                <input
                  type="text"
                  value={config.waReminderMsg}
                  onChange={(e) => onChange({ ...config, waReminderMsg: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {config.dataSource === 'master_cascading' && (
                <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={config.includeTeacherSelector}
                    onChange={(e) =>
                      onChange({ ...config, includeTeacherSelector: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 accent-indigo-900"
                  />
                  <div>
                    <div className="font-bold text-slate-900">शिक्षक ड्रॉपडाऊन जोडा</div>
                    <div className="text-slate-500">शाळा निवडताच Master_Teachers मधील शिक्षक येतील</div>
                  </div>
                </label>
              )}
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.upsertEnabled}
                  onChange={(e) => onChange({ ...config, upsertEnabled: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-indigo-900"
                />
                <div>
                  <div className="font-bold text-slate-900">दुहेरी नोंद Update करा (Upsert)</div>
                  <div className="text-slate-500">त्याच UDISE ने पुन्हा भरल्यास जुनी ओळ अद्ययावत होईल</div>
                </div>
              </label>
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.pendingTrackerEnabled}
                  onChange={(e) =>
                    onChange({ ...config, pendingTrackerEnabled: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-indigo-900"
                />
                <div>
                  <div className="font-bold text-slate-900">प्रलंबित शाळा + WhatsApp ट्रॅकर</div>
                  <div className="text-slate-500">जमा vs पेंडिंग शाळा यादी व रिमाइंडर बटण</div>
                </div>
              </label>
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.totalRowEnabled}
                  onChange={(e) => onChange({ ...config, totalRowEnabled: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-indigo-900"
                />
                <div>
                  <div className="font-bold text-slate-900">तक्त्याच्या तळाशी एकूण बेरीज</div>
                  <div className="text-slate-500">सर्व संख्यात्मक रकान्यांची अचूक बेरीज</div>
                </div>
              </label>
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.reportPinEnabled}
                  onChange={(e) => onChange({ ...config, reportPinEnabled: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-indigo-900"
                />
                <div>
                  <div className="font-bold text-slate-900">सारांश टॅबला PIN संरक्षण</div>
                  <div className="text-slate-500">रिपोर्ट पाहण्यासाठी PIN लागेल</div>
                </div>
              </label>
              {config.reportPinEnabled && (
                <div className="p-3 border border-slate-200 rounded-lg">
                  <label className="block font-bold text-slate-700 mb-1">अहवाल PIN</label>
                  <input
                    type="text"
                    value={config.reportPinValue}
                    onChange={(e) =>
                      onChange({ ...config, reportPinValue: toEngDigits(e.target.value) })
                    }
                    className="w-full px-2.5 py-1 border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              )}
            </div>

            {/* Smart Formula Builder */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Calculator className="w-4 h-4 text-indigo-800" />
                  <span>स्वयंचलित गणना (Smart Formula Builder)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => addFormula('sum')}
                    className="px-2.5 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-md cursor-pointer"
                  >
                    + मुले+मुली ऑटो बेरीज
                  </button>
                  <button
                    type="button"
                    onClick={() => addFormula('mdm')}
                    className="px-2.5 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-md cursor-pointer"
                  >
                    + MDM तांदूळ व खर्च
                  </button>
                  <button
                    type="button"
                    onClick={() => addFormula()}
                    className="px-2.5 py-1 text-xs font-bold text-white bg-slate-900 rounded-md cursor-pointer"
                  >
                    + नवीन गणना
                  </button>
                </div>
              </div>
              {config.formulas.map((f) => {
                const numColNames = config.cols.map((c) => c.name);
                return (
                  <div
                    key={f.id}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-white border border-slate-200 p-2.5 rounded-lg text-xs items-center"
                  >
                    <input
                      type="text"
                      value={f.label}
                      onChange={(e) => updateFormula(f.id, { label: e.target.value })}
                      placeholder="निकाल शीर्षक"
                      className="px-2 py-1.5 border border-slate-300 rounded-md"
                    />
                    <select
                      value={f.kind}
                      onChange={(e) =>
                        updateFormula(f.id, { kind: e.target.value as FormulaKind })
                      }
                      className="px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="add">बेरीज (A + B)</option>
                      <option value="percent">टक्केवारी ((A/B)*100)</option>
                      <option value="multiply">गुणाकार (A × दर)</option>
                    </select>
                    <select
                      value={f.colA}
                      onChange={(e) => updateFormula(f.id, { colA: e.target.value })}
                      className="px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="">-- रकाना A --</option>
                      {numColNames.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    {f.kind === 'multiply' ? (
                      <input
                        type="number"
                        step="0.01"
                        value={f.rate}
                        onChange={(e) =>
                          updateFormula(f.id, { rate: Number(e.target.value || 0) })
                        }
                        placeholder="दर (उदा. 0.1)"
                        className="px-2 py-1.5 border border-slate-300 rounded-md tabular-nums"
                      />
                    ) : (
                      <select
                        value={f.colB}
                        onChange={(e) => updateFormula(f.id, { colB: e.target.value })}
                        className="px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                      >
                        <option value="">-- रकाना B --</option>
                        {numColNames.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          formulas: config.formulas.filter((x) => x.id !== f.id),
                        })
                      }
                      className="p-1.5 text-slate-500 hover:text-red-700 justify-self-end cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Columns Builder */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  3. डेटा संकलन रकाने (Form & Sheet Columns)
                </h3>
                <p className="text-xs text-slate-500">
                  सर्व संख्यात्मक रकान्यांमध्ये आपोआप 0-9 इंग्रजी अंक Validation लागू राहील.
                </p>
              </div>
              <button
                type="button"
                onClick={addColumn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> नवीन रकाना जोडा
              </button>
            </div>

            <div className="space-y-2.5">
              {config.cols.map((col) => (
                <div
                  key={col.id}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={col.name}
                        onChange={(e) => updateColumn(col.id, { name: e.target.value })}
                        placeholder="रकान्याचे नाव"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        value={col.type}
                        onChange={(e) => {
                          const nextType = e.target.value as ColumnFieldType;
                          updateColumn(col.id, {
                            type: nextType,
                            opts:
                              nextType === 'class_grade' && !col.opts.length
                                ? ['1 ली', '2 री', '3 री', '4 थी', '5 वी', '6 वी', '7 वी', '8 वी']
                                : col.opts,
                          });
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                      >
                        {COLUMN_TYPES.map((t) => (
                          <option key={t.val} value={t.val}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="sm:col-span-2 inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={col.req}
                        onChange={(e) => updateColumn(col.id, { req: e.target.checked })}
                        className="w-4 h-4 accent-indigo-900"
                      />
                      <span>अनिवार्य</span>
                    </label>
                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeColumn(col.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {(col.type === 'dropdown' || col.type === 'class_grade') && (
                    <div className="pt-1">
                      <input
                        type="text"
                        value={col.opts.join(', ')}
                        onChange={(e) =>
                          updateColumn(col.id, {
                            opts: e.target.value
                              .split(',')
                              .map((x) => x.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="पर्याय स्वल्पविराम ',' देऊन लिहा (उदा. 1 ली, 2 री, 3 री)"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  विशेष सूचना / वर्णन (मराठी Voice Input उपलब्ध)
                </label>
                <button
                  type="button"
                  onClick={startVoiceMarathi}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                    listening
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" /> {listening ? 'ऐकत आहे...' : 'मराठीत बोला'}
                </button>
              </div>
              <textarea
                rows={2}
                value={config.purpose}
                onChange={(e) => onChange({ ...config, purpose: e.target.value })}
                placeholder="कोणत्याही विशेष सूचना असल्यास येथे लिहा..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </>
      )}

      {/* MODE 2 SETTINGS */}
      {config.mode === 'dashboard_report' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2.5">
            2. डॅशबोर्ड, UDISE शाळा रिपोर्ट व डेटा इंटरप्रिटेशन पर्याय
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                प्राथमिक गटवारी (Default Group By Chart)
              </label>
              <select
                value={config.defaultGroupByField}
                onChange={(e) =>
                  onChange({ ...config, defaultGroupByField: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="शाळा प्रकार">शाळा प्रकारानुसार (जि.प. / खाजगी / इंग्लिश स्कूल)</option>
                <option value="केंद्र">केंद्रानुसार (Cluster-wise)</option>
                <option value="तालुका">तालुक्यानुसार (Taluka-wise)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Sheet मधील डेटा टॅबचे नाव
              </label>
              <input
                type="text"
                value={config.sourceSheetTabName}
                onChange={(e) =>
                  onChange({ ...config, sourceSheetTabName: e.target.value })
                }
                placeholder="Responses"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.reportGroupByEnabled}
                onChange={(e) =>
                  onChange({ ...config, reportGroupByEnabled: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-indigo-900"
              />
              <div>
                <div className="font-bold text-slate-900">गटानुसार तक्ते व Auto-Scaled चार्ट</div>
                <div className="text-slate-500">शाळा प्रकार, केंद्र व तालुकानिहाय मुले-मुली ग्राफ</div>
              </div>
            </label>
            <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.schoolUdiseDrilldownEnabled}
                onChange={(e) =>
                  onChange({ ...config, schoolUdiseDrilldownEnabled: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-indigo-900"
              />
              <div>
                <div className="font-bold text-slate-900">UDISE नुसार स्वतंत्र शाळा डॅशबोर्ड</div>
                <div className="text-slate-500">कोणत्याही शाळेचा UDISE निवडून स्वतंत्र प्रोफाइल, शिक्षक व PDF प्रिंट</div>
              </div>
            </label>
            <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.factorFilterEnabled}
                onChange={(e) =>
                  onChange({ ...config, factorFilterEnabled: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-indigo-900"
              />
              <div>
                <div className="font-bold text-slate-900">डायनॅमिक फॅक्टर फिल्टर रिपोर्ट</div>
                <div className="text-slate-500">तालुका/केंद्र/प्रकार/इयत्ता फिल्टर करून स्वतंत्र Excel व PDF</div>
              </div>
            </label>
            <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.showBoysGirlsSplit}
                onChange={(e) =>
                  onChange({ ...config, showBoysGirlsSplit: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-indigo-900"
              />
              <div>
                <div className="font-bold text-slate-900">मुले व मुली स्वतंत्र आकडेवारी</div>
                <div className="text-slate-500">प्रत्येक रिपोर्टमध्ये स्वतंत्र मुले, मुली आणि एकूण पट बेरीज</div>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* LIVE STRUCTURAL PREVIEW */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex flex-wrap justify-between items-center text-xs font-semibold text-slate-600">
          <span>Live Structural Preview (Universal Marathi Font | English Digits 0-9)</span>
          <span>Theme: {config.theme.name}</span>
        </div>
        <div
          className="p-4 text-white border-b-4"
          style={{
            backgroundColor: config.theme.hex,
            borderColor: config.theme.accent,
          }}
        >
          {config.headerPosition === 'above' && officerBadgeText && (
            <div className="text-xs font-semibold mb-1" style={{ color: config.theme.accent }}>
              {officerBadgeText}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {config.logoDataUrl && (
                <img
                  src={config.logoDataUrl}
                  alt="Logo"
                  className="w-11 h-11 rounded-md bg-white object-cover border"
                />
              )}
              <div>
                <div className="text-base sm:text-lg font-bold leading-tight">
                  {config.title || 'शीर्षक'}
                </div>
                <div className="text-xs opacity-90">{config.sub}</div>
                {config.headerPosition === 'below' && officerBadgeText && (
                  <div
                    className="text-xs font-semibold mt-0.5"
                    style={{ color: config.theme.accent }}
                  >
                    {officerBadgeText}
                  </div>
                )}
                {profile.visibility.showStudentTotals && (
                  <div className="mt-1.5 inline-flex gap-3 bg-white/10 px-2.5 py-0.5 rounded text-[11px] tabular-nums">
                    <span>शाळा: {totalSchools}</span>
                    <span>मुले: {totalBoys}</span>
                    <span>मुली: {totalGirls}</span>
                    <span>एकूण: {totalBoys + totalGirls}</span>
                  </div>
                )}
              </div>
            </div>
            {config.headerPosition === 'right' && officerBadgeText && (
              <div className="bg-white/10 px-3 py-1.5 rounded text-xs">{officerBadgeText}</div>
            )}
          </div>
        </div>

        <div className="p-4 bg-slate-50 space-y-3">
          {config.mode === 'data_collection' ? (
            <>
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-3 py-1 rounded bg-slate-900 text-white">1. माहिती भरा</span>
                <span className="px-3 py-1 rounded bg-white border border-slate-300 text-slate-700">
                  2. जमा डेटा व सारांश
                </span>
                {config.pendingTrackerEnabled && (
                  <span className="px-3 py-1 rounded bg-white border border-slate-300 text-slate-700">
                    3. प्रलंबित शाळा
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {config.dataSource === 'master_cascading' && (
                  <div className="bg-white border border-slate-200 p-2.5 rounded-lg">
                    <div className="font-bold text-slate-900">तालुका → केंद्र → शाळा → UDISE</div>
                    <div className="text-slate-500">
                      {schools.length} शाळांमधून ऑटो-फिल (0-9)
                    </div>
                  </div>
                )}
                {config.cols.map((c) => (
                  <div key={c.id} className="bg-white border border-slate-200 p-2.5 rounded-lg">
                    <div className="font-bold text-slate-900">
                      {c.name} {c.req ? '*' : ''}
                    </div>
                    <div className="text-slate-500">
                      {c.opts.length ? c.opts.join(', ') : c.type}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-white border border-slate-200 p-3 rounded-lg">
                <div className="font-bold text-slate-900">गटवारी व तुलनात्मक आलेख</div>
                <div className="text-slate-500 mt-0.5">
                  प्राथमिक गट: {config.defaultGroupByField}
                </div>
              </div>
              <div className="bg-white border border-slate-200 p-3 rounded-lg">
                <div className="font-bold text-slate-900">UDISE स्वतंत्र शाळा डॅशबोर्ड</div>
                <div className="text-slate-500 mt-0.5">
                  मास्टर माहिती + शिक्षक + जमा नोंदी + PDF
                </div>
              </div>
              <div className="bg-white border border-slate-200 p-3 rounded-lg">
                <div className="font-bold text-slate-900">फॅक्टर फिल्टर रिपोर्ट</div>
                <div className="text-slate-500 mt-0.5">
                  प्रकार / तालुका / केंद्र / इयत्तानिहाय Excel & PDF
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-900 text-slate-300 text-center py-2 px-3 text-xs border-t-2 border-amber-400">
          Powered by SmartCRC &nbsp;|&nbsp; संबंधित अधिकारी:{' '}
          <b className="text-amber-300">{profile.officerName || 'संबंधित अधिकारी'}</b>
        </div>
      </div>

      {/* Primary Generate Button */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onGenerateCode}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 bg-indigo-900 hover:bg-indigo-950 text-white text-sm sm:text-base font-bold rounded-xl cursor-pointer shadow-xs"
        >
          <Code2 className="w-5 h-5" />
          <span>Code.gs आणि Index.html तयार करा (Generate Production Code)</span>
        </button>
        <button
          type="button"
          onClick={() => onSaveDraft(config)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold rounded-xl cursor-pointer"
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>ड्राफ्ट सेव्ह करा</span>
        </button>
      </div>
    </div>
  );
};
