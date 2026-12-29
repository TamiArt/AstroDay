import { AlertCircle, Check, Sparkles } from 'lucide-react';
import type { PersonalRecommendationResult } from '../../utils/personalRecommendations';
import { GlassCard } from '../common/GlassCard';

interface TopRecommendationsProps {
  tithi: { index: number; name: string; meaning: string };
  yoga: { index: number; name: string; meaning: string };
  planetaryHour: string;
  topAspect: { planet1: string; planet2: string; type: string } | null;
  personalRecommendation: PersonalRecommendationResult;
}

export function TopRecommendations({ personalRecommendation }: TopRecommendationsProps) {
  return (
    <GlassCard>
      <div className="mb-4">
        <h3 className="font-semibold">Подсказки на сегодня</h3>
        <p className="mt-1 text-sm opacity-65">Выберите то, что подходит вашим планам и обстоятельствам.</p>
      </div>

      <div className="space-y-3">
        <div className="flex items-start gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 p-4">
          <Check className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="mb-1 font-semibold">Что можно сделать</p>
            <p className="text-sm leading-relaxed">{personalRecommendation.mainRecommendation}</p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="mb-1 font-semibold">С чем не спешить</p>
            <p className="text-sm leading-relaxed">{personalRecommendation.avoidRecommendation}</p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-3 rounded-2xl border border-border p-4">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 opacity-70" />
        <div>
          <p className="mb-1 font-semibold">Небольшая практика</p>
          <p className="text-sm">{personalRecommendation.microUpaya.title}</p>
          <p className="mt-1 text-sm opacity-70">{personalRecommendation.microUpaya.action}</p>
        </div>
      </div>

      {(personalRecommendation.reasoning.length > 0 || personalRecommendation.precision.notes.length > 0) && (
        <details className="mt-3 rounded-xl border border-border p-3 text-xs">
          <summary className="cursor-pointer font-medium">Основания и точность рекомендаций</summary>
          <p className="mt-2 opacity-70">
            Подсказки формируются по символическим показателям Джйотиш и данным вашего профиля.
            Они не предсказывают обязательные события и не заменяют проверку реальных обстоятельств.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4 opacity-80">
            {personalRecommendation.reasoning.map((reason, index) => <li key={index}>{reason}</li>)}
            {personalRecommendation.precision.notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        </details>
      )}
    </GlassCard>
  );
}
