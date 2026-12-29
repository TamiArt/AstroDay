import { useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { GlassCard } from './common/GlassCard';
import { ReadingDetails } from './common/ReadingDetails';
import type { UserProfile } from '../utils/storage';
import type { NatalChart } from '../utils/astrology';
import type { PanchangData } from '../utils/panchang';
import { buildAssistantReading, type AssistantReading } from '../utils/assistantKnowledge';

interface Props {
  profile: UserProfile;
  natalChart: NatalChart;
  currentChart: NatalChart;
  panchang: PanchangData;
  planetaryHour: string;
}
type Message = { role: 'user'; text: string } | { role: 'assistant'; answer: AssistantReading };

const QUESTIONS = [
  'Что важно сегодня?', 'В каком доме мой Марс?', 'Какие дома связаны с карьерой?',
  'Что показывает моя Луна?', 'Объясни сегодняшний панчанг',
];

export function UnifiedAssistant({ profile, natalChart, currentChart, panchang, planetaryHour }: Props) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const send = (value = question) => {
    const text = value.trim();
    if (!text) return;
    const answer = buildAssistantReading(text, { profile, natalChart, currentChart, panchang, planetaryHour });
    setMessages(previous => [...previous, { role: 'user', text }, { role: 'assistant', answer }]);
    setQuestion('');
  };
  return (
    <div className="space-y-5">
      <GlassCard>
        <div className="flex items-center gap-3">
          <MessageCircle className="h-6 w-6 text-primary" aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-semibold">Помощник AstroDay</h2>
            <p className="text-sm opacity-75">Спросите о своей карте или дне, {profile.name}.</p>
          </div>
        </div>
        <p className="mt-2 text-xs opacity-75">Ответы рассчитываются локально по встроенным правилам. Это символические ориентиры, не научный прогноз.</p>
      </GlassCard>
      <GlassCard>
        <div className="space-y-4 max-h-[55vh] overflow-y-auto" aria-live="polite">
          {messages.map((message, index) => message.role === 'user'
            ? <p key={index} className="ml-auto max-w-[92%] rounded-2xl bg-primary p-3 text-sm text-primary-foreground">{message.text}</p>
            : <article key={index} className="mr-auto max-w-[96%] space-y-3 rounded-2xl bg-secondary p-3 text-sm">
                <p className="font-medium">{message.answer.summary}</p>
                <p><strong>Что можно сделать:</strong> {message.answer.action}</p>
                <ReadingDetails title="Основания и подробности">
                  <ul className="list-disc space-y-2 pl-5">{message.answer.details.map((item, i) => <li key={i}>{item}</li>)}</ul>
                </ReadingDetails>
              </article>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUESTIONS.map(item => <button type="button" key={item} onClick={() => send(item)} className="rounded-full border border-border px-3 py-2 text-xs hover:bg-secondary">{item}</button>)}
        </div>
        <form className="mt-4 flex gap-2" onSubmit={event => { event.preventDefault(); send(); }}>
          <input aria-label="Вопрос помощнику" value={question} onChange={event => setQuestion(event.target.value)} placeholder="Напишите вопрос..." className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3" />
          <button type="submit" disabled={!question.trim()} aria-label="Отправить вопрос" className="rounded-xl bg-primary px-4 text-primary-foreground disabled:opacity-40"><Send className="h-5 w-5" /></button>
        </form>
      </GlassCard>
    </div>
  );
}
