import { describe, it, expect, vi } from 'vitest';
import { displaySize, measurementPixels, chancePixels, cellIndices, assetCache } from './display-raster.js';
import { cropSourceRect } from './display-assets.js';
const pixel = (a, w, x, y) => Array.from(a.subarray((y * w + x) * 4, (y * w + x) * 4 + 4));
describe('direct display reconstruction', () => {
  it('keeps continuous recorded samples exact at their cell centers', () => {
    const v = Float32Array.of(0, .25, .75, 1), grid = { width: 2, height: 2 }, full = { width: 20, height: 20 };
    const p = measurementPixels(v, grid, full, { x: 0, y: 0, ...full }, 2, 2);
    expect([...p]).toEqual([0,0,0,255,64,64,64,255,191,191,191,255,255,255,255,255]);
    expect([...v]).toEqual([0,.25,.75,1]);
  });
  it('reconstructs a continuous linear field without inventing extrema or ringing', () => {
    const grid = { width: 4, height: 1 }, full = { width: 4, height: 1 }, v = Float32Array.of(0,1/3,2/3,1);
    const p = measurementPixels(v, grid, full, { x: 1.5, y: 0, width: 1, height: 1 }, 8, 1);
    // Interior linear ramp: first center 1.5625, last 2.4375.
    expect(p[0]).toBeCloseTo(90, 0);expect(p.at(-4)).toBeCloseTo(165, 0);
    for(let i=4;i<p.length;i+=4)expect(p[i]).toBeGreaterThanOrEqual(p[i-4]);
    const edge = measurementPixels(Float32Array.of(0,0,1,1), grid, full, {x:0,y:0,...full}, 200, 1);
    expect(Math.min(...edge)).toBe(0);expect(Math.max(...edge)).toBe(255);
  });
  it('never interpolates a chance into a zero interval and uses the full-grid maximum inside crops', () => {
    const values = Float32Array.of(0,.25,1), grid = { width: 3, height: 1 }, full = { width: 30, height: 10 };
    const p = chancePixels(values, grid, full, { x: 0, y: 0, width: 20, height: 10 }, 20, 10);
    for(let x=0;x<10;x++)expect(pixel(p,20,x,0)).toEqual([221,225,228,255]);
    expect(pixel(p,20,10,0)).toEqual([128,176,214,255]);
    expect([...values]).toEqual([0,.25,1]);
  });
  it('maps selection/geometry categorically in the same global coordinates for full and cropped views', () => {
    const grid={width:4,height:2},full={width:400,height:200},crop={x:100,y:0,width:200,height:200};
    const {xs,rows}=cellIndices(grid,full,crop,4,2);expect([...xs]).toEqual([1,1,2,2]);expect([...rows]).toEqual([0,4]);
  });
  it('crops the native source before sizing, including differently scaled axes', () => {
    expect(cropSourceRect({width:2400,height:1600},{width:512,height:342},{x:128,y:171,width:256,height:171})).toEqual({x:600,y:800,width:1200,height:800});
  });
  it('sizes to real DPR with bounded area/long edge, including extreme crop shapes', () => {
    expect(displaySize({width:100,height:100},300,2)).toMatchObject({width:600,height:600});
    for(const frame of [{width:10,height:4000},{width:4000,height:10},{width:4000,height:4000}]){
      const s=displaySize(frame,5000,4);expect(Math.max(s.width,s.height)).toBeLessThanOrEqual(2048);expect(s.width*s.height).toBeLessThanOrEqual(2*1024*1024+2048);expect(s.pixelRatio).toBe(2);
    }
  });
});
describe('bounded display asset cache', () => {
  it('reuses hits, evicts least-recently-used backing stores and releases on dispose', () => {
    const c=assetCache(12),a={bytes:4,release:vi.fn()},b={bytes:4,release:vi.fn()},d={bytes:8,release:vi.fn()};
    c.put('a',a);c.put('b',b);expect(c.get('a')).toBe(a);c.put('d',d);
    expect(b.release).toHaveBeenCalledOnce();expect(c.get('b')).toBeNull();expect(c.stats().bytes).toBe(12);
    c.clear();expect(a.release).toHaveBeenCalledOnce();expect(d.release).toHaveBeenCalledOnce();expect(c.stats().bytes).toBe(0);
  });
  it('refuses an oversized asset instead of silently exceeding the memory budget', () => {
    const c=assetCache(4);expect(c.put('too-big',{bytes:8})).toBe(false);expect(c.stats().bytes).toBe(0);
  });
});
