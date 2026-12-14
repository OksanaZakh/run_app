import React, { useState } from 'react';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { UKRAINIAN_RACES } from '../data/races';
import { FormAnalysisResult, RaceCategory, TrainingPlan, UkrainianRace } from '../types';

interface RacePrepSectionProps {
  selectedRace: UkrainianRace;
  onSelectRace: (race: UkrainianRace) => void;
  formAnalysis: FormAnalysisResult | null;
  onPlanGenerated: (plan: TrainingPlan) => void;
}

const ElevationSparkline: React.FC<{ points: number[]; isTrail: boolean }> = ({
  points,
  isTrail,
}) => {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(1, max - min);
  const width = 280;
  const height = 52;

  const coords = points.map((val, idx) => {
    const x = (idx / Math.max(1, points.length - 1)) * width;
    const y = height - 6 - ((val - min) / range) * (height - 14);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPath = `M0,${height} L${coords.join(' L')} L${width},${height} Z`;
  const linePath = `M${coords.join(' L')}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-12 overflow-visible"
      aria-hidden="true"
    >
      <path
        d={areaPath}
        fill={isTrail ? 'rgba(217, 119, 6, 0.12)' : 'rgba(29, 78, 216, 0.10)'}
      />
      <path
        d={linePath}
        fill="none"
        stroke={isTrail ? '#D97706' : '#1D4ED8'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const RacePrepSection: React.FC<RacePrepSectionProps> = ({
  selectedRace,
  onSelectRace,
  formAnalysis,
  onPlanGenerated,
}) => {
  const [filter, setFilter] = useState<'all' | RaceCategory>('all');
  const [weeklyKm, setWeeklyKm] = useState<number>(25);
  const [goalType, setGoalType] = useState<string>('Впевнений фініш без травм');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredRaces =
    filter === 'all'
      ? UKRAINIAN_RACES
      : UKRAINIAN_RACES.filter((race) => race.category === filter);

  const handleGeneratePlan = async () => {
    setErrorMsg(null);
    setIsGenerating(true);
    try {
      const response = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          race: selectedRace,
          formAnalysis,
          weeklyKm,
          goalType,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Не вдалося згенерувати план підготовки.');
      }

      onPlanGenerated({
        raceId: selectedRace.id,
        raceName: selectedRace.name,
        planWeeks: data.planWeeks || selectedRace.weeksToRace,
        philosophy: data.philosophy,
        targetWeeklyPeakKm: data.targetWeeklyPeakKm || Math.round(weeklyKm * 1.4),
        phases: data.phases || [],
        currentWeek: data.currentWeek || [],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Помилка під час побудови плану тренувань.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section id="races" className="py-14 sm:py-16 border-b border-zinc-200 bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1.5">
              02. Підготовка до старту · Вбудовані траси України
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 text-balance">
              Який ваш наступний старт?
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Фільтр стартів за типом покриття"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start"
          >
            {[
              { key: 'all' as const, label: 'Усі старти' },
              { key: 'road' as const, label: 'Шосе' },
              { key: 'trail' as const, label: 'Трейл' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.key
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Race Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRaces.map((race) => {
            const isSelected = race.id === selectedRace.id;
            const imgFailed = failedImages[race.id];

            return (
              <button
                key={race.id}
                type="button"
                onClick={() => onSelectRace(race)}
                className={`text-left rounded-lg border transition-colors overflow-hidden flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/30 ring-1 ring-blue-700'
                    : 'border-zinc-200 bg-white hover:border-zinc-300'
                }`}
              >
                <div className="h-40 w-full bg-zinc-100 overflow-hidden relative">
                  {!imgFailed ? (
                    <img
                      src={race.imageUrl}
                      alt={`${race.name} — ${race.city}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [race.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-200 text-zinc-600 text-sm font-semibold">
                      {race.city} · {race.distanceKm} км
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent flex items-end px-4 py-2.5">
                    <span className="text-xs font-medium text-white tabular-nums">
                      {race.city} · {race.dateLabel}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl font-bold text-zinc-900">
                        {race.name}
                      </h3>
                      <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                        {race.weeksToRace} тиж.
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs font-medium text-zinc-500 tabular-nums">
                      {race.distanceKm} км · +{race.elevationGainM} м набору · {race.surface}
                    </p>

                    <p className="mt-3 text-xs text-zinc-600 leading-relaxed">
                      {race.keyChallenge}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-200">
                    <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 mb-1">
                      <span>Профіль висоти</span>
                      <span className="font-mono tabular-nums">+{race.elevationGainM} м</span>
                    </div>
                    <ElevationSparkline
                      points={race.elevationProfile}
                      isTrail={race.category === 'trail'}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Plan Configuration Bar */}
        <div className="mt-8 bg-zinc-50 border border-zinc-200 rounded-lg p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className="lg:col-span-4">
              <div className="text-xs font-medium text-zinc-500">Обраний старт</div>
              <div className="mt-1 font-display text-xl font-bold text-zinc-900">
                {selectedRace.name}
              </div>
              <div className="mt-0.5 text-xs text-zinc-600 tabular-nums">
                {selectedRace.distanceKm} км · +{selectedRace.elevationGainM} м ·{' '}
                {selectedRace.weeksToRace} тижнів підготовки
              </div>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="weekly-km"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Поточний обсяг на тиждень
              </label>
              <select
                id="weekly-km"
                value={weeklyKm}
                onChange={(e) => setWeeklyKm(Number(e.target.value))}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm bg-white border border-zinc-300 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value={15}>12–20 км / тиждень</option>
                <option value={25}>20–35 км / тиждень</option>
                <option value={45}>35–55 км / тиждень</option>
                <option value={65}>55+ км / тиждень</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="goal-type"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Ціль на старт
              </label>
              <select
                id="goal-type"
                value={goalType}
                onChange={(e) => setGoalType(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm bg-white border border-zinc-300 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="Впевнений фініш без травм">Фініш без травм</option>
                <option value="Особистий рекорд (PB)">Особистий рекорд</option>
                <option value="Сильні підйоми та спуски">Впевнено на підйомах</option>
              </select>
            </div>

            <div className="lg:col-span-3 flex flex-col">
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGeneratePlan}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {isGenerating
                    ? 'Формуємо план…'
                    : `Побудувати план (${selectedRace.weeksToRace} тиж.)`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs text-zinc-500">
            {formAnalysis
              ? `У план автоматично інтегруються силові вправи з вашого відео-розбору (каденс ${formAnalysis.estimatedCadence} кр/хв).`
              : 'Порада: спершу зробіть 10-сек відео-розбір вище — тоді план додасть персональні силові під вашу техніку.'}
          </p>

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
      </div>
    </section>
  );
};
