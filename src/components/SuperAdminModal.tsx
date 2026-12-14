import React, { useEffect, useMemo, useState } from 'react';
import {
  auth,
  fetchAllRegisteredUsers,
  signInWithGoogleDrive,
  SUPER_ADMIN_EMAIL,
} from '../lib/firebase';
import { toEngDigits } from '../lib/digits';
import { exportAutoFitXlsx } from '../lib/excel';
import { UserAccountDoc } from '../types';
import {
  Download,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

const STATIC_ADMIN_CRED_KEY = 'smartcrc_sa_cred_v1';

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const SuperAdminModal: React.FC<Props> = ({ open, onClose }) => {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [needsClaim, setNeedsClaim] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [users, setUsers] = useState<UserAccountDoc[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [designationFilter, setDesignationFilter] = useState('');
  const [currentEmail, setCurrentEmail] = useState<string | null>(
    auth.currentUser?.email || null
  );

  useEffect(() => {
    if (!open) return;
    setErrMsg('');
    setCurrentEmail(auth.currentUser?.email || null);
    setStatusLoading(true);
    fetch('/api/super-admin/status')
      .then(async (r) => {
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) {
          throw new Error('static_host');
        }
        return r.json();
      })
      .then((d) => {
        setStaticMode(false);
        setNeedsClaim(Boolean(d.needsClaim));
      })
      .catch(() => {
        // Static hosting fallback (e.g., GitHub Pages where /api/* is absent)
        setStaticMode(true);
        const existing = localStorage.getItem(STATIC_ADMIN_CRED_KEY);
        setNeedsClaim(!existing);
      })
      .finally(() => setStatusLoading(false));
  }, [open]);

  const loadDirectory = async () => {
    setLoadingUsers(true);
    setErrMsg('');
    try {
      const list = await fetchAllRegisteredUsers();
      setUsers(list);
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error
          ? err.message
          : 'नोंदणीकृत अधिकाऱ्यांची यादी लोड करताना त्रुटी आली.'
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (open && adminToken && currentEmail === SUPER_ADMIN_EMAIL) {
      loadDirectory();
    }
  }, [open, adminToken, currentEmail]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setAuthBusy(true);
    try {
      const trimmed = passcodeInput.trim();
      if (staticMode) {
        if (needsClaim) {
          if (trimmed.length < 4 || trimmed.length > 64) {
            setErrMsg('पासवर्ड किमान 4 अक्षरांचा असावा.');
            return;
          }
          const salt = randomHex(16);
          const hash = await sha256Hex(`${salt}:${trimmed}`);
          localStorage.setItem(STATIC_ADMIN_CRED_KEY, JSON.stringify({ salt, hash }));
          setAdminToken('static_verified');
          setNeedsClaim(false);
          setPasscodeInput('');
          setCurrentEmail(auth.currentUser?.email || null);
          return;
        }
        const raw = localStorage.getItem(STATIC_ADMIN_CRED_KEY);
        if (!raw) {
          setNeedsClaim(true);
          setErrMsg('प्रथम वेळेस पासवर्ड सेट करा.');
          return;
        }
        const parsed = JSON.parse(raw) as { salt: string; hash: string };
        const candidateHash = await sha256Hex(`${parsed.salt}:${trimmed}`);
        if (candidateHash !== parsed.hash) {
          setErrMsg('चुकीचा Super Admin पासवर्ड!');
          return;
        }
        setAdminToken('static_verified');
        setPasscodeInput('');
        setCurrentEmail(auth.currentUser?.email || null);
        return;
      }

      const endpoint = needsClaim ? '/api/super-admin/claim' : '/api/super-admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.error || 'पासवर्ड पडताळणी अयशस्वी झाली.');
        return;
      }
      setAdminToken(data.token);
      setNeedsClaim(false);
      setPasscodeInput('');
      setCurrentEmail(auth.currentUser?.email || null);
    } catch {
      setErrMsg('पासवर्ड तपासताना त्रुटी आली.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyAdminGoogle = async () => {
    setAuthBusy(true);
    setErrMsg('');
    try {
      const { user } = await signInWithGoogleDrive();
      setCurrentEmail(user.email || null);
      if (user.email !== SUPER_ADMIN_EMAIL) {
        setErrMsg(
          `हा सुपर अ‍ॅडमिन विभाग केवळ ${SUPER_ADMIN_EMAIL} या खात्यासाठी मर्यादित आहे.`
        );
      }
    } catch (err: unknown) {
      setErrMsg((err as { message?: string })?.message || 'Google सत्यापन रद्द झाले.');
    } finally {
      setAuthBusy(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = toEngDigits(searchQuery).toLowerCase().trim();
    return users.filter((u) => {
      if (designationFilter && (u.designation || '') !== designationFilter) return false;
      if (!q) return true;
      return `${u.displayName || ''} ${u.mobile || ''} ${u.designation || ''} ${u.email || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [users, searchQuery, designationFilter]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      beo: users.filter((u) => u.designation === 'गटशिक्षणाधिकारी').length,
      eo: users.filter((u) => u.designation === 'शिक्षण विस्तार अधिकारी').length,
      crc: users.filter((u) => u.designation === 'केंद्रप्रमुख').length,
    };
  }, [users]);

  const exportExcel = () => {
    const hdrs = [
      'अ.क्र.',
      'संपूर्ण नाव',
      'मोबाईल नंबर',
      'पदनाम',
      'ईमेल आयडी',
      'Master Sheet स्थिती',
      'शेवटचा लॉगिन',
    ];
    const rows = [
      hdrs,
      ...filteredUsers.map((u, i) => [
        i + 1,
        u.displayName || '-',
        toEngDigits(u.mobile || '-'),
        u.designation || '-',
        u.email || '-',
        u.setupCompleted ? 'पूर्ण' : 'प्रलंबित',
        u.lastLoginAt ? toEngDigits(u.lastLoginAt.slice(0, 16).replace('T', ' ')) : '-',
      ]),
    ];
    exportAutoFitXlsx('SmartCRC_SuperAdmin_Users.xlsx', 'Registered_Officers', rows);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white border-b-2 border-amber-400">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold">Super Admin पॅनेल (नोंदणीकृत अधिकारी यादी)</h3>
              <p className="text-[11px] text-slate-300">
                वेबसाईट वापरणारे सर्व गटशिक्षणाधिकारी, शिक्षण विस्तार अधिकारी व केंद्रप्रमुख तपशील
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {statusLoading ? (
            <div className="py-12 text-center text-sm text-slate-600">तपासत आहे...</div>
          ) : !adminToken ? (
            <form
              onSubmit={handlePasscodeSubmit}
              className="max-w-sm mx-auto my-6 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Lock className="w-4 h-4 text-indigo-800" />
                <span>
                  {needsClaim
                    ? 'प्रथम वेळेस Super Admin पासवर्ड सेट करा'
                    : 'Super Admin पासवर्ड प्रविष्ट करा'}
                </span>
              </div>
              {needsClaim && (
                <p className="text-xs text-slate-600">
                  तुमचा निर्धारित पासवर्ड (उदा. AD2026) येथे टाकून जतन करा; त्यानंतर प्रत्येक वेळी तोच पासवर्ड वापरता येईल.
                </p>
              )}
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="पासवर्ड टाका..."
                autoFocus
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-indigo-700"
              />
              {errMsg && (
                <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {errMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 bg-indigo-900 hover:bg-indigo-950 text-white text-sm font-bold rounded-lg cursor-pointer disabled:opacity-60"
              >
                {authBusy ? 'तपासत आहे...' : needsClaim ? 'पासवर्ड सेट करा व उघडा' : 'अनलॉक करा'}
              </button>
            </form>
          ) : currentEmail !== SUPER_ADMIN_EMAIL ? (
            <div className="max-w-md mx-auto my-6 bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-4">
              <Users className="w-8 h-8 text-indigo-800 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">
                  Super Admin Gmail सत्यापन आवश्यक
                </h4>
                <p className="text-xs text-slate-600">
                  अधिकाऱ्यांची संपूर्ण यादी पाहण्यासाठी कृपया{' '}
                  <span className="font-semibold">{SUPER_ADMIN_EMAIL}</span> या अ‍ॅडमिन Gmail ने सत्यापन करा.
                </p>
              </div>
              {errMsg && (
                <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {errMsg}
                </div>
              )}
              <button
                type="button"
                onClick={handleVerifyAdminGoogle}
                disabled={authBusy}
                className="px-5 py-2.5 bg-indigo-900 hover:bg-indigo-950 text-white text-xs sm:text-sm font-bold rounded-lg cursor-pointer"
              >
                {authBusy ? 'सुरू आहे...' : 'Admin Google खात्याने सत्यापन करा'}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs text-slate-500">एकूण नोंदणीकृत</div>
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {stats.total}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs text-slate-500">गटशिक्षणाधिकारी</div>
                  <div className="text-2xl font-extrabold text-indigo-900 tabular-nums">
                    {stats.beo}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs text-slate-500">शिक्षण विस्तार अधिकारी</div>
                  <div className="text-2xl font-extrabold text-teal-700 tabular-nums">
                    {stats.eo}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs text-slate-500">केंद्रप्रमुख</div>
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {stats.crc}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="नाव, मोबाईल नंबर किंवा ईमेल शोधा..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <select
                  value={designationFilter}
                  onChange={(e) => setDesignationFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">सर्व पदे</option>
                  <option value="गटशिक्षणाधिकारी">गटशिक्षणाधिकारी</option>
                  <option value="शिक्षण विस्तार अधिकारी">शिक्षण विस्तार अधिकारी</option>
                  <option value="केंद्रप्रमुख">केंद्रप्रमुख</option>
                </select>
                <button
                  type="button"
                  onClick={loadDirectory}
                  disabled={loadingUsers}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
                  <span>रिफ्रेश</span>
                </button>
                <button
                  type="button"
                  onClick={exportExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel (.xlsx) डाउनलोड</span>
                </button>
              </div>

              {errMsg && (
                <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {errMsg}
                </div>
              )}

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left tabular-nums">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">अ.क्र.</th>
                      <th className="py-2.5 px-3 font-bold">संपूर्ण नाव</th>
                      <th className="py-2.5 px-3 font-bold">मोबाईल नंबर</th>
                      <th className="py-2.5 px-3 font-bold">पदनाम</th>
                      <th className="py-2.5 px-3 font-bold">Gmail आयडी</th>
                      <th className="py-2.5 px-3 font-bold">Setup स्थिती</th>
                      <th className="py-2.5 px-3 font-bold">शेवटचा लॉगिन</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          यादी लोड होत आहे...
                        </td>
                      </tr>
                    ) : filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          कोणतीही नोंद आढळली नाही.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u, idx) => (
                        <tr key={u.uid} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {u.displayName || '-'}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-indigo-900">
                            {toEngDigits(u.mobile || '-')}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{u.designation || '-'}</td>
                          <td className="py-2.5 px-3 text-slate-600">{u.email}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`font-semibold ${
                                u.setupCompleted ? 'text-teal-700' : 'text-amber-700'
                              }`}
                            >
                              {u.setupCompleted ? 'पूर्ण' : 'बाकी'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {u.lastLoginAt ? u.lastLoginAt.slice(0, 16).replace('T', ' ') : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
