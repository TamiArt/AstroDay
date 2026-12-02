import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

export function PWAStatus() {
 const [offline,setOffline]=useState(!navigator.onLine);
 const [registration,setRegistration]=useState<ServiceWorkerRegistration|null>(null);
 const [updateReady,setUpdateReady]=useState(false);
 useEffect(()=>{
  const online=()=>setOffline(false), offlineEvent=()=>setOffline(true);
  const update=(event:Event)=>{const detail=(event as CustomEvent<ServiceWorkerRegistration>).detail;setRegistration(detail);setUpdateReady(true);};
  window.addEventListener('online',online);window.addEventListener('offline',offlineEvent);
  window.addEventListener('astroday:update-ready',update);
  return()=>{window.removeEventListener('online',online);window.removeEventListener('offline',offlineEvent);window.removeEventListener('astroday:update-ready',update);};
 },[]);
 const applyUpdate=()=>{const waiting=registration?.waiting;if(!waiting)return;waiting.postMessage({type:'SKIP_WAITING'});navigator.serviceWorker.addEventListener('controllerchange',()=>window.location.reload(),{once:true});};
 if(!offline&&!updateReady)return null;
 return <div role="status" className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-border bg-background/95 p-3 shadow-xl backdrop-blur">
  <div className="flex items-center gap-2 text-sm">{offline&&<><WifiOff className="h-4 w-4"/><span>Нет сети. Доступны сохранённые разделы и данные.</span></>}{!offline&&updateReady&&<><RefreshCw className="h-4 w-4"/><span>Доступно обновление AstroDay.</span></>}</div>
  {updateReady&&!offline&&<button type="button" onClick={applyUpdate} className="shrink-0 rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground">Обновить</button>}
 </div>;
}
