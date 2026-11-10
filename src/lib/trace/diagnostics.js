import { retainedLensBufferBytes } from './lens-bridge.js';
import { traceId } from './engine.js';
import { resourceSnapshot } from './resources.js';
const KEY='vorolens-recovery-diagnostics';let events=[],installed=false,queued=false;
try{events=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(!Array.isArray(events))events=[];}catch{}
export function diagnosticsEnabled(){try{const q=new URLSearchParams(location.search).get('diagnostics');if(q==='1')sessionStorage.setItem('vorolens-diagnostics-enabled','1');if(q==='0')sessionStorage.removeItem('vorolens-diagnostics-enabled');return q==='1'||sessionStorage.getItem('vorolens-diagnostics-enabled')==='1';}catch{return false;}}
export function flushDiagnostics(){queued=false;try{sessionStorage.setItem(KEY,JSON.stringify(events));}catch{}}
export function diagnose(type,detail={}){events.push({time:new Date().toISOString(),type,...detail});events=events.slice(-64);if(!queued){queued=true;queueMicrotask(flushDiagnostics);}}
export function renderDiagnostic(type,detail={}){if(import.meta.env.DEV||diagnosticsEnabled())diagnose(type,detail);}
const bootId=traceId('document');
export function recoveryDiagnostics(){const navigation=performance.getEntriesByType('navigation')[0]?.type??'unknown';return {version:2,boot:bootId,secureContext:globalThis.isSecureContext??null,route:location.pathname,navigation,wasDiscarded:typeof document.wasDiscarded==='boolean'?document.wasDiscarded:null,viewport:[innerWidth,innerHeight,devicePixelRatio],userAgent:navigator.userAgent,resources:resourceSnapshot(),retainedLensBufferBytes:retainedLensBufferBytes(),domCanvasBytes:[...document.querySelectorAll('canvas')].reduce((n,c)=>n+c.width*c.height*4,0),events:[...events]};}
export function installRecoveryDiagnostics(){if(installed)return;installed=true;diagnosticsEnabled();diagnose('document-start',{boot:bootId,navigation:performance.getEntriesByType('navigation')[0]?.type??'unknown',discarded:document.wasDiscarded??null});
 document.addEventListener('visibilitychange',()=>{diagnose('visibility',{state:document.visibilityState});flushDiagnostics();});window.addEventListener('pagehide',e=>{diagnose('pagehide',{persisted:e.persisted});flushDiagnostics();});window.addEventListener('pageshow',e=>diagnose('pageshow',{persisted:e.persisted}));
 document.addEventListener('astro:before-preparation',()=>diagnose('route-preparation'));document.addEventListener('astro:before-swap',()=>diagnose('route-swap'));document.addEventListener('astro:page-load',()=>diagnose('route-ready'));
 window.addEventListener('error',e=>diagnose('page-error',{name:e.error?.name??'Error'}));window.addEventListener('unhandledrejection',e=>diagnose('unhandled-rejection',{name:e.reason?.name??typeof e.reason}));
 if(import.meta.hot){import.meta.hot.on('vite:beforeFullReload',()=>{diagnose('dev-full-reload');flushDiagnostics();});import.meta.hot.on('vite:beforeUpdate',()=>diagnose('dev-module-update'));import.meta.hot.on('vite:ws:disconnect',()=>diagnose('dev-connection-lost'));}
}
export function clearDiagnostics(){events=[];try{sessionStorage.removeItem(KEY);}catch{}}
