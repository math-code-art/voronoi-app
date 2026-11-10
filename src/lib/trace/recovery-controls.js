import { recoveryDiagnostics, diagnosticsEnabled } from './diagnostics.js';
// Developer console or explicitly enabled troubleshooting; no image data.
export function downloadRecoveryReport() {
  if (!import.meta.env.DEV && !diagnosticsEnabled()) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(recoveryDiagnostics(), null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'vorolens-troubleshooting-log.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
