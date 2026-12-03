import { useState } from 'react';
import { MessageCircle, Send, Sparkles } from 'lucide-react';
import { GlassCard } from './common/GlassCard';
import type { UserProfile } from '../utils/storage';
import type { NatalChart } from '../utils/astrology';
import type { PanchangData } from '../utils/panchang';
import { buildAssistantAnswer } from '../utils/assistantKnowledge';

interface Props { profile: UserProfile; natalChart: NatalChart; currentChart: NatalChart; panchang: PanchangData; planetaryHour: string; }
type Message = { role: 'user'|'assistant'; text: string };

export function UnifiedAssistant({profile,natalChart,currentChart,panchang,planetaryHour}:Props) {
 const [question,setQuestion]=useState('');
 const [messages,setMessages]=useState<Message[]>([{role:'assistant',text:`Здравствуйте, ${profile.name}! Я могу разобрать вашу натальную карту и показатели текущего дня. Ответы формируются локально по встроенным правилам Джйотиш; это символическая интерпретация, а не гарантированный прогноз и не замена профессиональным решениям.`}]);
 const send=(value=question)=>{const text=value.trim();if(!text)return;const reply=buildAssistantAnswer(text,{profile,natalChart,currentChart,panchang,planetaryHour});setMessages(prev=>[...prev,{role:'user',text},{role:'assistant',text:reply}]);setQuestion('');};
 return <div className="space-y-5"><GlassCard><div className="flex items-center gap-3"><div className="rounded-xl bg-primary/10 p-3"><MessageCircle className="w-6 h-6 text-primary"/></div><div><h2 className="text-2xl font-semibold">Помощник AstroDay</h2><p className="text-sm opacity-70">Один диалог для карты, дня и жизненных сфер</p></div></div><p className="mt-3 text-sm opacity-70">Ответы формируются локально по данным профиля. Вопросы и данные не отправляются во внешний AI-сервис.</p></GlassCard>
 <GlassCard><div className="space-y-4 max-h-[55vh] overflow-y-auto" aria-live="polite">{messages.map((m,i)=><div key={i} className={`max-w-[92%] rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-line ${m.role==='user'?'ml-auto bg-primary text-primary-foreground':'mr-auto bg-secondary'}`}>{m.role==='assistant'&&<Sparkles className="inline w-4 h-4 mr-2"/>}{m.text}</div>)}</div>
 <div className="flex flex-wrap gap-2 mt-4">{['Что важно сегодня?','В каком доме мой Марс?','Какие дома связаны с карьерой?','Что показывает моя Луна?','Объясни сегодняшний панчанг'].map(x=><button key={x} onClick={()=>send(x)} className="rounded-full border border-border px-3 py-2 text-xs hover:bg-secondary">{x}</button>)}</div>
 <form className="flex gap-2 mt-4" onSubmit={e=>{e.preventDefault();send();}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Напишите вопрос..." className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3"/><button type="submit" disabled={!question.trim()} aria-label="Отправить вопрос" className="rounded-xl bg-primary px-4 text-primary-foreground disabled:opacity-40"><Send className="w-5 h-5"/></button></form></GlassCard></div>;
}
