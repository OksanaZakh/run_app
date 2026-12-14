import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#FAFAFA] py-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <div className="font-display text-xl font-bold text-zinc-900">КРОК</div>
          <p className="mt-1 text-xs text-zinc-500">
            Підготовка до шосейних і трейлових стартів України · Дані зберігаються локально у вашому браузері
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-zinc-600">
          <a href="#form-check" className="hover:text-zinc-900">
            Відео-розбір
          </a>
          <a href="#races" className="hover:text-zinc-900">
            Старти
          </a>
          <a href="#plan" className="hover:text-zinc-900">
            План
          </a>
          <a href="#pricing" className="hover:text-zinc-900">
            Підписка
          </a>
        </div>
      </div>
    </footer>
  );
};
