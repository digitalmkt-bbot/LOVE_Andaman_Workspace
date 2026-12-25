/* §dashDeck · the Dashboard's deck look (owner 2026-12-23): the Daily Report / Fleet Dashboard language on the landing page,
   heavy enough to stand on a wall screen. Drawn over legacy's DV_CSS (core/legacyCss.ts dashCss) and only inside #dashvue-host,
   so the legacy Dashboard and the day-detail popup (.dv-ddov, outside .dv-grid) keep their own look.
   The page follows the sidebar's sun / moon switch (js/02-sidebar.js §sbTheme → <html data-sb-theme>):
     light = navy #000F4C title bars + cyan #00BCDF on a pale ground · dark = the monitor look on #050B26.
   Every colour a card uses is one of the --k-* variables below; nothing here changes a figure. */
const RAW = `
%H{--k-bg:#E6EBF3;--k-card:#FFFFFF;--k-line:#C6D1E3;--k-line2:#E6EBF3;--k-ink:#0B1437;--k-ink2:#36415F;--k-mut:#6B7794;
  --k-bar:#000F4C;--k-bar2:#000F4C;--k-acc:#00BCDF;--k-accink:#00A3C4;--k-hero:#E3F7FC;--k-soft:#F2F5FA;--k-plot:#F5F7FB;--k-track:#E4E9F2;
  --k-good:#0B8A57;--k-warn:#B4560A;--k-bad:#E03A2B;--k-fullbg:#FDECEA;--k-day:#7FA3FF;--k-on:#000F4C;--k-onink:#FFFFFF;--k-lift:0%;
  --k-shadow:0 2px 10px rgba(0,15,76,.09);--k-hd:#0B1437;--k-chip:#FFFFFF;
  background:var(--k-bg) !important}
html[data-sb-theme="dark"] %H{--k-bg:#050B26;--k-card:#101B4A;--k-line:#27367E;--k-line2:#1D2A66;--k-ink:#EEF3FF;--k-ink2:#C6D2F3;--k-mut:#93A4D4;
  --k-bar:#0A1440;--k-bar2:#FFFFFF;--k-acc:#00D4F5;--k-accink:#00D4F5;--k-hero:#0C2C63;--k-soft:#182660;--k-plot:#0B153F;--k-track:#22316F;
  --k-good:#3DDC97;--k-warn:#FFB454;--k-bad:#FF5A4D;--k-fullbg:#4A1B33;--k-day:#4C6BFF;--k-on:#00D4F5;--k-onink:#04113A;--k-lift:42%;
  --k-shadow:none;--k-hd:#FFFFFF;--k-chip:#101B4A}

/* ── frame ── */
%H .dv-fr.dk{background:var(--k-bg);padding:10px 12px 12px;font-family:'DM Sans',Manrope,-apple-system,system-ui,sans-serif;color:var(--k-ink)}
%H .dv-fr.dk::before{display:none}
@media (min-width:1366px){
  %H .dv-fr.dk{display:flex;flex-direction:column;height:calc(100dvh - var(--topbar, 44px));min-height:0}
  %H .dk>.dv-hd,%H .dk>.dk-strip{flex:none}
  %H .dk>.dv-grid{flex:1 1 auto;height:auto;min-height:0;gap:12px}
  %H .dk .dv-col{gap:12px}
}

/* ── header ── */
%H .dk .dv-hd{background:none;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none;border-radius:0;padding:2px 96px 8px 2px;margin-bottom:8px}
%H .dk .dv-arw{background:var(--k-chip);border:1px solid var(--k-line);color:var(--k-ink2)}
%H .dk .dv-arw:hover{background:var(--k-soft)}
%H .dk .dv-dnum{color:var(--k-hd);font-family:inherit;font-size:36px;font-weight:800;letter-spacing:-1.2px}
%H .dk .dv-dwk{color:var(--k-hd);font-size:16px}
%H .dk .dv-dmo{color:var(--k-mut)}
%H .dk .dv-today{background:var(--k-acc);color:#04113A;box-shadow:none}
%H .dk .dv-brand{display:flex;flex-direction:column;align-items:center;gap:1px;letter-spacing:0;padding:0;color:var(--k-hd);overflow:visible}
%H .dk .dv-brand i{font-style:normal;display:block}
%H .dk .dk-brs{font-size:8.5px;font-weight:800;letter-spacing:.42em;padding-left:.42em;color:var(--k-mut)}
%H .dk .dk-brb{font-size:22px;font-weight:800;letter-spacing:.46em;padding-left:.46em;line-height:1.15;border-bottom:3px solid var(--k-acc);padding-bottom:2px}
@media (max-width:1599px){ %H .dk .dv-brand{display:none} }
/* §dashHeadFont (owner 2026-12-23: "ปรับ Header ใช้ฟร้อนแบบนี้" + crop of Fleet Dashboard's header) · the header is set in Inter with
   Fleet Dashboard's sizes and its cyan-to-pink rule under the wordmark; cards below keep their own face */
%H .dk .dv-hd{font-family:Inter,'IBM Plex Sans Thai',system-ui,sans-serif}
%H .dk .dv-dnum{font-size:38px;letter-spacing:-1px;line-height:1}
%H .dk .dv-dwk{font-size:17px;font-weight:800}
%H .dk .dv-dmo{font-size:10px;font-weight:800;letter-spacing:.14em}
%H .dk .dk-brs{font-size:9.5px;font-weight:700;letter-spacing:.34em;padding-left:.34em;margin-bottom:3px}
%H .dk .dk-brb{font-size:22px;font-weight:800;letter-spacing:.42em;padding-left:.42em;line-height:1.25;border-bottom:0;padding-bottom:0}
%H .dk .dk-brb::after{content:'';display:block;height:3px;width:40%;margin:7px auto 0;border-radius:2px;background:linear-gradient(90deg,#00BCDF,#F08DBD)}
%H .dk .dv-chip{background:var(--k-chip);border:1px solid var(--k-line);color:var(--k-ink2);font-size:11.5px;padding:5px 12px}
%H .dk .dv-chip b{color:var(--k-ink);font-family:inherit;font-size:13px}
%H .dk .dv-chip.ok{background:color-mix(in srgb,var(--k-good) 14%,var(--k-chip));border-color:color-mix(in srgb,var(--k-good) 40%,var(--k-chip));color:var(--k-good)}
%H .dk .dv-chip.ok b{color:var(--k-good)}
%H .dk .dv-chip.warn{background:color-mix(in srgb,var(--k-bad) 13%,var(--k-chip));border-color:color-mix(in srgb,var(--k-bad) 45%,var(--k-chip));color:var(--k-bad)}
%H .dk .dv-chip.warn b{color:var(--k-bad)}
%H .dk .dk-monbt{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--k-on);background:var(--k-bar);color:#fff;border-radius:999px;
  padding:6px 13px;font:800 11.5px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
html[data-sb-theme="dark"] %H .dk .dk-monbt{color:var(--k-acc)}
%H .dk .dk-monbt:hover{filter:brightness(1.25)}
/* the day's chips fold into one small button; the figures are in the strip below, the button opens them and the "ต้องจัดการ" list */
%H .dk .dv-kpi:not(.dk-open) .dv-chip{display:none}
%H .dk .dk-sumbt{position:relative;display:inline-flex;align-items:center;gap:5px;border:1px solid var(--k-line);background:var(--k-chip);color:var(--k-ink2);
  border-radius:999px;padding:6px 11px;font:800 11px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
%H .dk .dk-sumbt:hover{background:var(--k-soft)}
%H .dk .dk-sumbt.warn{border-color:color-mix(in srgb,var(--k-bad) 45%,var(--k-chip));color:var(--k-bad)}
%H .dk .dk-sumbt em{font-style:normal;background:var(--k-bad);color:#fff;border-radius:999px;padding:2px 6px;font-size:10px}
/* the two Live cards carry their side's colour (owner 2026-12-23: B2C pink, B2B blue, as on the figure strip) */
%H .dk .dv-grid .dk-live[data-side="b2c"]>.dv-ct{background:#B0276B;border-bottom-color:#F08DBD}
%H .dk .dv-grid .dk-live[data-side="b2b"]>.dv-ct{background:#0B3FA8;border-bottom-color:#00BCDF}
%H .dk .dk-live[data-side="b2c"] .dv-lvhd .s:nth-of-type(5) b{color:#C2337A}
%H .dk .dk-live[data-side="b2b"] .dv-lvhd .s:nth-of-type(5) b{color:#1557D6}
html[data-sb-theme="dark"] %H .dk .dk-live[data-side="b2c"] .dv-lvhd .s:nth-of-type(5) b{color:#F7A3CB}
html[data-sb-theme="dark"] %H .dk .dk-live[data-side="b2b"] .dv-lvhd .s:nth-of-type(5) b{color:#6FA4FF}
/* the two Live bookings cards start level: Boat Operating and Bookings / day take the same height */
@media (min-width:1366px){
  %H .dk .dv-col:first-child>.dv-c:first-child,%H .dk .dv-col:nth-child(3)>.dv-bd{flex:0 0 auto;height:clamp(262px,31vh,340px)}
  %H .dk .dv-col:first-child>.dv-c:first-child .dv-blist{flex:1 1 auto;min-height:0;max-height:none}
  %H .dk .dv-col:nth-child(3)>.dv-bd .dv-bdchart{flex:1 1 auto;height:auto;min-height:0}
}

/* ── figure strip ── */
%H .dk-strip{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));background:var(--k-card);border:1px solid var(--k-line);border-radius:12px;
  overflow:hidden;margin-bottom:10px;box-shadow:var(--k-shadow)}
%H .dk-t{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;padding:5px 6px 6px;
  border-top:3px solid var(--tb,var(--k-acc));border-left:1px solid var(--k-line2)}
%H .dk-t:first-child{border-left:0}
%H .dk-t b{font-size:34px;font-weight:800;line-height:.98;letter-spacing:-.5px;color:var(--k-ink);white-space:nowrap}
%H .dk-t b s{text-decoration:none;font-size:15px;font-weight:800;margin-left:2px;letter-spacing:0}
%H .dk-t i{font-style:normal;font-size:9px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--k-ink2);white-space:nowrap;
  overflow:hidden;text-overflow:ellipsis;max-width:100%}
%H .dk-t.hero{background:var(--k-hero)}
%H .dk-t.hero b{font-size:40px;color:var(--k-accink)}
%H .dk-t.good b{color:var(--k-good)}
/* the two sales figures wear their side's colour with a gloss (owner 2026-12-23: colour on the number, not the tile): B2B blue, B2C pink */
%H .dk-t.b2b{--tb:#0B3FA8;--g1:#5C9BFF;--g2:#0B3FA8;--g3:#1557D6}
%H .dk-t.b2c{--tb:#B0276B;--g1:#FF8CC6;--g2:#B0276B;--g3:#D83C8C}
html[data-sb-theme="dark"] %H .dk-t.b2b{--tb:#2F7BFF;--g1:#B9D4FF;--g2:#3D86FF;--g3:#7FB0FF}
html[data-sb-theme="dark"] %H .dk-t.b2c{--tb:#F08DBD;--g1:#FFD3E8;--g2:#F25FA6;--g3:#FF9CCB}
%H .dk-t.b2b b,%H .dk-t.b2c b{color:var(--g2);
  background:linear-gradient(100deg,var(--g2) 0%,var(--g3) 30%,var(--g1) 46%,#fff 50%,var(--g1) 54%,var(--g3) 70%,var(--g2) 100%) 100% 0/260% 100%;
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:dkShine 5.5s ease-in-out infinite;
  filter:drop-shadow(0 1px 0 rgba(0,15,76,.10))}
%H .dk-t.b2c b{animation-delay:.8s}
%H .dk-t.b2b b s,%H .dk-t.b2c b s{-webkit-text-fill-color:transparent}
@keyframes dkShine{0%,55%{background-position:100% 0}100%{background-position:0% 0}}
@media (prefers-reduced-motion:reduce){ %H .dk-t.b2b b,%H .dk-t.b2c b{animation:none;background-position:62% 0} }
%H .dk-t.bad b{color:var(--k-bad)}

/* ── cards ── */
%H .dk .dv-grid .dv-c,%H .dk .dv-grid .dv-bd,%H .dk .dv-grid .dv-cal,%H .dk .dv-grid .dv-ov{background:var(--k-card);border:1px solid var(--k-line);
  border-radius:12px;box-shadow:var(--k-shadow);color:var(--k-ink);overflow:hidden}
%H .dk .dv-grid .dv-ct,%H .dk .dv-grid .dv-bdhd{background:var(--k-bar);border-bottom:3px solid var(--k-acc);color:#fff;padding:10px 14px;margin:0 0 9px;
  min-height:45px;flex-wrap:nowrap;flex:none}
%H .dk .dv-grid .dv-cal>.dv-ct,%H .dk .dv-grid .dv-ov>.dv-ct,%H .dk .dv-grid .dv-c[style*="padding"]>.dv-ct{margin:0 -12px 9px}
%H .dk .dv-grid .dv-bd{padding:0 14px 12px;display:flex;flex-direction:column}
%H .dk .dv-grid .dv-bd>.dv-bdhd{margin:0 -14px 9px}
%H .dk .dv-grid .dv-ct .big,%H .dk .dv-grid .dv-bdt{color:#fff !important;font-size:15.5px;font-weight:800;white-space:nowrap}
%H .dk .dv-grid .dv-ct>span[style*="inline-flex"]{color:#7CF0BF !important}
%H .dk .dv-grid .dv-ct .dv-cnt{font-style:italic}
/* the switches that sit on a title bar */
%H .dk .dv-vseg,%H .dk .dv-ovseg,%H .dk .dv-bdseg{background:rgba(255,255,255,.13);border:0;border-radius:999px;padding:2px;gap:2px}
%H .dk .dv-vseg span,%H .dk .dv-ovseg button,%H .dk .dv-bdseg b{color:#D5DEF5;border-radius:999px;background:none}
%H .dk .dv-vseg span.on,%H .dk .dv-ovseg button.on,%H .dk .dv-bdseg b.on{background:var(--k-acc);color:#04113A}
%H .dk .dv-calnav b{color:#fff;font-size:13.5px}
%H .dk .dv-calnav b span{color:var(--k-acc) !important}
%H .dk .dv-calarw{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.25);color:#fff}
%H .dk .dv-calarw:hover{background:rgba(255,255,255,.24)}

/* figures row inside a card */
%H .dk .dv-av .v{color:var(--k-ink);font-family:inherit;font-size:22px}
%H .dk .dv-av .k{color:var(--k-ink2)}
%H .dk .dv-av .u{color:var(--k-mut)}
%H .dk .dv-avs{background:var(--k-line2)}
html[data-sb-theme="dark"] %H .dk .dv-av .v{color:var(--k-ink) !important}

/* ── Boat Operating ── */
%H .dk .dv-sec{background:var(--k-card);color:var(--k-mut);border-top:1px solid var(--k-line2)}
%H .dk .dv-blist .dv-sec{background:var(--k-card)}
%H .dk .dv-empty{color:var(--k-mut);border-top-color:var(--k-line2)}
%H .dk .dv-pr2{padding:7px 12px;border-top:1px solid var(--k-line2)}
%H .dk .dv-pr2 .tx .n{color:var(--k-ink);font-size:12.5px}
%H .dk .dv-pr2 .tx .s{color:var(--k-mut)}
%H .dk .dv-pr2 .rt{min-width:46px}
%H .dk .dv-blist{max-height:clamp(180px,23vh,262px)}
%H .dk .dv-pr2 .rt b{color:var(--k-good) !important;font-family:inherit;font-size:15px}
%H .dk .dv-pr2 .rt i{color:var(--k-mut)}
%H .dk .dv-pr2.bt:hover{background:var(--k-soft)}
%H .dk .dv-pr2.bt.low .rt b{color:var(--k-warn) !important}
%H .dk .dv-pr2.bt.full{background:var(--k-fullbg)}
%H .dk .dv-pr2.bt.full .rt b{font-size:0 !important;line-height:0}
%H .dk .dv-pr2.bt.full .rt b::after{content:'FULL';display:inline-block;font-size:9.5px;line-height:1;font-weight:800;letter-spacing:.07em;color:#fff;
  background:var(--k-bad);border-radius:5px;padding:3px 7px;margin-bottom:2px}
%H .dk .dk-fb{flex:none;width:58px;height:7px;border-radius:999px;background:var(--k-track);overflow:hidden}
%H .dk .dk-fb i{display:block;height:100%;border-radius:999px;background:var(--k-bar2)}
html[data-sb-theme="dark"] %H .dk .dk-fb i{background:#5B7CFF}
%H .dk .dv-more{background:var(--k-soft);color:var(--k-ink2)}
%H .dk .dv-more b{color:var(--k-ink);font-family:inherit}

/* Boat Operating as a boat table (§dashDeck4, owner 2026-12-23): its three figures are in the strip above, so the card is the two piers
   side by side and one table of the boats out: boat · programme · free / seats · fill */
@media (min-width:1366px){
  %H .dk .dv-col:first-child>.dv-c:first-child>.dv-avrow{height:0;min-height:0;padding:0;margin:0;overflow:hidden;flex:none}
  %H .dk .dv-col:first-child>.dv-c:first-child>.dv-more{display:none}
  %H .dk .dv-blist{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:6px;row-gap:0;padding:6px 10px 8px;align-content:start;grid-auto-rows:max-content}
  %H .dk .dv-blist .dv-sec{display:none}
  %H .dk .dv-blist .dv-pr2:not(.bt){position:relative;border:1px solid var(--k-line);border-radius:10px;background:var(--k-soft);padding:5px 8px 8px;gap:7px;
    min-width:0;overflow:hidden;margin-bottom:7px}
  %H .dk .dv-blist .dv-pr2:not(.bt) .pm{width:24px;height:24px;border-radius:7px;font-size:8.5px}
  %H .dk .dv-blist .dv-pr2:not(.bt) .tx .n{font-size:12px;line-height:1.2}
  %H .dk .dv-blist .dv-pr2:not(.bt) .tx .s{font-size:9px}
  %H .dk .dv-blist .dv-pr2:not(.bt) .rt{min-width:0}
  %H .dk .dv-blist .dv-pr2:not(.bt) .rt b{font-size:14px}
  %H .dk .dv-blist .dv-pr2:not(.bt) .rt i{font-size:8.5px;white-space:nowrap}
  %H .dk .dv-blist .dv-pr2:not(.bt) .dk-fb{position:absolute;left:0;right:0;bottom:0;width:auto;height:4px;border-radius:0}
  %H .dk .dv-blist .dv-pr2:not(.bt) .dk-fb i{border-radius:0 999px 999px 0}
  %H .dk .dk-bth>span:first-child{display:none}
  %H .dk .dv-blist .dv-pr2.bt{position:relative}
  %H .dk .dv-blist .dv-pr2.bt .pm{position:absolute;left:0;top:0;width:0;height:0;min-width:0;overflow:hidden;opacity:0}
  %H .dk .dk-bth,%H .dk .dv-blist .dv-pr2.bt{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) 74px 54px;column-gap:8px;align-items:center}
  %H .dk .dk-bth{position:sticky;top:-6px;z-index:2;background:var(--k-bar);color:#fff;border-radius:7px 7px 0 0;padding:5px 8px;font-size:8.5px;font-weight:800;
    letter-spacing:.09em;text-transform:uppercase}
  %H .dk .dk-bth>span:nth-child(2){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);column-gap:8px}
  %H .dk .dk-bth>span:nth-child(3){text-align:right}
  %H .dk .dv-blist .dv-pr2.bt{padding:4px 8px;border:0;border-bottom:1px solid var(--k-line2);border-left:1px solid var(--k-line2);border-right:1px solid var(--k-line2);border-radius:0}
  %H .dk .dv-blist .dv-pr2.bt:nth-of-type(even){background:var(--k-soft)}
  %H .dk .dv-blist .dv-pr2.bt.full{background:var(--k-fullbg)}
  %H .dk .dv-blist .dv-pr2.bt .pm{width:20px;height:20px;border-radius:6px;font-size:7.5px}
  %H .dk .dv-blist .dv-pr2.bt .tx{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);column-gap:8px;align-items:center}
  %H .dk .dv-blist .dv-pr2.bt .tx .n{font-size:12px}
  %H .dk .dv-blist .dv-pr2.bt .tx .s{font-size:10px;color:var(--k-ink2)}
  %H .dk .dv-blist .dv-pr2.bt .rt{display:flex;align-items:baseline;justify-content:flex-end;gap:4px;min-width:0;white-space:nowrap}
  %H .dk .dv-blist .dv-pr2.bt .rt b{display:inline-block;font-size:13px}
  %H .dk .dv-blist .dv-pr2.bt .rt i{display:inline;font-size:9px}
  %H .dk .dv-blist .dv-pr2.bt .dk-fb{width:54px;height:6px}
}
@media (max-width:1365px){ %H .dk .dk-bth{display:none} }

/* ── Live bookings ── */
%H .dk .dv-lvhd{border-bottom:1px solid var(--k-line2);padding:3px 0 10px}
%H .dk .dv-lvhd .s b{color:var(--k-ink);font-family:inherit;font-size:22px}
%H .dk .dv-lvhd .s:nth-of-type(5) b,%H .dk .dv-lvhd:hover .s b{color:var(--k-accink)}
%H .dk .dv-lvhd .s b.dim{color:var(--k-mut)}
%H .dk .dv-lvhd .s i{color:var(--k-ink2);font-size:9px;font-weight:800;letter-spacing:.04em;margin-top:3px}
%H .dk .dv-lvhd .sep{background:var(--k-line2)}
%H .dk .dv-lv{background:var(--k-card);border:1px solid var(--k-line2);padding:6px 8px}
%H .dk .dv-lv:hover{background:var(--k-soft);border-color:var(--k-line)}
%H .dk .dv-lvtx .rt{font-size:12.5px;color:color-mix(in srgb,var(--rc,var(--k-ink)) calc(100% - var(--k-lift)),#fff)}
html[data-sb-theme="dark"] %H .dk .dv-lvtx .rt{color:color-mix(in srgb,var(--rc,#C6D2F3) 58%,#fff) !important}
%H .dk .dv-lvtx .dt{color:var(--k-mut);font-family:inherit;font-size:10.5px}
%H .dk .dv-lvtx .dt b{color:var(--k-mut)}
%H .dk .dv-lvrt .m{color:var(--k-ink);font-family:inherit;font-size:12.5px}
%H .dk .dv-lvrt .t{color:var(--k-mut)}
%H .dk .dv-lvrt .t b{background:var(--k-acc);color:#04113A;letter-spacing:.05em}
/* who booked, as a two-layer glass icon (§dashDeck4, owner's reference 2026-12-23): a solid shape in the booker's colour with a pane of
   frosted grey glass laid over its corner. B2C: Love Andaman's mark on navy; B2B: the agent's colour, its initials on the glass;
   the agent's full name leads the second line. The chip's own text stays in the page (font-size 0) for search and parity. */
%H .dk .dv-lvm{width:36px;height:34px;position:relative;align-items:flex-start}
%H .dk .dv-lv .la-agtab,%H .dk .dv-lvmk{position:relative;display:block !important;width:25px;max-width:25px;height:25px;line-height:25px;padding:0 !important;margin:0;
  border:0 !important;border-radius:8px !important;overflow:visible !important;font-size:0;letter-spacing:0;text-overflow:clip;box-shadow:none !important}
/* Love Andaman: the heart mark itself, sharp, on a white tile with a cyan edge (owner 2026-12-23: logo clear, as an icon) */
%H .dk .dv-lv .la-agtab{width:34px;max-width:34px;height:34px;background:#fff;border-radius:10px !important;
  box-shadow:inset 0 0 0 1.5px #00BCDF,0 2px 6px rgba(0,15,76,.14) !important}
%H .dk .dv-lv .la-agtab .dk-lamark{display:block;position:absolute;inset:5px 4px 4px;background:center/contain no-repeat;image-rendering:auto}
%H .dk .dv-lv .la-agtab>span{position:absolute !important;width:0 !important;height:0 !important;overflow:hidden}
%H .dk .dv-lvmk::after{content:attr(data-ini);position:absolute;left:11px;top:10px;width:24px;height:23px;border-radius:8px;
  display:flex;align-items:center;justify-content:center;font:800 9.5px/1 'DM Sans',system-ui,sans-serif;letter-spacing:.02em;color:#0B1437;
  background:linear-gradient(140deg,rgba(255,255,255,.66),rgba(206,212,226,.58));
  -webkit-backdrop-filter:blur(3px) saturate(150%);backdrop-filter:blur(3px) saturate(150%);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.70),0 2px 6px rgba(11,20,55,.20)}
html[data-sb-theme="dark"] %H .dk .dv-lvmk::after{box-shadow:inset 0 0 0 1px rgba(255,255,255,.55),0 2px 6px rgba(0,0,0,.45)}

%H .dk .dv-lvtx .dt[data-ag]::before{content:attr(data-ag) ' · ';font-weight:800;color:var(--k-ink2)}
%H .dk .dv-lv[data-new]{background:var(--k-hero);border-color:var(--k-acc);box-shadow:inset 4px 0 0 var(--k-acc);animation:dkNew 2.4s ease-in-out infinite}
@keyframes dkNew{0%,100%{box-shadow:inset 4px 0 0 var(--k-acc),0 0 0 0 rgba(0,188,223,0)}50%{box-shadow:inset 4px 0 0 var(--k-acc),0 0 0 3px rgba(0,188,223,.28)}}
@media (prefers-reduced-motion:reduce){ %H .dk .dv-lv[data-new]{animation:none} }
%H .dk .dv-sync{color:var(--k-mut)}
/* §dashFootSlim (owner 2026-12-24: "แถบนี้ ทำเล็กๆหน่อย" then "ทำเป็นแค่สัญลักษณ์ของทั้งสอง") · the Live cards' foot strip is two small
   symbols: the self-updating mark and a list button for the full day. The words stay in the markup (tooltip, screen readers, the
   parity checks read them) at font-size 0. */
%H .dk .dv-sync{padding-top:3px;padding-bottom:3px;margin-top:3px;min-height:0;font-size:0;line-height:1}
%H .dk .dv-sync .sy{gap:0;font-size:0;cursor:default}
%H .dk .dv-sync .sy svg{width:12px;height:12px}
%H .dk .dv-sync .dv-ddbt{display:inline-flex;align-items:center;justify-content:center;width:26px;height:20px;padding:0;font-size:0;line-height:1;min-height:0;border-radius:999px}
%H .dk .dv-sync .dv-ddbt::before{content:'';width:12px;height:12px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'/%3E%3C/svg%3E") center/contain no-repeat}
%H .dk .dv-ddbt{background:var(--k-chip);border:1px solid var(--k-line);color:var(--k-ink);padding:5px 12px;font-size:10.5px}
%H .dk .dv-ddbt:hover{background:var(--k-soft)}
%H .dk .dv-lvlist,%H .dk .dv-blist,%H .dk .dp-body{scrollbar-color:var(--k-line) transparent}
/* §dashNoBar (owner 2026-12-25: "เอา Scroll ออกหน่อย") · no scrollbar drawn anywhere in the deck; every list still scrolls by wheel, touch and keys */
%H .dk,%H .dk *{scrollbar-width:none;-ms-overflow-style:none}
%H .dk::-webkit-scrollbar,%H .dk *::-webkit-scrollbar{display:none;width:0;height:0}

/* ── Seats available ── */
%H .dk .dv-chips span{background:var(--k-chip);border:1px solid var(--k-line);color:var(--k-ink2)}
%H .dk .dp-pier span{color:var(--k-ink2)}
/* §dashChipLine · one line, the rest behind "+N" (FamChips.vue) */
%H .dk .dv-chips.dk-fams{position:relative;flex-wrap:nowrap;gap:3px;overflow:visible}
%H .dk .dk-fams>span{flex:none;white-space:nowrap;padding:3px 5px;font-size:10px}
%H .dk .dk-more{flex:none;margin-left:auto;border:1px solid var(--k-accink);border-radius:999px;background:var(--k-hero);color:var(--k-ink);font-size:10px;font-weight:700;line-height:1.5;font-family:inherit;padding:2px 7px;cursor:pointer;white-space:nowrap}
%H .dk .dk-moremenu{position:absolute;right:0;top:calc(100% - 5px);z-index:30;display:flex;flex-direction:column;min-width:170px;padding:5px;background:var(--k-card);border:1px solid var(--k-line);border-radius:10px;box-shadow:0 10px 26px rgba(0,15,76,.24)}
%H .dk .dk-moremenu button{border:0;background:none;color:var(--k-ink);font-size:12px;font-weight:600;line-height:1.3;font-family:inherit;text-align:left;padding:7px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}
%H .dk .dk-moremenu button:hover{background:var(--k-soft)}
%H .dk .dk-frow{container-type:inline-size;position:relative;z-index:5}
%H .dk .dk-frow .dp-top{flex-wrap:nowrap;gap:7px}
%H .dk .dk-frow .dv-chips{flex:1 1 0;min-width:0;padding:0}
%H .dk .dk-frow .dk-moremenu{top:calc(100% + 4px)}
%H .dk .dk-frow .dp-today{flex:none;padding:3px 8px}
%H .dk .dk-frow .dp-sum{flex:none;white-space:nowrap}
@container (max-width:660px){ %H .dk .dk-frow .dp-top{flex-wrap:wrap;row-gap:4px} %H .dk .dk-frow .dp-sum{flex:1 0 100%;order:9} %H .dk .dk-frow .dp-sum i{display:inline;margin-left:8px} }
%H .dk .dp-pier{flex:none;border:0;gap:0;overflow:visible;background:var(--k-track);border-radius:7px;padding:2px}
%H .dk .dp-pier span{border:0;background:none;border-radius:5px;padding:2px 6px;font-size:10px;white-space:nowrap}
%H .dk .dv-chips span.on,%H .dk .dp-pier span.on{background:var(--k-on);border-color:var(--k-on);color:var(--k-onink)}
%H .dk .dp-today{background:color-mix(in srgb,var(--k-good) 12%,var(--k-chip));border-color:color-mix(in srgb,var(--k-good) 40%,var(--k-chip));color:var(--k-good)}
%H .dk .dp-sum{color:var(--k-ink2)}
%H .dk .dp-sum b{color:var(--k-ink);font-size:15px}
%H .dk .dp-sum i{color:var(--k-mut);font-family:inherit}
%H .dk .dp-fm{border-color:var(--k-line2)}
%H .dk .dp-r{color:var(--k-ink);grid-template-columns:14px minmax(0,1.4fr) 92px minmax(0,1.2fr) 44px 176px 76px 80px}
%H .dk .dp-h{background:color-mix(in srgb,var(--c) 13%,var(--k-card))}
%H .dk .dp-h:hover{background:color-mix(in srgb,var(--c) 20%,var(--k-card))}
%H .dk .dp-h .nm{color:color-mix(in srgb,var(--c) calc(100% - var(--k-lift)),#fff);font-size:14px}
%H .dk .dp-h .nm i{display:none}
%H .dk .dp-h .px,%H .dk .dp-r .tt,%H .dk .dp-r .rn,%H .dk .dp-v .tm,%H .dk .dp-r .q s,%H .dk .dp-r .ar{color:var(--k-mut)}
%H .dk .dp-h .px b,%H .dk .dp-r .tt b{color:var(--k-ink);font-family:inherit}
%H .dk .dp-v{border-top-color:var(--k-line2)}
%H .dk .dp-v:hover{background:var(--k-soft)}
%H .dk .dp-v .tm{font-family:inherit;font-size:11.5px}
%H .dk .dp-r .q.f{color:var(--k-bad)}
%H .dk .dp-none{color:var(--k-mut)}
%H .dk .dk-fill{display:inline-block;width:64px;height:7px;border-radius:999px;margin-right:10px;vertical-align:1px;
  background:linear-gradient(to right,var(--cv,var(--c,var(--k-acc))) var(--f,0%),var(--k-track) var(--f,0%))}
/* §dashFillCol (owner 2026-12-25: "ทำไมเส้นๆไม่เท่ากัน") · the fill bar used to sit right before the right-aligned figure, so it moved with the
   figure's width ("56/57" vs "Total 325/355"). It now starts at the cell's left edge on every row: one straight column of bars. */
%H .dk .dp-r .tt{position:relative}
%H .dk .dp-r .tt>.dk-fill{position:absolute;left:0;top:50%;transform:translateY(-50%);width:60px;margin:0}
%H .dk .dp-fr{font-style:italic;border-radius:999px;padding:3px 10px;background:color-mix(in srgb,var(--k-good) 15%,var(--k-card));color:var(--k-good)}
%H .dk .dp-fr.low{background:color-mix(in srgb,var(--k-warn) 18%,var(--k-card));color:var(--k-warn)}
%H .dk .dp-fr.full{background:var(--k-bad);color:#fff}
%H .dk .dp-fr.none,%H .dk .dp-fr.off{background:var(--k-soft);color:var(--k-mut)}
@container dprog (max-width:720px){
  %H .dk .dp-r{grid-template-columns:12px minmax(0,1fr) auto auto}
  %H .dk .dk-fill{display:none}
}
%H .dk .dv-calft{border-top:1px solid var(--k-line2)}
%H .dk .dv-calft .t{color:var(--k-ink2)}
%H .dk .dv-calft .r{color:var(--k-mut)}
%H .dk .dv-calft .r b{color:var(--k-accink);font-family:inherit;font-size:21px}
%H .dk .dv-calft button{background:var(--k-on);color:var(--k-onink);border-radius:999px;padding:7px 15px;font-weight:800}
%H .dk .dv-calg .dw,%H .dk .dv-lg{color:var(--k-mut)}
html[data-sb-theme="dark"] %H .dk .dv-cell{color:#0B1437}

/* ── Bookings overview ── */
%H .dk .dv-ovsub{color:var(--k-ink2);font-size:11.5px}
%H .dk .dv-ovsub b{color:var(--k-ink);font-family:inherit}
%H .dk .dv-ovsub b[style]{color:var(--k-good) !important}
%H .dk .dv-plot{background:var(--k-plot);border:1px solid var(--k-line2);padding:34px 10px 8px}
%H .dk .dk-day{flex:1 1 auto;min-height:0;align-items:stretch !important}
%H .dk .dk-bcol{justify-content:flex-end}
%H .dk .dk-day .dv-barbox{flex:1 1 auto;height:auto;min-height:92px}
%H .dk .dk-day .dv-barbox::before{content:'';position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);width:62%;max-width:46px;
  border-radius:999px;background:var(--k-track)}
%H .dk .dk-cap{position:static !important;z-index:1;max-width:46px !important;min-height:30px;border-radius:999px !important;box-shadow:none !important}
%H .dk .dk-cap>div{top:-25px !important;color:var(--k-ink) !important;font-family:inherit !important;font-size:18px !important}
%H .dk .dk-bcol>div:last-child{color:var(--k-ink2) !important;font-size:10px !important;line-height:1.2 !important;height:24px;margin-top:7px !important;overflow:hidden;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;word-break:normal !important;overflow-wrap:anywhere;max-width:100%}
%H .dk .dk-bcol[data-tip]{cursor:help}
%H .dk .dv-ovlg{color:var(--k-mut)}
%H .dk .dv-ovlg b{color:var(--k-ink)}
html[data-sb-theme="dark"] %H .dk .dv-plot>div:not(.dk-day) div[style*="color"]{filter:brightness(1.7)}

/* ── Bookings / day ── */
%H .dk .dv-bdup{font-style:italic}
%H .dk .dv-bdfoot{order:1;margin:0 0 4px;padding:0 0 7px;border-top:0;border-bottom:1px solid var(--k-line2)}
%H .dk .dv-bdfoot .s b{color:var(--k-ink);font-family:inherit;font-size:20px}
%H .dk .dv-bdfoot .s:nth-of-type(3) b{color:var(--k-accink)}
%H .dk .dv-bdfoot .s b.dim{color:var(--k-mut)}
%H .dk .dv-bdfoot .s i{color:var(--k-ink2);font-size:9px;font-weight:800;letter-spacing:.04em;margin-top:3px}
%H .dk .dv-bdfoot .s u{color:var(--k-mut)}
%H .dk .dv-bdfoot .sep{background:var(--k-line2)}
%H .dk .dv-bdchart{order:2;height:clamp(124px,15vh,168px);margin:6px 0 0}
%H .dk .dv-bdchart svg{display:none}
%H .dk .dv-bdcol,%H .dk .dv-bdcol.now,%H .dk .dv-bdcol.tdy{background:none;box-shadow:none}
%H .dk .dv-bdv{color:var(--k-ink);font-family:inherit;font-size:17px;margin-bottom:6px}
%H .dk .dv-bdbar{flex:1 1 auto;height:auto;min-height:40px;width:56%;max-width:42px;border-radius:999px;background:var(--k-track);box-shadow:none}
%H .dk .dv-bdbar i{border-radius:999px;background:var(--k-day);box-shadow:none;min-height:8px}
%H .dk .dv-bdcol.now .dv-bdbar i{background:var(--k-acc)}
%H .dk .dv-bdcol.now .dv-bdv,%H .dk .dv-bdcol.tdy .dv-bdv{color:var(--k-accink)}
%H .dk .dv-bddw{color:var(--k-ink2)}
%H .dk .dv-bdcol.now .dv-bddw{color:var(--k-ink)}
%H .dk .dv-bddd,%H .dk .dv-bdbk{color:var(--k-mut);font-family:inherit}
%H .dk .dv-bdtd{background:var(--k-on);color:var(--k-onink);top:-9px}
%H .dk .dv-bdtd.sel{background:var(--k-mut);color:#fff}

/* ── smaller screens: the strip folds, the page scrolls as before ── */
@media (max-width:1365px){
  %H .dk-strip{grid-template-columns:repeat(4,minmax(0,1fr))}
  %H .dk-t:nth-child(5){border-left:0}
  %H .dk-t:nth-child(n+5){border-top-width:3px}
}
@media (max-width:820px){
  %H .dk .dv-hd{padding:4px 92px 8px 4px}
  %H .dk-strip{grid-template-columns:repeat(2,minmax(0,1fr))}
  %H .dk-t:nth-child(odd){border-left:0}
  %H .dk-t b,%H .dk-t.hero b{font-size:26px}
  %H .dk .dk-monbt,%H .dk .dk-fb{display:none}
  %H .dk .dv-grid .dv-ct,%H .dk .dv-grid .dv-bdhd{flex-wrap:wrap}
  %H .dk .dv-grid .dv-bd{padding:0 12px 12px}
  %H .dk .dv-grid .dv-bd>.dv-bdhd{margin:0 -12px 9px}
}

/* ── Monitor mode: the page alone on a wall screen ── */
html.dk-monitor #la-userbadge{display:none !important}
%H .dv-fr.dk.dk-mon{position:fixed;inset:0;z-index:4000;display:flex;flex-direction:column;height:auto;min-height:0;overflow:hidden;zoom:1.16;padding:14px 16px 16px}
%H .dk-mon>.dv-hd{padding-right:2px}
%H .dk-mon>.dv-grid{flex:1 1 auto;height:auto;min-height:0;overflow:hidden}
%H .dk-mon .dv-arw,%H .dk-mon .dv-today,%H .dk-mon .dv-dmo input,%H .dk-mon .dv-chips,%H .dk-mon .dp-top .dp-pier,%H .dk-mon .dp-today,%H .dk-mon .dv-vseg,
%H .dk-mon .dv-calarw,%H .dk-mon .dv-ovseg,%H .dk-mon .dv-bdseg,%H .dk-mon .dv-more,%H .dk-mon .dv-ddbt,%H .dk-mon .dv-calft button,%H .dk-mon .dp-v,
%H .dk-mon .dv-cal .dv-ct .dv-cnt,%H .dk-mon .dv-bdbk{display:none !important}
%H .dk-mon .dv-brand{display:flex}
%H .dk-mon .dk-sumbt{display:none}
%H .dk-mon .dp-r .ar{visibility:hidden}
%H .dk-mon .dp-r .bd,%H .dk-mon .dp-r .lkc{visibility:hidden}
%H .dk-mon .dp-r{grid-template-columns:2px minmax(0,1fr) 96px 0 0 190px 86px 84px}
%H .dk-mon .dp-h{padding:12px 12px;cursor:default}
%H .dk-mon .dp-h .nm{font-size:16.5px}
%H .dk-mon .dp-fm{margin-bottom:6px}
%H .dk-mon .dp-body{max-height:none}
%H .dk-mon .dv-blist{max-height:none;flex:1 1 auto;min-height:0}
%H .dk-mon .dv-col{overflow:hidden}
%H .dk-mon .dv-col:first-child>.dv-c{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
%H .dk-mon .dv-bdchart{height:clamp(150px,20vh,230px)}
%H .dk-mon .dv-lv,%H .dk-mon .dv-pr2.bt,%H .dk-mon .dv-lvhd{cursor:default}
`;

export function deckCss(): string { return RAW.replace(/%H/g, '#dashvue-host'); }
