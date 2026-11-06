import { recoveryDiagnostics } from './diagnostics.js';
// Developer console only: never a visitor-facing artwork download.
export function downloadRecoveryReport() {
  if (!import.meta.env.DEV) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(recoveryDiagnostics(), null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'vorolens-recovery-report.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
