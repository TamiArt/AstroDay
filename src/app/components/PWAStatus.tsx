import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, Download } from 'lucide-react';

interface InstallPromptEvent extends Event {
 prompt: () => Promise<void>;
 userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAStatus() {
 const [offline,setOffline]=useState(!navigator.onLine);
 const [registration,setRegistration]=useState<ServiceWorkerRegistration|null>(null);
 const [updateReady,setUpdateReady]=useState(false);
 const [installPrompt,setInstallPrompt]=useState<InstallPromptEvent|null>(null);
 const [showIosInstall,setShowIosInstall]=useState(false);
 useEffect(()=>{
  const online=()=>setOffline(false), offlineEvent=()=>setOffline(true);
  const update=(event:Event)=>{const detail=(event as CustomEvent<ServiceWorkerRegistration>).detail;setRegistration(detail);setUpdateReady(true);};
  const beforeInstall=(event:Event)=>{event.preventDefault();setInstallPrompt(event as InstallPromptEvent);};
  const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const isStandalone=window.matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true;
  setShowIosInstall(isIos&&!isStandalone);
  window.addEventListener('online',online);window.addEventListener('offline',offlineEvent);
  window.addEventListener('astroday:update-ready',update);
  window.addEventListener('beforeinstallprompt',beforeInstall);
  return()=>{window.removeEventListener('online',online);window.removeEventListener('offline',offlineEvent);window.removeEventListener('astroday:update-ready',update);window.removeEventListener('beforeinstallprompt',beforeInstall);};
 },[]);
 const applyUpdate=()=>{const waiting=registration?.waiting;if(!waiting)return;waiting.postMessage({type:'SKIP_WAITING'});navigator.serviceWorker.addEventListener('controllerchange',()=>window.location.reload(),{once:true});};
 const install=async()=>{if(!installPrompt)return;await installPrompt.prompt();const choice=await installPrompt.userChoice;if(choice.outcome==='accepted')setInstallPrompt(null);};
 if(!offline&&!updateReady&&!installPrompt&&!showIosInstall)return null;
 return <div role="status" className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background/95 p-3 shadow-xl backdrop-blur">
  <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">{offline&&<><WifiOff className="h-4 w-4 shrink-0"/><span>Нет сети. Доступны сохранённые разделы и данные.</span></>}{!offline&&updateReady&&<><RefreshCw className="h-4 w-4 shrink-0"/><span>Доступно обновление AstroDay.</span></>}{!offline&&!updateReady&&showIosInstall&&!installPrompt&&<><Download className="h-4 w-4 shrink-0"/><span>Установка на iPhone/iPad: нажмите «Поделиться», затем «На экран Домой».</span></>}</div>
  <div className="flex shrink-0 gap-2">{installPrompt&&!offline&&<button type="button" onClick={()=>void install()} className="rounded-xl border border-border px-3 py-2 text-sm">Установить</button>}{updateReady&&!offline&&<button type="button" onClick={applyUpdate} className="rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground">Обновить</button>}</div>
 </div>;
}
