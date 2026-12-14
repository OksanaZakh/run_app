import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '45mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string };
  const msg = err?.message || 'Помилка під час звернення до сервісу аналізу.';
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 500, message: 'Ключ GEMINI_API_KEY не налаштований на сервері.' };
  }
  if (err?.status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Перевищено ліміт запитів Gemini API. Спробуйте ще раз за хвилину або перевірте налаштування ключа.',
    };
  }
  if (err?.status === 403 || err?.status === 400 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Помилка доступу до Gemini API. Перевірте налаштування ключа в Settings > Secrets.',
    };
  }
  return { status: 500, message: msg };
}

app.post('/api/analyze-form', async (req, res) => {
  try {
    const { videoBase64, mimeType, durationSec, runnerNote, isRecheck, previousCadence, previousSummary } = req.body as {
      videoBase64?: string;
      mimeType?: string;
      durationSec?: number;
      runnerNote?: string;
      isRecheck?: boolean;
      previousCadence?: number;
      previousSummary?: string;
    };

    if (!videoBase64 || !mimeType) {
      res.status(400).json({ error: 'Будь ласка, завантажте відео-кліп для аналізу техніки бігу.' });
      return;
    }

    const ai = getGeminiClient();

    const promptText = `Ти — провідний український тренер з біомеханіки бігу та профілактики травм.
Проаналізуй це коротке відео бігу (вид збоку, тривалість ~${durationSec || 10} сек).
${runnerNote ? `Коментар бігуна щодо відчуттів або дискомфорту: "${runnerNote}".` : ''}
${isRecheck ? `Це щомісячний повторний відео-чекін прогресу. Попередній каденс був ${previousCadence ?? 'невідомо'} кроків/хв. Попереднє резюме: "${previousSummary ?? ''}". Оціни, що покращилося.` : ''}

Завдання:
1. Уважно оціни кадри відео: постановку стопи відносно центру маси (overstriding), частоту кроків (каденс), положення тазу, нахил корпусу, кут у коліні та роботу рук.
2. Видай чіткий розбір ВИКЛЮЧНО українською мовою без води та англіцизмів, зрозумілий бігуну-аматору.
3. Обов'язково виділи рівно 3 конкретні пункти розбору (наприклад: Надмірний крок / постановка стопи, Каденс, Постава та робота корпусу). Для кожного пункту вкажи:
   - конкретне спостереження з відео,
   - який це несе ризик (наприклад, перевантаження коліна чи ахілла),
   - просту бігову підказку ("cue") під час пробіжки,
   - одну цільову силову вправу або СБВ-вправу з точним дозуванням (наприклад: "3×12 на кожну ногу").
4. Напиши 1 коротку, мотивуючу фразу-висновок для картки, якою бігун поділиться в Instagram/Strava.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: videoBase64,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Короткий загальний висновок по техніці (1-2 речення українською).',
            },
            estimatedCadence: {
              type: Type.INTEGER,
              description: 'Орієнтовний каденс у кроках за хвилину (напр. 166).',
            },
            groundContactImpression: {
              type: Type.STRING,
              description: 'Коротка оцінка контакту стопи (напр. "П\'ятка попереду центру маси" або "Близько до середньої частини стопи").',
            },
            trunkLeanDeg: {
              type: Type.INTEGER,
              description: 'Орієнтовний кут нахилу корпусу вперед у градусах (0–15).',
            },
            kneeRiskLabel: {
              type: Type.STRING,
              description: 'Коротка оцінка навантаження на коліна та гомілку (напр. "Помірне навантаження на передню поверхню коліна").',
            },
            shareQuote: {
              type: Type.STRING,
              description: 'Стислий рядок-підсумок для картки в соцмережі (до 90 символів).',
            },
            recheckProgressNote: {
              type: Type.STRING,
              description: 'Коментар щодо прогресу, якщо це повторний чек-ін (інакше порожній рядок).',
            },
            findings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Назва параметра техніки (напр. "Постановка стопи та оверстрайд").' },
                  status: {
                    type: Type.STRING,
                    description: 'Один із трьох статусів: "attention", "moderate", "good".',
                  },
                  observation: { type: Type.STRING, description: 'Що саме видно на відео (1-2 речення).' },
                  risk: { type: Type.STRING, description: 'На що це впливає (коліно, надкісниця, темп).' },
                  cue: { type: Type.STRING, description: 'Ментальна підказка під час бігу (до 10 слів).' },
                  drillTitle: { type: Type.STRING, description: 'Назва цільової силової або технічної вправи.' },
                  drillPrescription: { type: Type.STRING, description: 'Точне дозування, наприклад "3 підходи × 12 повторень, 2 р/тиждень".' },
                },
                required: ['title', 'status', 'observation', 'risk', 'cue', 'drillTitle', 'drillPrescription'],
              },
            },
          },
          required: [
            'summary',
            'estimatedCadence',
            'groundContactImpression',
            'trunkLeanDeg',
            'kneeRiskLabel',
            'shareQuote',
            'findings',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/generate-plan', async (req, res) => {
  try {
    const { race, formAnalysis, weeklyKm, goalType } = req.body as {
      race?: {
        name: string;
        city: string;
        dateLabel: string;
        weeksToRace: number;
        distanceKm: number;
        elevationGainM: number;
        surface: string;
        keyChallenge: string;
      };
      formAnalysis?: {
        summary: string;
        estimatedCadence: number;
        findings: Array<{ title: string; drillTitle: string; drillPrescription: string; risk: string }>;
      } | null;
      weeklyKm?: number;
      goalType?: string;
    };

    if (!race) {
      res.status(400).json({ error: 'Оберіть старт для побудови плану.' });
      return;
    }

    const ai = getGeminiClient();

    const weaknessBlock = formAnalysis
      ? `Дані з 10-сек відео-розбору бігуна:
- Каденс: ${formAnalysis.estimatedCadence} кроків/хв
- Висновок: ${formAnalysis.summary}
- 3 ключові пункти та вправи:
${formAnalysis.findings.map((f, i) => `${i + 1}. ${f.title} (ризик: ${f.risk}) -> Вправа: ${f.drillTitle} (${f.drillPrescription})`).join('\n')}`
      : 'Відео-розбір ще не пройдений, додай базові профілактичні силові вправи для бігунів.';

    const promptText = `Ти — український тренер із бігу на довгі дистанції та трейлу.
Створи персоналізований план підготовки до українського старту:
- Старт: ${race.name} (${race.city}, ${race.dateLabel})
- Дистанція: ${race.distanceKm} км, набір висоти: +${race.elevationGainM} м, покриття: ${race.surface}
- Особливість траси: ${race.keyChallenge}
- Тривалість підготовки: ${race.weeksToRace} тижнів (в межах 8–16 тижнів)
- Поточний тижневий обсяг бігуна: ${weeklyKm || 25} км/тиждень
- Ціль: ${goalType || 'Впевнений фініш без травм'}

${weaknessBlock}

Сформуй:
1. Загальну стратегію підготовки під специфіку цього українського старту та результати відео-розбору (2-3 речення українською).
2. Рівно 3 або 4 фази періодизації на ${race.weeksToRace} тижнів.
3. Повний розклад на 7 днів поточного (першого) тижня (Понеділок – Неділя), де бігові сесії логічно поєднані з цільовими силовими вправами саме для виправлення знайдених у відео слабких місць та підготовки до набору висоти траси.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            planWeeks: { type: Type.INTEGER },
            philosophy: { type: Type.STRING },
            targetWeeklyPeakKm: { type: Type.INTEGER },
            phases: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  weeksRange: { type: Type.STRING },
                  focus: { type: Type.STRING },
                },
                required: ['name', 'weeksRange', 'focus'],
              },
            },
            currentWeek: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING, description: 'День тижня українською, напр. Понеділок' },
                  type: { type: Type.STRING, description: 'Один з: "run", "strength", "long", "recovery"' },
                  title: { type: Type.STRING, description: 'Коротка назва тренування' },
                  duration: { type: Type.STRING, description: 'Тривалість, напр. "45 хв"' },
                  distanceKm: { type: Type.NUMBER, description: 'Дистанція в км (0 для чисто силового або відпочинку)' },
                  intensity: { type: Type.STRING, description: 'Пульсова зона або відчуття, напр. "Легкий розмовний темп (Z2)"' },
                  purpose: { type: Type.STRING, description: 'Чому це тренування важливе саме під обраний старт і техніку' },
                  targetedDrills: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '1-2 конкретні силові або технічні вправи до цієї сесії (може бути порожнім у день відновлення).',
                  },
                },
                required: ['day', 'type', 'title', 'duration', 'distanceKm', 'intensity', 'purpose', 'targetedDrills'],
              },
            },
          },
          required: ['planWeeks', 'philosophy', 'targetWeeklyPeakKm', 'phases', 'currentWeek'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/adapt-week', async (req, res) => {
  try {
    const { currentWeek, dayIndex, reasonLabel, raceName, formSummary } = req.body as {
      currentWeek?: Array<{
        day: string;
        type: string;
        title: string;
        duration: string;
        distanceKm: number;
        intensity: string;
        purpose: string;
        targetedDrills: string[];
      }>;
      dayIndex?: number;
      reasonLabel?: string;
      raceName?: string;
      formSummary?: string;
    };

    if (!currentWeek || typeof dayIndex !== 'number' || !reasonLabel) {
      res.status(400).json({ error: 'Недостатньо даних для адаптації тижня.' });
      return;
    }

    const ai = getGeminiClient();
    const targetDay = currentWeek[dayIndex];

    const promptText = `Ти — адаптивний український тренер із бігу, який береже нервову систему й опорно-руховий апарат бігуна в реальних умовах життя в Україні.
Бігун готується до старту "${raceName || 'Український старт'}".
${formSummary ? `Контекст техніки: ${formSummary}` : ''}

У день "${targetDay?.day}" було заплановано: "${targetDay?.title}" (${targetDay?.duration}, ${targetDay?.distanceKm} км, ${targetDay?.intensity}).
Причина зриву / зміни: "${reasonLabel}".

Ось поточний розклад усього тижня (JSON):
${JSON.stringify(currentWeek)}

Перебудуй тиждень розумно та бережно:
1. Для дня "${targetDay?.day}" постав безпечний варіант: коротке відновлення, мобільність вдома або повний відпочинок (без провини та без "відпрацювань подвійним обсягом").
2. Якщо пропущено ключове тренування (інтервали чи темпове), м'яко перенеси або адаптуй навантаження в наступні дні так, щоб уникнути двох важких днів поспіль і не перевантажити коліна.
3. Дай теплий, спокійний, практичний коментар тренера (2 речення українською) про те, що саме змінено і чому це збереже форму.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            coachNote: { type: Type.STRING },
            updatedWeek: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  type: { type: Type.STRING },
                  title: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  distanceKm: { type: Type.NUMBER },
                  intensity: { type: Type.STRING },
                  purpose: { type: Type.STRING },
                  targetedDrills: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['day', 'type', 'title', 'duration', 'distanceKm', 'intensity', 'purpose', 'targetedDrills'],
              },
            },
          },
          required: ['coachNote', 'updatedWeek'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
