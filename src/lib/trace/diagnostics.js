import { traceId } from './engine.js';
const KEY='vorolens-recovery-diagnostics';
let events=[],installed=false;
try{events=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(!Array.isArray(events))events=[];}catch{}
export function diagnose(type,detail={}) {
  events.push({time:new Date().toISOString(),type,...detail});events=events.slice(-40);
  try{sessionStorage.setItem(KEY,JSON.stringify(events));}catch{}
}
export function recoveryDiagnostics(){return {version:1,boot:bootId,secureContext:globalThis.isSecureContext??null,route:location.pathname,navigation:performance.getEntriesByType('navigation')[0]?.type??'unknown',events:[...events]};}
const bootId=traceId('document');
export function installRecoveryDiagnostics(){
  if(installed)return;installed=true;
  diagnose('document-start',{boot:bootId,navigation:performance.getEntriesByType('navigation')[0]?.type??'unknown'});
  document.addEventListener('visibilitychange',()=>diagnose('visibility',{state:document.visibilityState}));
  window.addEventListener('pagehide',e=>diagnose('pagehide',{persisted:e.persisted}));
  window.addEventListener('pageshow',e=>diagnose('pageshow',{persisted:e.persisted}));
  document.addEventListener('astro:before-swap',()=>diagnose('route-swap'));
  window.addEventListener('error',()=>diagnose('page-error'));window.addEventListener('unhandledrejection',()=>diagnose('unhandled-rejection'));
  if(import.meta.hot){import.meta.hot.on('vite:beforeFullReload',()=>diagnose('dev-full-reload'));import.meta.hot.on('vite:beforeUpdate',()=>diagnose('dev-module-update'));}
}
export function clearDiagnostics(){events=[];try{sessionStorage.removeItem(KEY);}catch{}}
