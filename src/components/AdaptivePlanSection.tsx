import React, { useState } from 'react';
import {
  Check,
  CalendarSync,
  AlertTriangle,
  RotateCcw,
  Dumbbell,
} from 'lucide-react';
import { FormAnalysisResult, TrainingPlan } from '../types';

interface AdaptivePlanSectionProps {
  plan: TrainingPlan | null;
  formAnalysis: FormAnalysisResult | null;
  onUpdatePlan: (updated: TrainingPlan) => void;
  onTriggerRecheck: () => void;
  onScrollToRaces: () => void;
}

const DISRUPTION_REASONS = [
  { id: 'alert', label: 'Повітряна тривога / ніч в укритті' },
  { id: 'sleep', label: 'Поганий сон або втома' },
  { id: 'work', label: 'Завал на роботі / бракує часу' },
];

export const AdaptivePlanSection: React.FC<AdaptivePlanSectionProps> = ({
  plan,
  formAnalysis,
  onUpdatePlan,
  onTriggerRecheck,
  onScrollToRaces,
}) => {
  const [openAdaptIndex, setOpenAdaptIndex] = useState<number | null>(null);
  const [isAdapting, setIsAdapting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleToggleComplete = (idx: number) => {
    if (!plan) return;
    const nextWeek = plan.currentWeek.map((item, i) =>
      i === idx ? { ...item, completed: !item.completed } : item
    );
    onUpdatePlan({ ...plan, currentWeek: nextWeek });
  };

  const handleAdaptDay = async (dayIndex: number, reasonLabel: string) => {
    if (!plan) return;
    setErrorMsg(null);
    setIsAdapting(true);
    try {
      const response = await fetch('/api/adapt-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentWeek: plan.currentWeek,
          dayIndex,
          reasonLabel,
          raceName: plan.raceName,
          formSummary: formAnalysis?.summary,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Не вдалося адаптувати тиждень.');
      }

      onUpdatePlan({
        ...plan,
        currentWeek: data.updatedWeek || plan.currentWeek,
        lastAdaptationNote: data.coachNote,
      });
      setOpenAdaptIndex(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Помилка під час перенесення тренування.'
      );
    } finally {
      setIsAdapting(false);
    }
  };

  const totalWeekKm = plan
    ? plan.currentWeek.reduce((sum, d) => sum + (Number(d.distanceKm) || 0), 0)
    : 0;
  const completedCount = plan
    ? plan.currentWeek.filter((d) => d.completed).length
    : 0;

  return (
    <section id="plan" className="py-14 sm:py-16 border-b border-zinc-200 bg-[#FAFAFA]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1.5">
              03. Адаптивний план «без провини» · Стійкий до реалій
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 text-balance">
              {plan
                ? `${plan.raceName} · ${plan.planWeeks} тижнів підготовки`
                : 'Ваш адаптивний тиждень підготовки'}
            </h2>
          </div>

          {plan && (
            <button
              type="button"
              onClick={onTriggerRecheck}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-sm font-semibold text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Щомісячний відео-чекін</span>
            </button>
          )}
        </div>

        {!plan ? (
          <div className="bg-white border border-zinc-200 rounded-lg p-8 sm:p-10 text-center max-w-2xl mx-auto">
            <h3 className="font-display text-2xl font-bold text-zinc-900">
              План ще не сформований
            </h3>
            <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
              Оберіть український старт у блоці вище та натисніть «Побудувати план». Система
              поєднає бігові сесії з силовими вправами саме під ваші результати відео-розбору.
            </p>
            <button
              type="button"
              onClick={onScrollToRaces}
              className="mt-6 inline-flex items-center justify-center px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              Обрати старт України
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Strategy + Periodization Overview */}
            <div className="bg-white border border-zinc-200 rounded-lg p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6">
                  <div className="text-xs font-medium text-zinc-500">Логіка плану</div>
                  <p className="mt-1.5 text-sm sm:text-base text-zinc-800 leading-relaxed">
                    {plan.philosophy}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-6 pt-4 border-t border-zinc-200 text-xs">
                    <div>
                      <span className="text-zinc-500">Обсяг цього тижня: </span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {totalWeekKm.toFixed(1)} км
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Пік плану: </span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {plan.targetWeeklyPeakKm} км/тиж
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Виконано: </span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {completedCount} / {plan.currentWeek.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {plan.phases.map((phase, i) => (
                    <div
                      key={phase.name}
                      className="p-3.5 rounded-md bg-zinc-50 border border-zinc-200"
                    >
                      <div className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                        0{i + 1} · {phase.weeksRange}
                      </div>
                      <div className="mt-1 text-sm font-bold text-zinc-900">{phase.name}</div>
                      <p className="mt-1 text-xs text-zinc-600 leading-relaxed">{phase.focus}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {plan.lastAdaptationNote && (
              <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-950">
                <span className="font-semibold">Коментар коуча після адаптації: </span>
                <span>{plan.lastAdaptationNote}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-md bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 7-Day Interactive Schedule */}
            <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200">
              {plan.currentWeek.map((dayItem, idx) => {
                const isOpen = openAdaptIndex === idx;
                const typeLabel =
                  dayItem.type === 'long'
                    ? 'Довга пробіжка'
                    : dayItem.type === 'strength'
                    ? 'Силова + техніка'
                    : dayItem.type === 'recovery'
                    ? 'Відновлення'
                    : 'Бігове тренування';

                return (
                  <div
                    key={`${dayItem.day}-${idx}`}
                    className={`p-5 transition-colors ${
                      dayItem.completed ? 'bg-zinc-50/70' : 'bg-white'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(idx)}
                          aria-label={`Позначити ${dayItem.day} як виконане`}
                          className={`mt-0.5 w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            dayItem.completed
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-zinc-300 bg-white hover:border-zinc-400'
                          }`}
                        >
                          {dayItem.completed && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <div>
                          <div className="flex flex-wrap items-baseline gap-2 text-xs text-zinc-500">
                            <span className="font-semibold text-zinc-900">{dayItem.day}</span>
                            <span aria-hidden="true">·</span>
                            <span>{typeLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{dayItem.duration}</span>
                            {dayItem.distanceKm > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums font-medium text-zinc-800">
                                  {dayItem.distanceKm} км
                                </span>
                              </>
                            )}
                          </div>

                          <h4
                            className={`mt-1 text-base font-bold ${
                              dayItem.completed ? 'line-through text-zinc-500' : 'text-zinc-900'
                            }`}
                          >
                            {dayItem.title}
                          </h4>

                          <p className="mt-1 text-xs text-zinc-600 leading-relaxed max-w-2xl">
                            {dayItem.intensity} — {dayItem.purpose}
                          </p>

                          {dayItem.targetedDrills && dayItem.targetedDrills.length > 0 && (
                            <div className="mt-2.5 flex items-start gap-2 text-xs text-blue-900 bg-blue-50/70 border border-blue-200 rounded-md px-3 py-2 max-w-2xl">
                              <Dumbbell className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                              <span>
                                <strong className="font-semibold">Силовий акцент під відео: </strong>
                                {dayItem.targetedDrills.join(' · ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-10 lg:pl-0">
                        <button
                          type="button"
                          disabled={isAdapting}
                          onClick={() => setOpenAdaptIndex(isOpen ? null : idx)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <CalendarSync className="w-3.5 h-3.5" />
                          <span>{isOpen ? 'Закрити' : 'Змістити день'}</span>
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="mt-4 pl-10 pt-3 border-t border-zinc-200">
                        <p className="text-xs font-medium text-zinc-600 mb-2.5">
                          Що зірвало тренування? Ми перебудуємо тиждень в один дотик без штрафних кілометрів:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {DISRUPTION_REASONS.map((reason) => (
                            <button
                              key={reason.id}
                              type="button"
                              disabled={isAdapting}
                              onClick={() => handleAdaptDay(idx, reason.label)}
                              className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 hover:border-blue-700 hover:text-blue-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {isAdapting ? 'Перебудовуємо…' : reason.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
