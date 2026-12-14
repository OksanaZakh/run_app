import { FormAnalysisResult } from '../types';

export interface EncodedVideoPayload {
  base64: string;
  mimeType: string;
  durationSec: number;
  previewUrl: string;
}

const MAX_VIDEO_BYTES = 28 * 1024 * 1024;

const VIDEO_EXT_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  avi: 'video/x-msvideo',
  mkv: 'video/x-matroska',
  '3gp': 'video/3gpp',
  mts: 'video/mp2t',
  m2ts: 'video/mp2t',
  ogv: 'video/ogg',
  wmv: 'video/x-ms-wmv',
  flv: 'video/x-flv',
};

export function inferVideoMimeType(file: File): string | null {
  if (file.type && file.type.startsWith('video/')) {
    return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return VIDEO_EXT_MIME[ext] || null;
}

export async function encodeVideoFile(file: File): Promise<EncodedVideoPayload> {
  const mimeType = inferVideoMimeType(file);
  if (!mimeType) {
    throw new Error('Оберіть відеофайл формату MP4, MOV, M4V, WebM, MKV або AVI.');
  }

  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error('Відео перевищує 28 МБ. Обріжте кліп до 10–15 секунд і спробуйте знову.');
  }

  const previewUrl = URL.createObjectURL(file);
  const durationSec = await readVideoDuration(previewUrl).catch(() => 10);

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Не вдалося зчитати відеофайл.'));
    reader.readAsDataURL(file);
  });

  return {
    base64,
    mimeType,
    durationSec: Math.max(1, Math.round(durationSec)),
    previewUrl,
  };
}

function readVideoDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      resolve(Number.isFinite(video.duration) ? video.duration : 10);
    };
    video.onerror = () => reject(new Error('Metadata load error'));
    video.src = url;
  });
}

/**
 * Generates a real 4-second side-view biomechanical running gait WebM video
 * on an offscreen HTML5 Canvas so users without a clip on disk can test the full
 * multimodal Gemini video analysis pipeline end-to-end.
 */
export async function generateSampleRunnerVideo(): Promise<File> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Ваш браузер не підтримує запис тестового відео. Завантажте MP4/MOV файл.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Не вдалося ініціалізувати графічний контекст для тестового кліпу.');
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : 'video/webm';

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const recordingDone = new Promise<File>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      resolve(new File([blob], 'kyiv_side_view_sample.webm', { type: 'video/webm' }));
    };
  });

  recorder.start();

  const totalFrames = 96; // 4 seconds @ 24fps
  let frame = 0;

  await new Promise<void>((resolve) => {
    const drawFrame = () => {
      const t = frame / 24;
      // 164 steps/min = ~2.73 steps/sec -> ~1.365 full gait cycles/sec
      const phase = t * Math.PI * 2 * 1.36;

      // Sky & embankment background
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle reference grid for side-view calibration
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 300);
        ctx.stroke();
      }

      // Ground asphalt
      ctx.fillStyle = '#27272A';
      ctx.fillRect(0, 300, canvas.width, 60);

      // Moving ground markers to convey ~5:15/km running speed
      ctx.fillStyle = '#52525B';
      const markerOffset = (t * 280) % 80;
      for (let mx = -markerOffset; mx < canvas.width; mx += 80) {
        ctx.fillRect(mx, 314, 34, 4);
      }

      // Runner hip center with vertical oscillation
      const hipX = 310;
      const hipY = 188 + Math.abs(Math.sin(phase)) * 12;
      const trunkLean = 0.06; // slightly upright (~3.5 deg)

      // Shoulder & Head
      const shoulderX = hipX + Math.sin(trunkLean) * 66;
      const shoulderY = hipY - Math.cos(trunkLean) * 66;
      const headX = shoulderX + Math.sin(trunkLean) * 24;
      const headY = shoulderY - Math.cos(trunkLean) * 24;

      const drawLimb = (
        hipAngle: number,
        kneeBend: number,
        color: string,
        shoeColor: string,
        overstrideBoost: number
      ) => {
        const thighLen = 58;
        const shinLen = 56;
        const kneeX = hipX + Math.sin(hipAngle + overstrideBoost) * thighLen;
        const kneeY = hipY + Math.cos(hipAngle + overstrideBoost) * thighLen;
        const shinAngle = hipAngle + overstrideBoost - kneeBend;
        const ankleX = kneeX + Math.sin(shinAngle) * shinLen;
        const ankleY = Math.min(296, kneeY + Math.cos(shinAngle) * shinLen);

        ctx.strokeStyle = color;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(ankleX, ankleY);
        ctx.stroke();

        // Running shoe
        ctx.fillStyle = shoeColor;
        ctx.beginPath();
        ctx.ellipse(ankleX + 8, ankleY + 3, 14, 6, hipAngle > 0.25 ? -0.22 : 0.12, 0, Math.PI * 2);
        ctx.fill();
      };

      // Back leg
      const backLegAngle = Math.sin(phase + Math.PI) * 0.58;
      const backKneeFlex = Math.max(0.15, Math.cos(phase + Math.PI) * 0.9 + 0.45);
      drawLimb(backLegAngle, backKneeFlex, '#52525B', '#71717A', backLegAngle > 0 ? 0.14 : 0);

      // Torso
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(shoulderX, shoulderY);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.arc(headX, headY, 13, 0, Math.PI * 2);
      ctx.fill();

      // Front leg (demonstrating slight overstride ahead of CoM)
      const frontLegAngle = Math.sin(phase) * 0.62;
      const frontKneeFlex = Math.max(0.12, Math.cos(phase) * 0.9 + 0.42);
      drawLimb(frontLegAngle, frontKneeFlex, '#18181B', '#D97706', frontLegAngle > 0 ? 0.18 : 0);

      // Arm swing
      const armSwing = Math.sin(phase + Math.PI) * 0.65;
      const elbowX = shoulderX + Math.sin(armSwing) * 32;
      const elbowY = shoulderY + Math.cos(armSwing) * 32;
      const handX = elbowX + Math.sin(armSwing + 1.35) * 26;
      const handY = elbowY + Math.cos(armSwing + 1.35) * 26;

      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Clean unobtrusive frame timestamp
      ctx.fillStyle = '#52525B';
      ctx.font = '600 13px monospace';
      ctx.fillText(`00:0${Math.floor(t)}.${Math.floor((t % 1) * 10)} · ВИД ЗБОКУ · 164 КР/ХВ`, 20, 28);

      frame++;
      if (frame < totalFrames) {
        setTimeout(drawFrame, 1000 / 24);
      } else {
        recorder.stop();
        resolve();
      }
    };
    drawFrame();
  });

  return recordingDone;
}

export function downloadShareCardPng(analysis: FormAnalysisResult, raceName?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Crisp editorial off-white background
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, 1080, 1350);

  // Top cobalt band
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 1080, 16);

  // Header brand + date
  ctx.fillStyle = '#18181B';
  ctx.font = '700 54px sans-serif';
  ctx.fillText('КРОК', 72, 106);

  ctx.fillStyle = '#71717A';
  ctx.font = '500 26px sans-serif';
  const dateText = new Date(analysis.createdAt).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillText(`ВІДЕО-РОЗБІР ТЕХНІКИ · ${dateText.toUpperCase()}`, 72, 152);

  // Main quote
  ctx.fillStyle = '#18181B';
  ctx.font = '700 44px sans-serif';
  wrapText(ctx, analysis.shareQuote || analysis.summary, 72, 240, 936, 56);

  // Divider
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 390);
  ctx.lineTo(1008, 390);
  ctx.stroke();

  // 3 Key Metrics Row
  const metrics = [
    { label: 'КАДЕНС', value: `${analysis.estimatedCadence} кр/хв` },
    { label: 'НАХИЛ КОРПУСУ', value: `${analysis.trunkLeanDeg}°` },
    { label: 'КОНТАКТ СТОПИ', value: analysis.groundContactImpression },
  ];

  metrics.forEach((m, idx) => {
    const x = 72 + idx * 320;
    ctx.fillStyle = '#71717A';
    ctx.font = '600 20px sans-serif';
    ctx.fillText(m.label, x, 442);
    ctx.fillStyle = '#18181B';
    ctx.font = '700 30px sans-serif';
    wrapText(ctx, m.value, x, 488, 290, 38);
  });

  // 3 Findings
  let y = 600;
  analysis.findings.slice(0, 3).forEach((item, index) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(72, y, 936, 190);
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, y, 936, 190);

    ctx.fillStyle = item.status === 'good' ? '#16A34A' : item.status === 'attention' ? '#D97706' : '#1D4ED8';
    ctx.font = '700 26px sans-serif';
    ctx.fillText(`0${index + 1}. ${item.title}`, 104, y + 48);

    ctx.fillStyle = '#3F3F46';
    ctx.font = '400 24px sans-serif';
    wrapText(ctx, item.observation, 104, y + 92, 872, 34);

    ctx.fillStyle = '#1D4ED8';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(`Фокус-вправа: ${item.drillTitle} (${item.drillPrescription})`, 104, y + 162);

    y += 214;
  });

  // Footer
  ctx.fillStyle = '#71717A';
  ctx.font = '500 24px sans-serif';
  ctx.fillText(
    raceName ? `Наступний старт: ${raceName}` : 'Готуємось до українських стартів без травм',
    72,
    1290
  );

  const link = document.createElement('a');
  link.download = `krok-form-check-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
  }
}
