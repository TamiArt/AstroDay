import { ReadingDetails, MeaningGrid } from '../common/ReadingDetails';
// [КОМПОНЕНТ] Заголовок дня с уровнем энергии
import { Sparkles } from 'lucide-react';
import { PanchangData } from '../../utils/panchang';

interface DayHeadlineProps {
  tithi: PanchangData['tithi'];
  moonSign: string;
  energyLevel: number; // 0-100
}

export function DayHeadline({ tithi, moonSign, energyLevel }: DayHeadlineProps) {
  // Map energy level (0-100) to display categories
  const getEnergyCategory = (level: number): { color: string; label: string; icon: number } => {
    if (level < 40) return { color: '#94a3b8', label: 'Ниже среднего по модели', icon: 1 };
    if (level < 70) return { color: '#64748b', label: 'Средний индекс модели', icon: 2 };
    return { color: '#6366f1', label: 'Выше среднего по модели', icon: 3 };
  };

  const energy = getEnergyCategory(energyLevel);

  const moonSignQualities: Record<string, string> = {
    Aries: 'быстрым решениям и смелым шагам',
    Taurus: 'практичным делам и финансовой устойчивости',
    Gemini: 'общению, обучению и гибким договорённостям',
    Cancer: 'заботе о близких и домашним вопросам',
    Leo: 'творчеству, самопрезентации и лидерству',
    Virgo: 'порядку, здоровью и точной работе',
    Libra: 'переговорам, партнёрству и эстетике',
    Scorpio: 'глубокой концентрации и внутренней честности',
    Sagittarius: 'обучению, путешествиям и расширению горизонтов',
    Capricorn: 'структуре, дисциплине и карьерным задачам',
    Aquarius: 'новым идеям, командам и технологиям',
    Pisces: 'интуиции, отдыху и творческому потоку'
  };

  const title = 'Коротко о сегодняшнем дне';
  const moonSignNames: Record<string, string> = {
    Aries: 'Овен', Taurus: 'Телец', Gemini: 'Близнецы', Cancer: 'Рак',
    Leo: 'Лев', Virgo: 'Дева', Libra: 'Весы', Scorpio: 'Скорпион',
    Sagittarius: 'Стрелец', Capricorn: 'Козерог', Aquarius: 'Водолей', Pisces: 'Рыбы',
  };
  const moonSignName = moonSignNames[moonSign] || moonSign;
  const moonSignQuality = moonSignQualities[moonSign] || 'бережному выбору дел';

  return (
    <div
      className="rounded-3xl p-8"
      style={{
        background: 'linear-gradient(135deg, var(--glass-bg), rgba(167, 139, 250, 0.1))',
        border: '1px solid var(--glass-border)',
        boxShadow: '0 8px 32px rgba(107, 76, 230, 0.15)'
      }}
    >
      <div className="flex items-start gap-4 mb-4">
        <div
          className="p-3 rounded-2xl"
          style={{
            background: `linear-gradient(135deg, ${energy.color}, ${energy.color}88)`,
            boxShadow: `0 4px 16px ${energy.color}40`
          }}
        >
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h2 className="mb-2">{title}</h2>
          <p className="opacity-80 leading-relaxed">
            <strong>Тема дня:</strong> {tithi.meaning}.
          </p>
        </div>
      </div>

      <MeaningGrid items={[{ label: "Лунный день", value: tithi.name }, { label: "Луна в знаке " + moonSignName, value: "Внимание к " + moonSignQuality }]} />
      <p className="mt-2 text-xs opacity-75">Символические ориентиры, не предсказание событий.</p>
      <ReadingDetails title="Условный индекс дня и его смысл">
      <div
        className="p-4 rounded-2xl flex items-center gap-4"
        style={{ background: 'var(--secondary)' }}
      >
        <div className="flex-1">
          <p className="mb-1 opacity-70">Показатель астрологической модели</p>
          <p>{energy.label} · {energyLevel} из 100</p>
        </div>
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{
            background: energy.color,
            boxShadow: `0 4px 16px ${energy.color}40`
          }}
        >
          <span className="text-white text-xl font-semibold tabular-nums">{energyLevel}</span>
        </div>
      </div>
      <p className="text-xs opacity-75">Это результат алгоритма, а не измерение самочувствия или вероятности успеха.</p>
      </ReadingDetails>
    </div>
  );
}
