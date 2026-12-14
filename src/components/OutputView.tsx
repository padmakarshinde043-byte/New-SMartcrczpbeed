import React, { useState } from 'react';
import { GeneratedBundle } from '../lib/generators';
import { Check, Copy, Download, FileCode2, HelpCircle, ArrowLeft } from 'lucide-react';

interface Props {
  bundle: GeneratedBundle | null;
  version: number;
  generatedAt: string;
  onBackToStudio: () => void;
}

export const OutputView: React.FC<Props> = ({
  bundle,
  version,
  generatedAt,
  onBackToStudio,
}) => {
  const [copiedKey, setCopiedKey] = useState<'gs' | 'html' | null>(null);

  if (!bundle) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
        <p className="text-base font-bold text-slate-800">
          अद्याप कोड तयार केलेला नाही.
        </p>
        <p className="text-xs text-slate-500">
          स्टुडिओमध्ये मोड 1 किंवा मोड 2 निवडून "Code.gs आणि Index.html तयार करा" बटण दाबा.
        </p>
        <button
          type="button"
          onClick={onBackToStudio}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-900 rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> स्टुडिओकडे परत जा
        </button>
      </div>
    );
  }

  const copyText = async (key: 'gs' | 'html', content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  const gsLines = bundle.codeGs.split('\n');
  const htmlLines = bundle.indexHtml.split('\n');

  return (
    <div className="space-y-5">
      <div className="bg-slate-900 text-white rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="bg-amber-400 text-slate-900 text-xs font-extrabold px-2.5 py-1 rounded-md tabular-nums">
            Version {version}.0
          </span>
          <span className="text-sm font-bold">
            Production Code Ready (फक्त Code.gs आणि Index.html)
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span>Generated: {generatedAt}</span>
          <button
            type="button"
            onClick={onBackToStudio}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-white font-semibold cursor-pointer"
          >
            ← स्टुडिओ एडिट करा
          </button>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-xl p-4 text-xs sm:text-sm leading-relaxed">
        {version === 1 ? (
          <>
            <strong>Version 1.0 निर्देश:</strong> खालील दोन्ही फाईल्स कॉपी करून Apps Script मध्ये पेस्ट करा,{' '}
            <b>setupDatabase</b> एकदा Run करा आणि त्यानंतर Web App Deploy करा.
          </>
        ) : (
          <>
            <strong>Version {version}.0 अपडेट निर्देश:</strong> रकाने किंवा मास्टर शाळा बदलल्या असल्यास{' '}
            <b>Code.gs</b> व <b>Index.html</b> दोन्ही अपडेट करून पुन्हा <b>setupDatabase</b> Run करा आणि{' '}
            <b>Deploy → Manage deployments → Edit → New version</b> निवडा.
          </>
        )}
      </div>

      <div className="bg-teal-50 border border-teal-200 rounded-xl p-4">
        <h3 className="text-sm font-bold text-teal-900 mb-2">समाविष्ट तांत्रिक सुविधा:</h3>
        <ul className="space-y-1 text-xs text-teal-900 list-disc pl-5">
          {bundle.featuresSummary.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      </div>

      {/* ONLY FILE 1: Code.gs & FILE 2: Index.html — NO 3RD PROMPT BOX */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileCode2 className="w-4 h-4 text-indigo-800" />
            <span>File 1: Code.gs ({gsLines.length} ओळी)</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => downloadFile('Code.gs', bundle.codeGs)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .gs डाउनलोड
            </button>
            <button
              type="button"
              onClick={() => copyText('gs', bundle.codeGs)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
            >
              {copiedKey === 'gs' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'gs' ? 'Code.gs कॉपी झाले!' : 'Code.gs कॉपी करा'}</span>
            </button>
          </div>
        </div>
        <pre className="bg-slate-900 text-sky-200 p-3.5 rounded-lg text-xs font-mono overflow-x-auto max-h-40">
          {gsLines.slice(0, 14).join('\n')}
          {'\n...'}
        </pre>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileCode2 className="w-4 h-4 text-indigo-800" />
            <span>File 2: Index.html ({htmlLines.length} ओळी)</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => downloadFile('Index.html', bundle.indexHtml)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .html डाउनलोड
            </button>
            <button
              type="button"
              onClick={() => copyText('html', bundle.indexHtml)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
            >
              {copiedKey === 'html' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'html' ? 'Index.html कॉपी झाले!' : 'Index.html कॉपी करा'}</span>
            </button>
          </div>
        </div>
        <pre className="bg-slate-900 text-sky-200 p-3.5 rounded-lg text-xs font-mono overflow-x-auto max-h-40">
          {htmlLines.slice(0, 14).join('\n')}
          {'\n...'}
        </pre>
      </div>

      {/* Step-by-Step Deployment Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          Apps Script मध्ये लाइव्ह करण्याची सोपी पद्धत
        </h3>
        <div className="space-y-2.5">
          {bundle.setupSteps.map((st, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50"
            >
              <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <div className="text-xs sm:text-sm text-slate-700">
                <div className="font-bold text-slate-900">{st.head}</div>
                <div>{st.body}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Error Troubleshooting */}
      <div className="bg-red-50 border border-red-200 rounded-xl p-5 space-y-2.5 text-xs sm:text-sm text-slate-800">
        <div className="flex items-center gap-2 font-bold text-red-900">
          <HelpCircle className="w-4 h-4" />
          <span>Error आल्यास त्वरित मदत व मार्गदर्शन</span>
        </div>
        <div className="bg-white border border-red-100 rounded-lg p-3">
          <strong>1. Authorization required / App isn't verified:</strong> पॉप-अपवर{' '}
          <span className="font-semibold">Review Permissions → तुमचा Gmail → Advanced → Go to ... (unsafe) → Allow</span>{' '}
          वर क्लिक करा.
        </div>
        <div className="bg-white border border-red-100 rounded-lg p-3">
          <strong>2. Google Drive refused to connect:</strong> ब्राउझरमध्ये एकाच वेळी अनेक Gmail लॉगिन असल्यास लिंक नवीन{' '}
          <b>Incognito Window</b> मध्ये उघडा.
        </div>
        <div className="bg-white border border-red-100 rounded-lg p-3">
          <strong>3. सुधारित आवृत्ती (Version 2.0) लाइव्ह करणे:</strong>{' '}
          <span className="font-semibold">Deploy → Manage deployments → Edit → New version</span> निवडून पुन्हा Deploy करा.
        </div>
      </div>
    </div>
  );
};
