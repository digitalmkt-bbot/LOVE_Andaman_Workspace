import { describe, expect, it } from 'vitest';
import TAB2 from '../../../allotment_v2/js/booking/bookingV2RenderTab2.js?raw';
import BPK from '../../../allotment_v2/js/booking/bookingV2BoatPickCSS.js?raw';
import { boatPickCss, byTripCss } from './legacyCss';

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

describe('boatPickCss', () => {
  it("reads the picker's rules out of legacy's bookingV2BoatPickCSS, scoped to Vue's id", () => {
    const css = boatPickCss(BPK);
    expect(css).toContain('#bkvue-boatpick .bpk{position:fixed;');
    expect(css).toContain('#bkvue-boatpick .bpk-b .nm i{');
    expect(css).toContain('td.bpk-cell{');
    expect(css).not.toContain('#bkv2-boatpick');
    expect(css.split('\n').length).toBeGreaterThan(25);
  });
  it('any quote style; nothing found gives empty', () => {
    expect(boatPickCss('function f(){st.textContent=["#bkv2-boatpick .a{b:\'c\'}",`x`].join("\n")}')).toBe("#bkvue-boatpick .a{b:'c'}\nx");
    expect(boatPickCss('function f(){}')).toBe('');
  });
});
