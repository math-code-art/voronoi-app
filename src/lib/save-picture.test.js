import { describe, it, expect, vi } from 'vitest';
import { savePicture } from './save-picture.js';

const canvas = { toBlob: done => done(new Blob(['png'], { type: 'image/png' })) };
const sharing = share => ({ canShare: () => true, share });

describe('savePicture', () => {
  it('downloads on a computer, even one that can share', async () => {
    const download = vi.fn(), share = vi.fn();
    expect(await savePicture(canvas, 'a.png', { phone: false, nav: sharing(share), download })).toBe('downloaded');
    expect(download).toHaveBeenCalledWith(expect.any(Blob), 'a.png');
    expect(share).not.toHaveBeenCalled();
  });
  it('opens the share sheet on a phone', async () => {
    const download = vi.fn(), share = vi.fn(async () => {});
    expect(await savePicture(canvas, 'a.png', { phone: true, nav: sharing(share), download })).toBe('shared');
    expect(share.mock.calls[0][0].files[0].name).toBe('a.png');
    expect(download).not.toHaveBeenCalled();
  });
  it('does nothing more when the visitor closes the sheet', async () => {
    const download = vi.fn(), closed = Object.assign(new Error(), { name: 'AbortError' });
    expect(await savePicture(canvas, 'a.png', { phone: true, nav: sharing(async () => { throw closed; }), download })).toBe('canceled');
    expect(download).not.toHaveBeenCalled();
  });
  it('downloads when sharing is missing or refused', async () => {
    const download = vi.fn();
    expect(await savePicture(canvas, 'a.png', { phone: true, nav: {}, download })).toBe('downloaded');
    expect(await savePicture(canvas, 'a.png', { phone: true, nav: sharing(async () => { throw new Error('NotAllowedError'); }), download })).toBe('downloaded');
    expect(download).toHaveBeenCalledTimes(2);
  });
  it('reports a picture that could not be encoded', async () => {
    expect(await savePicture({ toBlob: done => done(null) }, 'a.png', { phone: false, nav: {}, download: vi.fn() })).toBe('failed');
  });
});
