// Panel-dispatcher integrity. The 11-shape catalog and the React component
// map have to stay in lockstep — adding a new shape to PanelShapeId without
// also adding it to PANEL_COMPONENTS would crash at render time. The picker
// in VerseControls iterates PANEL_SHAPES, so a missing entry there means a
// shape becomes unreachable from the UI even though the component exists.

import { describe, it, expect } from 'vitest';
import {
  PANEL_COMPONENTS,
  PANEL_SHAPES,
  ROUND_SHAPES,
} from './panels';

describe('PANEL_COMPONENTS', () => {
  it('has a component for every id in PANEL_SHAPES', () => {
    for (const { id } of PANEL_SHAPES) {
      const Comp = PANEL_COMPONENTS[id];
      expect(Comp, `missing component for ${id}`).toBeDefined();
      expect(typeof Comp, `${id} is not a function component`).toBe('function');
    }
  });

  it('exposes exactly 15 shapes (11 original + 4 polish-round-11 curvy)', () => {
    expect(PANEL_SHAPES.length).toBe(15);
    expect(Object.keys(PANEL_COMPONENTS).length).toBe(15);
  });

  it('every component map key is also in PANEL_SHAPES (no orphans)', () => {
    const pickerIds = new Set(PANEL_SHAPES.map((s) => s.id));
    for (const k of Object.keys(PANEL_COMPONENTS)) {
      expect(pickerIds.has(k as (typeof PANEL_SHAPES)[number]['id']), `${k} has no picker entry`).toBe(true);
    }
  });
});

describe('ROUND_SHAPES', () => {
  it('contains only valid PanelShapeIds', () => {
    const validIds = new Set(PANEL_SHAPES.map((s) => s.id));
    for (const id of ROUND_SHAPES) {
      expect(validIds.has(id), `${id} is not a real shape`).toBe(true);
    }
  });

  it('matches the documented set (quatrefoil + scalloped + starburst + hexafoil + lobed + cloud)', () => {
    expect(new Set(ROUND_SHAPES)).toEqual(new Set([
      'quatrefoil', 'scalloped', 'starburst',
      'hexafoil', 'lobed', 'cloud',
    ]));
  });

  it('does not include cartouche or none — those have rectangular trim', () => {
    expect(ROUND_SHAPES).not.toContain('cartouche');
    expect(ROUND_SHAPES).not.toContain('none');
  });
});

describe('PANEL_SHAPES picker metadata', () => {
  it('every entry has an Arabic name', () => {
    for (const { id, nameAr } of PANEL_SHAPES) {
      expect(nameAr.length, `${id} missing nameAr`).toBeGreaterThan(0);
    }
  });

  it('cartouche is the first entry (default selection convention)', () => {
    expect(PANEL_SHAPES[0]?.id).toBe('cartouche');
  });

  it('none is the last entry (frameless variant lives at the bottom of pickers)', () => {
    expect(PANEL_SHAPES[PANEL_SHAPES.length - 1]?.id).toBe('none');
  });
});
