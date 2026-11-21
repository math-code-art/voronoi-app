import { clearSavedWork, getRecoveryStatus, subscribeRecovery } from './session.js';
import { diagnosticsEnabled } from './diagnostics.js';
import { downloadRecoveryReport } from './recovery-controls.js';
let installed = false, cleanup = () => {};
export function installSavedDataPrivacy() {
  if (installed) return;
  installed = true;
  function mount() {
    cleanup();
    const open = document.getElementById('saved-data-open'), dialog = document.getElementById('saved-data-dialog');
    if (!open || !dialog) return;
    const clear = document.getElementById('saved-data-clear'), status = document.getElementById('saved-data-status');
    const update = value => {
      status.hidden = !['cleared', 'error', 'unavailable'].includes(value.kind);
      status.textContent = value.message;
    };
    const diagnostic=document.getElementById('saved-data-diagnostics');
    diagnostic.hidden=!diagnosticsEnabled();document.getElementById('saved-data-diagnostic-note').hidden=diagnostic.hidden;diagnostic.onclick=downloadRecoveryReport;
    const unsubscribe = subscribeRecovery(update);
    open.onclick = () => { update(getRecoveryStatus()); dialog.showModal(); document.getElementById('saved-data-close').focus(); };
    document.getElementById('saved-data-close').onclick = () => dialog.close();
    dialog.onclose = () => open.focus({ preventScroll: true });
    clear.onclick = async () => {
      if (!window.confirm('Clear saved Lens results on this device? The browser-stored copy will be removed. Your open result stays in memory until refresh or close. Original files are untouched. Future Lens changes may save again.')) return;
      clear.disabled = true;
      try { await clearSavedWork(); update(getRecoveryStatus()); }
      finally { clear.disabled = false; }
    };
    cleanup = () => { unsubscribe(); dialog.close(); diagnostic.onclick = open.onclick = clear.onclick = dialog.onclose = null; };
  }
  document.addEventListener('astro:before-swap', () => cleanup());
  document.addEventListener('astro:page-load', mount);
  mount();
}
