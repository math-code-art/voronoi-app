import { describe, expect, it } from 'vitest';
import { stageLayout } from './stage-layout.js';
import { IMAGE_CONTROLS, mobileVisualLayout } from './mobile-visual-layout.js';

describe('mobile stage sizing', () => {
  it.each([[1000, 500], [640, 640], [500, 1000], [160, 1100]])(
    'fits the full %i×%i image above the controls and sticky chrome',
    (width, height) => {
      const input = { width, height, availableWidth: 324, viewportHeight: 740, desktop: false };
      const compact = stageLayout({ ...input, mobileInsets: { toolbar: 102, chrome: 229 } });
      expect(compact.width / compact.height).toBeCloseTo(width / height);
      expect(compact.width).toBeLessThanOrEqual(322);
      expect(compact.height + 102 + 229 + 18).toBeLessThanOrEqual(740);
      const largerToolbar = stageLayout({ ...input, mobileInsets: { toolbar: 184, chrome: 229 } });
      expect(largerToolbar.height).toBeLessThanOrEqual(compact.height);
    },
  );

  it('fits the landscape column and leaves desktop sizing independent of mobile chrome', () => {
    const input = { width: 900, height: 600, availableWidth: 248, viewportHeight: 320 };
    const size = stageLayout({ ...input, desktop: false, mobileInsets: { toolbar: 0, chrome: 127 } });
    expect(size.width).toBeLessThanOrEqual(246);
    expect(size.height).toBeLessThan(193);
    const desktop = { ...input, desktop: true, viewportHeight: 900, availableWidth: 620 };
    expect(stageLayout({ ...desktop, mobileInsets: { toolbar: 100, chrome: 200 } })).toEqual(stageLayout(desktop));
  });
});

it('moves the one control inventory and restores original desktop order and focus', () => {
  class Node {
    constructor(name, parent) {
      this.name = name;
      this.children = [];
      if (parent) parent.insertBefore(this, null);
    }
    contains(node) { return this === node || this.children.some(child => child.contains(node)); }
    insertBefore(node, target) {
      if (node.parentElement) node.parentElement.children.splice(node.parentElement.children.indexOf(node), 1);
      const index = target ? this.children.indexOf(target) : this.children.length;
      this.children.splice(index, 0, node);
      node.parentElement = this;
    }
    before(node) { this.parentElement.insertBefore(node, this); }
    after(node) { this.parentElement.insertBefore(node, this.parentElement.children[this.parentElement.children.indexOf(this) + 1]); }
  }
  const root = new Node('Tutorial'), visual = new Node('visual', root), figure = new Node('process', visual);
  const content = new Node('content', root), toolbar = new Node('toolbar', figure);
  const title = new Node('title', content), audio = new Node('audio', content);
  const explanation = new Node('explanation', content);
  const controls = IMAGE_CONTROLS.map(id => new Node(id, explanation));
  const selectors = new Map([
    ['.visual-zone', visual], ['.step-content', content],
    ['.step-title', title], ['.speech-player', audio],
    ['#trace-mobile-view-controls', toolbar],
    ...controls.map(node => [`#trace-${node.name}`, node]),
  ]);
  root.querySelector = selector => selectors.get(selector);
  root.ownerDocument = { createComment: () => new Node('marker'), activeElement: controls[0] };
  const layout = mobileVisualLayout(root);
  layout.place(true);
  expect(toolbar.children).toEqual(controls);
  expect(root.children.indexOf(title)).toBeLessThan(root.children.indexOf(visual));
  expect(content.children.indexOf(audio)).toBeGreaterThan(content.children.indexOf(explanation));
  expect(root.ownerDocument.activeElement).toBe(controls[0]);
  const reveal = selectors.get('#trace-reveal-controls');
  const zoom = selectors.get('#trace-zoom-open');
  layout.place(true, true);
  expect(reveal.children).toEqual([zoom]);
  layout.place(false, true);
  expect(reveal.children).toEqual([zoom]);
  expect(reveal.parentElement).toBe(explanation);
  layout.place(false);
  expect(toolbar.hidden).toBe(true);
  expect(explanation.children.filter(node => node.name !== 'marker')).toEqual(controls);
  expect(content.children.indexOf(audio)).toBeLessThan(content.children.indexOf(explanation));
});
