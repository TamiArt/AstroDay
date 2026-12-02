import { useMemo, useState } from 'react';
import { MessageCircle, Send, Sparkles } from 'lucide-react';
import { GlassCard } from './common/GlassCard';
import type { UserProfile } from '../utils/storage';
import type { NatalChart } from '../utils/astrology';
import type { PanchangData } from '../utils/panchang';
import { getPlanetName } from '../utils/planetUtils';

interface Props { profile: UserProfile; natalChart: NatalChart; currentChart: NatalChart; panchang: PanchangData; planetaryHour: string; }
type Message = { role: 'user'|'assistant'; text: string };
export function UnifiedAssistant({profile,natalChart,currentChart,panchang,planetaryHour}:Props) {
 const [question,setQuestion]=useState('');
 const [messages,setMessages]=useState<Message[]>([{role:'assistant',text:`Здравствуйте, ${profile.name}! Я объединяю сведения вашей натальной карты и текущего дня. Задайте вопрос или выберите тему. Мои ответы основаны на встроенных правилах Джйотиш, а не на внешней нейросети; они символические и не заменяют профессиональные решения.`}]);
 const context=useMemo(()=>({lagna:natalChart.ascendant.signName,moon:natalChart.planets.Moon.signName,currentMoon:currentChart.planets.Moon.signName,tithi:panchang.tithi.name,yoga:panchang.yoga.name,hour:planetaryHour}),[natalChart,currentChart,panchang,planetaryHour]);
 const answer=(raw:string)=>{
  const q=raw.toLowerCase();
  const moonHouse=natalChart.planets.Moon.house;
  const sunHouse=natalChart.planets.Sun.house;
  const hasLocation=profile.currentLocationMode==='birth'||Boolean(profile.currentLocation);
  const loc=profile.currentLocationMode==='birth'?'используется подтверждённое место рождения':profile.currentLocation?.place||'место ещё не подтверждено';
  const common=`Контекст: Лагна — ${context.lagna}, натальная Луна — ${context.moon}, транзитная Луна — ${context.currentMoon}. Титхи: ${context.tithi}; йога: ${context.yoga}. Для текущих локальных времён ${hasLocation?'выбран источник местоположения ('+loc+')':'нужно выбрать текущее место или место рождения'}.`;
  if(/сегодня|день|делать|план|рекоменд/.test(q)) return `${common} Практический ориентир: выберите одну приоритетную задачу и доведите её до понятного результата. Планетарный час: ${context.hour==='—'?'не рассчитан':getPlanetName(context.hour)}. Сверьте совет с реальными сроками и обстоятельствами; панчанг не гарантирует исход.`;
  if(/работ|карьер|деньг|финанс/.test(q)) return `${common} В натальной карте Солнце расположено в ${sunHouse}-м доме. Начните с конкретной цели, проверки ресурсов и договорённостей. Для вывода о профессии и финансах нужно сопоставить управителей домов, дашу и транзиты — одна планета не даёт достаточного основания.`;
  if(/отнош|партн|люб|брак/.test(q)) return `${common} Натальная Луна находится в ${moonHouse}-м доме. Это один из факторов эмоционального опыта, но не оценка совместимости и не предсказание отношений. Для совместимости нужны данные обоих людей и отдельный расчёт.`;
  if(/луна|накшатр|панчанг|титхи|йог/.test(q)) return `${common} Панчанг описывает традиционные качества лунного дня. Используйте их как культурно-астрологическую рамку для планирования, а не как запрет на важные действия.`;
  if(/карта|лагн|натал|рожд/.test(q)) return `В вашей карте Лагна — ${context.lagna}, натальная Луна — ${context.moon}. Это отправные точки, а не полный портрет. Для подробного разбора откройте раздел «Натальная карта» и справочник Джйотиш. ${common}`;
  return `${common} Я могу помочь разобрать сегодняшний день, натальную карту, работу и финансы, отношения или панчанг. Сформулируйте вопрос через одну из этих тем — я покажу, какие показатели использованы и где вывод ограничен.`;
 };
 const send=(value=question)=>{const text=value.trim();if(!text)return;setMessages(prev=>[...prev,{role:'user',text},{role:'assistant',text:answer(text)}]);setQuestion('');};
 return <div className="space-y-5"><GlassCard><div className="flex items-center gap-3"><div className="rounded-xl bg-primary/10 p-3"><MessageCircle className="w-6 h-6 text-primary"/></div><div><h2 className="text-2xl font-semibold">Помощник AstroDay</h2><p className="text-sm opacity-70">Один диалог для карты, дня и жизненных сфер</p></div></div><p className="mt-3 text-sm opacity-70">Ответы формируются локально по данным профиля. Помощник не отправляет ваши вопросы на внешний AI-сервис.</p></GlassCard>
 <GlassCard><div className="space-y-4 max-h-[55vh] overflow-y-auto" aria-live="polite">{messages.map((m,i)=><div key={i} className={`max-w-[92%] rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-line ${m.role==='user'?'ml-auto bg-primary text-primary-foreground':'mr-auto bg-secondary'}`}>{m.role==='assistant'&&<Sparkles className="inline w-4 h-4 mr-2"/>}{m.text}</div>)}</div>
 <div className="flex flex-wrap gap-2 mt-4">{['Что важно сегодня?','На что обратить внимание в работе?','Что показывает моя Луна?','Объясни сегодняшний панчанг'].map(x=><button key={x} onClick={()=>send(x)} className="rounded-full border border-border px-3 py-2 text-xs hover:bg-secondary">{x}</button>)}</div>
 <form className="flex gap-2 mt-4" onSubmit={e=>{e.preventDefault();send();}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Напишите вопрос..." className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3"/><button type="submit" disabled={!question.trim()} aria-label="Отправить вопрос" className="rounded-xl bg-primary px-4 text-primary-foreground disabled:opacity-40"><Send className="w-5 h-5"/></button></form></GlassCard></div>;
}
