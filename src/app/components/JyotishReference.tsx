import { useMemo, useState } from 'react';
import { Search, BookOpen } from 'lucide-react';
import { GlassCard } from './common/GlassCard';
import { PLANET_DATA } from '../utils/planetUtils';
import { NAKSHATRAS } from '../utils/astrology';

type Entry = { id: string; title: string; subtitle: string; category: string; meaning: string; practical: string; keywords: string };
const planets: Entry[] = Object.entries(PLANET_DATA).map(([id, planet]) => ({
  id, title: planet.name, subtitle: id, category: 'Планеты',
  meaning: ({
    Sun: 'Солнце — атма-карака естественного света: в традиции связано с жизненной целью, уверенностью, авторитетом и отцовской темой.',
    Moon: 'Луна связана с умом, эмоциональными реакциями, заботой, привычками и ощущением безопасности.',
    Mars: 'Марс связан с действием, смелостью, энергией, конкуренцией и способностью защищать границы.',
    Mercury: 'Меркурий связан с мышлением, речью, обучением, обменом информацией и торговлей.',
    Jupiter: 'Юпитер связан с обучением, смыслом, наставничеством, расширением и этическими ориентирами.',
    Venus: 'Венера связана с отношениями, гармонией, искусством, комфортом и ценностями.',
    Saturn: 'Сатурн связан с дисциплиной, временем, ответственностью, ограничениями и устойчивым результатом.',
    Rahu: 'Раху — северный лунный узел; в Джйотиш символизирует усиленное стремление, необычный опыт и материальные амбиции.',
    Ketu: 'Кету — южный лунный узел; символизирует отпускание, исследование, отстранённость и опыт прошлого.'
  } as Record<string,string>)[id] || 'Символический фактор Джйотиш.',
  practical: 'Смотрите не только на знак: учитывайте дом, управителя дома, достоинство, аспекты, соединения и текущий период. Одна позиция не описывает человека целиком.',
  keywords: `${planet.name} ${id} граха планета карака`
}));
const signs: Entry[] = [
['Aries','Овен','инициатива, смелость и начало действий'],['Taurus','Телец','устойчивость, ресурсы и чувственный комфорт'],['Gemini','Близнецы','обмен информацией, обучение и гибкость'],['Cancer','Рак','забота, дом, память и эмоциональная безопасность'],['Leo','Лев','самовыражение, творчество и достоинство'],['Virgo','Дева','анализ, навыки, порядок и служение'],['Libra','Весы','партнёрство, баланс и договорённости'],['Scorpio','Скорпион','глубина, трансформация и исследование'],['Sagittarius','Стрелец','смысл, знания, этика и путешествия'],['Capricorn','Козерог','структура, долгосрочные цели и ответственность'],['Aquarius','Водолей','сообщества, системы и нестандартные идеи'],['Pisces','Рыбы','сострадание, воображение и отпускание']
].map(([id,title,theme],i)=>{
  const elements=['огонь','земля','воздух','вода'];
  const modalities=['подвижный','фиксированный','двойственный'];
  const lords=['Марс','Венера','Меркурий','Луна','Солнце','Меркурий','Венера','Марс','Юпитер','Сатурн','Сатурн','Юпитер'];
  return {id,title,subtitle:`Раши ${i+1}/12`,category:'Знаки',meaning:`${title} — ${elements[i%4]}, ${modalities[i%3]} знак; традиционный управитель — ${lords[i]}. Основные темы: ${theme}.`,practical:'Интерпретируйте знак вместе с управителем, домом и состоянием планеты. Знак сам по себе не определяет характер или события.',keywords:`${id} ${title} раши знак ${theme} ${elements[i%4]} ${modalities[i%3]} ${lords[i]}`};
});
const nakshatraNames = ['Ашвини','Бхарани','Криттика','Рохини','Мригашира','Ардра','Пунарвасу','Пушья','Ашлеша','Магха','Пурва-Пхалгуни','Уттара-Пхалгуни','Хаста','Читра','Свати','Вишакха','Анурадха','Джйештха','Мула','Пурва-Ашадха','Уттара-Ашадха','Шравана','Дхаништха','Шатабхиша','Пурва-Бхадрапада','Уттара-Бхадрапада','Ревати'];
const nakshatraThemes = ['старт, движение и исцеление','выносливость, выбор и преобразование','очищение, различение и цель','рост, питание и устойчивость','поиск, любознательность и движение','прояснение, исследование и перемены','возвращение, поддержка и обновление','забота, дисциплина и обучение','проницательность и работа с привязанностями','корни, наследие и достоинство','радость, творчество и удовольствие','обязательства, мастерство и сотрудничество','ловкость, ремесло и практичность','форма, искусство и точность','независимость, равновесие и гибкость','союзы, цель и настойчивость','дружба, преданность и поддержка','зрелость, ответственность и влияние','корни, очищение и поиск сути','намерение, вдохновение и убеждение','завершение, устойчивость и достижения','слушание, обучение и передача знаний','ритм, ресурсы и коллективная работа','исследование, исцеление и нестандартность','идеалы, интенсивность и смысл','сострадание, устойчивость и завершение','завершение цикла, забота и переход'];
const nakshatras: Entry[] = nakshatraNames.map((title,i)=>{
  const meta=NAKSHATRAS[i];
  return {id:`nakshatra-${i+1}`,title,subtitle:`Накшатра ${i+1} из 27 · ${meta.name}`,category:'Накшатры',meaning:`${title} (${meta.name}) — один из 27 лунных секторов. Традиционно связывается с божеством ${meta.deity}; управитель накшатры — ${meta.lord}. Основные темы: ${nakshatraThemes[i]}.`,practical:'Для трактовки Луны учитывайте точную сидерическую долготу, паду, управителя накшатры и контекст карты. Символические темы не являются прогнозом.',keywords:`${title} ${meta.name} ${meta.deity} ${meta.lord} накшатра nakshatra ${i+1} пада`};
});
const houseThemes = ['личность, тело, жизненный подход и начало','личные ресурсы, речь, питание и накопления','инициатива, навыки, коммуникация и младшие родственники','дом, мать, внутреннее чувство опоры и недвижимость','творчество, обучение, дети и интеллект','здоровье в традиционном символическом смысле, служение, долги и конкуренция','партнёрство, брак, договоры и открытые союзы','перемены, общие ресурсы, уязвимость и исследование','убеждения, наставники, высшее знание и дальние поездки','карьера, ответственность, статус и вклад в общество','друзья, сообщества, цели и результаты усилий','уединение, расходы, завершение и освобождение'];
const houses: Entry[] = houseThemes.map((theme,i)=>({id:`house-${i+1}`,title:`${i+1}-й дом`,subtitle:`Бхава ${i+1}`,category:'Дома',meaning:`В Джйотиш ${i+1}-й дом рассматривают через темы: ${theme}.`,practical:'Оценивайте дом через знак на куспиде (в системе Whole Sign — знак дома), управителя, планеты в доме, аспекты и силу управителя. Не делайте вывод по одному показателю.',keywords:`${i+1} дом бхава ${theme}`}));
export const JYOTISH_REFERENCE_ENTRIES: Entry[] = [...planets,...signs,...nakshatras,...houses];
const categories = ['Все','Планеты','Знаки','Накшатры','Дома'];
export function JyotishReference() {
  const [category,setCategory] = useState('Все');
  const [query,setQuery] = useState('');
  const [expanded,setExpanded] = useState<string|null>(null);
  const filtered = useMemo(()=>JYOTISH_REFERENCE_ENTRIES.filter(e=>(category==='Все'||e.category===category)&&(!query.trim()||`${e.title} ${e.subtitle} ${e.meaning} ${e.keywords}`.toLowerCase().includes(query.trim().toLowerCase()))),[category,query]);
  return <div className="space-y-5">
    <GlassCard><div className="space-y-3"><div className="flex items-center gap-3"><BookOpen className="w-6 h-6 text-primary"/><div><h2 className="text-2xl font-semibold">Справочник Джйотиш</h2><p className="text-sm opacity-70">Планеты, знаки, 27 участков пути Луны (накшатры) и 12 сфер жизни (дома).</p></div></div>
      <label className="relative block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50"/><input aria-label="Поиск по справочнику" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти планету, знак, накшатру или дом..." className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-4"/></label>
      <div className="flex flex-wrap gap-2">{categories.map(item=><button key={item} onClick={()=>setCategory(item)} aria-pressed={category===item} className={`rounded-full px-4 py-2 text-sm border ${category===item?'bg-primary text-primary-foreground border-primary':'border-border hover:bg-secondary'}`}>{item}</button>)}</div>
      <p className="text-xs opacity-60">Найдено: {filtered.length}. Значения описывают традиционную символику, а не неизбежные события.</p>
    </div></GlassCard>
    <div className="grid gap-3 md:grid-cols-2">{filtered.map(entry=><GlassCard key={entry.id}><button className="w-full text-left" onClick={()=>setExpanded(expanded===entry.id?null:entry.id)} aria-expanded={expanded===entry.id}><div className="flex justify-between gap-3"><div><p className="font-semibold">{entry.title}</p><p className="text-xs opacity-60 mt-1">{entry.subtitle} · {entry.category}</p></div><span className="text-primary text-sm">{expanded===entry.id?'Свернуть':'Подробнее'}</span></div><p className="text-sm leading-relaxed mt-3">{entry.meaning}</p></button>{expanded===entry.id&&<div className="mt-3 pt-3 border-t border-border"><p className="text-sm font-medium mb-1">Как применять</p><p className="text-sm opacity-80 leading-relaxed">{entry.practical}</p></div>}</GlassCard>)}</div>
    {filtered.length===0&&<GlassCard><p className="text-center opacity-70">Ничего не найдено. Попробуйте другое написание.</p></GlassCard>}
  </div>;
}
