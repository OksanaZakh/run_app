import React, { useRef, useState } from 'react';
import {
  Upload,
  Video,
  Download,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { ASSETS } from '../data/races';
import { FormAnalysisResult } from '../types';
import {
  downloadShareCardPng,
  encodeVideoFile,
  generateSampleRunnerVideo,
  inferVideoMimeType,
} from '../utils/videoHelpers';

interface FormCheckSectionProps {
  analysis: FormAnalysisResult | null;
  history: FormAnalysisResult[];
  selectedRaceName?: string;
  onAnalysisComplete: (result: FormAnalysisResult) => void;
  onProceedToRace: () => void;
}

export const FormCheckSection: React.FC<FormCheckSectionProps> = ({
  analysis,
  history,
  selectedRaceName,
  onAnalysisComplete,
  onProceedToRace,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoFileName, setVideoFileName] = useState<string | null>(null);
  const [runnerNote, setRunnerNote] = useState('');
  const [isRecheckMode, setIsRecheckMode] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [refImgErr, setRefImgErr] = useState(false);

  const runVideoAnalysis = async (file: File) => {
    setErrorMsg(null);
    setIsAnalyzing(true);
    try {
      const encoded = await encodeVideoFile(file);
      setVideoPreviewUrl(encoded.previewUrl);
      setVideoFileName(file.name);

      const previous = history.length > 0 ? history[history.length - 1] : null;
      const response = await fetch('/api/analyze-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoBase64: encoded.base64,
          mimeType: encoded.mimeType,
          durationSec: encoded.durationSec,
          runnerNote: runnerNote.trim() || undefined,
          isRecheck: isRecheckMode && Boolean(previous),
          previousCadence: previous?.estimatedCadence,
          previousSummary: previous?.summary,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Не вдалося виконати відео-розбір.');
      }

      const result: FormAnalysisResult = {
        id: `check_${Date.now()}`,
        createdAt: new Date().toISOString(),
        isRecheck: isRecheckMode && Boolean(previous),
        summary: data.summary,
        estimatedCadence: data.estimatedCadence,
        groundContactImpression: data.groundContactImpression,
        trunkLeanDeg: data.trunkLeanDeg,
        kneeRiskLabel: data.kneeRiskLabel,
        shareQuote: data.shareQuote,
        recheckProgressNote: data.recheckProgressNote,
        findings: data.findings || [],
      };

      onAnalysisComplete(result);
      setIsRecheckMode(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Сталася помилка під час аналізу відео.';
      setErrorMsg(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      runVideoAnalysis(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && inferVideoMimeType(file)) {
      runVideoAnalysis(file);
    } else if (file) {
      setErrorMsg('Оберіть відеофайл формату MP4, MOV, M4V, WebM, MKV або AVI.');
    }
  };

  const handleSampleClip = async () => {
    setErrorMsg(null);
    setIsGeneratingSample(true);
    try {
      const sampleFile = await generateSampleRunnerVideo();
      setIsGeneratingSample(false);
      await runVideoAnalysis(sampleFile);
    } catch (err) {
      setIsGeneratingSample(false);
      setErrorMsg(err instanceof Error ? err.message : 'Не вдалося створити тестовий кліп.');
    }
  };

  const handleCopyShareText = async () => {
    if (!analysis) return;
    const text = [
      `Мій 10-сек розбір техніки бігу в КРОК:`,
      `Каденс: ${analysis.estimatedCadence} кр/хв · Нахил корпусу: ${analysis.trunkLeanDeg}°`,
      ...analysis.findings.slice(0, 3).map((f, idx) => `${idx + 1}. ${f.title} — ${f.drillTitle}`),
      `«${analysis.shareQuote}»`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      setErrorMsg('Не вдалося скопіювати текст у буфер обміну.');
    }
  };

  const baseline = history.length > 1 ? history[0] : null;

  return (
    <section id="form-check" className="py-14 sm:py-16 border-b border-zinc-200 bg-[#FAFAFA]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1.5">
              01. Безкоштовний відео-розбір · 10 секунд
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 text-balance">
              Перевірте техніку бігу за коротким відео збоку
            </h2>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsRecheckMode(true);
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-sm font-semibold text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Щомісячний речек форми</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Upload & Video Preview Column */}
          <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6">
            <div className="mb-4">
              <label
                htmlFor="runner-note"
                className="block text-sm font-medium text-zinc-700 mb-1.5"
              >
                Що відчуваєте на пробіжці? (необов’язково)
              </label>
              <input
                id="runner-note"
                type="text"
                value={runnerNote}
                onChange={(e) => setRunnerNote(e.target.value)}
                placeholder="Наприклад: тягне праве коліно після 7 км"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-zinc-50 border border-zinc-300 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="border border-dashed border-zinc-300 rounded-lg p-5 bg-zinc-50/70 text-center"
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                className="hidden"
              />

              {videoPreviewUrl ? (
                <div className="mb-4">
                  <video
                    src={videoPreviewUrl}
                    controls
                    playsInline
                    muted
                    className="w-full aspect-video rounded-md bg-zinc-900 object-contain"
                  />
                  {videoFileName && (
                    <p className="mt-2 text-xs text-zinc-500 truncate">{videoFileName}</p>
                  )}
                </div>
              ) : (
                <div className="mb-4 rounded-md overflow-hidden border border-zinc-200 bg-zinc-100 aspect-[4/3]">
                  {!refImgErr ? (
                    <img
                      src={ASSETS.formReference}
                      alt="Зразок правильного ракурсу збоку для аналізу бігу"
                      referrerPolicy="no-referrer"
                      onError={() => setRefImgErr(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4 text-sm text-zinc-500">
                      Знімайте біг збоку (90°) на рівні пояса, 8–12 секунд
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs text-zinc-600 mb-4">
                Ракурс: вид збоку (90°) · Тривалість: 5–15 сек · MP4 / MOV / WebM
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  disabled={isAnalyzing || isGeneratingSample}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isAnalyzing ? 'Аналізуємо відео…' : 'Завантажити відео'}</span>
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing || isGeneratingSample}
                  onClick={handleSampleClip}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-100 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>
                    {isGeneratingSample ? 'Готуємо кліп…' : 'Тестове відео бігу'}
                  </span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 p-3.5 rounded-md bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Breakdown & Shareable Card Column */}
          <div className="lg:col-span-7">
            {isAnalyzing ? (
              <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="h-6 w-56 bg-zinc-200 rounded animate-pulse" />
                  <div className="h-5 w-24 bg-zinc-200 rounded animate-pulse" />
                </div>
                <p className="text-sm text-zinc-600">
                  Вивчаємо кадри постановки стопи, частоту кроку та нахил корпусу…
                </p>
                <div className="grid grid-cols-3 gap-4 pt-2">
                  <div className="h-16 bg-zinc-100 rounded animate-pulse" />
                  <div className="h-16 bg-zinc-100 rounded animate-pulse" />
                  <div className="h-16 bg-zinc-100 rounded animate-pulse" />
                </div>
                <div className="space-y-3 pt-2">
                  <div className="h-24 bg-zinc-100 rounded animate-pulse" />
                  <div className="h-24 bg-zinc-100 rounded animate-pulse" />
                  <div className="h-24 bg-zinc-100 rounded animate-pulse" />
                </div>
              </div>
            ) : analysis ? (
              <div className="space-y-6">
                {/* Main Breakdown Panel */}
                <div className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-7">
                  {baseline && analysis.id !== baseline.id && (
                    <div className="mb-5 p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                      <div className="font-semibold">
                        Порівняння прогресу з попереднім відео-чекіном
                      </div>
                      <div className="mt-1 tabular-nums text-emerald-800">
                        Каденс: {baseline.estimatedCadence} → {analysis.estimatedCadence} кр/хв ·
                        Нахил: {baseline.trunkLeanDeg}° → {analysis.trunkLeanDeg}°
                      </div>
                      {analysis.recheckProgressNote && (
                        <p className="mt-1 text-emerald-800">{analysis.recheckProgressNote}</p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-200">
                    <h3 className="font-display text-2xl font-bold text-zinc-900">
                      Розбір техніки: 3 ключові пункти
                    </h3>
                    <span className="text-xs font-medium text-zinc-500 tabular-nums">
                      {new Date(analysis.createdAt).toLocaleDateString('uk-UA')} · {analysis.kneeRiskLabel}
                    </span>
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-zinc-700 leading-relaxed">
                    {analysis.summary}
                  </p>

                  {/* 3 Metrics Strip */}
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-zinc-200">
                    <div>
                      <div className="text-xs font-medium text-zinc-500">Орієнтовний каденс</div>
                      <div className="mt-0.5 font-mono text-xl font-semibold text-zinc-900 tabular-nums">
                        {analysis.estimatedCadence} кр/хв
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-zinc-500">Нахил корпусу</div>
                      <div className="mt-0.5 font-mono text-xl font-semibold text-zinc-900 tabular-nums">
                        {analysis.trunkLeanDeg}° вперед
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-zinc-500">Контакт стопи</div>
                      <div className="mt-0.5 text-sm font-semibold text-zinc-900">
                        {analysis.groundContactImpression}
                      </div>
                    </div>
                  </div>

                  {/* 3 Concrete Findings */}
                  <div className="mt-6 divide-y divide-zinc-200">
                    {analysis.findings.slice(0, 3).map((item, idx) => {
                      const statusConfig =
                        item.status === 'good'
                          ? {
                              label: 'Стабільно',
                              color: 'text-emerald-700',
                              Icon: CheckCircle2,
                            }
                          : item.status === 'attention'
                          ? {
                              label: 'Потребує уваги',
                              color: 'text-amber-700',
                              Icon: AlertTriangle,
                            }
                          : {
                              label: 'Можна покращити',
                              color: 'text-blue-700',
                              Icon: Info,
                            };

                      const StatusIcon = statusConfig.Icon;

                      return (
                        <div key={item.title} className="py-5 first:pt-1 last:pb-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="text-base font-bold text-zinc-900">
                              0{idx + 1}. {item.title}
                            </h4>
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusConfig.color}`}
                            >
                              <StatusIcon className="w-3.5 h-3.5" />
                              <span>{statusConfig.label}</span>
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-zinc-700 leading-relaxed">
                            {item.observation}
                          </p>
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200">
                              <span className="font-semibold text-zinc-900">Ризик та фокус-підказка: </span>
                              <span className="text-zinc-600">
                                {item.risk} Підказка на бігу: «{item.cue}».
                              </span>
                            </div>
                            <div className="p-3 rounded-md bg-blue-50/60 border border-blue-200">
                              <span className="font-semibold text-blue-900">Силова вправа: </span>
                              <span className="text-blue-950">
                                {item.drillTitle} · {item.drillPrescription}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Shareable Card & Conversion Bridge */}
                <div className="bg-zinc-900 text-zinc-100 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div>
                    <div className="text-xs font-medium text-zinc-400">
                      Картка результату для Strava / Instagram
                    </div>
                    <p className="mt-1 text-base font-semibold text-white tracking-wide">
                      «{analysis.shareQuote}»
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => downloadShareCardPng(analysis, selectedRaceName)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-900 bg-white hover:bg-zinc-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Зберегти PNG-картку</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyShareText}
                        className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-100 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedShare ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedShare ? 'Скопійовано' : 'Копіювати текст'}</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onProceedToRace}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Який ваш наступний старт?</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-zinc-200 rounded-lg p-7 sm:p-9">
                <h3 className="font-display text-2xl font-bold text-zinc-900">
                  Що покаже 10-секундний відео-розбір
                </h3>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed max-w-xl">
                  Навіть короткий кліп з телефону виявляє типові помилки, які непомітні за темпом
                  на годиннику, але поступово перевантажують коліна чи ахілл.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-zinc-200">
                  <div>
                    <div className="font-mono text-sm font-semibold text-blue-700">01</div>
                    <div className="mt-1 text-sm font-bold text-zinc-900">Постановка стопи</div>
                    <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                      Чи виставляєте ногу занадто далеко вперед перед центром маси (оверстрайд).
                    </p>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-semibold text-blue-700">02</div>
                    <div className="mt-1 text-sm font-bold text-zinc-900">Каденс і контакт</div>
                    <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                      Реальна частота кроків і час опори на асфальті або ґрунті.
                    </p>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-semibold text-blue-700">03</div>
                    <div className="mt-1 text-sm font-bold text-zinc-900">Постава та силові</div>
                    <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                      Нахил корпусу, робота рук і 3 конкретні вправи під вашу слабку ланку.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
