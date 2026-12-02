import { MapPin, Home, ShieldCheck } from 'lucide-react';
import { LocationSettings } from './LocationSettings';
import { GlassCard } from './common/GlassCard';
import { saveUserProfile, type UserProfile } from '../utils/storage';

interface Props { profile: UserProfile; onUpdate: (profile:UserProfile)=>void; }
export function LocationChoiceGate({profile,onUpdate}:Props) {
 const chooseBirth=()=>{
  const updated:UserProfile={...profile,currentLocationMode:'birth',currentLocation:undefined};
  saveUserProfile(updated);onUpdate(updated);
 };
 return <main className="min-h-screen p-4 md:p-8 flex items-center justify-center"><div className="w-full max-w-3xl space-y-5">
  <GlassCard><div className="flex gap-3 items-start"><MapPin className="w-7 h-7 text-primary mt-1"/><div><h1 className="text-2xl font-semibold">Где вы находитесь сейчас?</h1><p className="mt-2 leading-relaxed opacity-80">AstroDay использует текущее место для местного времени, панчанга, планетарных часов и временных окон. Выберите один вариант, прежде чем продолжить. Место рождения для натальной карты останется неизменным.</p></div></div>
  <div className="mt-4 flex items-start gap-2 text-sm opacity-70"><ShieldCheck className="w-4 h-4 mt-0.5"/>Профиль и расчёты хранятся локально в этом браузере. Геолокация запрашивается только после вашего действия.</div></GlassCard>
  {profile.currentLocation && <GlassCard><div className="flex flex-col sm:flex-row sm:items-center gap-3"><div className="flex-1"><h2 className="font-semibold">Сохранённое текущее место</h2><p className="text-sm opacity-70 mt-1">{profile.currentLocation.place}</p></div><button type="button" onClick={()=>{const updated={...profile,currentLocationMode:'current' as const};saveUserProfile(updated);onUpdate(updated);}} className="rounded-xl bg-primary px-5 py-3 text-primary-foreground">Использовать это место</button></div></GlassCard>}
  <LocationSettings profile={profile} onUpdate={updated=>onUpdate({...updated,currentLocationMode:'current'})}/>
  <GlassCard><div className="flex flex-col sm:flex-row sm:items-center gap-4"><Home className="w-7 h-7 text-primary"/><div className="flex-1"><h2 className="font-semibold">Использовать место рождения</h2><p className="text-sm opacity-70 mt-1">Подходит, если вы сейчас находитесь там же или хотите использовать его как явно выбранную точку отсчёта. Локальные времена будут рассчитываться для места рождения.</p></div><button type="button" onClick={chooseBirth} className="rounded-xl bg-primary px-5 py-3 text-primary-foreground">Выбрать место рождения</button></div></GlassCard>
 </div></main>;
}
