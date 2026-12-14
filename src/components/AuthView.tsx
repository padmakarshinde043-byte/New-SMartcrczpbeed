import React, { useEffect, useState } from 'react';
import { signInWithGoogleDrive } from '../lib/firebase';
import { normalizeMobile } from '../lib/digits';
import { OfficerDesignation, PreLoginInfo } from '../types';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  LayoutGrid,
  Lock,
  Save,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  onAuthenticated: (
    user: User,
    googleAccessToken: string | null,
    preLogin: PreLoginInfo
  ) => void;
  onLogoFiveClicks: () => void;
}

const DESIGNATION_OPTIONS: OfficerDesignation[] = [
  'गटशिक्षणाधिकारी',
  'शिक्षण विस्तार अधिकारी',
  'केंद्रप्रमुख',
];

const PRELOGIN_STORAGE_KEY = 'smartcrc_prelogin_info';

export const AuthView: React.FC<Props> = ({ onAuthenticated, onLogoFiveClicks }) => {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [designation, setDesignation] = useState<OfficerDesignation | ''>('');
  const [infoSaved, setInfoSaved] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [logoClicks, setLogoClicks] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PRELOGIN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PreLoginInfo>;
        if (parsed.fullName && parsed.mobile && parsed.designation) {
          setFullName(parsed.fullName);
          setMobile(normalizeMobile(parsed.mobile));
          if (DESIGNATION_OPTIONS.includes(parsed.designation)) {
            setDesignation(parsed.designation);
            if (normalizeMobile(parsed.mobile).length === 10) {
              setInfoSaved(true);
            }
          }
        }
      }
    } catch {
      // ignore invalid cache
    }
  }, []);

  useEffect(() => {
    if (logoClicks === 0) return;
    const t = setTimeout(() => setLogoClicks(0), 2500);
    return () => clearTimeout(t);
  }, [logoClicks]);

  const handleLogoTap = () => {
    const next = logoClicks + 1;
    if (next >= 5) {
      setLogoClicks(0);
      onLogoFiveClicks();
    } else {
      setLogoClicks(next);
    }
  };

  const handleSavePreLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanName = fullName.trim();
    const cleanMobile = normalizeMobile(mobile);

    if (!cleanName || cleanName.length < 3) {
      setErrorMsg('कृपया तुमचे वैयक्तिक संपूर्ण नाव भरा.');
      setInfoSaved(false);
      return;
    }
    if (!/^[0-9]{10}$/.test(cleanMobile)) {
      setErrorMsg('कृपया अचूक 10 अंकी मोबाईल नंबर (0-9) भरा.');
      setInfoSaved(false);
      return;
    }
    if (!designation) {
      setErrorMsg('कृपया ड्रॉपडाऊनमधून तुमचे पद निवडा.');
      setInfoSaved(false);
      return;
    }

    const payload: PreLoginInfo = {
      fullName: cleanName,
      mobile: cleanMobile,
      designation,
    };
    try {
      localStorage.setItem(PRELOGIN_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    setMobile(cleanMobile);
    setInfoSaved(true);
  };

  const handleGoogleSignIn = async () => {
    if (!infoSaved || !designation) {
      setErrorMsg('प्रथम नाव, 10 अंकी मोबाईल नंबर व पद निवडून "माहिती सेव्ह करा" बटण दाबा.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const { user, accessToken } = await signInWithGoogleDrive();
      onAuthenticated(user, accessToken, {
        fullName: fullName.trim(),
        mobile: normalizeMobile(mobile),
        designation,
      });
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Google लॉगिन अयशस्वी झाले.';
      setErrorMsg(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleLogoTap}
              className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-1 cursor-pointer select-none focus:outline-none"
              title="SmartCRC"
            >
              <svg viewBox="0 0 100 100" className="w-8 h-8">
                <polygon points="50,6 53,13 60,16 53,19 50,26 47,19 40,16 47,13" fill="#f59e0b" />
                <polyline points="26,35 37,26 50,36 66,28 74,18" fill="none" stroke="#0d9488" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M14,46 L48,52 L48,84 L14,78 Z" fill="#f59e0b" />
                <path d="M52,52 L86,46 L86,78 L52,84 Z" fill="#1e3a8a" />
                <path d="M10,49 L10,82 L49,89 L50,91 L51,89 L90,82 L90,49" fill="none" stroke="#1e3a8a" strokeWidth="4" strokeLinejoin="round" />
              </svg>
            </button>
            <div>
              <div className="text-xl font-extrabold tracking-tight text-indigo-950 leading-none">
                Smart<span className="text-teal-700">CRC</span>
              </div>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                केंद्रप्रमुख व अधिकारी वर्गासाठी नो-कोड स्टुडिओ
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
            Gmail + Google Drive Auto-Sync
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              शाळा व केंद्र माहिती संकलन आणि डॅशबोर्ड रिपोर्ट —{' '}
              <span className="text-indigo-900">एकाच ठिकाणी</span>
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              तुमचा One-Time Setup, शाळा-शिक्षकांची यादी आणि प्रकल्प ड्राफ्ट्स थेट तुमच्या स्वतःच्या
              Google Drive मधील <span className="font-semibold text-slate-800">SmartCRC_Master_Database</span> Google Sheet मध्ये सुरक्षित राहतात.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3.5 bg-white border border-slate-200 rounded-xl p-4">
              <FileSpreadsheet className="w-5 h-5 text-teal-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">स्वयंचलित Google Sheet बॅकअप</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  केंद्र/तालुका, शाळा आणि शिक्षकांचा डेटा तुमच्या Google Drive वर आपोआप सिंक होतो — कोणताही सर्व्हर खर्च नाही.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 bg-white border border-slate-200 rounded-xl p-4">
              <LayoutGrid className="w-5 h-5 text-indigo-800 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">सुटसुटीत 2 मोड प्रणाली</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  मोड 1: डेटा संकलन, प्रलंबित ट्रॅकर व Excel/PDF. मोड 2: गटानुसार चार्ट, UDISE शाळा डॅशबोर्ड व फॅक्टर रिपोर्ट.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 bg-white border border-slate-200 rounded-xl p-4">
              <ShieldCheck className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">केवळ Gmail द्वारे सुरक्षित प्रवेश</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  पासवर्ड लक्षात ठेवण्याची गरज नाही; स्वतःची प्राथमिक माहिती भरून एका क्लिकवर Google खात्याने लॉगिन करा.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-7 max-w-md mx-auto space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">अधिकारी लॉगिन</h2>
              <p className="text-xs text-slate-500 mt-1">
                पुढे जाण्यासाठी प्रथम तुमचे संपूर्ण नाव, मोबाईल नंबर व पद सेव्ह करा; त्यानंतर Google (Gmail) लॉगिन सुरू होईल.
              </p>
            </div>

            <form onSubmit={handleSavePreLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1. वैयक्तिक संपूर्ण नाव *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setInfoSaved(false);
                  }}
                  placeholder="उदा. श्री. प्रकाश रामराव देशमुख"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  2. मोबाईल नंबर (10 अंकी 0-9) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={mobile}
                  onChange={(e) => {
                    setMobile(normalizeMobile(e.target.value));
                    setInfoSaved(false);
                  }}
                  placeholder="उदा. 9822000001"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-indigo-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  3. पद निवडा *
                </label>
                <select
                  required
                  value={designation}
                  onChange={(e) => {
                    setDesignation(e.target.value as OfficerDesignation);
                    setInfoSaved(false);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-indigo-700"
                >
                  <option value="">-- पद निवडा --</option>
                  {DESIGNATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg p-3 font-semibold">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className={`w-full py-2.5 px-4 text-sm font-bold rounded-lg transition cursor-pointer flex items-center justify-center gap-2 ${
                  infoSaved
                    ? 'bg-teal-50 text-teal-800 border border-teal-300'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {infoSaved ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-teal-700" />
                    <span>माहिती सेव्ह झाली (बदल असल्यास पुन्हा दाबा)</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>वरील माहिती सेव्ह करा</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy || !infoSaved}
                className={`w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition ${
                  infoSaved
                    ? 'bg-indigo-900 hover:bg-indigo-950 text-white cursor-pointer shadow-xs'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                {infoSaved ? (
                  <svg className="w-4 h-4 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.17 7.19 24 12 24z" />
                    <path fill="#FBBC05" d="M5.03 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.03C.37 7.49 0 8.96 0 10.67c0 1.71.37 3.18 1.03 4.5l4-1.14z" />
                    <path fill="#EA4335" d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.19 0 3.04 2.83 1.03 6.83l4 3.14c.98-2.95 3.73-5.22 6.97-5.22z" />
                  </svg>
                ) : (
                  <Lock className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {busy
                    ? 'लॉगिन सुरू आहे...'
                    : infoSaved
                      ? 'Google (Gmail) द्वारे लॉगिन करा'
                      : 'प्रथम वरील 3 माहिती सेव्ह करा'}
                </span>
                {infoSaved && <ArrowRight className="w-4 h-4 shrink-0" />}
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-slate-900 border-t-4 border-amber-400 text-slate-300 py-5 px-4 text-center text-xs">
        <span className="text-amber-300 font-bold">© 2026 SaveZPSchools.in. सर्व हक्क राखीव.</span>
      </footer>
    </div>
  );
};
