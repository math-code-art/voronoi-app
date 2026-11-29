import { describe, it, expect } from 'vitest';
import { TOURS, PRIVACY } from './steps.js';

// November 2026 meeting: say where the photo goes at both Upload and Download.
describe('privacy in the tour', () => {
  it.each(Object.keys(TOURS))('tells %s visitors their photo stays on the device', (tab) => {
    const card = (target) => TOURS[tab].find((step) => step.target === target);
    expect(card('upload').body).toContain(PRIVACY);
    expect(card('download').body).toMatch(/saves to your device/);
  });

  it('never claims nothing is stored, because saved results stay on the device', () => {
    for (const steps of Object.values(TOURS)) for (const step of steps) expect(step.body).not.toMatch(/not stored|never stored|nothing is stored/i);
  });
});
