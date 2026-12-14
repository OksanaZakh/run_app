import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ASSETS } from '../data/races';

interface HeroSectionProps {
  onStartCheck: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartCheck }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-zinc-200 bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-medium text-zinc-500 mb-4">
                Для бігунів України · Шосе та Карпатські трейли
              </p>
              <h1
                className="font-display font-bold tracking-tight text-zinc-900 leading-[1.06] text-balance max-w-xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
              >
                Ваше 10-секундне відео формує план до фінішу без травм
              </h1>
              <p className="mt-5 text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                Зніміть короткий кліп бігу збоку на телефон. Отримайте чесний розбір 3 ключових
                нюансів техніки та адаптивний план на 8–16 тижнів під реальні старти Києва й Карпат.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onStartCheck}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <span>Перевірити техніку за 10 сек</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#races"
                className="inline-flex items-center px-2 py-2.5 min-h-[44px] text-sm font-semibold text-zinc-800 hover:text-blue-700 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Обрати наступний старт
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100">
              {!imgError ? (
                <img
                  src={ASSETS.heroRunner}
                  alt="Український бігун на ранковій пробіжці вздовж Дніпра в Києві"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-600">
                  <span className="font-display text-2xl font-bold text-zinc-800">Київ · Набережне шосе</span>
                  <span className="text-sm mt-2">Ранковий темповий крос</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-end p-5">
                <p className="text-xs sm:text-sm font-medium text-white/95">
                  Аналіз постановки стопи, каденсу й постави за 10 сек · Безкоштовно
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">10 сек</div>
            <div className="mt-1 text-sm text-zinc-600">Відео з телефону у профіль</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">3 фокуси</div>
            <div className="mt-1 text-sm text-zinc-600">Конкретні виправлення та вправи</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">5 стартів</div>
            <div className="mt-1 text-sm text-zinc-600">Реальний рельєф Києва та Карпат</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">1 дотик</div>
            <div className="mt-1 text-sm text-zinc-600">Адаптація після тривоги чи втоми</div>
          </div>
        </div>
      </div>
    </section>
  );
};
