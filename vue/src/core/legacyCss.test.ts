import { describe, expect, it } from 'vitest';
import TAB2 from '../../../allotment_v2/js/booking/bookingV2RenderTab2.js?raw';
import { byTripCss } from './legacyCss';

describe('byTripCss', () => {
  it("reads the stylesheet text out of legacy's bookingV2RenderTab2 source", () => {
    const css = byTripCss(TAB2);
    expect(css.length).toBeGreaterThan(20000);
    expect(css).toContain('.t2-shell{');
    expect(css).not.toContain('</style>');
    expect(css).not.toContain('${');
  });
  it('a minified one-line source works the same; no markers gives empty', () => {
    expect(byTripCss('function f(){const s=`<style id="bkv2-t2-style">.a{b:c}</style>`;return s}')).toBe('.a{b:c}');
    expect(byTripCss('function f(){}')).toBe('');
  });
});
