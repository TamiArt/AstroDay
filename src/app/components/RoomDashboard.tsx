import { GlassCard } from './common/GlassCard';
import { HomePersonalizedResult } from '../utils/homeRecommendations';
import { HomeRoomRect } from '../utils/storage';
import { PanchangData } from '../utils/panchang';

interface RoomDashboardProps {
  room: HomeRoomRect | null;
  recommendations: HomePersonalizedResult;
  planetaryHour: string;
  panchang: PanchangData;
}

export function RoomDashboard({ room, recommendations, planetaryHour, panchang }: RoomDashboardProps) {
  if (!room) {
    return (
      <GlassCard>
        <h2 className="text-xl font-semibold">Я в комнате</h2>
        <p className="opacity-70">Нажмите на комнату на плане, чтобы получить полный анализ зоны и рекомендации.</p>
      </GlassCard>
    );
  }

  const analysis = recommendations.zoneAnalysis[room.vastuZone] || recommendations.zoneAnalysis[room.baguaZone];
  const sectorName = (value: string) => ({
    northwest: 'Северо-запад', north: 'Север', northeast: 'Северо-восток',
    west: 'Запад', center: 'Центр', east: 'Восток',
    southwest: 'Юго-запад', south: 'Юг', southeast: 'Юго-восток',
  }[value] ?? value);

  return (
    <GlassCard>
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">{room.name}</h2>
          <p className="opacity-70">Сектор: {sectorName(room.baguaZone)} / {sectorName(room.vastuZone)}</p>
        </div>
        <div className="rounded-3xl p-4 bg-secondary border border-border">
          <p className="text-sm opacity-70">Планета текущей Даши</p>
          <p className="mt-2 font-semibold">{analysis?.owner ?? 'Проверяем...'}</p>
          <p className="text-xs opacity-60 mt-2">Астрологический акцент периода, а не управитель направления Васту.</p>
        </div>
        <div className="grid gap-3">
          <div className="rounded-3xl p-4 bg-secondary border border-border">
            <p className="text-sm opacity-70">Что стоит сделать</p>
            <p className="mt-2">{analysis?.advice ?? 'Выберите зону на плане.'}</p>
          </div>
          <div className="rounded-3xl p-4 bg-secondary border border-border">
            <p className="text-sm opacity-70">Чего избегать</p>
            <p className="mt-2">{analysis?.avoid ?? 'Пока нет данных.'}</p>
          </div>
          <div className="rounded-3xl p-4 bg-secondary border border-border">
            <p className="text-sm opacity-70">Цвета и элементы</p>
            <p className="mt-2">{analysis ? analysis.colors.join(', ') : 'Пока нет данных.'}</p>
          </div>
          <div className="rounded-3xl p-4 bg-secondary border border-border">
            <p className="text-sm opacity-70">Практика</p>
            <p className="mt-2">{analysis?.practice ?? 'Пока нет данных.'}</p>
          </div>
        </div>
        <div className="rounded-3xl p-4 border border-border bg-secondary">
          <p className="text-sm opacity-70">Сейчас</p>
          <p className="mt-2">{planetaryHour !== '—' ? `Час ${planetaryHour} — традиционный астрологический ориентир. Он не оценивает качество сектора и не гарантирует результат.` : 'Местный планетарный час не рассчитан: укажите текущее местоположение, чтобы получить временной ориентир.'}</p>
          <p className="text-sm opacity-70 mt-3">Сегодня титхи: {panchang.tithi.name}. Выберите одно небольшое и безопасное действие по улучшению пространства.</p>
        </div>
      </div>
    </GlassCard>
  );
}
