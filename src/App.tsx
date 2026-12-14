import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  connectGoogleDriveForExistingUser,
  ensureUserMetadata,
  signOutUser,
  testConnection,
  updateUserSheetMetadata,
} from './lib/firebase';
import {
  findOrCreateMasterSpreadsheet,
  loadDatabaseFromGoogleSheet,
  syncAllMasterToGoogleSheet,
  syncDraftsOnlyToGoogleSheet,
  WorkspaceAuthError,
} from './lib/workspace';
import { createDefaultStudioConfig } from './lib/templates';
import { generateProjectBundle, GeneratedBundle } from './lib/generators';
import { makeId } from './lib/digits';
import {
  ConfirmDialogState,
  OfficerProfile,
  PreLoginInfo,
  SavedDraft,
  SchoolRecord,
  StudioProjectConfig,
  TeacherRecord,
  UserAccountDoc,
} from './types';
import { AuthView } from './components/AuthView';
import { MasterSetupView } from './components/MasterSetupView';
import { StudioBuilderView } from './components/StudioBuilderView';
import { OutputView } from './components/OutputView';
import { ConfirmModal } from './components/ConfirmModal';
import { SuperAdminModal } from './components/SuperAdminModal';
import {
  ClipboardCheck,
  Database,
  FileCode,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
} from 'lucide-react';

type AppTab = 'setup' | 'studio' | 'output';

function defaultOfficerProfile(user: User | null, meta: UserAccountDoc | null): OfficerProfile {
  return {
    level: 'cluster',
    taluka: '',
    clusterName: '',
    officerName: meta?.displayName || user?.displayName || '',
    designation: meta?.designation || 'केंद्रप्रमुख',
    whatsappMobile: meta?.mobile || '',
    email: user?.email || '',
    manualTotalSchools: 0,
    manualTotalBoys: 0,
    manualTotalGirls: 0,
    visibility: {
      showOfficerName: true,
      showMobile: false,
      showEmail: false,
      showLocation: true,
      showStudentTotals: false,
    },
    updatedAt: '',
  };
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userMeta, setUserMeta] = useState<UserAccountDoc | null>(null);
  // Strictly in-memory OAuth token (never stored in localStorage/sessionStorage)
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);

  const [sheetId, setSheetId] = useState<string>('');
  const [sheetUrl, setSheetUrl] = useState<string>('');
  const [syncingDrive, setSyncingDrive] = useState(false);
  const [offlineWarning, setOfflineWarning] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('setup');
  const [profile, setProfile] = useState<OfficerProfile>(() => defaultOfficerProfile(null, null));
  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [studioConfig, setStudioConfig] = useState<StudioProjectConfig>(() =>
    createDefaultStudioConfig('', '', 'cluster')
  );

  const [generatedBundle, setGeneratedBundle] = useState<GeneratedBundle | null>(null);
  const [codeVersion, setCodeVersion] = useState(0);
  const [generatedAt, setGeneratedAt] = useState('');

  const [toastMsg, setToastMsg] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [superAdminOpen, setSuperAdminOpen] = useState(false);
  const [headerLogoClicks, setHeaderLogoClicks] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    if (headerLogoClicks === 0) return;
    const t = setTimeout(() => setHeaderLogoClicks(0), 2500);
    return () => clearTimeout(t);
  }, [headerLogoClicks]);

  const handleHeaderLogoTap = () => {
    const next = headerLogoClicks + 1;
    if (next >= 5) {
      setHeaderLogoClicks(0);
      setSuperAdminOpen(true);
    } else {
      setHeaderLogoClicks(next);
    }
  };

  const cacheLocally = useCallback(
    (
      uid: string,
      nextProfile: OfficerProfile,
      nextSchools: SchoolRecord[],
      nextTeachers: TeacherRecord[],
      nextDrafts: SavedDraft[]
    ) => {
      try {
        localStorage.setItem(
          `smartcrc_cache_${uid}`,
          JSON.stringify({
            profile: nextProfile,
            schools: nextSchools,
            teachers: nextTeachers,
            drafts: nextDrafts,
          })
        );
      } catch {
        // ignore quota errors in localStorage
      }
    },
    []
  );

  const bootstrapDriveAndSheet = useCallback(
    async (
      token: string,
      currentUser: User,
      meta: UserAccountDoc,
      preLogin?: PreLoginInfo
    ) => {
      setSyncingDrive(true);
      try {
        const handle = await findOrCreateMasterSpreadsheet(token, meta.masterSheetId || undefined);
        setSheetId(handle.spreadsheetId);
        setSheetUrl(handle.spreadsheetUrl);

        if (handle.spreadsheetId !== meta.masterSheetId) {
          await updateUserSheetMetadata(currentUser.uid, {
            masterSheetId: handle.spreadsheetId,
            masterSheetTitle: handle.title,
          });
          setUserMeta((prev) =>
            prev ? { ...prev, masterSheetId: handle.spreadsheetId } : prev
          );
        }

        const remote = await loadDatabaseFromGoogleSheet(token, handle.spreadsheetId);
        const mergedProfile: OfficerProfile = remote.profile
          ? {
              ...remote.profile,
              officerName:
                remote.profile.officerName || preLogin?.fullName || meta.displayName || '',
              whatsappMobile:
                remote.profile.whatsappMobile || preLogin?.mobile || meta.mobile || '',
              designation:
                remote.profile.designation || preLogin?.designation || meta.designation || 'केंद्रप्रमुख',
              email: remote.profile.email || currentUser.email || '',
            }
          : {
              ...defaultOfficerProfile(currentUser, meta),
              officerName: preLogin?.fullName || meta.displayName || currentUser.displayName || '',
              whatsappMobile: preLogin?.mobile || meta.mobile || '',
              designation: preLogin?.designation || meta.designation || 'केंद्रप्रमुख',
            };

        setProfile(mergedProfile);
        if (remote.schools.length > 0) setSchools(remote.schools);
        if (remote.teachers.length > 0) setTeachers(remote.teachers);
        if (remote.drafts.length > 0) setDrafts(remote.drafts);

        setStudioConfig((prev) => ({
          ...prev,
          sub:
            prev.sub ||
            [
              mergedProfile.clusterName ? `केंद्र ${mergedProfile.clusterName}` : '',
              mergedProfile.taluka ? `ता. ${mergedProfile.taluka}` : '',
            ]
              .filter(Boolean)
              .join(', '),
        }));

        cacheLocally(
          currentUser.uid,
          mergedProfile,
          remote.schools,
          remote.teachers,
          remote.drafts
        );

        showToast(
          handle.createdNew
            ? 'तुमच्या Google Drive मध्ये SmartCRC_Master_Database Sheet तयार झाले!'
            : 'Google Drive मधील SmartCRC_Master_Database डेटा लोड झाला!'
        );
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          setGoogleAccessToken(null);
          showToast(err.message);
        } else {
          showToast(
            err instanceof Error ? err.message : 'Google Sheet जोडताना त्रुटी आली.'
          );
        }
      } finally {
        setSyncingDrive(false);
      }
    },
    [cacheLocally, showToast]
  );

  // Startup connection check & Auth state listener
  useEffect(() => {
    testConnection().then((res) => {
      if (res.offline) setOfflineWarning(true);
    });

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setGoogleAccessToken(null);
        setUserMeta(null);
        setSheetId('');
        setSheetUrl('');
        setAuthReady(true);
        return;
      }

      try {
        let preLoginOverride: { displayName?: string; mobile?: string; designation?: string } | undefined;
        try {
          const preRaw = localStorage.getItem('smartcrc_prelogin_info');
          if (preRaw) {
            const parsed = JSON.parse(preRaw) as Partial<PreLoginInfo>;
            if (parsed.fullName || parsed.mobile || parsed.designation) {
              preLoginOverride = {
                displayName: parsed.fullName,
                mobile: parsed.mobile,
                designation: parsed.designation,
              };
            }
          }
        } catch {
          // ignore
        }

        const meta = await ensureUserMetadata(fbUser, preLoginOverride);
        setUserMeta(meta);
        if (meta.masterSheetId) {
          setSheetId(meta.masterSheetId);
          setSheetUrl(`https://docs.google.com/spreadsheets/d/${meta.masterSheetId}/edit`);
        }

        const cachedRaw = localStorage.getItem(`smartcrc_cache_${fbUser.uid}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached.profile) setProfile(cached.profile);
          if (Array.isArray(cached.schools)) setSchools(cached.schools);
          if (Array.isArray(cached.teachers)) setTeachers(cached.teachers);
          if (Array.isArray(cached.drafts)) setDrafts(cached.drafts);
          if (cached.profile?.taluka || cached.profile?.clusterName) {
            setStudioConfig(
              createDefaultStudioConfig(
                cached.profile.taluka || '',
                cached.profile.clusterName || '',
                cached.profile.level || 'cluster'
              )
            );
          }
        } else {
          setProfile(defaultOfficerProfile(fbUser, meta));
        }

        if (meta.setupCompleted) {
          setActiveTab('studio');
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  const handleAuthSuccess = async (
    fbUser: User,
    token: string | null,
    preLogin: PreLoginInfo
  ) => {
    setUser(fbUser);
    if (token) setGoogleAccessToken(token);
    const meta = await ensureUserMetadata(fbUser, {
      displayName: preLogin.fullName,
      mobile: preLogin.mobile,
      designation: preLogin.designation,
    });
    setUserMeta(meta);
    setProfile((prev) => ({
      ...prev,
      officerName: prev.officerName || preLogin.fullName,
      whatsappMobile: prev.whatsappMobile || preLogin.mobile,
      designation: preLogin.designation,
      email: fbUser.email || prev.email,
    }));
    if (token) {
      await bootstrapDriveAndSheet(token, fbUser, meta, preLogin);
    }
  };

  const handleConnectDrive = async () => {
    if (!user) return;
    setSyncingDrive(true);
    try {
      const { user: updatedUser, accessToken } = await connectGoogleDriveForExistingUser();
      if (!accessToken) {
        showToast('Google Drive परवानगी टोकन मिळाला नाही. कृपया पुन्हा प्रयत्न करा.');
        return;
      }
      setGoogleAccessToken(accessToken);
      const meta = userMeta || (await ensureUserMetadata(updatedUser));
      await bootstrapDriveAndSheet(accessToken, updatedUser, meta);
    } catch (err: unknown) {
      showToast((err as { message?: string })?.message || 'Google Drive जोडणे रद्द झाले.');
    } finally {
      setSyncingDrive(false);
    }
  };

  const executeSaveAndSync = async (tokenToUse: string) => {
    if (!user) return;
    setConfirmBusy(true);
    try {
      let targetId = sheetId;
      let targetUrl = sheetUrl;
      if (!targetId) {
        const handle = await findOrCreateMasterSpreadsheet(tokenToUse, userMeta?.masterSheetId);
        targetId = handle.spreadsheetId;
        targetUrl = handle.spreadsheetUrl;
        setSheetId(targetId);
        setSheetUrl(targetUrl);
      }
      await syncAllMasterToGoogleSheet(tokenToUse, targetId, {
        profile,
        schools,
        teachers,
        drafts,
      });
      const nowIso = new Date().toISOString();
      await updateUserSheetMetadata(user.uid, {
        masterSheetId: targetId,
        masterSheetTitle: 'SmartCRC_Master_Database',
        setupCompleted: true,
        lastSyncedAt: nowIso,
        displayName: profile.officerName.slice(0, 120),
        mobile: profile.whatsappMobile.slice(0, 15),
        designation: profile.designation.slice(0, 100),
      });
      cacheLocally(user.uid, profile, schools, teachers, drafts);
      setConfirmDialog(null);
      showToast('सर्व One-Time Setup माहिती Google Sheet वर सुरक्षित सेव्ह झाली!');
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        setGoogleAccessToken(null);
      }
      showToast(err instanceof Error ? err.message : 'Google Sheet वर सेव्ह करताना त्रुटी आली.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleRequestSaveAndSync = async () => {
    if (!user) return;
    cacheLocally(user.uid, profile, schools, teachers, drafts);

    if (!googleAccessToken) {
      setConfirmDialog({
        open: true,
        title: 'Google Drive व Google Sheet जोडा',
        message:
          'तुमची माहिती ब्राउझरमध्ये तात्पुरती जतन झाली आहे. ती तुमच्या स्वतःच्या Google Drive मधील SmartCRC_Master_Database शीटवर सेव्ह करण्यासाठी Google Drive ची परवानगी आवश्यक आहे.',
        details: [
          'फक्त या अ‍ॅपने तयार केलेल्या SmartCRC_Master_Database शीटवरच डेटा लिहिला जाईल.',
          'अधिकारी प्रोफाइल, ' + schools.length + ' शाळा व ' + teachers.length + ' शिक्षक सिंक होतील.',
        ],
        confirmLabel: 'Google Drive जोडा आणि सिंक करा',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            const { accessToken } = await connectGoogleDriveForExistingUser();
            if (!accessToken) {
              showToast('परवानगी टोकन मिळाला नाही.');
              setConfirmBusy(false);
              return;
            }
            setGoogleAccessToken(accessToken);
            await executeSaveAndSync(accessToken);
          } catch (err: unknown) {
            setConfirmBusy(false);
            showToast((err as { message?: string })?.message || 'Google Drive जोडणे रद्द झाले.');
          }
        },
      });
      return;
    }

    setConfirmDialog({
      open: true,
      title: 'Google Sheet वर डेटा अद्ययावत करायचा का?',
      message:
        'खालील टॅबमधील माहिती तुमच्या Google Drive वरील SmartCRC_Master_Database शीटमध्ये सेव्ह व सिंक केली जाईल.',
      details: [
        'Officer_Profile: अधिकारी माहिती व दृश्यमानता पर्याय',
        `Master_Schools: ${schools.length} शाळा`,
        `Master_Teachers: ${teachers.length} शिक्षक`,
        `Saved_Drafts: ${drafts.length} जतन केलेले ड्राफ्ट्स`,
      ],
      confirmLabel: 'होय, Google Sheet मध्ये सेव्ह करा',
      onConfirm: () => executeSaveAndSync(googleAccessToken),
    });
  };

  const handleSaveDraft = (cfg: StudioProjectConfig) => {
    if (!user) return;
    const cleanTitle = cfg.title.trim() || 'SmartCRC ड्राफ्ट';
    const existingIdx = drafts.findIndex(
      (d) => d.title === cleanTitle && d.mode === cfg.mode
    );
    const updatedItem: SavedDraft = {
      id: existingIdx >= 0 ? drafts[existingIdx].id : makeId('draft'),
      title: cleanTitle,
      mode: cfg.mode,
      updatedAt: new Date().toISOString(),
      config: { ...cfg, title: cleanTitle },
    };
    const nextDrafts =
      existingIdx >= 0
        ? drafts.map((d, i) => (i === existingIdx ? updatedItem : d))
        : [updatedItem, ...drafts];

    setDrafts(nextDrafts);
    cacheLocally(user.uid, profile, schools, teachers, nextDrafts);

    if (googleAccessToken && sheetId) {
      setConfirmDialog({
        open: true,
        title: 'ड्राफ्ट Google Sheet वर सेव्ह करायचा का?',
        message: `"${cleanTitle}" हा ड्राफ्ट SmartCRC_Master_Database मधील Saved_Drafts टॅबमध्ये जतन करायचा का?`,
        details: [`एकूण ड्राफ्ट्स: ${nextDrafts.length}`, 'तुम्ही नंतर कधीही हा ड्राफ्ट पुन्हा वापरू शकता.'],
        confirmLabel: 'होय, ड्राफ्ट सिंक करा',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            await syncDraftsOnlyToGoogleSheet(googleAccessToken, sheetId, nextDrafts);
            setConfirmDialog(null);
            showToast('ड्राफ्ट Google Sheet मध्ये यशस्वीरित्या सेव्ह झाला!');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'ड्राफ्ट सिंक अयशस्वी.');
          } finally {
            setConfirmBusy(false);
          }
        },
      });
    } else {
      showToast('ड्राफ्ट स्थानिक स्टोरेजमध्ये सेव्ह झाला! Google Drive जोडल्यावर तो Sheet वरही जतन होईल.');
    }
  };

  const handleDeleteDraft = (draftId: string) => {
    if (!user) return;
    const target = drafts.find((d) => d.id === draftId);
    const nextDrafts = drafts.filter((d) => d.id !== draftId);

    if (googleAccessToken && sheetId) {
      setConfirmDialog({
        open: true,
        title: 'ड्राफ्ट हटवायचा का?',
        message: `"${target?.title || 'ड्राफ्ट'}" हा प्रकल्प Saved_Drafts टॅबमधून कायमचा काढून टाकायचा का?`,
        details: ['हटवल्यानंतर हा ड्राफ्ट पुन्हा परत मिळणार नाही.'],
        confirmLabel: 'होय, ड्राफ्ट हटवा',
        tone: 'danger',
        onConfirm: async () => {
          setConfirmBusy(true);
          try {
            setDrafts(nextDrafts);
            cacheLocally(user.uid, profile, schools, teachers, nextDrafts);
            await syncDraftsOnlyToGoogleSheet(googleAccessToken, sheetId, nextDrafts);
            setConfirmDialog(null);
            showToast('ड्राफ्ट हटवला गेला.');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'ड्राफ्ट हटवताना त्रुटी आली.');
          } finally {
            setConfirmBusy(false);
          }
        },
      });
    } else {
      setDrafts(nextDrafts);
      cacheLocally(user.uid, profile, schools, teachers, nextDrafts);
      showToast('ड्राफ्ट काढून टाकला.');
    }
  };

  const handleGenerateCode = () => {
    const cleanCfg: StudioProjectConfig = {
      ...studioConfig,
      title:
        studioConfig.title.trim() ||
        (studioConfig.mode === 'data_collection'
          ? 'SmartCRC डेटा संकलन प्रणाली'
          : 'SmartCRC डॅशबोर्ड व रिपोर्ट'),
    };
    setStudioConfig(cleanCfg);
    const out = generateProjectBundle(cleanCfg, profile, schools, teachers);
    setGeneratedBundle(out);
    setCodeVersion((v) => v + 1);
    setGeneratedAt(
      new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    );
    setActiveTab('output');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    setGoogleAccessToken(null);
    await signOutUser();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-600">SmartCRC लोड होत आहे...</div>
      </div>
    );
  }

  return (
    <>
      {!user ? (
        <AuthView
          onAuthenticated={handleAuthSuccess}
          onLogoFiveClicks={() => setSuperAdminOpen(true)}
        />
      ) : (
        <div className="min-h-screen bg-slate-50 flex flex-col">
          {/* 3-ZONE TOP BAR */}
          <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
              {/* Left: Brand (5 clicks on logo opens Super Admin) */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleHeaderLogoTap}
                  className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-1 shrink-0 cursor-pointer select-none focus:outline-none"
                  title="SmartCRC"
                >
                  <svg viewBox="0 0 100 100" className="w-7 h-7">
                    <polygon points="50,6 53,13 60,16 53,19 50,26 47,19 40,16 47,13" fill="#f59e0b" />
                    <polyline points="26,35 37,26 50,36 66,28 74,18" fill="none" stroke="#0d9488" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M14,46 L48,52 L48,84 L14,78 Z" fill="#f59e0b" />
                    <path d="M52,52 L86,46 L86,78 L52,84 Z" fill="#1e3a8a" />
                    <path d="M10,49 L10,82 L49,89 L50,91 L51,89 L90,82 L90,49" fill="none" stroke="#1e3a8a" strokeWidth="4" strokeLinejoin="round" />
                  </svg>
                </button>
                <div>
                  <div className="text-lg font-extrabold text-indigo-950 leading-none">
                    Smart<span className="text-teal-700">CRC</span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate max-w-[200px]">
                    {profile.officerName || user.email}
                  </div>
                </div>
              </div>

              {/* Center: Workspace Tabs */}
              <nav className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab('setup')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold cursor-pointer transition ${
                    activeTab === 'setup'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>1. One-Time Setup</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('studio')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold cursor-pointer transition ${
                    activeTab === 'studio'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>2. स्टुडिओ (2 मोड)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('output')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold cursor-pointer transition ${
                    activeTab === 'output'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>3. तयार कोड {codeVersion > 0 ? `(v${codeVersion}.0)` : ''}</span>
                </button>
              </nav>

              {/* Right: Drive & Logout */}
              <div className="flex items-center gap-2">
                {googleAccessToken ? (
                  <button
                    type="button"
                    onClick={handleRequestSaveAndSync}
                    disabled={syncingDrive}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingDrive ? 'animate-spin' : ''}`} />
                    <span>Drive सिंक</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConnectDrive}
                    disabled={syncingDrive}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Google Drive जोडा</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 border border-slate-200 rounded-lg bg-white cursor-pointer"
                  title="बाहेर पडा"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">बाहेर पडा</span>
                </button>
              </div>
            </div>
          </header>

          {offlineWarning && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs text-center py-2 px-4 font-semibold">
              इंटरनेट किंवा Firebase कनेक्शन तपासता येत नाही; ऑफलाइन कॅशे मोड सुरू आहे.
            </div>
          )}

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
            {activeTab === 'setup' && (
              <MasterSetupView
                profile={profile}
                schools={schools}
                teachers={teachers}
                driveConnected={Boolean(googleAccessToken)}
                sheetUrl={sheetUrl}
                onProfileChange={(next) => {
                  setProfile(next);
                  cacheLocally(user.uid, next, schools, teachers, drafts);
                }}
                onSchoolsChange={(next) => {
                  setSchools(next);
                  cacheLocally(user.uid, profile, next, teachers, drafts);
                }}
                onTeachersChange={(next) => {
                  setTeachers(next);
                  cacheLocally(user.uid, profile, schools, next, drafts);
                }}
                onRequestSaveAndSync={handleRequestSaveAndSync}
                onProceedToStudio={() => setActiveTab('studio')}
                onToast={showToast}
              />
            )}

            {activeTab === 'studio' && (
              <StudioBuilderView
                config={studioConfig}
                profile={profile}
                schools={schools}
                teachers={teachers}
                drafts={drafts}
                onChange={setStudioConfig}
                onSaveDraft={handleSaveDraft}
                onLoadDraft={(d) => {
                  setStudioConfig(d.config);
                  showToast(`ड्राफ्ट लोड झाला: ${d.title}`);
                }}
                onDeleteDraft={handleDeleteDraft}
                onGenerateCode={handleGenerateCode}
                onEditMasterSetup={() => setActiveTab('setup')}
                onToast={showToast}
              />
            )}

            {activeTab === 'output' && (
              <OutputView
                bundle={generatedBundle}
                version={codeVersion || 1}
                generatedAt={generatedAt}
                onBackToStudio={() => setActiveTab('studio')}
              />
            )}
          </main>

          <footer className="bg-slate-900 border-t-4 border-amber-400 text-slate-300 py-5 px-4 text-center">
            <div className="max-w-3xl mx-auto space-y-1">
              <div className="text-sm font-bold text-amber-300">
                © 2026 SaveZPSchools.in. सर्व हक्क राखीव.
              </div>
              <p className="text-xs text-slate-400">
                &apos;SmartCRC&apos; प्रणालीतील सर्व तांत्रिक संरचना व डिझाइन SaveZPSchools.in यांच्या मालकीचे आहे.
              </p>
            </div>
          </footer>

          <ConfirmModal
            dialog={confirmDialog}
            busy={confirmBusy}
            onClose={() => !confirmBusy && setConfirmDialog(null)}
          />

          {toastMsg && (
            <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold shadow-lg border-l-4 border-amber-400">
              {toastMsg}
            </div>
          )}
        </div>
      )}

      <SuperAdminModal
        open={superAdminOpen}
        onClose={() => setSuperAdminOpen(false)}
      />
    </>
  );
}

export default App;
