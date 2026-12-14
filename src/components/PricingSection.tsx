import React, { useState } from 'react';
import { Check } from 'lucide-react';

interface PricingSectionProps {
  isTrialActive: boolean;
  onActivateTrial: () => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  isTrialActive,
  onActivateTrial,
}) => {
  const [currency, setCurrency] = useState<'UAH' | 'USD'>('UAH');

  return (
    <section id="pricing" className="py-14 sm:py-16 border-b border-zinc-200 bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1.5">
              04. Чесна ціна для України
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 text-balance">
              Відео-розбір безкоштовний, адаптивний супровід — за ціною двох кав
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setCurrency('UAH')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                currency === 'UAH'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Гривня (₴)
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                currency === 'USD'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Долар ($)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          {/* Free Tier */}
          <div className="border border-zinc-200 rounded-lg p-7 bg-[#FAFAFA] flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-zinc-500">Для першої перевірки техніки</div>
              <h3 className="mt-1 font-display text-2xl font-bold text-zinc-900">
                Базовий відео-розбір
              </h3>
              <div className="mt-4 font-mono text-3xl font-bold text-zinc-900 tabular-nums">
                {currency === 'UAH' ? '0 ₴' : '$0'}
                <span className="text-sm font-normal text-zinc-500"> / назавжди</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-zinc-700">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-900 shrink-0 mt-0.5" />
                  <span>10-секундний аналіз відео збоку (3 конкретні пункти)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-900 shrink-0 mt-0.5" />
                  <span>Готова PNG-картка результату для Instagram та Strava</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-900 shrink-0 mt-0.5" />
                  <span>Профілі висоти та дати 5 головних стартів України</span>
                </li>
              </ul>
            </div>

            <a
              href="#form-check"
              className="mt-8 inline-flex items-center justify-center w-full px-4 py-2.5 min-h-[42px] text-sm font-semibold text-zinc-900 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-md transition-colors whitespace-nowrap"
            >
              Перевірити відео безкоштовно
            </a>
          </div>

          {/* Subscription Tier */}
          <div className="border border-blue-700 rounded-lg p-7 bg-white flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-blue-700">
                Для підготовки до старту без травм
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold text-zinc-900">
                Адаптивний коуч
              </h3>
              <div className="mt-4 font-mono text-3xl font-bold text-zinc-900 tabular-nums">
                {currency === 'UAH' ? '250 ₴' : '$6'}
                <span className="text-sm font-normal text-zinc-500"> / місяць</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-zinc-700">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>Повний план на 8–16 тижнів під рельєф обраного старту</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>Цільові силові вправи під помилки з вашого відео</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>Перенесення тренувань в 1 дотик після тривоги, втоми чи роботи</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>Щомісячний 10-сек відео-речек із порівнянням каденсу й постави</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onActivateTrial}
              className={`mt-8 inline-flex items-center justify-center w-full px-4 py-2.5 min-h-[42px] text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isTrialActive
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {isTrialActive
                ? '14 днів пробного періоду активовано'
                : 'Спробувати 14 днів безкоштовно'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
