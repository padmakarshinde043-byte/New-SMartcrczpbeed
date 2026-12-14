import React, { useMemo, useState } from 'react';
import {
  OfficerProfile,
  SchoolRecord,
  SchoolTypeOption,
  TeacherRecord,
} from '../types';
import {
  downloadSchoolsExcelTemplate,
  downloadTeachersExcelTemplate,
  exportSchoolsListExcel,
  exportTeachersListExcel,
  parseSchoolsFile,
  parseTeachersFile,
} from '../lib/excel';
import { makeId, normalizeMobile, normalizeUdise, toEngDigits, toInt } from '../lib/digits';
import {
  Building2,
  CloudUpload,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  Eye,
  Check,
  X,
} from 'lucide-react';

interface Props {
  profile: OfficerProfile;
  schools: SchoolRecord[];
  teachers: TeacherRecord[];
  driveConnected: boolean;
  sheetUrl?: string;
  onProfileChange: (next: OfficerProfile) => void;
  onSchoolsChange: (next: SchoolRecord[]) => void;
  onTeachersChange: (next: TeacherRecord[]) => void;
  onRequestSaveAndSync: () => void;
  onProceedToStudio: () => void;
  onToast: (msg: string) => void;
}

const SCHOOL_TYPES: SchoolTypeOption[] = [
  'जिल्हा परिषद शाळा',
  'खाजगी अनुदानित',
  'खाजगी विनाअनुदानित',
  'इंग्लिश स्कूल',
  'नगरपालिका / मनपा शाळा',
  'आश्रमशाळा / इतर',
];

export const MasterSetupView: React.FC<Props> = ({
  profile,
  schools,
  teachers,
  driveConnected,
  sheetUrl,
  onProfileChange,
  onSchoolsChange,
  onTeachersChange,
  onRequestSaveAndSync,
  onProceedToStudio,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'profile' | 'schools' | 'teachers'>('profile');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');

  // School modal/inline editor
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [showSchoolForm, setShowSchoolForm] = useState(false);
  const [schoolForm, setSchoolForm] = useState<Omit<SchoolRecord, 'id' | 'srNo'>>({
    taluka: profile.taluka,
    cluster: profile.clusterName,
    udise: '',
    schoolNameEn: '',
    schoolType: 'जिल्हा परिषद शाळा',
    classesRange: '1 ते 5',
    hmName: '',
    mobile: '',
    email: '',
    teacherCount: 0,
    boys: 0,
    girls: 0,
  });

  // Teacher inline editor
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [teacherForm, setTeacherForm] = useState<Omit<TeacherRecord, 'id' | 'srNo'>>({
    taluka: profile.taluka,
    cluster: profile.clusterName,
    udise: '',
    schoolName: '',
    teacherName: '',
    designation: 'सहशिक्षक',
    mobile: '',
    email: '',
  });

  const computedStats = useMemo(() => {
    const boys = schools.reduce((a, s) => a + (s.boys || 0), 0);
    const girls = schools.reduce((a, s) => a + (s.girls || 0), 0);
    const totalTeachers = schools.reduce((a, s) => a + (s.teacherCount || 0), 0);
    return {
      schoolCount: schools.length,
      boys,
      girls,
      totalStudents: boys + girls,
      totalTeachers,
    };
  }, [schools]);

  const filteredSchools = useMemo(() => {
    const q = toEngDigits(schoolSearch).toLowerCase().trim();
    if (!q) return schools;
    return schools.filter((s) =>
      `${s.udise} ${s.schoolNameEn} ${s.cluster} ${s.taluka} ${s.schoolType} ${s.hmName}`
        .toLowerCase()
        .includes(q)
    );
  }, [schools, schoolSearch]);

  const filteredTeachers = useMemo(() => {
    const q = toEngDigits(teacherSearch).toLowerCase().trim();
    if (!q) return teachers;
    return teachers.filter((t) =>
      `${t.udise} ${t.schoolName} ${t.teacherName} ${t.cluster} ${t.designation}`
        .toLowerCase()
        .includes(q)
    );
  }, [teachers, teacherSearch]);

  const updateVis = (key: keyof OfficerProfile['visibility'], val: boolean) => {
    onProfileChange({
      ...profile,
      visibility: { ...profile.visibility, [key]: val },
    });
  };

  const openAddSchool = () => {
    setEditingSchoolId(null);
    setSchoolForm({
      taluka: profile.taluka,
      cluster: profile.clusterName,
      udise: '',
      schoolNameEn: '',
      schoolType: 'जिल्हा परिषद शाळा',
      classesRange: '1 ते 5',
      hmName: '',
      mobile: '',
      email: '',
      teacherCount: 0,
      boys: 0,
      girls: 0,
    });
    setShowSchoolForm(true);
  };

  const openEditSchool = (s: SchoolRecord) => {
    setEditingSchoolId(s.id);
    setSchoolForm({
      taluka: s.taluka,
      cluster: s.cluster,
      udise: s.udise,
      schoolNameEn: s.schoolNameEn,
      schoolType: s.schoolType,
      classesRange: s.classesRange,
      hmName: s.hmName,
      mobile: s.mobile,
      email: s.email,
      teacherCount: s.teacherCount,
      boys: s.boys,
      girls: s.girls,
    });
    setShowSchoolForm(true);
  };

  const saveSchoolForm = () => {
    const udise = normalizeUdise(schoolForm.udise);
    if (!schoolForm.schoolNameEn.trim() || udise.length !== 11) {
      onToast('कृपया शाळेचे English नाव आणि अचूक 11-अंकी UDISE कोड टाका.');
      return;
    }
    if (editingSchoolId) {
      const updated = schools.map((s) =>
        s.id === editingSchoolId ? { ...s, ...schoolForm, udise } : s
      );
      onSchoolsChange(updated);
      onToast('शाळेची माहिती अद्ययावत झाली. Google Sheet मध्ये सेव्ह करायला विसरू नका.');
    } else {
      const next: SchoolRecord = {
        id: makeId('sch'),
        srNo: schools.length + 1,
        ...schoolForm,
        udise,
      };
      onSchoolsChange([...schools, next]);
      onToast('नवीन शाळा जोडली गेली.');
    }
    setShowSchoolForm(false);
    setEditingSchoolId(null);
  };

  const handleSchoolsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseSchoolsFile(file);
      if (!parsed.length) {
        onToast('अपलोड केलेल्या फाईलमध्ये वैध शाळा डेटा आढळला नाही.');
        return;
      }
      // Merge by UDISE if matching, append new ones
      const map = new Map<string, SchoolRecord>();
      schools.forEach((s) => map.set(s.udise || s.id, s));
      parsed.forEach((p) => {
        const key = p.udise || p.id;
        const prev = map.get(key);
        map.set(key, prev ? { ...p, id: prev.id } : p);
      });
      const merged = Array.from(map.values()).map((s, idx) => ({ ...s, srNo: idx + 1 }));
      onSchoolsChange(merged);
      onToast(`${parsed.length} शाळा Excel मधून लोड झाल्या! (एकूण: ${merged.length})`);
    } catch {
      onToast('Excel फाईल वाचताना त्रुटी आली. कृपया नमुना Template तपासा.');
    } finally {
      e.target.value = '';
    }
  };

  const openAddTeacher = () => {
    setEditingTeacherId(null);
    const firstSch = schools[0];
    setTeacherForm({
      taluka: firstSch?.taluka || profile.taluka,
      cluster: firstSch?.cluster || profile.clusterName,
      udise: firstSch?.udise || '',
      schoolName: firstSch?.schoolNameEn || '',
      teacherName: '',
      designation: 'सहशिक्षक',
      mobile: '',
      email: '',
    });
    setShowTeacherForm(true);
  };

  const openEditTeacher = (t: TeacherRecord) => {
    setEditingTeacherId(t.id);
    setTeacherForm({
      taluka: t.taluka,
      cluster: t.cluster,
      udise: t.udise,
      schoolName: t.schoolName,
      teacherName: t.teacherName,
      designation: t.designation,
      mobile: t.mobile,
      email: t.email,
    });
    setShowTeacherForm(true);
  };

  const saveTeacherForm = () => {
    if (!teacherForm.teacherName.trim()) {
      onToast('कृपया शिक्षकाचे नाव टाका.');
      return;
    }
    const cleanUdise = normalizeUdise(teacherForm.udise);
    if (editingTeacherId) {
      onTeachersChange(
        teachers.map((t) =>
          t.id === editingTeacherId ? { ...t, ...teacherForm, udise: cleanUdise } : t
        )
      );
      onToast('शिक्षक माहिती अद्ययावत झाली.');
    } else {
      onTeachersChange([
        ...teachers,
        { id: makeId('tch'), srNo: teachers.length + 1, ...teacherForm, udise: cleanUdise },
      ]);
      onToast('नवीन शिक्षक जोडला गेला.');
    }
    setShowTeacherForm(false);
    setEditingTeacherId(null);
  };

  const handleTeachersUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseTeachersFile(file);
      if (!parsed.length) {
        onToast('अपलोड केलेल्या फाईलमध्ये वैध शिक्षक डेटा आढळला नाही.');
        return;
      }
      const next = [...teachers, ...parsed].map((t, idx) => ({ ...t, srNo: idx + 1 }));
      onTeachersChange(next);
      onToast(`${parsed.length} शिक्षक Excel मधून लोड झाले!`);
    } catch {
      onToast('Excel फाईल वाचताना त्रुटी आली.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            One-Time Master Setup (कधीही Edit करता येणारे मास्टर खाते)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            एकदा तुमची माहिती, शाळा आणि शिक्षक सेव्ह केले की पुढे तयार होणाऱ्या प्रत्येक फॉर्म व रिपोर्टमध्ये ती आपोआप वापरली जाईल.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
            >
              Google Sheet उघडा
            </a>
          )}
          <button
            type="button"
            onClick={onRequestSaveAndSync}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-indigo-900 hover:bg-indigo-950 rounded-lg cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" />
            <span>
              {driveConnected
                ? 'Google Sheet वर सेव्ह व सिंक करा'
                : 'स्थानिक सेव्ह व Drive लिंक करा'}
            </span>
          </button>
          <button
            type="button"
            onClick={onProceedToStudio}
            className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
          >
            फॉर्म / रिपोर्ट स्टुडिओमध्ये जा →
          </button>
        </div>
      </div>

      {/* Sub-navigation + Live Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-500">नोंदवलेल्या शाळा</div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
            {computedStats.schoolCount || profile.manualTotalSchools}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-500">मुले पटसंख्या</div>
          <div className="text-2xl font-extrabold text-indigo-900 tabular-nums mt-0.5">
            {computedStats.boys || profile.manualTotalBoys}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-500">मुली पटसंख्या</div>
          <div className="text-2xl font-extrabold text-teal-700 tabular-nums mt-0.5">
            {computedStats.girls || profile.manualTotalGirls}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-500">शिक्षक नोंदणी</div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
            {teachers.length}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setSubTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg border cursor-pointer ${
            subTab === 'profile'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>1. अधिकारी माहिती व दृश्यमानता (Visibility)</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('schools')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg border cursor-pointer ${
            subTab === 'schools'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>2. शाळा मास्टर यादी ({schools.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('teachers')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg border cursor-pointer ${
            subTab === 'teachers'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>3. शिक्षक मास्टर यादी ({teachers.length})</span>
        </button>
      </div>

      {/* TAB 1: OFFICER PROFILE & VISIBILITY */}
      {subTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              कार्यालयीन स्तर व अधिकारी तपशील
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  मास्टर डेटा स्तर (Administration Level)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onProfileChange({ ...profile, level: 'cluster' })}
                    className={`py-2 px-3 text-xs sm:text-sm font-bold rounded-lg border cursor-pointer ${
                      profile.level === 'cluster'
                        ? 'bg-indigo-50 border-indigo-700 text-indigo-900'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    केंद्र स्तर (Cluster Level)
                  </button>
                  <button
                    type="button"
                    onClick={() => onProfileChange({ ...profile, level: 'taluka' })}
                    className={`py-2 px-3 text-xs sm:text-sm font-bold rounded-lg border cursor-pointer ${
                      profile.level === 'taluka'
                        ? 'bg-indigo-50 border-indigo-700 text-indigo-900'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    तालुका स्तर (Taluka Level)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  तालुक्याचे नाव
                </label>
                <input
                  type="text"
                  value={profile.taluka}
                  onChange={(e) => onProfileChange({ ...profile, taluka: e.target.value })}
                  placeholder="उदा. माजलगाव"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {profile.level === 'cluster' ? 'केंद्राचे नाव' : 'मुख्य केंद्र / विभाग (ऐच्छिक)'}
                </label>
                <input
                  type="text"
                  value={profile.clusterName}
                  onChange={(e) => onProfileChange({ ...profile, clusterName: e.target.value })}
                  placeholder="उदा. सावरगाव"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  अधिकाऱ्याचे पूर्ण नाव
                </label>
                <input
                  type="text"
                  value={profile.officerName}
                  onChange={(e) => onProfileChange({ ...profile, officerName: e.target.value })}
                  placeholder="उदा. श्री. प्रकाश देशमुख"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">पदनाम</label>
                <select
                  value={profile.designation}
                  onChange={(e) => onProfileChange({ ...profile, designation: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-indigo-700"
                >
                  <option value="गटशिक्षणाधिकारी">गटशिक्षणाधिकारी</option>
                  <option value="शिक्षण विस्तार अधिकारी">शिक्षण विस्तार अधिकारी</option>
                  <option value="केंद्रप्रमुख">केंद्रप्रमुख</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp मोबाईल नंबर (0-9)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={profile.whatsappMobile}
                  onChange={(e) =>
                    onProfileChange({ ...profile, whatsappMobile: normalizeMobile(e.target.value) })
                  }
                  placeholder="10 अंकी नंबर"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-indigo-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ईमेल आयडी</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => onProfileChange({ ...profile, email: e.target.value })}
                  placeholder="officer@gmail.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="text-xs font-bold text-slate-700 mb-2">
                केंद्र / तालुका सारांश संख्या (शाळा यादी अपलोड नसल्यास वापरली जाईल):
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">एकूण शाळा</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={profile.manualTotalSchools}
                    onChange={(e) =>
                      onProfileChange({
                        ...profile,
                        manualTotalSchools: toInt(e.target.value, 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">एकूण मुले</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={profile.manualTotalBoys}
                    onChange={(e) =>
                      onProfileChange({
                        ...profile,
                        manualTotalBoys: toInt(e.target.value, 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">एकूण मुली</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={profile.manualTotalGirls}
                    onChange={(e) =>
                      onProfileChange({
                        ...profile,
                        manualTotalGirls: toInt(e.target.value, 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Visibility checkboxes */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              फॉर्म व रिपोर्टवर कोणती माहिती दाखवायची?
            </h3>
            <p className="text-xs text-slate-500">
              पुढे तयार होणाऱ्या प्रत्येक वेबफॉर्म व डॅशबोर्डवर खालीलपैकी फक्त टिक केलेलीच माहिती दिसेल.
            </p>
            <div className="space-y-2.5 pt-1">
              {[
                {
                  key: 'showOfficerName' as const,
                  title: 'अधिकाऱ्याचे नाव व पदनाम दाखवा',
                  sub: 'हेडिंगमध्ये नाव व पदनाम दिसेल (फूटरमध्ये नेहमी दिसेल)',
                },
                {
                  key: 'showLocation' as const,
                  title: 'केंद्र व तालुक्याचे नाव दाखवा',
                  sub: 'उपशीर्षकात केंद्र/तालुका पत्ता समाविष्ट होईल',
                },
                {
                  key: 'showMobile' as const,
                  title: 'WhatsApp मोबाईल नंबर दाखवा',
                  sub: 'शिक्षकांना मदतीसाठी संपर्क क्रमांक हेडिंगमध्ये दिसेल',
                },
                {
                  key: 'showEmail' as const,
                  title: 'ईमेल आयडी दाखवा',
                  sub: 'कार्यालयीन ईमेल हेडिंगमध्ये दिसेल',
                },
                {
                  key: 'showStudentTotals' as const,
                  title: 'मुले-मुली व एकूण शाळा सारांश दाखवा',
                  sub: 'केंद्र/तालुका पटसंख्येची छोटी पट्टी हेडिंगमध्ये दिसेल',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={profile.visibility[item.key]}
                    onChange={(e) => updateVis(item.key, e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-indigo-900 cursor-pointer"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                    <div className="text-xs text-slate-500">{item.sub}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MASTER SCHOOLS */}
      {subTab === 'schools' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                शाळा मास्टर यादी (Master_Schools)
              </h3>
              <p className="text-xs text-slate-500">
                कोरा Excel नमुना डाउनलोड करून माहिती भरा व अपलोड करा किंवा खालील बटणाने एक-एक शाळा जोडा/संपादित करा.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadSchoolsExcelTemplate(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> कोरा Excel नमुना (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => downloadSchoolsExcelTemplate(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> सॅम्पल नमुना (.xlsx)
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Excel / CSV अपलोड
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleSchoolsUpload}
                  className="hidden"
                />
              </label>
              {schools.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportSchoolsListExcel(schools)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> यादी Excel (.xlsx)
                </button>
              )}
              <button
                type="button"
                onClick={openAddSchool}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> एक शाळा जोडा
              </button>
            </div>
          </div>

          {showSchoolForm && (
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">
                  {editingSchoolId ? 'शाळेची माहिती संपादित करा' : 'नवीन शाळा जोडा'}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowSchoolForm(false)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">तालुका</label>
                  <input
                    type="text"
                    value={schoolForm.taluka}
                    onChange={(e) => setSchoolForm({ ...schoolForm, taluka: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">केंद्र</label>
                  <input
                    type="text"
                    value={schoolForm.cluster}
                    onChange={(e) => setSchoolForm({ ...schoolForm, cluster: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    UDISE कोड (11 अंकी) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={schoolForm.udise}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, udise: normalizeUdise(e.target.value) })
                    }
                    placeholder="27270608501"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    शाळेचे संपूर्ण नाव (English) *
                  </label>
                  <input
                    type="text"
                    value={schoolForm.schoolNameEn}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, schoolNameEn: e.target.value })
                    }
                    placeholder="Z.P. Primary School..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">शाळेचा प्रकार</label>
                  <select
                    value={schoolForm.schoolType}
                    onChange={(e) => setSchoolForm({ ...schoolForm, schoolType: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {SCHOOL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    वर्ग (कितीपासून ते कितीपर्यंत)
                  </label>
                  <input
                    type="text"
                    value={schoolForm.classesRange}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, classesRange: toEngDigits(e.target.value) })
                    }
                    placeholder="1 ते 5 / 1 ते 8"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मुख्याध्यापक नाव</label>
                  <input
                    type="text"
                    value={schoolForm.hmName}
                    onChange={(e) => setSchoolForm({ ...schoolForm, hmName: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मोबाईल</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={schoolForm.mobile}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, mobile: normalizeMobile(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={schoolForm.email}
                    onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">शिक्षक संख्या</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={schoolForm.teacherCount}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, teacherCount: toInt(e.target.value, 0) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मुले पट</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={schoolForm.boys}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, boys: toInt(e.target.value, 0) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मुली पट</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={schoolForm.girls}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, girls: toInt(e.target.value, 0) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSchoolForm(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
                >
                  रद्द
                </button>
                <button
                  type="button"
                  onClick={saveSchoolForm}
                  className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-bold text-white bg-indigo-900 rounded-md cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> यादीत जतन करा
                </button>
              </div>
            </div>
          )}

          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={schoolSearch}
              onChange={(e) => setSchoolSearch(e.target.value)}
              placeholder="UDISE, शाळेचे नाव, केंद्र किंवा प्रकार शोधा..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
            />
          </div>

          {filteredSchools.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-300 rounded-xl bg-slate-50">
              <p className="text-sm font-semibold text-slate-700">अद्याप शाळा नोंदवलेल्या नाहीत.</p>
              <p className="text-xs text-slate-500 mt-1">
                वरील Excel Template डाउनलोड करून अपलोड करा किंवा "एक शाळा जोडा" बटण वापरा.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left tabular-nums">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">UDISE</th>
                    <th className="py-2.5 px-3 font-bold">शाळेचे नाव (English)</th>
                    <th className="py-2.5 px-3 font-bold">तालुका / केंद्र</th>
                    <th className="py-2.5 px-3 font-bold">प्रकार / वर्ग</th>
                    <th className="py-2.5 px-3 font-bold">मुख्याध्यापक</th>
                    <th className="py-2.5 px-3 font-bold text-right">शिक्षक</th>
                    <th className="py-2.5 px-3 font-bold text-right">मुले</th>
                    <th className="py-2.5 px-3 font-bold text-right">मुली</th>
                    <th className="py-2.5 px-3 font-bold text-right">एकूण</th>
                    <th className="py-2.5 px-3 font-bold text-center">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSchools.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-semibold text-slate-800">{s.udise}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">{s.schoolNameEn}</td>
                      <td className="py-2 px-3 text-slate-600">
                        {s.taluka} {s.cluster ? `/ ${s.cluster}` : ''}
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {s.schoolType} ({s.classesRange})
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {s.hmName || '-'} {s.mobile ? `(${s.mobile})` : ''}
                      </td>
                      <td className="py-2 px-3 text-right">{s.teacherCount}</td>
                      <td className="py-2 px-3 text-right">{s.boys}</td>
                      <td className="py-2 px-3 text-right">{s.girls}</td>
                      <td className="py-2 px-3 text-right font-bold text-indigo-900">
                        {s.boys + s.girls}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditSchool(s)}
                          className="p-1 text-slate-600 hover:text-indigo-800 cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSchoolsChange(schools.filter((x) => x.id !== s.id))
                          }
                          className="p-1 text-slate-500 hover:text-red-700 ml-1 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MASTER TEACHERS */}
      {subTab === 'teachers' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                शिक्षक मास्टर यादी (Master_Teachers)
              </h3>
              <p className="text-xs text-slate-500">
                प्रत्येक शाळेतील शिक्षकांची माहिती येथे सेव्ह ठेवल्यास शाळा निवडताच शिक्षकांचा ड्रॉपडाऊन आपोआप तयार होईल.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadTeachersExcelTemplate(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> कोरा Excel नमुना (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => downloadTeachersExcelTemplate(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> सॅम्पल नमुना (.xlsx)
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Excel / CSV अपलोड
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleTeachersUpload}
                  className="hidden"
                />
              </label>
              {teachers.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportTeachersListExcel(teachers)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> यादी Excel (.xlsx)
                </button>
              )}
              <button
                type="button"
                onClick={openAddTeacher}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> एक शिक्षक जोडा
              </button>
            </div>
          </div>

          {showTeacherForm && (
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">
                  {editingTeacherId ? 'शिक्षक माहिती संपादित करा' : 'नवीन शिक्षक जोडा'}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowTeacherForm(false)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
                {schools.length > 0 && (
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      मास्टर मधून शाळा निवडा (ऑटो-फिल)
                    </label>
                    <select
                      value={teacherForm.udise}
                      onChange={(e) => {
                        const found = schools.find((s) => s.udise === e.target.value);
                        if (found) {
                          setTeacherForm({
                            ...teacherForm,
                            taluka: found.taluka,
                            cluster: found.cluster,
                            udise: found.udise,
                            schoolName: found.schoolNameEn,
                          });
                        }
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value="">-- शाळा निवडा --</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.udise}>
                          {s.udise} — {s.schoolNameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">UDISE कोड</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={teacherForm.udise}
                    onChange={(e) =>
                      setTeacherForm({ ...teacherForm, udise: normalizeUdise(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">शाळेचे नाव</label>
                  <input
                    type="text"
                    value={teacherForm.schoolName}
                    onChange={(e) =>
                      setTeacherForm({ ...teacherForm, schoolName: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">शिक्षकाचे नाव *</label>
                  <input
                    type="text"
                    value={teacherForm.teacherName}
                    onChange={(e) =>
                      setTeacherForm({ ...teacherForm, teacherName: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">पदनाम</label>
                  <input
                    type="text"
                    value={teacherForm.designation}
                    onChange={(e) =>
                      setTeacherForm({ ...teacherForm, designation: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मोबाईल नंबर</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={teacherForm.mobile}
                    onChange={(e) =>
                      setTeacherForm({ ...teacherForm, mobile: normalizeMobile(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email ID</label>
                  <input
                    type="email"
                    value={teacherForm.email}
                    onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTeacherForm(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
                >
                  रद्द
                </button>
                <button
                  type="button"
                  onClick={saveTeacherForm}
                  className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-bold text-white bg-indigo-900 rounded-md cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> यादीत जतन करा
                </button>
              </div>
            </div>
          )}

          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={teacherSearch}
              onChange={(e) => setTeacherSearch(e.target.value)}
              placeholder="शिक्षक नाव, UDISE किंवा शाळा शोधा..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
            />
          </div>

          {filteredTeachers.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-300 rounded-xl bg-slate-50">
              <p className="text-sm font-semibold text-slate-700">अद्याप शिक्षक नोंदवलेले नाहीत.</p>
              <p className="text-xs text-slate-500 mt-1">
                वरील Excel Template वापरून अपलोड करा किंवा "एक शिक्षक जोडा" बटण दाबा.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left tabular-nums">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">UDISE</th>
                    <th className="py-2.5 px-3 font-bold">शाळेचे नाव</th>
                    <th className="py-2.5 px-3 font-bold">शिक्षकाचे नाव</th>
                    <th className="py-2.5 px-3 font-bold">पदनाम</th>
                    <th className="py-2.5 px-3 font-bold">मोबाईल</th>
                    <th className="py-2.5 px-3 font-bold">Email</th>
                    <th className="py-2.5 px-3 font-bold text-center">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-semibold text-slate-800">{t.udise}</td>
                      <td className="py-2 px-3 text-slate-700">{t.schoolName}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">{t.teacherName}</td>
                      <td className="py-2 px-3 text-slate-600">{t.designation}</td>
                      <td className="py-2 px-3">{t.mobile || '-'}</td>
                      <td className="py-2 px-3 text-slate-600">{t.email || '-'}</td>
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditTeacher(t)}
                          className="p-1 text-slate-600 hover:text-indigo-800 cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onTeachersChange(teachers.filter((x) => x.id !== t.id))
                          }
                          className="p-1 text-slate-500 hover:text-red-700 ml-1 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
