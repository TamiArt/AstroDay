import { MeaningGrid, ReadingDetails } from '../common/ReadingDetails';
import type { NatalPlanetPersonalizedAnalysis } from '../../utils/natalPlanetPersonalizedAnalysis';

const HOUSE_NAMES: Record<number, string> = {
  1: 'личность и самостоятельность', 2: 'личные деньги и ценности',
  3: 'навыки и общение', 4: 'дом, семья и внутренняя опора',
  5: 'творчество, обучение и дети', 6: 'работа и повседневные задачи',
  7: 'отношения и партнёрство', 8: 'общие ресурсы и перемены',
  9: 'обучение и мировоззрение', 10: 'профессия и ответственность',
  11: 'доходы и сообщества', 12: 'уединение и восстановление',
};

const SIGN_CASE: Record<string, string> = {
  Овен: 'Овна', Телец: 'Тельца', Близнецы: 'Близнецов', Рак: 'Рака',
  Лев: 'Льва', Дева: 'Девы', Весы: 'Весов', Скорпион: 'Скорпиона',
  Стрелец: 'Стрельца', Козерог: 'Козерога', Водолей: 'Водолея', Рыбы: 'Рыб',
};

const SIGN_STYLES: Record<string, string> = {
  Овен: 'инициатива и прямота', Телец: 'устойчивость и практичность',
  Близнецы: 'гибкость и обмен информацией', Рак: 'забота и чувство безопасности',
  Лев: 'самовыражение и творчество', Дева: 'анализ и внимание к деталям',
  Весы: 'сотрудничество и баланс интересов', Скорпион: 'глубина и исследование',
  Стрелец: 'обучение и расширение кругозора', Козерог: 'структура и ответственность',
  Водолей: 'независимый взгляд и нестандартные решения', Рыбы: 'воображение и восприимчивость',
};

const PLANET_APPLICATIONS: Record<string, string[]> = {
  Sun: ['самостоятельно определять цели и брать ответственность за результат', 'развивать лидерские навыки и уверенность в решениях'],
  Moon: ['замечать условия, которые помогают сохранять эмоциональное равновесие', 'выстраивать комфортный режим и заботиться о восстановлении'],
  Mars: ['начинать сложные задачи и доводить их до результата', 'защищать границы и оценивать последствия перед решительным действием'],
  Mercury: ['анализировать информацию, проверять гипотезы и искать причины проблем', 'осваивать новые знания, инструменты и способы общения'],
  Jupiter: ['связывать знания в целостную систему', 'выбирать долгосрочные ориентиры и делиться опытом'],
  Venus: ['развивать чувство формы, цвета и композиции', 'находить взаимовыгодные договорённости'],
  Saturn: ['выстраивать устойчивые процессы', 'разделять большую цель на этапы и регулярно проверять прогресс'],
  Rahu: ['исследовать новые технологии и непривычные подходы', 'проверять нестандартные идеи небольшими экспериментами'],
  Ketu: ['глубоко изучать узкую тему', 'сосредотачиваться на главном и убирать лишние действия'],
};

const PLANET_WATCHOUTS: Record<string, string> = {
  Sun: 'не путать самостоятельность с необходимостью всё контролировать',
  Moon: 'не принимать каждое эмоциональное колебание за окончательный сигнал к действию',
  Mars: 'не торопиться с решением конфликта, не оценив последствия',
  Mercury: 'не застревать в бесконечном анализе и перепроверках',
  Jupiter: 'не считать убеждение доказанным фактом без проверки источников',
  Venus: 'не отказываться от собственных потребностей ради внешнего одобрения',
  Saturn: 'не превращать ответственность в чрезмерную строгость к себе',
  Rahu: 'не выбирать новизну только ради новизны',
  Ketu: 'не уходить в изоляцию и не терять связь с повседневными задачами',
};

const PLANET_NAMES: Record<string, string> = {
  Sun: 'Солнце', Moon: 'Луна', Mars: 'Марс', Mercury: 'Меркурий',
  Jupiter: 'Юпитер', Venus: 'Венера', Saturn: 'Сатурн', Rahu: 'Раху', Ketu: 'Кету',
};

function getDignityExplanation(planet: NatalPlanetPersonalizedAnalysis): string {
  const dignity = planet.dignity?.dignity;
  if (dignity === 'not_applicable') {
    return 'Для Раху и Кету оценка достоинства в этой модели не применяется.';
  }
  if (dignity === 'exalted') {
    return 'В традиции Джйотиш это положение называют экзальтацией. Это один из факторов интерпретации, а не оценка личности.';
  }
  if (dignity === 'own') {
    return 'Планета находится в собственном знаке — знаке, которым она управляет.';
  }
  if (dignity === 'debilitated') {
    return 'Это положение называют падением. Его рассматривают как один из факторов карты, а не как приговор или характеристику человека.';
  }
  if (dignity === 'other') {
    return 'В этой модели не отмечены экзальтация, собственный знак или падение. Это не означает, что планета слабая или неблагоприятная: другие показатели карты рассматриваются отдельно.';
  }
  return 'Статус достоинства не рассчитан в доступных данных; оценка не подменяется предположением.';
}

export function getPlanetPlainMeaning(planet: NatalPlanetPersonalizedAnalysis): string {
  if (!planet.available) return 'Положение не рассчитано';
  const signStyle = planet.sign ? SIGN_STYLES[planet.sign] : null;
  const house = planet.house ? HOUSE_NAMES[planet.house] : null;
  return [planet.function, signStyle && 'способ: ' + signStyle, house && 'сфера: ' + house].filter(Boolean).join(' · ');
}

export function NatalPlanetStory({ planet }: { planet: NatalPlanetPersonalizedAnalysis }) {
  if (!planet.available) {
    return <p className="text-sm leading-relaxed text-gray-600">{planet.interpretation} Недостающие данные не заменяются предположениями.</p>;
  }

  const name = PLANET_NAMES[planet.planet] ?? planet.name;
  const sign = planet.sign;
  const signGenitive = sign ? SIGN_CASE[sign] ?? sign : null;
  const signStyle = sign ? SIGN_STYLES[sign] : null;
  const houseName = planet.house ? HOUSE_NAMES[planet.house] : null;
  const ruledHouses = planet.ruledHouses.map((house) => house + '-й дом — ' + (HOUSE_NAMES[house] ?? 'сфера не определена'));
  const applications = PLANET_APPLICATIONS[planet.planet] ?? [];
  return (
    <div className="space-y-3 text-sm">
      <MeaningGrid items={[
        { label: 'Что символизирует', value: planet.function },
        { label: 'Как проявляется — знак', value: signStyle ?? (sign ?? 'Знак не определён') },
        { label: 'Где — сфера жизни', value: houseName ?? 'Дом не определён' },
        { label: 'Что попробовать', value: applications[0] ?? 'Наблюдать за этой темой в повседневной жизни' },
      ]} />
      <p className="rounded-lg border border-amber-100 bg-amber-50/70 p-3 text-gray-800"><strong>На что обратить внимание:</strong> {PLANET_WATCHOUTS[planet.planet] ?? 'Учитывайте реальные обстоятельства'}.</p>
      <p className="text-xs text-gray-600">Это традиционная символика, не оценка личности или прогноз.</p>
      <ReadingDetails title="Как получен вывод">
        <p><strong>{name}:</strong> {signGenitive ? 'знак ' + signGenitive : 'знак неизвестен'} · {planet.house ? planet.house + '-й дом' : 'дом неизвестен'}.</p>
        <p><strong>Связанные сферы (управляемые дома):</strong> {ruledHouses.length ? ruledHouses.join('; ') : 'не определены'}.</p>
        <p><strong>Статус положения (достоинство):</strong> {getDignityExplanation(planet)}</p>
        <ul className="list-disc space-y-1 pl-5">{applications.slice(1).map((item) => <li key={item}>{item}</li>)}</ul>
      </ReadingDetails>
      <details className="rounded-lg border border-gray-200 p-3">
        <summary className="cursor-pointer font-medium text-gray-800">Дополнительные связи и технические основания</summary>
        <div className="mt-3 space-y-2 text-gray-700">
          <p>Градус внутри знака: {planet.degreeInSign === null ? 'не рассчитан' : planet.degreeInSign.toFixed(2) + '°'}.</p>
          <p>Накшатра: {planet.nakshatra ?? 'не определена'}{planet.pada ? ', пада ' + planet.pada : ''}.</p>
          {planet.supportingFactors.map((item) => <p key={item}>Дополнительный фактор: {item}</p>)}
          {planet.attentionFactors.map((item) => <p key={item}>Фактор для дополнительного внимания: {item}</p>)}
          {planet.conjunctions.length > 0 && <p>Соединения по знаку: {planet.conjunctions.map((item) => PLANET_NAMES[item] ?? item).join(', ')}. Точный орбис в этом показателе не оценивается.</p>}
          {planet.receivesAspectsFrom.length > 0 && <p>Получает аспекты от: {planet.receivesAspectsFrom.map((item) => PLANET_NAMES[item] ?? item).join(', ')}.</p>}
          {planet.aspectsToPlanets.length > 0 && <p>Аспектирует планеты: {planet.aspectsToPlanets.map((item) => PLANET_NAMES[item] ?? item).join(', ')}.</p>}
          {planet.aspectsToHouses.length > 0 && <p>Аспекты на дома: {planet.aspectsToHouses.join(', ')}.</p>}
          {planet.dispositor && <p>Управитель знака (диспозитор): {PLANET_NAMES[planet.dispositor] ?? planet.dispositor}{planet.dispositorHouse ? ', находится в ' + planet.dispositorHouse + '-м доме' : ''}.</p>}
          {planet.dispositorChain.length > 0 && <p>Цепочка диспозиторов: {planet.dispositorChain.map((step) => PLANET_NAMES[step.planet] ?? step.planet).join(' → ')}.</p>}
          {planet.evidence.map((item) => <p key={item} className="text-xs">{item}</p>)}
          {planet.limitations.map((item) => <p key={item} className="text-xs text-gray-500">{item}</p>)}
        </div>
      </details>
    </div>
  );
}
