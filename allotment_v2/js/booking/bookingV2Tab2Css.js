/* §vue7a (2026-12-01) · By trip · date's stylesheet, lifted verbatim out of bookingV2RenderTab2 (it was the `style` literal there)
   so the Vue By trip tab (vue/src/booking/bytrip) draws with the very same rules: each tab puts it in its own host
   (<style id="bkv2-t2-style"> / <style id="bkvue-t2-style">). Static text: edit it here and both tabs follow. */
var BKV2_T2_CSS = `
    .t2-shell{display:flex;align-items:flex-start}
    .t2-side{width:226px;flex:none;background:var(--white);border-right:1px solid var(--border);padding:16px 14px;position:sticky;top:0;align-self:stretch;min-height:100%}
    .t2-main{flex:1;min-width:0;background:var(--btband,#EDE3E3)}
    .t2-shell{background:var(--btband,#EDE3E3)}
    /* ══ §btTop · ไล่ที่ว่างด้านบนออก ═══════════════════════════════════════
       วัดจริง: ขอบบนของแถบเมนูซ้ายอยู่ที่ 6px แต่เนื้อหาเริ่มที่ 22px
       (main มี padding-top:22) · เยื้องกัน 16px เห็นชัดเวลาวางเทียบกัน
       ดันแถบแท็บขึ้น 16 ให้ขอบบนตรงกัน แล้วบีบระยะที่เหลืออีกสองจุด
       สไตล์ก้อนนี้อยู่ในผลลัพธ์ของหน้า By-trip เท่านั้น หน้าอื่นไม่โดน

       §btTop2 · -16 ยังไม่พอ · ที่ตรงกันคือ "กล่อง" ไม่ใช่สิ่งที่ตาเห็น
         กล่องนี้พื้นโปร่ง (02-skins.css:46 บังคับ transparent) ของที่มองเห็นจริง
         คือแถบแท็บข้างใน ซึ่งถูกดันลงอีก 6px ด้วย padding-top ของกล่องเอง
         วัดจริงที่ 1512x950: sidebar 6 · กล่อง 6 · แถบแท็บ 12 → ยังเยื้อง 6
         -22 ทำให้แถบแท็บลงที่ 6 พอดี และไม่กระโดดตอนเลื่อน
         (เดิมกล่องเริ่มที่ 6 แต่ sticky top:0 พอเลื่อนแถบแท็บจึงขยับจาก 12 → 6)
       ⚠ padding-top ต้องตั้งที่นี่ด้วย ไม่ใช่ปล่อยให้กฎตอนตรึงตั้งให้ฝ่ายเดียว
         จอที่ไม่เข้าเกณฑ์ตรึง (1024x768) จะไม่มี padding นั้น แถบแท็บเลยไปอยู่ที่ 0
         = ล้ำขึ้นไปเหนือ sidebar 6px · วัดเจอตอนไล่ทุกขนาดจอหลังแก้         */
    .bkv2-topcard{margin-top:-22px !important;margin-bottom:4px !important;padding-top:6px !important}
    #view-booking .bkv2-bodycard{overflow:visible}
    .t2-hd{padding:9px 14px;background:var(--white);border-bottom:1px solid var(--border);box-shadow:0 2px 6px -3px rgba(15,23,42,.18);position:relative;z-index:45}
    .t2-hd-top{display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap}
    .t2-hd-nav{display:flex;gap:5px;padding-top:4px}
    .t2-hd-dwrap{flex:none;min-width:0}
    .t2-hd-date{font-family:'DM Sans',sans-serif;font-size:24px;font-weight:800;color:var(--ink);letter-spacing:-.4px;line-height:1}
    .t2-hd-meta{font-family:'DM Mono',monospace;font-size:11px;color:var(--ink-soft);margin-top:5px}
    .t2-hd-total{text-align:right}
    .t2-hd-tlab{font-size:9px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.5px;font-weight:700}
    .t2-hd-tnum{font-size:32px;font-weight:800;color:var(--ink);line-height:1;font-variant-numeric:tabular-nums}
    .t2-hd-tbrk{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace;margin-top:2px}
    .t2-hd-lockbar{display:flex;align-items:center;gap:9px;margin-top:13px;padding:7px 12px;background:#FBEAE6;border:1px solid #EAC6BF;border-radius:9px}
    .t2-hd-lockbadge{font-size:11px;font-weight:700;color:#fff;background:#C0392B;border-radius:6px;padding:3px 9px;white-space:nowrap}
    .t2-hd-locktxt{font-size:11px;color:#9a3b21}
    .t2-hd-warn{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:8px;padding:4px 10px;background:#FCEBEB;border:1px solid #E6A9A2;border-radius:8px}
    .t2-hd-warnico{font-size:13px;color:#C0392B;line-height:1}
    .t2-hd-warntxt{font-size:11px;font-weight:700;color:#A32D2D}
    .t2-hd-warnchip{font-size:10.5px;font-weight:600;color:#fff;background:#C0392B;border:none;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit;transition:filter .12s}
    .t2-hd-warnchip:hover{filter:brightness(1.08)}
    .t2-hd-warnchip b{font-family:'DM Mono',monospace;font-size:11px}
    .t2-hd-progs{display:flex;gap:7px;flex:1;min-width:0;overflow-x:auto;align-items:center;padding:2px 2px}
    .t2-pc{background:var(--white);border:1px solid var(--border);border-left:3px solid var(--c);border-radius:8px;padding:5px 10px;min-width:104px;cursor:pointer;transition:box-shadow .12s,border-color .12s}
    .t2-pc:hover{box-shadow:0 1px 5px rgba(0,0,0,.07)}
    .t2-pc.on{box-shadow:0 0 0 2px var(--c) inset}
    .t2-pcn{font-size:10px;font-weight:600;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-pcv{font-size:16px;font-weight:800;color:var(--ink);line-height:1;margin-top:2px;font-variant-numeric:tabular-nums}
    .t2-pcf{font-size:9px;color:var(--ink-faint);font-family:'DM Mono',monospace;margin-top:3px;display:flex;align-items:center;gap:5px}
    .t2-pclk{font-size:8px;font-weight:700;color:#C0392B;background:#FBEAE6;border-radius:4px;padding:1px 5px}
    .t2-filterbar{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:6px 14px;background:var(--white);border-bottom:1px solid var(--border)}
    .t2-seg{display:inline-flex;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:2px;gap:2px}
    .t2-seg button{border:none;background:transparent;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;color:var(--ink-soft);padding:3px 10px;border-radius:6px;cursor:pointer}
    .t2-seg button.on{background:var(--coral);color:#fff}
    .t2-routesel{font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;color:var(--ink);border:1px solid var(--border);border-radius:7px;padding:4px 8px;background:var(--white);cursor:pointer;max-width:240px}
    .t2-clearf{font-family:'DM Sans',sans-serif;font-size:10.5px;color:var(--ink-soft);border:1px solid var(--border);background:var(--white);border-radius:7px;padding:3px 9px;cursor:pointer}
    .t2-clearf:hover{border-color:var(--coral);color:var(--coral)}
    .t2-calhead{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
    .t2-calmonth{font-size:13px;font-weight:700}
    .t2-calnav{display:flex;gap:4px}
    .t2-calgrid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
    .t2-dow{font-size:9px;color:var(--ink-faint);font-weight:700;text-align:center;padding:3px 0;text-transform:uppercase}
    .t2-day{aspect-ratio:1;display:flex;align-items:center;justify-content:center;position:relative;font-size:11px;font-family:'DM Mono',monospace;border-radius:8px;cursor:pointer;border:1px solid transparent}
    .t2-day.t2-mute{cursor:default}
    .t2-day:not(.t2-mute):hover{background:var(--bg)}
    .t2-day.today{border-color:var(--coral);color:var(--coral);font-weight:700}
    .t2-day.sel{background:var(--coral);color:#fff;font-weight:700}
    .t2-tdot{width:4px;height:4px;border-radius:50%;background:var(--coral);position:absolute;bottom:3px}
    .t2-day.sel .t2-tdot{background:#fff}
    .t2-pulbl{font-size:10px;color:var(--ink-soft);font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:18px 0 8px}
    .t2-puitem{display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px solid var(--border-2);cursor:pointer}
    .t2-puitem:hover{background:var(--bg);border-radius:8px}
    .t2-pubar{width:3px;height:28px;border-radius:3px;flex:none}
    .t2-pubody{min-width:0;flex:1}
    .t2-punm{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-pumeta{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace;margin-top:1px}
    .t2-puempty{font-size:11px;color:var(--ink-faint);font-style:italic;padding:4px 2px}
    /* §btGap · เดิมเว้นบน 16 + ตัวแถบหัวเว้นล่าง 10 + การ์ดทริปเว้นล่าง 8 = ห่างกันเกินไป
       ตอนนี้หัวกับตารางเป็นพื้นสีเดียวกันแล้ว ระยะห่างที่ต้องมีคือขอบการ์ดอย่างเดียว */
    /* §btScroll · padding-top ต้องเป็น 0 · เนื้อที่ไถผ่านยังถูกวาดในเขต padding
       เศษแถวจะโผล่เหนือหัวตารางที่ตรึงไว้ */
    /* §btUnclamp · เดิมจำกัดความสูงไว้พอดีจอ (max-height:var(--bt-wraph)) เพราะหัวข้างบนตรึงอยู่
       ตอนนี้หัวไม่ตรึงแล้ว (§btHead) จำกัดความสูงไว้ต่อจะกลายเป็นกล่องเลื่อนซ้อนอยู่กลางหน้าเปล่า ๆ
       ปล่อยให้สูงเท่าที่ตารางต้องการจริง ทั้งหน้าเลื่อนเป็นชิ้นเดียว · เหลือแค่ overflow-x ไว้ปัดตารางกว้าง */
    /* §btWheel · overscroll-behavior:contain เป็นของตกค้างจากตอนที่กล่องนี้ยังเป็นตัวเลื่อนเอง
       (ก่อน §btUnclamp) · ตอนนี้กล่องไม่ได้เลื่อนแล้ว แต่ยังกินล้อเมาส์อยู่
       ⚠ กับดัก: เขียน overflow-y:visible ไว้ก็จริง แต่สเปก CSS บอกว่าถ้าแกนหนึ่งไม่ใช่ visible
         อีกแกนที่เป็น visible จะถูกคิดเป็น auto ให้อัตโนมัติ · overflow-x:auto ตรงนี้
         จึงทำให้ overflow-y กลายเป็น auto เงียบ ๆ กล่องนี้เลยเป็นตัวเลื่อนแนวตั้งที่เลื่อนไม่ได้
         (scrollHeight เท่ากับ clientHeight) พอ contain ห้ามส่งต่อ ล้อเมาส์จึงตายคาที่
         วัดจริง: กล่องสูง 1,749px คลุมเกือบทั้งหน้า หมุนล้อตรงไหนก็ไม่ลง
       แยกเป็นรายแกน · แนวนอนยัง contain ไว้ (กันปัดซ้าย-ขวาแล้วเบราว์เซอร์ถอยหลัง)
       ส่วนแนวตั้งปล่อยให้ส่งต่อให้หน้าเลื่อนตามปกติ */
    .t2-wrap{box-sizing:border-box;padding:0 8px 40px;overflow-x:auto;overflow-y:visible;
      overscroll-behavior-x:contain;overscroll-behavior-y:auto}
    .t2-trip{background:transparent;border:none;border-radius:0;margin-bottom:12px;overflow:visible}
    .t2-tripcard{background:var(--white);border:1px solid var(--border);border-left:5px solid var(--fam);border-radius:14px;overflow:hidden;margin-bottom:0}
    /* การ์ดหัวทริปว่างแล้ว (ชื่อทริปย้ายลงตาราง) · ไม่ต้องกินที่เป็นกล่องเปล่า */
    .t2-tripcard:empty,.t2-tripcard{border:none;background:transparent}
    .t2-listcard{background:var(--white);border:1px solid var(--border);border-radius:14px;overflow:visible}
    /* ══ §btSlim · หัวการ์ดทริปเหลือเป็นแถบบาง ๆ ═══════════════════════════
       ชื่อทริป เวลาออก ท่า ที่นั่งว่าง ขายแล้ว ความจุ และเรือทุกลำ ตอนนี้อยู่ใน
       กรอบแดง "เรือที่วิ่ง" บนหัวหน้าแล้ว · หัวการ์ดเดิมจึงพูดซ้ำทั้งบล็อก
       เหลือไว้เป็นแถบคาดบาง ๆ ที่ทำหน้าที่บอกว่า "ตารางข้างล่างนี้คือทริปไหน"
       ยกเว้นวันที่ทริปถูกยกเลิกเพราะอากาศ · ตัวเลข original/rescheduled/cancelled
       ไม่มีที่อื่นบอก ต้องคงไว้                                                 */
    /* §btBand · attribute hidden แพ้กฎ display:flex ข้างล่าง ต้องปิดให้ชัด */
    .t2-triphead[hidden]{display:none !important}
    .t2-triphead{display:flex;align-items:center;gap:10px;padding:7px 14px;
      background:#FBFAF8;box-shadow:inset 5px 0 0 var(--fam,#8b909c);border-bottom:1px solid var(--border-2)}
    .t2-tt{min-width:0;flex:1;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
    .t2-tnm{font-size:13px;font-weight:800;line-height:1.15;color:var(--fam,#22262e)}
    .t2-tmeta{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace;margin-top:0}
    .t2-tripcard .t2-sum{display:none}
    /* §btSlim · ชิปเรือในแถบนี้ซ้ำกับกรอบแดง "เรือที่วิ่ง" บนหัวหน้าทุกตัวเลข
       ซ่อนเฉพาะชิป · ตัวกาง "ไกด์ · อาหารรายลำ" กับบรรทัดรวมภาษา/มื้ออาหาร
       ไม่มีที่อื่นบอก ต้องคงไว้ */
    .t2-boatbox .t2-minichips{display:none}
    .t2-boatsummary{padding:4px 14px 4px 18px}
    .t2-trip-wx .t2-sum{display:flex}
    .t2-sum{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
    .t2-kpi{text-align:center;padding:0 8px;border-left:1px solid var(--border-2)}
    .t2-kpi:first-child{border-left:none}
    .t2-kpi .v{font-family:'DM Mono',monospace;font-size:15px;font-weight:500;line-height:1}
    .t2-kpi .l{font-size:8.5px;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.05em;margin-top:2px}
    /* trip-header summary line · Availability | Total | Charter | Seat (one row) */
    .t2-availline{display:flex;align-items:center;gap:11px;flex-wrap:wrap}
    .t2-asg{display:inline-flex;align-items:baseline;gap:6px;white-space:nowrap}
    .t2-asg-l{font-size:9px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-faint);font-weight:700}
    .t2-asg-v{font-size:17px;font-family:'DM Mono',monospace;line-height:1;font-weight:700}
    .t2-asg-bd{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace}
    .t2-asg-div{width:1px;height:18px;background:var(--border-2);flex:none}
    .t2-boats{display:flex;gap:5px;flex-wrap:wrap;margin-left:6px}
    .t2-boatchip{display:flex;align-items:center;gap:6px;background:var(--bg);border:1px solid var(--border);border-radius:9px;padding:4px 9px;font-size:12px;font-weight:600}
    .t2-bav{width:22px;height:22px;border-radius:6px;color:#fff;font-size:9px;font-weight:700;font-family:'DM Mono',monospace;display:flex;align-items:center;justify-content:center}
    .t2-assign{font-size:11px;color:var(--ink-soft);border:1px dashed var(--ink-faint);background:transparent;border-radius:9px;padding:5px 10px;cursor:pointer;font-family:inherit}
    .t2-assign-off{font-size:11px;font-weight:700;color:#A32D2D;background:#FCEBEB;border:1px solid #E6C9C3;border-radius:9px;padding:5px 10px;white-space:nowrap}
    /* §pbOff · กล่องเตือนบอกชื่อโปรแกรม + ป้ายทึบ · สีแดงชุดเดียวกับแถบโปรแกรมที่ไม่ออกข้างล่าง */
    .t2-notrun{background:#FCEBEB;border:1.5px solid #E89A92;border-left:6px solid #A32D2D;border-radius:9px;padding:11px 14px;margin-bottom:10px;display:flex;align-items:center;gap:12px}
    .t2-notrun-ic{font-size:19px;color:#A32D2D;flex:none}
    .t2-notrun-t{font-size:13px;font-weight:700;color:#7A1F1F;display:flex;align-items:center;gap:9px;flex-wrap:wrap}
    .t2-notrun-nm{font-size:15px;font-weight:800;color:#7A1F1F}
    .t2-notrun-tag{background:#A32D2D;color:#fff;font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 9px;white-space:nowrap}
    .t2-notrun-why{font-size:12px;font-weight:600;color:#8a3a30}
    .t2-notrun-s{font-size:11px;color:#8a3a30;margin-top:2px}
    .t2-trip-closed .t2-tripcard,.t2-trip-closed .t2-listcard{background:#FDFAF3;border-color:#E89A92}
    .t2-mtbl tr.t2-pband.off>td{background:#FCEBEB;border-bottom:1px solid #E89A92}
    .t2-pband.off .pd{width:16px;height:16px;background:none;border-radius:0;position:relative}
    .t2-pband.off .pd::before{content:'⊘';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;line-height:1;color:#A32D2D;font-weight:800}
    .t2-pband.off .pn{color:#A32D2D;text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:rgba(163,45,45,.55)}
    .t2-pband .poff{background:#A32D2D;color:#fff;font-size:12px;font-weight:800;border-radius:6px;padding:3px 10px;white-space:nowrap;letter-spacing:.01em}
    .t2-pband .ps em.off{background:#fff;color:#A32D2D;border:1px solid #E89A92}
    .t2-mtbl tr.t2-pband.off>td.pp{color:#B98A86}
    .t2-trip-closed .t2-tnm{color:#8A5B00}
    .t2-assign:hover{border-color:var(--coral);color:var(--coral);border-style:solid}
    .t2-boatstrip{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:6px 14px 6px 18px;background:#F7FAFE;border-top:1px solid var(--border-2)}
    .t2-boatpin{position:sticky;top:var(--t2-vangroup-top,52px);z-index:46;box-shadow:0 4px 10px rgba(0,0,0,.10);border-radius:14px 14px 0 0;overflow:hidden}
    .t2-boatpin .t2-boatstrip{border-top:none}
    .t2-boatstrip-lbl{font-size:10px;font-weight:700;color:#185FA5;text-transform:uppercase;letter-spacing:.05em;flex:none}
    .t2-bclr{margin-left:auto;font-family:inherit;font-size:10.5px;font-weight:700;color:#A32D2D;background:#fff;border:1px solid #F0C9C3;border-radius:6px;padding:2px 9px;cursor:pointer;line-height:1.5}.t2-bclr:hover{background:#FDEEEC;border-color:#E89A92}   /* §btBoatClear */
    .t2-addonbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 14px 5px 18px;background:#FBFAFF;border-top:1px solid var(--border-2)}
    .t2-addonbar-lbl{font-size:10px;font-weight:700;color:#7A5AB0;text-transform:uppercase;letter-spacing:.05em;flex:none}
    .t2-aochip{font-size:11px;font-weight:600;border-radius:7px;padding:3px 9px;white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
    .t2-aochip b{font-weight:800;font-variant-numeric:tabular-nums}
    .t2-aochip-join{background:#E6F1FB;color:#1565A8}
    .t2-aochip-chtr{background:#EFEAFB;color:#5B289A}
    .t2-aochip-tr{background:#E1F5EE;color:#0F6E56}
    .t2-boatstrip-compact{background:transparent}
    @keyframes bkv2-selpop{0%{transform:scale(1.45);background:#0F6E56;box-shadow:0 0 0 6px rgba(15,110,86,.25)}60%{transform:scale(1.12);background:#1573D4}100%{transform:scale(1);box-shadow:0 0 0 0 rgba(15,110,86,0)}}
    .bkv2-selcount{display:inline-block;animation:bkv2-selpop .35s ease-out}
    @keyframes bkv2-selpaxflash{0%{color:#0F6E56;transform:scale(1.3)}100%{color:inherit;transform:scale(1)}}
    .bkv2-selpax{display:inline-block;animation:bkv2-selpaxflash .35s ease-out}
    .t2-boatcount{display:inline-flex;align-items:center;gap:6px;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:3px 11px 3px 4px;font-size:12px;font-weight:700}
    .t2-bstk{width:20px;height:20px;border-radius:50%;color:#fff;font-size:8px;font-family:'DM Mono',monospace;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff}
    .t2-boatbox{border-top:1px solid var(--border-2)}
    .t2-boatsummary{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:6px 14px 6px 18px;cursor:pointer;list-style:none}
    .t2-boatsummary::-webkit-details-marker{display:none}
    .t2-boatsummary:hover{background:#FBFAF7}
    .t2-minichips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1;min-width:0}
    .t2-mchip{display:inline-flex;align-items:center;gap:5px;background:#F4F2EC;border:1px solid #ECEAE3;border-radius:8px;padding:3px 9px 3px 4px;font-size:11px;font-weight:600;white-space:nowrap}
    .t2-mchip b{font-weight:700;font-family:'DM Mono',monospace}
    .t2-mchip-over{background:#FCEBEB;border-color:#E6C9C3}
    .t2-mchip-un{background:#FFF4E2;border-color:#EAD2A8;color:#9A5B00}
    .t2-mav{width:17px;height:17px;border-radius:50%;color:#fff;font-size:7.5px;font-family:'DM Mono',monospace;display:flex;align-items:center;justify-content:center;flex:none}
    .t2-boatexpand{font-size:10.5px;color:#185FA5;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
    .t2-caret{display:inline-block;transition:transform .15s}
    .t2-boatbox[open] .t2-caret{transform:rotate(180deg)}
    .t2-bgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(258px,1fr));border-top:1px solid var(--border-2)}
    .t2-bcell{display:flex;align-items:center;gap:8px;padding:7px 14px;border-bottom:0.5px solid #F0EEE8;border-right:0.5px solid #F0EEE8}
    .t2-bcell-over{background:#FDF4F3}
    .t2-bcell-nm{font-weight:700;font-size:12px;flex:none;min-width:60px;max-width:96px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-bcell-cap{font-family:'DM Mono',monospace;font-size:11px;color:var(--ink-soft);font-weight:700;flex:none}
    .t2-bcell-chips{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
    .t2-dchip{font-size:10px;font-weight:600;border-radius:5px;padding:1px 6px;white-space:nowrap}
    .t2-boatsum{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 14px 5px 18px;background:#FBFAF7;border-top:1px solid var(--border-2)}
    .t2-boatsum-lbl{font-size:10px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.05em;font-weight:700}
    .t2-capchip{display:inline-flex;align-items:center;gap:6px;background:#F4F2EC;border:1px solid #ECEAE3;border-radius:9px;padding:4px 10px;font-size:12px;font-weight:600;white-space:nowrap}
    .t2-capchip-over{background:#FCEBEB;border-color:#E6C9C3}
    .t2-capnm{font-weight:700}
    .t2-capn{font-family:'DM Mono',monospace;color:#8a8a82;font-weight:700}
    .t2-capfree{font-size:10.5px;font-weight:700}
    .t2-prepwrap{margin-left:auto;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .t2-prepbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 14px 5px 18px;background:#fcfcfd;border-top:1px solid var(--border-2)}
    .t2-lockbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 16px 8px 21px;background:#FBEAE6;border-top:1px solid #EAC6BF}
    .t2-lockbadge{font-size:11px;font-weight:700;color:#fff;background:#C0392B;border-radius:6px;padding:3px 9px}
    .t2-lockchip{font-size:11px;font-weight:600;color:#9a3b21;background:#fff;border:1px solid #EAC6BF;border-radius:6px;padding:3px 9px}
    .t2-lockm{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;background:#EAC6BF;color:#7a2d1a;border-radius:3px;padding:1px 4px;margin-left:3px}
    .t2-lockmanage{margin-left:auto;font-size:10px;font-weight:700;color:#C0392B;background:#fff;border:1px solid #EAC6BF;border-radius:6px;padding:4px 9px;cursor:pointer;font-family:inherit}
    .t2-lockchip-btn{transition:border-color .12s,background .12s}.t2-lockchip-btn:hover{border-color:#C0392B;background:#fff}
    .t2-nobk{padding:11px 16px;font-size:11px;color:var(--ink-soft);font-style:italic;border-top:1px solid var(--border-2)}
    .t2-vcbtn{display:inline-flex;align-items:center;justify-content:center;width:27px;height:27px;border-radius:50%;font-size:11px;font-weight:600;letter-spacing:.02em;color:#5F5E5A;background:transparent;border:1px solid #B4B2A9;cursor:pointer;font-family:inherit;line-height:1}
    .t2-vcbtn:hover{border-color:#5F5E5A;background:#F1EFE8;color:#2C2C2A}
    /* §btSlim · การ์ดตระกูลโปรแกรม · หัวหน้ามีการ์ด "โปรแกรมวันนี้" อยู่แล้ว
       อันนี้เหลือหน้าที่เป็นตัวคั่น + ปุ่มกางดูเรือรายลำ จึงลดน้ำหนักลง */
    .t2-famcard{background:var(--white);border:1px solid var(--border);border-left:3px solid #8b909c;border-radius:12px;margin:10px 0 7px;overflow:hidden}
    .t2-famcard-hd{padding:5px 12px !important}
    .t2-famnm{font-size:12.5px !important}
    .t2-famcaret{width:20px !important;height:20px !important}
    .t2-famcard:first-child{margin-top:2px}
    .t2-famcard-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:7px 14px;cursor:pointer;list-style:none}
    .t2-famcard-hd::-webkit-details-marker{display:none}
    .t2-famcard-hd:hover{background:#FBFAF7}
    .t2-famcaret{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--bg);color:var(--ink-soft);font-size:11px;transition:transform .15s;flex:none}
    .t2-famcard[open] .t2-famcaret{transform:rotate(180deg);background:#E6F1FB;color:#185FA5}
    .t2-fambody{padding:12px 14px;background:var(--bg);border-top:1px solid var(--border-2)}
    .t2-famvgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(208px,280px));gap:10px;align-items:start;justify-content:start}
    .t2-vcard{background:var(--white);border:1px solid var(--border);border-radius:10px;overflow:hidden}
    .t2-vcard-closed{opacity:.92}
    .t2-vclosed-note{padding:11px;font-size:11px;color:#b06a60;font-style:italic;text-align:center}
    .t2-vcard-hd{padding:8px 11px;border-top:3px solid #185FA5}
    .t2-vcard-nm{font-size:12.5px;font-weight:700;line-height:1.2}
    .t2-vcard-sub{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px}
    .t2-vcard-sub span:first-child{font-size:10.5px;color:var(--ink-soft)}
    .t2-vcard-px{font-size:10.5px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
    .t2-vcard-body{padding:3px 0}
    .t2-vbrow{padding:7px 11px;border-top:0.5px solid #F2F0EA}
    .t2-vcard-body .t2-vbrow:first-child{border-top:none}
    .t2-vbrow-over{background:#FDF4F3}
    .t2-vbtop{display:flex;align-items:center;gap:7px}
    .t2-vbnm{font-weight:700;font-size:12px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-vbcap{font-family:'DM Mono',monospace;font-size:11px;font-weight:700;color:var(--ink-soft);flex:none}
    .t2-vbchips{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px;margin-left:28px}
    .t2-vbchips .t2-dchip{border-radius:999px;padding:1px 8px}
    .t2-famnm{font-size:15px;font-weight:800;color:var(--ink);letter-spacing:.01em}
    .t2-fampill{font-size:11px;font-weight:700;border-radius:999px;padding:2px 10px;white-space:nowrap}
    .t2-fampill-run{color:#0F6E56;background:#E1F5EE}
    .t2-fampill-closed{color:#A32D2D;background:#FCEBEB}
    .t2-famclosed-wrap{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .t2-famclosed-lbl{font-size:11px;color:#A32D2D;font-weight:600}
    .t2-closedchip{font-size:11px;background:#F0EEE8;color:#7a7870;border-radius:5px;padding:2px 8px;white-space:nowrap}
    .t2-fam-tot{margin-left:auto;font-size:11px;color:var(--ink-soft);font-variant-numeric:tabular-nums;white-space:nowrap}
    .t2-fam-tot b{font-weight:700;font-size:15px;color:#3A6FF7}
    .t2-fv-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 16px;background:#F2F6FF;border-top:0.5px solid #E3E9F5}
    .t2-fv-dot{width:7px;height:7px;border-radius:50%;flex:none}
    .t2-fv-nm{font-size:12px;font-weight:700;color:#0C2E7A}
    .t2-fv-meta{font-size:11px;color:var(--ink-soft)}
    .t2-fv-px{margin-left:auto;font-size:11px;color:var(--ink-soft);font-variant-numeric:tabular-nums;white-space:nowrap}
    .t2-trip-variant{margin-left:0}
    .t2-trip-wx .t2-tripcard,.t2-trip-wx .t2-listcard{background:#FDEEEC;border-color:#E89A92}
    .t2-ghost-sec{margin-top:10px;border:1px dashed #E89A92;border-radius:9px;background:#FCF6F4;padding:9px 13px}
    .t2-ghost-hd{font-size:10px;font-weight:700;color:#A32D2D;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    .t2-ghost-row{display:flex;align-items:center;gap:13px;padding:6px 0;border-top:0.5px solid #F0D9D4;font-size:11.5px;color:#8d726d}
    .t2-ghost-row:first-of-type{border-top:none}
    .t2-ghost-vc{font-family:'DM Mono',monospace;font-size:10.5px;min-width:74px;text-decoration:line-through;opacity:.75}
    .t2-ghost-ag{font-weight:600;min-width:96px;color:#7a5f5a}
    .t2-ghost-cu{flex:1;min-width:0;text-decoration:line-through;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-ghost-px{font-family:'DM Mono',monospace;font-size:10.5px;white-space:nowrap}
    .t2-ghost-mv{font-weight:700;color:#185FA5;white-space:nowrap}
    .t2-ghost-go{font-size:9.5px;color:#185FA5;background:#fff;border:1px solid #C5D8EA;border-radius:5px;padding:3px 9px;cursor:pointer;white-space:nowrap;font-family:inherit}
    .t2-ghost-go:hover{background:#EAF3FB}
    .t2-movedin{display:inline-block;margin-top:3px;font-size:9.5px;font-weight:700;color:#185FA5;background:#EAF3FB;border:1px solid #C5D8EA;border-radius:5px;padding:1px 7px;white-space:nowrap}
    .t2-altpick{display:inline-block;margin-top:3px;font-size:9.5px;font-weight:700;color:#5B289A;background:#EDE7FB;border:1px solid #C7B8E8;border-radius:5px;padding:1px 7px;white-space:nowrap;cursor:help}
    .t2-paywrap{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0;max-width:100%}
    /* §btClip · ลูกของช่องเงินล้นแล้วถูกตัดเงียบ · ให้มีจุดไข่ปลาแทน */
    .t2-paywrap>*{max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .t2-cot{display:inline-block;background:#E0F7FA;color:#00838F;border:1px solid #9FE3EC;font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:6px;white-space:nowrap}
    .t2-needpickup{display:inline-block;background:#FCEFDD;color:#9A5B00;border:1px solid #EAD2A8;font-size:9.5px;font-weight:700;padding:1px 7px;border-radius:6px;white-space:nowrap}
    .t2-row.t2-cxl td{opacity:.5;background:#FBF7F6}
    .t2-row.t2-cxl .t2-lead{text-decoration:line-through}
    .t2-cxlbadge{display:inline-block;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;font-size:9px;font-weight:800;letter-spacing:.04em;padding:1px 6px;border-radius:5px;margin-left:6px;opacity:1}
    /* §Check-in overlay · ผลจากหน้าเช็คอินรถ/หน้าท่า · ครอบ booking เฉยๆ ไม่ย้ายแถว ไม่แก้ยอด/ราคา (สรุปที่ Travel Summary) */
    .t2-ckns{display:inline-block;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;font-size:9px;font-weight:800;letter-spacing:.03em;padding:1px 6px;border-radius:5px;margin-left:6px;cursor:help;white-space:nowrap}
    .t2-ckns-full{background:#C0392B;color:#fff;border-color:#C0392B}
    .t2-ckok{display:inline-block;background:#E6F5EA;color:#1B7F4B;font-size:9px;font-weight:700;padding:1px 6px;border-radius:5px;margin-left:6px;white-space:nowrap}
    .t2-row.t2-cklost>td{background:#F6CFCB !important;border-bottom-color:#E9B4AF}
    .t2-row.t2-cklost>td:first-child{box-shadow:inset 5px 0 0 #C0392B}
    .t2-row.t2-cklost:hover>td{background:#F2C2BD !important}
    .t2-nsbadge{display:inline-block;background:#FBE3D0;color:#9A4A12;border:1px solid #EFC6A3;font-size:9px;font-weight:800;letter-spacing:.03em;padding:1px 6px;border-radius:5px;margin-left:6px;white-space:nowrap}
    .t2-redbadge{display:inline-block;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;font-size:9px;font-weight:700;padding:1px 6px;border-radius:5px;margin-left:6px;white-space:nowrap}
    /* §pendSeat · กลุ่มรออนุมัติ · โทนอำพัน แยกจากกลุ่มยกเลิก (แดง) ให้ชัด */
    .t2-pend-sec{margin-bottom:10px;border:1px solid #EAD9B0;border-radius:9px;background:#FDF8EE;padding:9px 13px}
    .t2-pend-hd{font-size:10px;font-weight:700;color:#8A5B00;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    .t2-pend-row{display:flex;align-items:center;gap:13px;padding:6px 0;border-top:0.5px solid #EFE0C2;font-size:11.5px;color:#7a6338}
    .t2-pend-why{flex:1;min-width:0;font-weight:700;color:#8A5B00;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .t2-pend-hold{font-size:10px;font-weight:700;color:#5F6B7A;background:#EEF1F5;border-radius:6px;padding:1px 7px;white-space:nowrap}
    /* ใช้คลาสช่องเดียวกับกลุ่มยกเลิกเพื่อให้คอลัมน์ตรงกัน · แต่ต้องล้างเส้นขีดฆ่าออก
       รออนุมัติยังไม่ถูกยกเลิก · ขีดฆ่าจะอ่านเป็น "ใบนี้ตายแล้ว" ซึ่งผิด */
    .t2-pend-row .t2-cxl-vc,.t2-pend-row .t2-cxl-cu{text-decoration:none;opacity:1}
    .t2-pend-row .t2-cxl-vc{color:#7a6338}
    .t2-pend-row .t2-cxl-cu{font-weight:600;color:#5a4a2a}
    .t2-pend-row .t2-cxl-ag{color:#8a7350}
    .t2-cxl-sec{margin-top:10px;border:1px solid #E6C9C3;border-radius:9px;background:#FCF6F5;padding:9px 13px}
    .t2-cxl-hd{font-size:10px;font-weight:700;color:#A32D2D;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    /* §cxlFold · แถบหัวกดได้ · พับอยู่ = เห็นแค่แถบนี้ */
    .t2-cxl-sec .t2-cxl-hd{display:flex;align-items:center;gap:6px;cursor:pointer;user-select:none}
    .t2-cxl-sec:not(.open) .t2-cxl-hd{margin-bottom:0}
    .t2-cxl-sec:not(.open) .t2-cxl-list{display:none}
    .t2-cxl-tg{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;text-transform:none;letter-spacing:0;color:#A32D2D;background:#fff;border:1px solid #F0CFCB;border-radius:999px;padding:2px 10px}
    .t2-cxl-tg i{font-style:normal;font-size:9px;transition:transform .15s}
    .t2-cxl-sec.open .t2-cxl-tg i{transform:rotate(180deg)}
    .t2-cxl-sec .t2-cxl-tg .hd,.t2-cxl-sec.open .t2-cxl-tg .sh{display:none}
    .t2-cxl-sec.open .t2-cxl-tg .hd{display:inline}
    .t2-cxl-hd:hover .t2-cxl-tg{background:#FDECEA}
    .t2-cxl-hd:focus:not(:focus-visible){outline:none}
    .t2-cxl-hd:focus-visible{outline:2px solid #E8A39C;outline-offset:2px;border-radius:6px}
    .t2-cxl-row{display:flex;align-items:center;gap:13px;padding:6px 0;border-top:0.5px solid #F0DBD6;font-size:11.5px;color:#8d726d}
    .t2-cxl-row:first-of-type{border-top:none}
    .t2-cxl-vc{font-family:'DM Mono',monospace;font-size:10.5px;min-width:90px;text-decoration:line-through;opacity:.75}
    .t2-cxl-ag{font-weight:600;min-width:96px;color:#7a5f5a}
    .t2-cxl-cu{min-width:120px;text-decoration:line-through;opacity:.8}
    .t2-cxl-px{font-family:'DM Mono',monospace;font-size:10.5px;white-space:nowrap}
    .t2-cxl-ch{font-weight:700;color:#A32D2D;white-space:nowrap}
    .t2-cxl-rs{flex:1;min-width:0;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}
    .t2-trip-wx .t2-zhead{background:#FAE3E0;border-color:#EEC9C3}
    .t2-trip-wx table.t2-mtbl tr.t2-row:hover td{background:#F8DED9}
    .t2-closedline{display:flex;align-items:center;gap:8px;padding:7px 11px;background:#FCEBEB;border-radius:8px}
    .t2-cdot{width:6px;height:6px;border-radius:50%;background:#E24B4A;flex:none}
    .t2-closednm{font-size:12px;font-weight:600;color:#791F1F;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-closedtag{flex:none;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#A32D2D}
    .t2-preplbl{font-size:10px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.05em}
    .t2-prepgrp{display:inline-flex;align-items:center;gap:5px}
    .t2-prepcat{font-size:9px;font-weight:700;letter-spacing:.05em;color:var(--ink-soft);text-transform:uppercase}
    .t2-prepdiv{display:inline-block;width:1px;height:15px;background:var(--border);margin:0 3px;vertical-align:middle}
    .t2-prep{font-size:10px;border-radius:5px;padding:2px 7px;font-weight:600}
    .t2-zhead{display:flex;align-items:center;gap:8px;padding:8px 16px;background:#f6f7f9;border-top:1px solid var(--border-2);border-bottom:1px solid var(--border-2)}
    /* §btBand · แถบโปรแกรม · ชั้นบนสุดของตาราง เข้มกว่าแถบโซนอีกระดับ */
    .t2-mtbl tr.t2-pband>td{background:#F7F4F1;border-top:3px solid var(--pc);
      border-bottom:1px solid #E2DBD4;padding:8px 14px}
    .t2-pband .pw{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .t2-pband .pd{width:11px;height:11px;border-radius:50%;background:var(--pc);flex:none}
    .t2-pband .pn{font-size:14px;font-weight:800;color:var(--pc);letter-spacing:.01em}
    .t2-pband .pt{font-size:11px;color:#7a746d;font-weight:600;font-family:'DM Mono',monospace}
    .t2-pband .pb{font-size:10px;font-weight:800;color:#5b5b55;background:#fff;
      border:1px solid #E2DBD4;border-radius:6px;padding:2px 8px}
    .t2-pband .ps{margin-left:auto;font-family:'DM Mono',monospace;font-size:12px;font-weight:700;
      color:#5b5b55;white-space:nowrap}
    .t2-pband .ps em{font-style:normal;font-family:inherit;border-radius:6px;padding:2px 8px;
      margin-left:7px;font-weight:800;font-size:11px}
    .t2-pband .ps em.ok{background:#DCF4E8;color:#0C6B47}
    .t2-pband .ps em.low{background:#FAEEDA;color:#854F0B}
    .t2-pband .ps em.full{background:#FCEBEB;color:#A32D2D}
    /* §pbLock · "6 + 🔒31 /38" · ป้าย ว่าง/เต็ม ใหญ่ */
    .t2-pband .ps .pslk{color:#8E2B18;font-weight:800;margin:0 7px 0 0}
    .t2-pband .ps .pslk i{font-style:normal;color:#9A948C;font-weight:600;margin:0 9px}
    .t2-pband .ps .pslk u{text-decoration:none;margin-left:5px}
    .t2-pband td.pr .ps .pslk{font-size:16px}   /* §pbLock2 · เท่ายอดจอง */
    .t2-pband td.pr .ps em{font-size:14px;padding:4px 13px;border-radius:9px;margin-left:10px;letter-spacing:.01em}
    .t2-pband td.pr .ps em.full{background:#B42318;color:#fff}
    .t2-pband td.pr .ps em.low{background:#FDE7B0;color:#7A4A00}
    /* §pbPax · แถบเป็นช่องตามคอลัมน์ · ตัวเลขใหญ่กว่าแถวข้างล่าง (12.5px) ให้เห็นว่าเป็นยอดรวม */
    .t2-mtbl tr.t2-pband>td.pl{position:sticky;left:0;z-index:12;border-right:2px solid #C3CCD8;
      box-shadow:3px 0 6px -3px rgba(15,23,42,.18)}
    .t2-pband td.pl .pw{flex-wrap:nowrap;max-width:100%;width:auto}
    .t2-pband td.pl .pn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
    .t2-pband td.pl .pt{flex:none}
    .t2-mtbl tr.t2-pband>td.pp{padding:8px 0;text-align:center;font-family:'DM Mono',ui-monospace,monospace;
      font-size:16px;font-weight:800;color:#2B2622}
    .t2-mtbl tr.t2-pband>td.pp.z{color:#C9C2BA;font-weight:600}
    .t2-mtbl tr.t2-pband>td.pr>div{position:static}
    .t2-pband td.pr .ps{margin-left:0;font-size:13px}
    .t2-pband td.pr .ps b{font-size:16px;font-weight:800;color:#2B2622}
    /* §btBand · ตัวกางไกด์/อาหาร ย้ายมาท้ายตาราง · ทำให้เบาลงให้รู้ว่าเป็นของเสริม */
    .t2-listcard > .t2-boatbox{border-top:1px solid var(--border-2);background:#FCFBF9}
    /* §btTable · หัวโซนในตาราง · แถบเข้มกว่าแถบคันรถหนึ่งระดับ ให้ลำดับชั้นอ่านออก */
    .t2-mtbl tr.t2-zband>td{background:#EEF2F7;border-top:2px solid #C9D4E2;border-bottom:1px solid #D9E1EA;
      padding:7px 14px;box-shadow:inset 5px 0 0 var(--zc,#8b909c)}
    .t2-mtbl tr.t2-zband-ch>td{background:#F2EEFC;border-top-color:#D6CCF2;border-bottom-color:#DDD4F2;
      box-shadow:inset 5px 0 0 #5B289A}
    .t2-zband .zw{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .t2-zband .zkind{font-size:9px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#8a93a1}
    .t2-zband .znm{font-size:13px;font-weight:800;color:#28344A;letter-spacing:.01em}
    .t2-zband-ch .znm{color:#5B289A}
    .t2-zband .zsub{font-size:11px;color:#6a7180;font-weight:600}
    .t2-zband-ch .zsub{color:#7A6FA8}
    /* ══ §btPendRow · แถบ + แถวใบรออนุมัติ · อยู่ในตาราง ใต้ชื่อทริปของตัวเอง ══
       โทนครีม-ทองเหมือนกล่องเดิมที่ถูกยุบ · แถวเป็น t2-row จะได้แช่แข็งคอลัมน์ซ้าย
       เหมือนแถวอื่นตอนเลื่อนแนวนอน · เส้นประบอกว่ายังไม่ใช่แถวที่ยืนยันแล้ว */
    .t2-mtbl tr.t2-pnband>td{background:#FDF6E8;border-top:2px solid #EAD9B0;
      border-bottom:1px solid #F0E3C5;padding:7px 14px;box-shadow:inset 5px 0 0 #C9922A}
    .t2-pnband .zw{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
    .t2-pnband .zkind{font-size:10px;font-weight:800;letter-spacing:.06em;color:#8A5B00}
    .t2-pnband .zsub{font-size:11px;color:#8a7350;font-weight:600}
    .t2-pnband .zsub b{font-family:'DM Mono',monospace;font-weight:800;color:#7A4A00}
    .t2-mtbl tr.t2-pnrow.t2-row{background:#FFFCF4}
    .t2-mtbl tr.t2-pnrow.t2-row>td{border-bottom:1px dashed #EAD9B0}
    .t2-mtbl tr.t2-pnrow.t2-row>td:first-child{box-shadow:inset 4px 0 0 #C9922A}
    table.t2-mtbl tr.t2-pnrow.t2-row:hover td{background:#FFF9EA}
    .t2-pnrow .pnvc{font-family:'DM Mono',monospace;font-size:11.5px;color:#7a6338}
    .t2-pnrow .pnag{font-size:11px;font-weight:600;color:#8a7350}
    .t2-pnrow .pncu{font-weight:600;color:#5a4a2a}
    .t2-pnrow .pnwhy{display:inline-block;font-size:9px;font-weight:700;background:#FBEEd2;
      color:#8A5B00;border:1px solid #EAD9B0;border-radius:5px;padding:1px 6px;margin-left:6px;
      max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}
    .t2-pnrow .pnclip{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .t2-pnrow .pnhold{display:inline-block;font-size:10px;font-weight:700;color:#7A4A00;background:#fff;
      border:1px solid #EAD9B0;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-pnrow .pnhold.no{color:#A32D2D;border-color:#F0C9C9;background:#FDF2F2}
    .t2-pnrow .pnacts{display:flex;gap:4px;justify-content:center;flex-wrap:nowrap}
    .t2-pnrow .pnbtn{font-size:10px;font-weight:700;color:#7A4A00;background:#fff;
      border:1px solid #EAD9B0;border-radius:6px;padding:3px 8px;cursor:pointer;
      font-family:inherit;white-space:nowrap}
    .t2-pnrow .pnbtn.ok{color:#0F6E56;border-color:#9FE1CB}
    .t2-pnrow .pnbtn:hover{background:#FFFDF6;border-color:#D8BE7E}
    /* ══ §btLkOne · ป้ายบนแถบโปรแกรม · ที่นั่งที่ล็อกไว้รวม + เตือนล็อกเกินความจุ
       ย้ายมาจากแถบล็อกเดิมที่ถูกยุบทิ้ง · เป็นเรื่องของทั้งทริป ไม่ใช่ของล็อกใบเดียว */
    .t2-pband .plk{font-size:10.5px;font-weight:800;color:#8E2B18;background:#FBEAE6;
      border:1px solid #EAC6BF;border-radius:6px;padding:2px 8px;font-family:'DM Mono',monospace}
    .t2-pband .pover{font-size:10px;font-weight:800;background:#8E1B10;color:#fff;
      border-radius:6px;padding:2px 8px}
    /* ══ §vanStop · แถวจุดแวะ · ไม่ใช่ลูกค้า ไม่ใช่ล็อกที่นั่ง ══════════════════
       สีฟ้าอมเขียวเพราะสามสีข้างเคียงถูกจองไปแล้ว — ขาว=ลูกค้า ม่วง=เหมาลำ แดง=ล็อกที่นั่ง
       เส้นประเหมือนแถวล็อก เพื่อบอกด้วยรูปแบบเดียวกันว่า "ไม่ใช่แถวของคนจริง" */
    .t2-mtbl tr.t2-vsrow.t2-row{background:#F4FBFD}
    /* §b2cChg · แถวที่ B2C แก้มา + บรรทัดสรุปใต้แถว */
    .t2-mtbl tr.t2-row.t2-b2cflag{background:#FFF7ED}
    .t2-mtbl tr.t2-row.t2-b2cflag>td:first-child{box-shadow:inset 4px 0 0 #F97316}
    .t2-mtbl tr.t2-b2cchg>td{overflow:visible !important;white-space:normal;background:#FFF7ED;padding:0 10px 8px 10px;border-bottom:1px solid #FED7AA;box-shadow:inset 4px 0 0 #F97316}
    .t2-mtbl tr.t2-b2cchg.k-r>td{background:#FEF2F2;border-bottom-color:#FECACA;box-shadow:inset 4px 0 0 #DC2626}
    .t2-mtbl tr.t2-b2cchg.k-n>td{background:#EFF6FF;border-bottom-color:#BFDBFE;box-shadow:inset 4px 0 0 #2563EB}
    .t2-mtbl tr.t2-b2cchg .b2cl{position:sticky;left:10px;display:inline-flex;max-width:calc(100vw - 120px)}
    .t2-mtbl tr.t2-b2cchg.b2c-flash>td{animation:b2cFlash 1.6s ease}
    @keyframes b2cFlash{0%,40%{background:#FDBA74}100%{}}
    .t2-b2cchg .b2cl{display:flex;align-items:center;gap:7px;flex-wrap:wrap;background:#fff;border:1px solid #FED7AA;border-radius:8px;padding:5px 6px 5px 10px;font-size:11.5px;white-space:normal;line-height:1.5}
    .t2-b2cchg.k-r .b2cl{border-color:#FECACA}.t2-b2cchg.k-n .b2cl{border-color:#BFDBFE}
    .t2-b2cchg .b2cl .b2cwho{font-weight:800;color:#C2410C;white-space:nowrap}
    .t2-b2cchg.k-r .b2cl .b2cwho{color:#B91C1C}.t2-b2cchg.k-n .b2cl .b2cwho{color:#1D4ED8}
    .t2-b2cchg .b2cl .b2cf{white-space:nowrap;color:#1F2430}
    .t2-b2cchg .b2cl .b2cf s{color:#9CA3AF}.b2cl .b2cf b{font-weight:800}
    .t2-b2cchg .b2cl .b2cf .k{font-size:9.5px;text-transform:uppercase;letter-spacing:.04em;color:#6B7390;font-weight:700;margin-right:4px}
    .t2-b2cchg .b2cl .b2csep{color:#D1D5DB}
    .t2-b2cchg .b2cl .b2cw{color:#92400E;background:#FEF3C7;border-radius:6px;padding:1px 7px;font-weight:700;white-space:nowrap}
    .t2-b2cchg .b2cl .b2cok{margin-left:auto;background:#0F6E56;color:#fff;border:0;border-radius:7px;padding:4px 11px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap}
    .t2-b2cchg .b2cl .b2cok:hover{background:#0B5A46}
    .bt-b2cbtn{margin-left:auto;display:inline-flex;align-items:center;gap:6px;background:#F97316;color:#fff;border:0;border-radius:999px;padding:5px 12px;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit;box-shadow:0 0 0 3px rgba(249,115,22,.28);white-space:nowrap}
    .bt-b2cbtn i{font-style:normal;background:#fff;color:#C2410C;border-radius:999px;padding:0 7px}
    /* §b2cChipFit (2026-10-13) · owner ส่งภาพปุ่ม "B2C changes" ทับ LOVE ANDAMAN กลางแถววันที่ · "ตรวจหน่อย"
       ปุ่มนี้กับปุ่ม Classic/Compact (.btc-tg) ต่างมี margin-left:auto · ที่ว่างถูกแบ่งครึ่ง ปุ่มนี้เลยลอยมากลางแถว
       ให้ปุ่มสลับมุมมองเกาะติดขวาของปุ่มนี้แทน · ทั้งคู่ไปอยู่ชิดขวาด้วยกัน
       ชื่อกลางแถวยังทับได้ตอนจอแคบ (เจอที่ 1280 ทับปุ่ม › ของวันที่อยู่แล้วตั้งแต่ก่อน) · btBrandFit ซ่อนเมื่อชนกัน */
    .bt-hdtop .bt-b2cbtn ~ .btc-tg{margin-left:10px}
    .bt-brand.bt-brand-off{visibility:hidden}
    .t2-mtbl tr.t2-vsrow.t2-row>td{border-bottom:1px dashed #B3DAE6}
    .t2-mtbl tr.t2-vsrow.t2-row>td:first-child{box-shadow:inset 4px 0 0 #0E7490}
    table.t2-mtbl tr.t2-vsrow.t2-row:hover td{background:#EDF8FB;cursor:default}
    .t2-vsrow .vstag{display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.04em;
      background:#0E7490;color:#fff;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-vsrow .vswho{font-weight:700;color:#0A5468}
    .t2-vsrow .vskind{display:inline-block;font-size:10px;font-weight:700;background:#fff;
      border:1px solid #B3DAE6;color:#0A5468;border-radius:5px;padding:1px 7px;margin-left:6px;
      vertical-align:middle;white-space:nowrap}
    .t2-vsrow .vsseat{display:inline-block;font-size:10px;font-weight:800;background:#FFF3DC;
      border:1px solid #EBD3A3;color:#8A5A12;border-radius:5px;padding:1px 7px;margin-left:5px;
      vertical-align:middle;white-space:nowrap}
    /* §grpDrag · ที่จับลากหัวกรุ๊ป · จาง ๆ จนกว่าจะเอาเมาส์เข้าไป จะได้ไม่แย่งสายตา */
    tr[data-grp] .grp-grab{display:inline-block;cursor:grab;user-select:none;letter-spacing:-2px;
      font-size:13px;line-height:1;color:#B6B3AA;padding:2px 3px;border-radius:4px;flex:none}
    tr[data-grp]:hover .grp-grab{color:#6A6A64;background:rgba(0,0,0,.05)}
    tr[data-grp] .grp-grab:active{cursor:grabbing}
    tr.grp-dragging>td{opacity:.45}
    tr.grp-dropinto>td{box-shadow:inset 0 3px 0 #0F6E56 !important}
    /* §vgBar · แถบรถ (โหมดจัดรถ) · ชุดเดียวทุกมุมมอง */
    tr.vgb>td{padding:0 !important}
    tr.vgb .vgb-in{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;min-height:40px;padding:6px 12px 6px 10px;box-sizing:border-box;
      box-shadow:inset 4px 0 0 var(--vc);font-size:12px;line-height:1.2;white-space:nowrap;color:#1B2A55}
    tr.vgb .vgb-ic{flex:none;display:block}
    tr.vgb .vgb-g{flex:none;min-width:70px;height:24px;padding:0 10px;border-radius:8px;background:var(--vc);color:#fff;font-weight:800;font-size:12px;
      display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}
    tr.vgb .vgb-n{flex:none;width:136px;display:inline-flex;align-items:center;gap:8px;overflow:hidden}
    tr.vgb .vgb-cap{position:relative;display:inline-flex;align-items:baseline;gap:1px;font-family:'DM Mono',monospace;padding-bottom:5px;top:2px;color:var(--vc)}
    tr.vgb .vgb-cap b{font-size:14px;font-weight:500}
    tr.vgb .vgb-cap i{font-style:normal;font-size:11px;color:#8d8b83}
    tr.vgb .vgb-cap em{position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:2px;background:rgba(27,42,85,.13);overflow:hidden}
    tr.vgb .vgb-cap s{display:block;height:100%;background:var(--vc);border-radius:2px}
    tr.vgb .vgb-cap.over{color:#A32D2D} tr.vgb .vgb-cap.over s{background:#A32D2D}
    tr.vgb.off .vgb-cap{color:#B4392B}
    tr.vgb .vgb-bk{font-size:11px;color:#7d7b74;overflow:hidden;text-overflow:ellipsis}
    tr.vgb .vgb-f{flex:none;height:28px;box-sizing:border-box;border-radius:8px;background:#fff;box-shadow:0 0 0 1px rgba(27,42,85,.12);
      display:inline-flex;align-items:center;gap:6px;padding:0 8px;color:#1B2A55;overflow:hidden}
    tr.vgb .vgb-f>.vgb-ic{opacity:.55}
    tr.vgb .vgb-f select,tr.vgb .vgb-f input{border:0 !important;outline:0;background-color:transparent !important;box-shadow:none !important;
      font-family:inherit;font-size:12px !important;color:inherit;height:26px !important;padding:0 !important;margin:0;min-width:0;border-radius:0 !important}
    tr.vgb .vgb-f select{-webkit-appearance:none;appearance:none;cursor:pointer;flex:1 1 auto;width:100%;text-overflow:ellipsis;padding-right:15px !important;
      background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%238a8f9c' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 1px center !important}
    tr.vgb .vgb-f input::placeholder{color:#a5a39b}
    tr.vgb .vgb-f.v{width:236px}
    tr.vgb .vgb-f.v.sel{box-shadow:0 0 0 1.5px var(--vc)} tr.vgb .vgb-f.v.sel select{font-weight:700}
    tr.vgb .vgb-f.v.need{box-shadow:0 0 0 1.5px #D9534A;color:#B4392B} tr.vgb .vgb-f.v.need>.vgb-ic{opacity:1}
    tr.vgb .vgb-f.v.need select{font-weight:700} tr.vgb .vgb-f.v.need option{color:#1B2A55;font-weight:400}
    tr.vgb .vgb-f.t{width:114px} tr.vgb .vgb-f.t input{width:100%;font-family:'DM Mono',monospace}
    tr.vgb .vgb-f.r{width:150px} tr.vgb .vgb-f.r select{color:#8d8b83}
    tr.vgb .vgb-f.r.set{box-shadow:0 0 0 1.5px #C7B8E8} tr.vgb .vgb-f.r.set select{color:#534AB7;font-weight:700}
    tr.vgb .vgb-f.d input.dn{width:72px} tr.vgb .vgb-f.d input.dp{width:98px;font-family:'DM Mono',monospace}
    tr.vgb .vgb-f.d input.dl{width:78px;font-family:'DM Mono',monospace;color:#8a5500}
    tr.vgb .vgb-f.d .sep{flex:none;width:1px;height:13px;background:#d5dbe0}
    tr.vgb .vgb-f.d.dis{min-width:213px;background:transparent;box-shadow:none;border:1px dashed rgba(27,42,85,.2);color:#a9a7a0;font-size:11.5px}
    tr.vgb .vgb-act{flex:none;margin-left:auto;display:inline-flex;align-items:center;gap:6px}
    tr.vgb .vgb-b,tr.vgb .vgb-x,tr.vgb .vgb-seg{flex:none;height:28px;box-sizing:border-box;border:0;border-radius:8px;background:rgba(255,255,255,.85);
      box-shadow:0 0 0 1px rgba(27,42,85,.12)}
    tr.vgb .vgb-b{padding:0 10px;display:inline-flex;align-items:center;gap:5px;font-family:inherit;font-size:11.5px;font-weight:700;color:#3d5a66;cursor:pointer}
    tr.vgb .vgb-b.dis{opacity:.4;cursor:not-allowed}
    tr.vgb .vgb-seg{display:inline-flex;overflow:hidden}
    tr.vgb .vgb-seg>*{border:0;background:transparent;min-width:30px;height:28px;box-sizing:border-box;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;
      gap:4px;cursor:pointer;color:#55636b;font-family:inherit;font-size:11px;font-weight:700;border-radius:0}
    tr.vgb .vgb-seg>*+*{border-left:1px solid rgba(27,42,85,.12)}
    tr.vgb .vgb-seg>.up{color:#534AB7} tr.vgb .vgb-seg>.dis{opacity:.35;cursor:default}
    tr.vgb .vgb-x{width:28px;padding:0;margin:0 4px 0 2px;display:inline-flex;align-items:center;justify-content:center;color:#B4392B;cursor:pointer}
    tr.vgb .vgb-sv{flex:none;height:28px;border:0;border-radius:8px;padding:0 14px;background:#0F6E56;color:#fff;font-family:inherit;font-weight:700;font-size:12px;
      cursor:pointer;display:inline-flex;align-items:center;gap:5px}
    tr.vgb .vgb-b:not(.dis):hover,tr.vgb .vgb-x:hover,tr.vgb .vgb-seg>button:hover{background:#fff;filter:brightness(.97)}
    tr.vgb .vgb-sv:hover{filter:brightness(1.08)}
    tr.vgb .vgb-f:focus-within{box-shadow:0 0 0 2px var(--vc)}
    .t2-vsrow .vsleg{display:inline-block;font-size:10px;font-weight:800;border-radius:5px;
      padding:1px 7px;margin-left:6px;white-space:nowrap;vertical-align:middle}
    .t2-vsrow .vsnote{font-size:11.5px;font-style:italic;color:#57807F;display:block;
      max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .t2-vsrow .vsbtn{font-size:10px;font-weight:700;color:#0A5468;background:#fff;
      border:1px solid #B3DAE6;border-radius:6px;padding:3px 9px;cursor:pointer;
      font-family:inherit;white-space:nowrap}
    .t2-vsrow .vsbtn:hover{border-color:#0E7490;background:#F4FBFD}
    /* ══ §btLkCell · แถวที่นั่งที่ยังกันไว้ · เรียงตรงคอลัมน์จริง ══════════════
       เป็นแถวปกติ (t2-row) จะได้คอลัมน์ซ้ายแช่แข็งเหมือนแถวอื่นตอนเลื่อนแนวนอน
       เส้นประบอกว่ายังไม่ใช่แถวของคนจริง · ขีดสีเอเยนต์วาดเฉพาะช่องแรก */
    /* §lkTone (2026-10-02) · Lock ต้องเด่นกว่า Pending
       ของเดิมกลับกัน · ล็อกจริงเป็นครีมจาง ๆ ตัวเอียงสีเทา ส่วน Pending เป็นเหลืองอำพันเด่นกว่า
       ตอนนี้ล็อกจริง = พื้นอุ่นเข้มขึ้น ป้าย "กันไว้" ทึบสีแดงน้ำตาล (สีเดียวกับ 🔒 บนแถบโปรแกรม)
       Pending = เทาเส้นประทั้งชุด · ยังไม่ใช่ของจริงจึงไม่ควรแย่งสายตา */
    .t2-mtbl tr.t2-lrow.t2-row{background:#FFF4EE}
    .t2-mtbl tr.t2-lrow.t2-row>td{border-bottom:1px dashed #E7D8C6}
    .t2-mtbl tr.t2-lrow.t2-row>td:first-child{box-shadow:inset 4px 0 0 var(--lc,#9C9C95)}
    table.t2-mtbl tr.t2-lrow.t2-row:hover td{background:#FFEDE4;cursor:default}
    .t2-lrow .lkcode{font-family:'DM Mono',monospace;font-size:11px;font-weight:600;color:#A98F72}
    .t2-lrow .lkq{font-family:'DM Mono',monospace;font-size:15px;font-weight:800;color:var(--lci,var(--lc,#9C9C95))}
    .t2-lrow .lkhold{display:inline-block;font-size:10px;font-weight:700;color:#7A5A34;background:#fff;
      border:1px solid #E7D8C6;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-lrow .lkwho{display:inline-block;font-size:10.5px;font-weight:700;border-radius:5px;
      padding:3px 8px;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
      vertical-align:middle}
    .t2-lrow .lkwait{font-size:11.5px;font-style:italic;color:#9a8b78}
    /* เหตุผลของล็อกยาวได้ไม่จำกัด · ช่อง Special request กว้าง 118px ตัดท้ายด้วยจุดสามจุด
       ไม่งั้นข้อความถูกตัดกลางคำเฉย ๆ อ่านไม่รู้ว่ามีต่อ (ตัวเต็มอยู่ใน title) */
    /* ข้อความยาวได้ไม่จำกัด · ตัดท้ายตามความกว้างของช่องที่มันอยู่
       (Pickup กว้าง · Special request แคบ 118px) ไม่ใช่ตัวเลขตายตัวตัวเดียว
       ตัดท้ายด้วยจุดสามจุด ไม่งั้นถูกตัดกลางคำเฉย ๆ อ่านไม่รู้ว่ามีต่อ */
    .t2-lrow .lkclip{display:block;max-width:100%;overflow:hidden;
      text-overflow:ellipsis;white-space:nowrap}
    .t2-lrow .lkrule{font-size:10px;font-weight:700;background:#fff;border:1px solid #E7D8C6;
      color:#7A5A34;border-radius:5px;padding:2px 7px;white-space:nowrap}
    /* กรุ๊ปย่อยขึ้นเป็นตัวนับ · เจ้าเดียวมีได้หลายกรุ๊ป กางหมดแล้วบรรทัดเดียวไม่พอ */
    .t2-lrow .lkkid{display:inline-block;font-size:9.5px;font-weight:700;color:#4A3FA0;
      background:#F3F2FB;border:1px solid #DAD6F5;border-radius:5px;padding:1px 6px;
      margin-left:5px;cursor:help;vertical-align:middle;white-space:nowrap}
    /* ปุ่มจัดการอยู่ช่องเดียวกับปุ่ม VC ของแถวคนจริง · ขนาดเท่ากันตาจะได้ไม่สะดุด */
    .t2-lrow .lkgo{font-size:10px;font-weight:700;color:#7A5A34;background:#fff;
      border:1px solid #E7D8C6;border-radius:6px;padding:3px 8px;cursor:pointer;
      font-family:inherit;white-space:nowrap}
    .t2-lrow .lkgo:hover{border-color:#B7946A;background:#FFFDFA}
    /* §lkNoAuto · เลยกำหนดปล่อยแต่ที่นั่งยังกันอยู่ · ต้องสะดุดตากว่ากติกาปกติ */
    .t2-lrow .lkrule.lkover{background:#FDECEA;border-color:#F5C9C4;color:#A32D2D}
    .t2-lrow .lkgo.lkrel{color:#A32D2D;background:#FDECEA;border-color:#F5C9C4;margin-right:4px}
    .t2-lrow .lkgo.lkrel:hover{border-color:#D98A82;background:#FFF5F4}
    /* §bkLockMf · ช่องปุ่มกว้าง 48px แต่ padding ของช่องกินไปข้างละ 9px เหลือ 30px
       ปุ่ม "จัดการ" กว้าง 47px จึงถูกตัดขอบขวามาตลอด ทั้งแถวล็อกที่นั่งและแถวเรือ
       ถอด padding ของช่องนี้ออก และถ้ามีสองปุ่มให้ซ้อนกันลงมา ไม่ใช่ล้นออกข้าง */
    .t2-mtbl .t2-lrow td.lkact{padding:3px 0}
    /* §lkPend · ล็อกที่รอที่ว่าง · เส้นประ สีเหลืองอำพัน = ยังไม่ใช่ของจริง */
    .t2-lrow .lkhold{color:#fff;background:#8E2B18;border-color:#8E2B18}
    .t2-lrow .lkcode{color:#8E2B18;font-weight:700}
    .t2-lrow .lkpd{display:inline-block;margin-left:6px;font-size:10px;font-weight:700;color:#64748B;background:#F4F5F7;
      border:1px dashed #C3CAD5;border-radius:6px;padding:1px 6px;white-space:nowrap}
    .t2-lrow .lkq.z{color:#C3CAD5}
    .t2-lrow .lkhold.lkpdh{color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5}
    .t2-lrow .lkgo.lkpdgo{background:#0F6E56;border-color:#0F6E56;color:#fff}
    .t2-lrow .lkkid.pd{color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5}
    .t2-mtbl tr.t2-lpend.t2-row{background:#FAFAFB}
    .t2-mtbl tr.t2-lpend.t2-row>td{border-bottom:1px dashed #D5DAE2}
    .t2-mtbl tr.t2-lpend.t2-row>td:first-child{box-shadow:inset 4px 0 0 #C3CAD5}
    table.t2-mtbl tr.t2-lpend.t2-row:hover td{background:#F4F5F7}
    .t2-lpend .lkcode{color:#94A3B8;font-weight:600}
    .t2-lpend .lkwho{opacity:.6}
    .t2-pband .plk{color:#fff;background:#8E2B18;border-color:#8E2B18}
    .t2-pband .plk.ppd{color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5}
    .t2-lrow td.lkact .lkgo{display:block;margin:2px auto;padding:3px 5px}
    /* ป้ายบนใบที่ดึงที่นั่งมาจากล็อก · สีของเจ้าของล็อก ตามรอยกลับได้ว่ามาจากโควตาใคร */
    .t2-drawn{display:inline-block;font-size:9px;font-weight:800;border-radius:5px;
      padding:1px 6px;margin-left:6px;vertical-align:middle;white-space:nowrap}
    .t2-zdot{width:8px;height:8px;border-radius:50%}
    .t2-zn{font-size:12px;font-weight:700}
    .t2-zc{font-size:11px;color:var(--ink-soft);font-family:'DM Mono',monospace}
    /* ══ §btScroll · ตัวเลื่อนเดียวสำหรับทั้งวัน ═════════════════════════════
       ก่อนหน้านี้ให้ตารางของ "แต่ละทริป" มีกล่องเลื่อนของตัวเอง · วันที่มีหลายทริป
       เลยมีตัวเลื่อนหลายตัวซ้อนกับตัวเลื่อนของหน้า · พอไถหน้าลงมา กล่องของทริปที่ 2
       เลื่อนตามหน้าไปทั้งกล่อง หัวตารางที่ตรึงกับกล่องจึงหลุดออกนอกจอ
       เห็นตารางที่ไม่มีหัวคอลัมน์ · แถมพอไถในกล่องจนสุดแล้วหน้าไม่ไถต่อ (รู้สึกค้าง)

       ของใหม่: ทั้งวันอยู่ในกล่องเดียว (.t2-wrap) · หน้าไม่เลื่อน กล่องเลื่อนแทน
       หัวตารางของทุกทริปตรึงกับกล่องนี้ ไถผ่านทริปไหนหัวของทริปนั้นขึ้นมาแทนเอง
       คอลัมน์ซ้ายที่แช่แข็งไว้ก็เกาะกล่องนี้ ทุกทริปเลื่อนแนวนอนพร้อมกัน           */
    .t2-tblscroll{overflow:visible;position:relative;z-index:0}
    /* §btScroll · border-collapse:collapse ทำให้ position:sticky บน th ไม่ทำงาน
       (หัวตารางไถหายไปทั้งที่ตั้ง sticky ไว้) · ต้องเป็น separate + border-spacing:0
       เหมือนที่ตารางเช็คอินรถ/หน้าท่าใช้อยู่ · เส้นขอบวาดที่ td/th อยู่แล้วจึงไม่ซ้อน */
    table.t2-mtbl{border-collapse:separate;border-spacing:0;width:100%;min-width:1180px;font-size:12px}
    /* §btAlign · เฉพาะตารางที่มี colgroup · ตารางอื่นที่ใช้ .t2-mtbl ร่วมกันไม่กระทบ */
    table.t2-mtbl.t2-fixed{table-layout:fixed}
    /* §baCellFit · โหมดจัดเรือ คอลัมน์ Boat เกาะขอบขวาของตาราง · ตารางกว้างกว่าจอเป็นปกติ
       คอลัมน์ที่กำลังทำงานอยู่จึงต้องเห็นเสมอ ไม่ต้องปัดไปขวาสุดก่อนทุกครั้ง (เหมือนสามคอลัมน์แรกที่เกาะซ้าย) */
    table.t2-mtbl td.t2-bst{position:sticky;right:0;z-index:6;box-shadow:-2px 0 0 #B9CDE3,-10px 0 12px -10px rgba(20,40,70,.28)}
    table.t2-mtbl th.t2-bst{right:0;z-index:37;box-shadow:inset 0 -2px 0 #C4B2B2,-2px 0 0 #B9CDE3}
    /* §btAlign · กันเนื้อหาล้นข้ามไปทับช่องข้าง · fixed ไม่ขยายช่องตามเนื้อหาอีกแล้ว
       ถ้าตั้งแคบไป ตัวหนังสือจะทะลุออกไปบนช่องถัดไป อ่านปนกันสองคอลัมน์
       ตัดให้อยู่ในช่องตัวเอง เสียหายที่เดียวดีกว่าเสียสองที่ · เทสข้อ 5 จับช่องที่แคบไปให้เอง */
    table.t2-mtbl.t2-fixed td,table.t2-mtbl.t2-fixed th{overflow:hidden}
    /* §t2Hdr · หัวตารางเดิมเป็นเทาอ่อน 9px บนพื้นขาว · จางกว่าเนื้อตารางที่มันกำกับอยู่
       ตารางนี้กว้างกว่าจอต้องเลื่อนแนวนอน คนเลื่อนไปกลางตารางแล้วไม่รู้ว่าคอลัมน์ไหนคืออะไร
       ทำเป็นพื้นทึบ · sticky อยู่แล้ว พอเลื่อนลงหัวยังติดอยู่และอ่านออก
       §btHdr (2026-09-04) · เดิมเป็นน้ำเงินกรมท่า ซึ่งเป็นสีเดียวในหน้าที่ไม่เข้าชุด
       หลังทำหัวหน้าใหม่เป็นโทนอุ่น (ทราย/ชมพูตามสีโปรแกรม) · เปลี่ยนเป็นทรายเข้ม
       ยังทึบและอ่านออกเหมือนเดิม แต่ไม่ตัดกับหน้าเป็นแถบดำกลางจอ */
    table.t2-mtbl th{text-align:left;font-size:9.5px;font-weight:800;color:#4A3C3C;text-transform:uppercase;letter-spacing:.05em;padding:8px 10px;white-space:nowrap;position:sticky;top:var(--t2-head-top,0px);z-index:35;background:#EDE6E6;box-shadow:inset 0 -2px 0 #C4B2B2}
    /* §btHdr · เส้นแบ่งคอลัมน์ · ตารางกว้างมาก ไม่มีเส้นตั้งแล้วตาไล่ข้ามคอลัมน์หลุด */
    /* §btCell · ของเดิมเว้นบน-ล่างช่องละ 13px · พอป้ายในช่องลูกค้าตกเป็นสองบรรทัด
       แถวสูงเกือบ 60px เห็นได้ 8 แถวต่อจอ · ลดเหลือ 6px ตามที่วางไว้ใน mockup
       ตัวหนังสือขยับขึ้นเป็น 12.5px ชดเชยความแน่น ไม่ให้อ่านยากลง */
    table.t2-mtbl td{padding:6px 9px;border-bottom:1px solid #DCE1E8;border-right:1px solid #E8EBEF;vertical-align:middle;white-space:nowrap;font-size:12.5px}
    table.t2-mtbl td:last-child{border-right:0}
    /* ══ §btFreeze (2026-09-04) · แช่แข็งสามคอลัมน์ซ้าย ═══════════════════════
       ตารางกว้าง 1,585-1,850px แต่จอให้พื้นที่จริง ~1,438px จึงต้องเลื่อนไปขวา
       เพื่อดู Pay / Total / Boat · พอเลื่อนแล้วไม่รู้ว่ากำลังดูแถวของใครอยู่
       ตรึง Voucher · Agency · ลูกค้า ไว้กับที่ (วิธีเดียวกับเช็คอินรถ/หน้าท่าใช้อยู่)

       ช่องที่ตรึงต้องมีพื้นทึบ ไม่งั้นแถวข้างหลังทะลุขึ้นมาตอนเลื่อน
       แต่แถวมีสีของตัวเองอยู่แล้ว (เรือ / กรุ๊ป / ยกเลิก / No-show / ที่เลือกไว้)
       จะทาขาวทับไม่ได้ · ให้ tr มีพื้นขาวเป็นค่าตั้งต้น แล้ว td รับสีของแถวมาแทน
       ความจำเพาะต่ำกว่ากฎ hover เดิม (0,2,2 < 0,3,3) hover จึงยังทับได้เหมือนเดิม */
    .t2-mtbl tr.t2-row{background:#fff}
    .t2-mtbl tr.t2-row>td{background:inherit;background-clip:padding-box}
    .t2-mtbl tr.t2-row>td:nth-child(-n+3),
    .t2-mtbl thead th:nth-child(-n+3){position:sticky;z-index:12}
    .t2-mtbl thead th:nth-child(-n+3){z-index:36}
    .t2-mtbl tr.t2-row>td:nth-child(1),.t2-mtbl thead th:nth-child(1){left:0}
    .t2-mtbl tr.t2-row>td:nth-child(2),.t2-mtbl thead th:nth-child(2){left:var(--t2-fz1,112px)}
    .t2-mtbl tr.t2-row>td:nth-child(3),.t2-mtbl thead th:nth-child(3){left:var(--t2-fz2,254px)}
    /* เส้นหนาบอกขอบของส่วนที่ตรึง · ไม่งั้นตาแยกไม่ออกว่าตรงไหนหยุดเลื่อน */
    .t2-mtbl tr.t2-row>td:nth-child(3),.t2-mtbl thead th:nth-child(3){
      border-right:2px solid #C3CCD8;box-shadow:3px 0 6px -3px rgba(15,23,42,.18)}
    /* เนื้อในแถบคาด (โซน / คันรถ / กรุ๊ป / เรือ) เกาะซ้ายไว้ด้วย
       เลื่อนไปขวาสุดก็ยังอ่านออกว่าแถวพวกนี้อยู่ใต้โซนไหน คันไหน */
    .t2-mtbl tr>td[colspan]>div{position:sticky;left:0;
      width:-moz-max-content;width:max-content;max-width:100%}
    table.t2-mtbl tr.t2-row:hover td{background:#fcfcfd;cursor:pointer}
    .t2-mtbl .t2-c,.t2-mtbl th.t2-c{text-align:center}
    /* §btCell · AD/CHD/INF/FOC เป็นฟอนต์ความกว้างเท่ากัน หลักจะได้ตรงกันทั้งคอลัมน์ */
    .t2-mtbl td.t2-c{font-family:'DM Mono',ui-monospace,monospace}
    .t2-mtbl .t2-r,.t2-mtbl th.t2-r{text-align:right}
    .t2-mono{font-family:'DM Mono',monospace}
    /* §btTimeWrap (2026-09-28) · ช่องเวลามีสองแบบ · ช่วงเวลา "07:45-08:00"
       กับข้อความของท่า "Before 08:30 at pier" (โซน No Transfer · ลูกค้ามาเอง)
       ทุกช่องในตารางนี้เป็น nowrap หมด ข้อความยาวจึงถูกตัดเหลือ "Before 08:30 at p"
       ตัดทิ้งคือเสียใจความ· "at pier" คือส่วนที่บอกว่าไม่มีรถไปรับ
       ให้ตกบรรทัดแทน · ไม่ต้องขยายคอลัมน์ และไม่มีข้อความไหนหาย */
    .t2-mtbl td.t2-tm{white-space:normal;line-height:1.25}
    .t2-dim{color:var(--ink-faint)}
    .t2-agency{font-weight:600;color:#0f7a5a;white-space:nowrap;display:inline-block;max-width:130px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
    /* overflow-wrap:anywhere ทำให้ min-content ของช่องนี้เหลือ 1 ตัวอักษร → พอตารางถูกบีบ ชื่อโรงแรมถูกหั่นกลางคำ
       ("Novot / el Kamal / a Beach") · break-word ตัดที่ช่องว่างก่อน จะหั่นกลางคำเฉพาะคำที่ยาวเกินช่องจริงๆ */
    /* §t2Hdr · สามช่องนี้คือของที่คนจัดรถต้องอ่านทุกแถว (ไปรับที่ไหน ห้องอะไร โซนไหน)
       เดิมเป็นตัวปกติสีเดียวกับทุกคอลัมน์ เลยกลืนไปกับ voucher/agency ที่อ่านนาน ๆ ครั้ง */
    /* §pickW · 230px รับได้ ~32 ตัวอักษรต่อบรรทัด · วัดจากชื่อจริง 2,711 ใบ (791 ชื่อไม่ซ้ำ)
       มี 446 ใบ (16%) ที่ยาวเกินจนตกบรรทัด · ยาวเฉลี่ย 25 ตัว p90 34 ตัว ยาวสุด 68 ตัว
       ขยับเป็น 320px (~45 ตัว) เหลือตกบรรทัดแค่ 2% · ที่ได้มาจากการบีบ Special request ข้างล่าง */
    /* §pickW · max-width บน span อย่างเดียวไม่พอ · ตารางเป็น auto layout
       ความกว้างคอลัมน์คิดจาก min-content ของเนื้อใน ซึ่งของ span ที่ตัดคำได้ = min-width (96px)
       คอลัมน์เลยยุบเหลือ 96px แล้วชื่อตกบรรทัดทั้งที่ max-width ตั้งไว้ 320
       ต้องบังคับที่ th/td ของคอลัมน์นั้นตรง ๆ
       ลองวัด 3 วันจริง: 240px เหลือตกบรรทัด 7/31 · 270px เหลือ 2/31 · 300px เหลือ 1/31
       เลือก 270 เพราะจาก 270→300 ได้เพิ่มแค่แถวเดียว แต่จ่ายความกว้างอีก 30px
       วันที่มี 31 แถว: สูง 3,100 → 2,624px (-15%) · กว้าง 1,585 → 1,743px */
    /* §btCols · จุดรับตัดเป็น 2 บรรทัดได้อยู่แล้ว · 270 → 196 คืนที่ให้ตาราง 74px */
    .t2-mtbl th.t2-pk,.t2-mtbl td.t2-pk{min-width:196px;max-width:196px}
    /* §rtFt · ป้ายรถกลับลอยใต้ชื่อโรงแรม · ไม่ดันแถว · ยาวเกินตัด … ชี้กางเต็ม */
    /* §rtFt2/§rtFt3 · เม็ดป้ายรถกลับ (z 20: อยู่เหนือแถบกรุ๊ปถัดไป · ใต้หัวตารางที่ตรึง) ลอยใต้ชื่อจุดส่งในช่อง Send back · ทึบ ตัวขาว เงาเบา เหมือนป้ายล็อก */
    .t2-mtbl td.t2-sbk{position:relative;overflow:visible}
    .t2-mtbl td.t2-sbk .t2-rtft{position:absolute;left:9px;top:calc(100% - 10px);z-index:20;display:inline-flex;align-items:center;gap:4px;font-size:9.5px;line-height:15px;font-weight:700;color:#fff;border-radius:8px;padding:0 7px;white-space:nowrap;max-width:calc(100% - 18px);overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 5px rgba(15,27,61,.22)}
    .t2-mtbl td.t2-sbk .t2-rtft:hover{max-width:none;z-index:30;box-shadow:0 4px 14px rgba(2,10,30,.25)}
    /* §rtFtClassic (2026-11-10) · owner "ดู" (Classic · ป้าย กลับคันเดิม ✓ / กลับ ลมใต้2 โดนตัดครึ่งที่ขอบล่างของแถว)
       มุมมอง Classic แถวสูง ~80px และช่องถูกตัด overflow · ป้ายที่ห้อยขอบล่างเลยเหลือครึ่งบน
       Classic มีที่พอ วางป้ายต่อใต้ชื่อจุดส่งในช่องเลย แบบเดียวกับป้าย ⚠ ยังไม่จัดรถกลับ · Layer/Compact (body.btc) ยังลอยเหมือนเดิม */
    body:not(.btc) .t2-mtbl td.t2-sbk .t2-rtft{position:static;display:flex;width:fit-content;margin-top:4px;box-shadow:none}
    /* §btGap · จุดรับ / โซน / ห้อง ไม่ต้องมีพื้นชิป · มีเส้นแบ่งคอลัมน์แล้ว
       ตาแยกค่าออกจากช่องข้าง ๆ ได้อยู่ · ชิปซ้อนอีกชั้นทำให้ตารางลาย */
    .t2-pickcell{display:inline-block;max-width:190px;min-width:80px;white-space:normal;overflow-wrap:break-word;line-height:1.3;vertical-align:middle;font-weight:700;font-size:12.5px;color:#26303F}
    /* ══ §btCols · บีบคอลัมน์ให้ตารางแคบลง ═══════════════════════════════════
       ตารางกว้าง 2,228px แต่จอ 1800px ให้พื้นที่จริงแค่ 1,438px จึงต้องเลื่อนซ้ายขวา
       ตลอด และกล่องเลื่อนนั้นกลืน position:sticky (แกนหนึ่งไม่ใช่ visible อีกแกน
       กลายเป็น auto ตาม) หัวตารางจึงตรึงกับหน้าไม่ได้
       ตัวที่กินเกินจำเป็น: ช่องชื่อลูกค้า 377px (ป้ายทั้งหมดอยู่บรรทัดเดียวกับชื่อ)
       จุดรับ 270px · โซน 212px · Agency 172px — บีบลงโดยให้ป้ายตกบรรทัดแทน  */
    .t2-mtbl td.t2-cu,.t2-mtbl th.t2-cu{max-width:210px;width:210px}
    .t2-mtbl td.t2-cu{white-space:normal;line-height:1.5}
    .t2-mtbl td.t2-ag,.t2-mtbl th.t2-ag{max-width:196px;width:196px;overflow:hidden}   /* §agTab3 · เดิม 142 · ป้าย Love Andaman แบบหัวอีเมลต้องการที่ */
    /* §agTab4 · owner "ปรับให้มันเข้ากับ Compact ได้ไหม ตัวโลโก้" · Compact เอเยนต์อื่นเป็นแถบสี + ชื่อ ไม่มีกรอบ
       ป้าย B2C จึงถอดกรอบ/เงา · แผ่นกรมท่าเล็กลงเป็นไอคอน 20px แทนแถบสี · ชื่อใช้ฟอนต์/สีเดียวกับชื่อเอเยนต์อื่น · ไม่มีคำขวัญ */
    body.btc #view-booking td.t2-ag .la-agtab{border:0!important;box-shadow:none!important;border-radius:0!important;margin:0!important;padding:5px 8px 5px 1px!important;gap:7px!important;max-width:none!important}
    body.btc #view-booking td.t2-ag .la-agtab>span:first-child{width:20px!important;height:20px!important;border-radius:4px;background-size:cover!important}
    /* §btcJump · owner ปรับช่อง Agency ของ Compact กลับเป็น 150px (e51bc9a) · 12.5px ยาว 119px แต่มีที่ 113px ตัว N ท้ายโดนตัด
       ลดเป็น 11.5px ระยะตัวอักษร .03em (~108px) · เผื่อฟอนต์เครื่องอื่นกว้างกว่า ใส่ … ไว้แทนการตัดกลางตัว */
    body.btc #view-booking td.t2-ag .la-agtab b{font-family:inherit!important;font-weight:800!important;font-size:11.5px!important;line-height:1.2!important;letter-spacing:.03em!important;color:#0F1B3D!important;overflow:hidden;text-overflow:ellipsis}
    body.btc #view-booking td.t2-ag .la-agtab i{display:none!important}
    .t2-mtbl td.t2-zn,.t2-mtbl th.t2-zn{max-width:116px;width:116px}
    .t2-mtbl th.t2-vc{width:104px}
    .t2-upgfrom{display:block;width:max-content;max-width:100%;box-sizing:border-box;font-size:10px;font-weight:800;color:#4A1D6E;background:#F4E8FB;border:1px solid #D9CFFA;border-radius:6px;padding:1px 7px;margin:0 0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    /* §upgPromise · สัญญาลูกค้า = เขียวน้ำทะเล + ดาวเหลืองลอยมุมซ้ายบน · แถวพื้นเขียวจาง (ไม่ทับแถวที่มีสีอื่นอยู่แล้ว) */
    .t2-upgfrom.pr{position:relative;overflow:visible;color:#115E59;background:#CCFBF1;border-color:#5EC9BB;padding-left:12px;margin-left:9px;margin-top:9px}
    .t2-upgfrom.pr .st{position:absolute;left:-8px;top:-9px;font-style:normal;font-size:15px;line-height:1;color:#FACC15;text-shadow:0 1px 0 #B45309,0 2px 4px rgba(180,83,9,.45);transform:rotate(-12deg)}
    .t2-row.t2-upgpr:not([style]) > td{background:#F0FDFA}
    .t2-note.t2-upgnote{color:#4A1D6E;font-weight:700}
    /* §upgPayFt · เม็ด Free Upgrade ลอยขอบล่างช่อง Pay (แบบ §rtFt) */
    .t2-mtbl tr.t2-row>td.t2-pyc,body.btc #view-booking tr.t2-row>td.t2-pyc{position:relative;overflow:visible!important}
    .t2-upgpay.fl{position:absolute;left:8px;top:calc(100% - 10px);z-index:20;display:inline-flex;align-items:center;gap:3px;font-size:9.5px;line-height:15px;font-weight:700;color:#fff;border-radius:8px;padding:0 7px;white-space:nowrap;box-shadow:0 2px 5px rgba(15,27,61,.22);cursor:help}
    .t2-upgpay.fl:hover{z-index:30;box-shadow:0 4px 14px rgba(2,10,30,.25)}
    .t2-lead{font-weight:700;white-space:nowrap;display:inline-block;max-width:190px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
    .t2-vch{display:inline-block;max-width:min(96px,100%);overflow:hidden;text-overflow:ellipsis;vertical-align:middle}   /* §btClip */
    /* ══ §btClip (2026-10-01) · กติกาการตัดข้อความในตารางนี้ ═════════════
       ผู้ใช้ส่งภาพมา · "ดูเรื่องการตัดคำให้หน่อยนะ"
       ข้อความหลายช่องถูกตัดกลางคันโดยไม่มีอะไรบอกว่าถูกตัด
       (nowrap + overflow:hidden แต่ไม่มี text-overflow) และไม่มีทางเห็นของเต็ม

       สองข้อที่ใช้กับทุกช่องในตารางนี้
         1. ตัดได้ แต่ต้องมีจุดไข่ปลา + title เสมอ · คนอ่านต้องรู้ว่ายังมีต่อ และตามต่อได้
         2. ตัวเลขเงินห้ามตัดเด็ดขาด · "ค้าง ฿3,200" ที่เหลือ "ค้าง ฿3" คือเลขคนละตัว
            ให้ตกบรรทัดแทน และมัดคำกับตัวเลขไว้ด้วยกันแยกบรรทัด                        */
    .t2-zonetag{max-width:100%;overflow:hidden;text-overflow:ellipsis;display:inline-block;vertical-align:middle}
    .t2-agf,.t2-mtbl td.t2-ag .agf{max-width:192px}
    .t2-leadonly{font-size:10px;margin-left:4px}
    .t2-nxt{display:inline-flex;align-items:center;gap:3px;max-width:150px;font-size:10px;font-weight:700;line-height:1.5;color:#185FA5;background:#EEF4FB;border:1px solid #D3E2F3;border-radius:5px;padding:0 5px;margin-left:5px;white-space:nowrap;cursor:pointer;vertical-align:1px}
    .t2-nxt i{font-style:normal}
    .t2-nxt span{overflow:hidden;text-overflow:ellipsis;min-width:0}
    .t2-cu .t2-leadonly{white-space:nowrap}
    .t2-cul2{display:flex;align-items:center;flex-wrap:nowrap;min-width:0;margin-top:2px}
    .t2-cul2>:first-child{margin-left:0}
    .t2-cul2 .t2-nxt{flex:0 1 auto;min-width:0;max-width:none}
    .t2-cul2 .t2-more,.t2-cul2 .t2-leadonly{flex:none}
    .t2-nxt:hover{background:#DFEBF8}
    /* §btBoatPick · ช่อง Boat เป็นปุ่มเลือกเรือ (นอกโหมดเรือ) · ดูเหมือนเดิม มีกรอบตอนชี้ */
    /* ไม่มีลูกศร · กรอบติดลบเท่า padding ชื่อเรือจึงได้ความกว้างเท่าเดิม ไม่ถูกตัดเพิ่ม · ชี้แล้วขึ้นกรอบฟ้าบอกว่ากดได้ */
    .t2-bpk{display:inline-flex;align-items:center;max-width:calc(100% + 7px);min-width:0;background:transparent;border:1px solid transparent;border-radius:8px;padding:2px 3px 2px 2px;margin:-3px -4px -3px -3px;font:inherit;color:inherit;cursor:pointer;text-align:left}
    .t2-bpk>span{min-width:0}
    .t2-bpk:hover{border-color:#9DBCE3;background:#F1F6FD}
    .t2-bpk.add{width:24px;height:22px;margin:0;padding:0;justify-content:center;border:1px dashed #9DBCE3;color:#185FA5;font-size:15px;font-weight:700;line-height:1;white-space:nowrap}
    .t2-bpk.add:hover{border-style:solid;background:#EAF2FC}
    /* §together · ป้าย Together + popup ลอย · สีต่อบุคกิ้ง (--tgc) */
    .t2-tog{display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:800;line-height:1.5;color:#fff;background:var(--tgc,#7C3AED);border-radius:5px;padding:0 6px;margin-left:5px;white-space:nowrap;cursor:pointer;vertical-align:1px;flex:none;letter-spacing:.02em;box-shadow:0 1px 2px rgba(15,27,61,.18)}
    .t2-cul2>.t2-tog:first-child{margin-left:0}
    /* §togFloat · owner "Popup ลอยเหมือน รถกลับ" · ป้ายลอยคร่อมเส้นบนของช่องลูกค้า มุมซ้าย (มุมขวาเป็นที่ของป้าย 🔒 ล็อก)
       ช่องลูกค้าเป็น sticky อยู่แล้ว จึงเป็นกรอบอ้างอิงให้ position:absolute ได้ ไม่ต้องตั้ง relative (ตั้งแล้วการตรึงคอลัมน์จะหลุด) */
    .t2-mtbl tr.t2-row>td.t2-tgcell{overflow:visible!important}
    .t2-tog.fl{position:absolute;top:-8px;left:6px;z-index:7;margin:0;font-size:9.5px;line-height:15px;padding:0 7px;border-radius:8px;box-shadow:0 2px 5px rgba(15,27,61,.2)}
    .t2-tog.fl:hover{font-size:10.5px;line-height:18px;top:-10px;padding:0 9px;border-radius:9px;z-index:8;filter:none}
    .t2-tog:hover{filter:brightness(1.08)}
    #t2-tog-pop{position:fixed;z-index:9000;display:none;width:280px;max-width:calc(100vw - 16px);background:#fff;border-radius:10px;box-shadow:0 8px 24px rgba(15,27,61,.2),0 0 0 1px rgba(15,27,61,.08);border-top:3px solid var(--tgc,#7C3AED);font-size:11.5px;color:#0F1B3D;overflow:hidden}
    #t2-tog-pop .tg-h{display:flex;align-items:center;gap:7px;padding:6px 10px;background:color-mix(in srgb,var(--tgc) 7%,#fff)}
    #t2-tog-pop .tg-chip{flex:none;font-size:9.5px;font-weight:800;color:#fff;background:var(--tgc);border-radius:5px;padding:0 6px;line-height:16px}
    #t2-tog-pop .tg-hd{display:flex;align-items:baseline;gap:6px;min-width:0}
    #t2-tog-pop .tg-hd b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #t2-tog-pop .tg-hd i{flex:none;font-style:normal;font-size:11px;color:#5B6478}
    #t2-tog-pop .tg-li{display:grid;grid-template-columns:16px 22px minmax(0,1fr) auto 32px;align-items:center;gap:5px;height:28px;padding:0 6px 0 10px;border-top:1px solid #EEF0F3}
    #t2-tog-pop .tg-li.here{background:color-mix(in srgb,var(--tgc) 6%,#fff);box-shadow:inset 3px 0 0 var(--tgc)}
    #t2-tog-pop .tg-ic{font-size:13px;line-height:1}
    #t2-tog-pop .tg-n{font-weight:800;text-align:right}
    #t2-tog-pop .tg-nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #t2-tog-pop .tg-m{font-size:10.5px;color:#5B6478;white-space:nowrap;max-width:110px;overflow:hidden;text-overflow:ellipsis}
    #t2-tog-pop .tg-here{font-size:9.5px;font-weight:800;color:var(--tgc);text-align:center}
    #t2-tog-pop .tg-go{width:22px;height:20px;border:1px solid color-mix(in srgb,var(--tgc) 40%,#fff);background:#fff;color:var(--tgc);font:inherit;font-size:14px;font-weight:800;line-height:1;border-radius:6px;padding:0;cursor:pointer}
    #t2-tog-pop .tg-go:hover{background:color-mix(in srgb,var(--tgc) 12%,#fff)}
    #view-booking tr.t2-splfl>td{animation:t2SplFl 1.6s ease-out}
    @keyframes t2SplFl{0%,35%{background:#FFF1B8}100%{background:transparent}}
    .t2-dep{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;font-style:normal !important;border-left:4px solid var(--c);padding-left:12px !important}
    .t2-depnm{font-weight:800;font-size:13px;color:#1A2A33}
    .t2-depmt{font-size:11.5px;color:#6B7785;font-family:'DM Mono',monospace}
    .t2-depb{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#1A2A33;background:#F1F4F7;border:1px solid #E1E6EC;border-radius:999px;padding:1px 9px}
    .t2-depb b{font:600 10.5px 'DM Mono',monospace;color:#6B7785}
    .t2-depno{font-size:11.5px;color:#8A8A82;font-style:italic}
    .t2-nxt b{font-weight:800;color:#5B7FA6}
    .t2-more{font-size:10px;border:1px solid var(--border);background:var(--bg);color:var(--ink-soft);border-radius:6px;padding:1px 7px;cursor:pointer;margin-left:5px;font-family:inherit}
    /* §tmBtn2 · ปุ่ม ตม. "ลอยมีเงา" ขนาดเล็ก · owner เลือกแบบ 1 แล้วขอเล็กลง */
    .t2-cul2 .t2-more.t2-tmgo{margin-left:0}
    .t2-more.t2-tmgo{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 7px 0 3px;border:0;border-radius:999px;background:#fff;font-size:10px;font-weight:800;white-space:nowrap;line-height:1;
      box-shadow:0 1px 2px rgba(20,35,63,.12),0 2px 6px rgba(20,35,63,.10);transition:box-shadow .15s,transform .15s}
    .t2-more.t2-tmgo:hover{box-shadow:0 2px 3px rgba(20,35,63,.14),0 6px 14px rgba(20,35,63,.16);transform:translateY(-1px)}
    .t2-more.t2-tmgo>span:first-child{font-size:8px;opacity:.55;margin-right:-1px}
    .t2-more.t2-tmgo .tmi{width:14px;height:14px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:8.5px;color:#fff;font-style:normal}
    .t2-more.t2-tmgo .tmc{font-family:'DM Mono',monospace;font-weight:500;font-size:10px;background:rgba(0,0,0,.06);border-radius:999px;padding:1px 6px;margin-left:1px}
    .t2-more.t2-tmgo[data-tm=zero]{color:#9B2C2C}.t2-more.t2-tmgo[data-tm=zero] .tmi{background:#C2410C}
    .t2-more.t2-tmgo[data-tm=miss]{color:#7A4A00}.t2-more.t2-tmgo[data-tm=miss] .tmi{background:#D97706}
    .t2-more.t2-tmgo[data-tm=ok]{color:#0F6E56}.t2-more.t2-tmgo[data-tm=ok] .tmi{background:#0F9B6E}
    /* §btFull2 (2026-11-26) · owner ดูผลรอบแรกแล้ว: "ต้องปรับดีไซน์ใหม่" (ป้ายยาวถูกตัด · ป้ายทริปต่อเนื่องกลายเป็นกล่องสูง · voucher ขึ้นสองบรรทัด)
       แถวเส้นทางระนอง (tr.t2-full) · ช่องลูกค้าเรียงเป็นชั้นคงที่: ชื่อเต็ม → [ปุ่ม ตม. x/y] [→ ทริปต่อเนื่อง บรรทัดเดียว] → แถบสถานะ 3 ช่อง ชื่อ EN · เลขบัตร · วันเกิด
       แถบสถานะ: เขียว ✓ = ครบทุกคน · แดง ✗N = ยังขาด N คน · ครบทั้งใบแล้วแถบนี้หายไป (ปุ่มขึ้น ✓ ครบ) · voucher บรรทัดเดียวไม่ตัด */
    .t2-row.t2-full .t2-vch{max-width:none;overflow:visible;text-overflow:clip;white-space:nowrap;font-size:.88em;letter-spacing:-.02em}   /* ย่อเล็กน้อยให้เลขเต็ม (เช่น LOV-0473026-1) อยู่ในช่องบรรทัดเดียว */
    .t2-row.t2-full .t2-lead{white-space:normal;max-width:none;overflow:visible;text-overflow:clip;display:inline;line-height:1.35}
    /* §btFull3 · บรรทัดสองของช่องลูกค้าอยู่แถวเดียว: [ปุ่ม ตม.] [เครื่องหมาย 6 ช่อง] [→ วัน] · ไม่ขึ้นบรรทัดใหม่ */
    .t2-row.t2-full .t2-cul2{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 7px;margin:4px 0 1px!important;max-width:none!important;overflow:visible!important}   /* wrap, not clip: the QR tag drops to its own line when the customer column is too narrow (new frontend 2026-11-28) */
    body.btc #view-booking tr.t2-row.t2-full>td.t2-cu .t2-cul2{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 7px;margin:4px 0 1px!important;max-width:none;overflow:visible}   /* มุมมอง Compact · ชนะกฎ inline-flex เดิม */
    .t2-row.t2-full .t2-nxt{max-width:none;margin-left:0;flex:none;overflow:visible}
    body.btc #view-booking tr.t2-row.t2-full>td.t2-cu .t2-cul2 .t2-nxt{flex:none;max-width:none;overflow:visible}
    .t2-tmmiss{display:inline-flex;align-items:center;gap:3px;flex:none}
    .t2-tmmiss:empty{display:none}
    .t2-tmmiss i{width:11px;height:11px;border-radius:3px;display:inline-block;box-sizing:border-box;cursor:help}
    .t2-tmmiss i:nth-child(3){margin-right:3px}
    .t2-tmmiss i.ok{background:#17A673}
    .t2-tmmiss i.no{background:#D8473C}
    .t2-tmmiss i.pt{background:linear-gradient(90deg,#E8A317 50%,transparent 50%);box-shadow:inset 0 0 0 1.5px #E8A317}
    .t2-tmmiss i.op{box-shadow:inset 0 0 0 1.5px #C3C9D4}
    /* §btNxVc (2026-11-26) · owner: ป้ายทริปต่อเนื่องโดนขอบช่องลูกค้าตัด (บรรทัดนั้นมี ตม. + 6 ช่อง + QR แล้ว) → "ไปตรง VC" · อยู่ใต้เลข VC ชี้/กดแล้วกล่องลอยเหมือนเดิม */
    .t2-vnx{margin-top:3px;line-height:1}
    .t2-vnx .t2-nxt{margin-left:0;max-width:none;overflow:visible;vertical-align:0}
    /* §tmQr · ป้าย QR (แถว + แถบโซน) · เลข VC ไฮไลต์ · ปุ่มในตารางกรอก */
    .t2-qr{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 5px;border-radius:5px;font:500 10px 'DM Mono',monospace;box-sizing:border-box;border:1px solid transparent;flex:none;white-space:nowrap;cursor:default}
    .t2-qr.ok{background:#E6F5EE;color:#0F6E56}
    .t2-qr.pt{background:#FDF3DC;color:#8A5A00}
    .t2-qr.no{border:1px dashed #B5BCC9;color:#5E6577}
    .t2-qrsum{margin-left:8px}
    .t2-row.t2-full .t2-vch.t2-vqr-ok{background:#E6F5EE;color:#0F6E56;font-weight:600;border-radius:5px;padding:2px 5px;margin-left:-5px}
    .t2-row.t2-full .t2-vch.t2-vqr-pt{background:#FDF3DC;color:#8A5A00;font-weight:600;border-radius:5px;padding:2px 5px;margin-left:-5px}
    .tm-qrb{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:26px;width:100%;min-width:0;box-sizing:border-box;border-radius:6px;font-size:11px;font-weight:700;font-family:inherit;cursor:pointer;border:1px dashed #B5BCC9;background:#fff;color:#5E6577;padding:0 4px;white-space:nowrap}
    .tm-qrb.on{border:1px solid #17A673;background:#E6F5EE;color:#0F6E56}
    .tm-qrb:disabled{cursor:default;opacity:.7}
    #bk-nxpop{display:none;position:fixed;z-index:9990;width:290px;max-width:calc(100vw - 16px);background:#fff;border:1px solid #E6E9EF;border-radius:12px;box-shadow:0 12px 34px rgba(20,35,63,.22);padding:10px 12px;font-size:12px;color:#14233F}
    #bk-nxpop h4{margin:0 0 6px;font-size:11px;letter-spacing:.04em;color:#5E6577;font-weight:700}
    #bk-nxpop .r{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #E6E9EF}
    #bk-nxpop .r b{font:500 11.5px 'DM Mono',monospace;min-width:44px}
    #bk-nxpop .r .t{flex:1;min-width:0;line-height:1.35}
    #bk-nxpop .r .t small{display:block;color:#5E6577;font:400 10.5px 'DM Mono',monospace}
    #bk-nxpop .go{font-size:10.5px;font-weight:700;color:#185FA5;white-space:nowrap;cursor:pointer}
    #bk-nxpop .go:hover{text-decoration:underline}
    #bk-nxpop .now{font-size:10px;font-weight:700;color:#5E6577;background:#F1F3F7;border-radius:4px;padding:1px 6px}
    .t2-more:hover{border-color:var(--coral);color:var(--coral)}
    .t2-zonetag{font-size:11px;font-weight:700;background:transparent;color:#2F4E77;border-radius:0;padding:0;white-space:nowrap}
    /* §zoneSlim · คอลัมน์ Zone แคบลงเหลือ 96 · ชื่อท่ายาว ("Grand Andaman Pier", "Visit Panwa Pier") ขึ้นสองบรรทัดแทนการตัด … */
    .t2-mtbl td .t2-zonetag{white-space:normal;line-height:1.25}
    .t2-zonepick{cursor:pointer;display:inline-block;max-width:100%;border-bottom:1px dashed transparent}
    .t2-zonepick:hover{border-bottom-color:#2F4E77}
    /* §t2Hdr · เลขห้องเป็นชิป · ตาจับได้ว่าเป็นค่าที่มีจริง ไม่ใช่ตัวเลขลอย ๆ ปนกับเวลา */
    .t2-room{font-weight:700;color:#1B2A55;background:transparent;border-radius:0;padding:0;display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}   /* §btClip */
    .t2-sb{color:var(--ink-soft);display:inline-block;max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}
    /* §sbkFit · ป้ายในช่อง Send back ตัดบรรทัดได้ แทนที่จะล้นแล้วโดนตัด · ชื่อโรงแรมยังตัดด้วย … (มี title) */
    .t2-mtbl td.t2-sbk{white-space:normal}
    .t2-mtbl td.t2-sbk .t2-sb{max-width:100%}
    .t2-mtbl td.t2-sbk .t2-rb{white-space:normal !important;display:inline-block;max-width:100%;box-sizing:border-box;line-height:1.3;margin-top:2px}
    /* §pickW · Special request มีข้อความจริงแค่ 131 ใบจาก 3,205 (4%) แต่กินที่ 196px ทุกตาราง
       บีบเหลือ 150px แล้วยกที่ให้ชื่อจุดรับที่ต้องอ่านทุกแถว
       ชดเชยด้วยการเพิ่มจาก 2 เป็น 3 บรรทัด — แคบลงแต่ยังเห็นข้อความเท่าเดิม
       แถวที่มีโน้ตจะสูงขึ้นบ้าง แต่มีแค่ 4% ของแถวทั้งหมด */
    .t2-req{max-width:118px;overflow:hidden;min-width:0}
    .t2-rbwrap{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px;max-width:112px}
    .t2-rb{font-size:10px;border-radius:5px;padding:2px 7px;font-weight:600;white-space:nowrap}
    /* Add-on cell: badges on top, action buttons (+ / upgrade) stacked below · smaller */
    .t2-addoncell{display:flex;flex-direction:column;gap:4px;max-width:118px;min-width:0;flex-wrap:wrap}
    .t2-addoncell-badges{display:flex;gap:3px;flex-wrap:wrap;min-width:0;max-width:100%}
    .t2-addoncell-badges:empty{display:none}
    /* §btClip · ชิปยาวกว่าคอลัมน์ (118px) ถูกตัดหายเงียบ · ต้องมีจุดไข่ปลา
       บอกว่ายังมีต่อ และมี title ให้เอาเมาส์ชี้ดูข้อความเต็มได้ */
    .t2-addoncell-badges .t2-rb{font-size:9px;padding:1px 6px;max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .t2-addoncell-acts{display:flex;gap:4px}
    .t2-addbtn{font-size:10px;line-height:1;background:#fff;border:1px dashed var(--border);border-radius:5px;padding:2px 6px;cursor:pointer}
    .t2-addbtn-up{color:#534AB7;border-color:#B8B2E8}
    /* Not-yet-assigned booking (after van grouping started) — amber frame, floats to top */
    /* unassigned cue · amber FRAME (กรอบคลุม) · NO fill override → the row shows its boat tint (inline _boatRowStyle) instead */
    /* §unBlock · การ์ดแดงมุมโค้ง · ใช้ทั้ง Classic และ Compact (body.btc) */
    .t2-mtbl tr.t2-unsp td{padding:0!important;height:16px;border:0!important;background:#fff!important;box-shadow:none!important}
    .t2-mtbl tr.t2-unhd td{background:#FFE1DA!important;box-shadow:inset 6px 0 0 #D92D20!important;border:1.5px solid #F08A7E!important;border-bottom:1px solid #F3C9C2!important;border-radius:12px 12px 0 0;padding:8px 14px 8px 16px!important;white-space:nowrap}
    .t2-mtbl tr.t2-unhd .t{font-weight:800;font-size:13px;color:#9A1B12;margin-right:8px}
    .t2-mtbl tr.t2-unhd .n{display:inline-block;background:#fff;color:#9A1B12;border:1.5px solid #F08A7E;border-radius:999px;padding:1px 9px;font-family:'DM Mono',monospace;font-size:11.5px;font-weight:700;margin-right:8px}
    .t2-mtbl tr.t2-unhd .m{font-size:12px;font-weight:600;color:#9A1B12}
    .t2-mtbl tr.t2-unhd .h{font-size:11.5px;font-weight:700;color:#9A1B12;margin-left:10px}
    .t2-mtbl tr.t2-unhd .b{margin-left:10px;background:#D92D20;color:#fff;border:0;border-radius:999px;padding:4px 12px;font:800 11.5px inherit;font-family:inherit;cursor:pointer;box-shadow:0 2px 6px rgba(217,45,32,.35)}
    .t2-mtbl tr.t2-unassigned td{background:#FFF1EC!important;border-top:1px dashed #F08A7E;border-bottom:1px dashed #F08A7E}
    .t2-mtbl tr.t2-unassigned td:first-child{border-left:1.5px solid #F08A7E;box-shadow:inset 6px 0 0 #D92D20}
    .t2-mtbl tr.t2-unassigned td:last-child{border-right:1.5px solid #F08A7E}
    .t2-mtbl tr.t2-unassigned.t2-un-last td{border-bottom:1.5px solid #F08A7E}
    .t2-mtbl tr.t2-unassigned.t2-un-last td:first-child{border-bottom-left-radius:12px}
    .t2-mtbl tr.t2-unassigned.t2-un-last td:last-child{border-bottom-right-radius:12px}
    .t2-unvan{display:flex;align-items:center;gap:5px;margin-top:4px}
    .t2-unvan .nv{display:inline-flex;align-items:center;background:#FFD6CF;color:#9A1B12;border:1.5px dashed #F08A7E;border-radius:8px;padding:2px 8px;font-size:11px;font-weight:800;white-space:nowrap}
    .t2-unvan .pk{background:#D92D20;color:#fff;border:0;border-radius:6px;padding:3px 8px;font:800 10.5px inherit;font-family:inherit;cursor:pointer;box-shadow:0 2px 6px rgba(217,45,32,.35);white-space:nowrap}
    body.btc .t2-mtbl tr.t2-unhd td{padding:6px 12px 6px 14px!important}
    body.btc .t2-mtbl tr.t2-unhd .t{font-size:12px} body.btc .t2-mtbl tr.t2-unhd .m{display:none}
    body.btc .t2-mtbl tr.t2-unsp td{height:14px}
    /* group with no van picked yet · ONE big red box around the whole group (header top + sides on every row + bottom on the last row only · no internal lines) */
    .t2-mtbl tr.t2-novan td:first-child{border-left:2px solid #E05B5B}
    .t2-mtbl tr.t2-novan td:last-child{border-right:2px solid #E05B5B}
    .t2-mtbl tr.t2-novan-last td{border-bottom:2px solid #E05B5B}
    /* ══ §btVCell2 · บีบช่องจัดการกลุ่มรถให้แคบที่สุดเท่าที่ยังกดได้ ═══════════
       และในโหมดจัดรถไม่ต้องกางดูชื่อผู้โดยสารคนอื่น · คนจัดรถดูชื่อหัวใบกับ
       จำนวนคนพอ · ตัดปุ่มกางออก ช่องชื่อเหลือบรรทัดเดียว แถวเตี้ยลงอีก        */
    .t2-mtbl th.t2-gwrap,.t2-mtbl td.t2-gwrap{width:184px;max-width:184px}
    .t2-mtbl.t2-van .t2-more,.t2-mtbl.t2-van .t2-leadonly{display:none}
    .t2-mtbl.t2-van td.t2-cu{max-width:186px;width:186px}
    /* §btLkHit · แถวที่ดึงที่นั่งจากล็อคที่กำลังเลือก · ใช้ภาษาเดียวกับแถวที่ถูกติดธงอยู่แล้ว
       (กรอบรอบแถว ไม่ทาสีทับ) เพื่อไม่กลบสีเรือ/กรุ๊ปที่แถวมีอยู่ */
    .t2-mtbl tr.t2-lkhit>td{border-top:2px solid #C0392B;border-bottom:2px solid #C0392B}
    .t2-mtbl tr.t2-lkhit>td:first-child{border-left:2px solid #C0392B}
    .t2-mtbl tr.t2-lkhit>td:last-child{border-right:2px solid #C0392B}
    /* §SPECIAL REQUEST · เดิม nowrap + max-width 230px → โน้ตยาวๆ ("Extra Person NT1300 Paid 13.07.26")
       ดันคอลัมน์นี้กว้างจนคอลัมน์อื่นถูกบีบ · ตอนนี้ตัดเป็น 2 บรรทัดแล้วใส่ … (ตัวเต็มอยู่ใน tooltip) */
    .t2-allerg,.t2-note{font-size:11px;line-height:1.35;max-width:112px;white-space:normal;overflow-wrap:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}   /* §pickW */
    .t2-allerg{color:#A32D2D}
    .t2-note{color:var(--ink-soft);margin-top:2px}
    .t2-pay{font-size:10px;background:#e7f0fb;color:#1d5fa5;border-radius:6px;padding:2px 8px;white-space:nowrap}
    .t2-paxrow td{background:#f6f7f9;padding:9px 10px 9px 40px}
    .t2-paxttl{font-size:10px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    .t2-paxlist{display:flex;gap:16px;flex-wrap:wrap;font-size:12px}
    .t2-natl{font-size:10px;background:#E6F1FB;color:#185FA5;border-radius:5px;padding:1px 6px}

    /* ══ §btHead · หัวหน้า By-trip ══════════════════════════════════════════
       เดิมตรึงทั้งก้อนเหมือนหน้าท่า (position:sticky) · ทั้งมือถือและเดสก์ท็อปเปลี่ยนใจ
       ไม่เอาแบบตรึงแล้ว (เดิมกินพื้นที่ตลอด ดันตารางให้เหลือที่น้อย) ให้หัวเลื่อนหายไปพร้อมหน้า
       เหมือนเนื้อหาปกติทั้งสองขนาดจอ */
    /* §btPin (2026-09-15) · §btHead เปลี่ยนเป็น static ทั้งสองขนาดจอ
       เอาการตรึงกลับมาเฉพาะจอกว้าง ตามที่เจ้าของงานสั่ง "ตรึงอันนี้ไว้ไม่ต้องขยับ"
       ค่าตั้งต้นยังเป็น static เพื่อให้มือถือไม่โดน */
    .bt-pkh{position:static;background:var(--btband,#E9E7E3);
      padding:6px 6px 4px;margin-bottom:0}
    /* ══ §btPin · ตรึงแถบแท็บกับก้อนหัวไว้ ไม่ให้เลื่อนหาย ════════════════
       ซ้อนสองชั้น · แถบแท็บติดขอบบนสุด · ก้อนหัวติดใต้แถบแท็บพอดี
       ความสูงแถบแท็บอ่านจาก --t2-pkh-top ที่วัดตอนวาดทุกครั้ง
       ⚠ จอกว้างเท่านั้น · ก้อนหัวสูง ~483px ถ้าตรึงบนมือถือจะบังจนไม่เหลือที่อ่าน
         (บทเรียนเดียวกับ §mobUnstick · t_mobile จะฟ้องทันทีถ้าเผลอเอาไปใช้จอแคบ)
       ⚠ สองชั้นนี้ต้องพื้นทึบ ไม่งั้นเนื้อหาที่เลื่อนอยู่ข้างหลังทะลุขึ้นมา
         แถบแท็บใช้สีพื้นของ .view · ก้อนหัวมีสีของตัวเองอยู่แล้ว
       ⚠ ไม่แตะ .t2-wrap · การเลื่อนหน้าที่แก้ไว้ใน §btWheel ยังทำงานเหมือนเดิม */
    @media (min-width:821px){
      /* ตรึงที่ .bkv2-topcard ไม่ใช่ .bkv2-topbar2 · sticky เดินทางได้แค่ในกรอบของพ่อ
         และพ่อของ topbar2 สูง 45px เท่ากับตัวมันเองพอดี จึงไม่มีที่ให้ติดเลย
         ตัว topcard มีพ่อสูง 2,284px ติดได้จริง */
      /* ⚠ พื้นต้องใส่ !important · 02-skins.css:46 เขียน
         "#view-booking .bkv2-topcard{...background:transparent!important...}"
         !important ชนะทุก specificity ถ้าอีกฝั่งไม่ใส่บ้าง
         อาการเวลาลืม: position กับ z-index ติด (ไม่มี !important) แต่พื้นโปร่ง
         แถวตารางที่เลื่อนอยู่ข้างหลังจึงทะลุขึ้นมาบนแถบแท็บ — ดูเหมือนตรึงไม่ติด
         ทั้งที่ตรึงแล้ว · พอใส่ !important ทั้งคู่ ตัวที่ specificity สูงกว่าชนะ
         (#view-booking.bt-pinok .bkv2-topcard สูงกว่า #view-booking .bkv2-topcard) */
      #view-booking.bt-pinok .bkv2-topcard{position:sticky;top:0;z-index:70;
        background:#F6F7F9 !important;padding-top:6px;padding-bottom:6px}
      #view-booking.bt-pinok .bt-pkh{position:sticky;top:var(--t2-pkh-top,46px);z-index:60}
      /* ══ §btColHd · หัวคอลัมน์ตาราง (VOUCHER/AGENCY/AD/CHD…) ตรึงด้วย ════════
         กฎ th{position:sticky;top:0} มีอยู่ในโค้ดแล้วและไม่มีใครลบ
         แต่ไม่เคยทำงาน เพราะ sticky เกาะกับ "ตัวเลื่อนที่ใกล้ที่สุด" ซึ่งคือ .t2-wrap
         และ .t2-wrap ไม่เคยเลื่อนแนวตั้ง (สูงเท่าเนื้อหา) sticky จึงไม่เคยถูกกระตุ้น
         วัดจริงที่ 1440x900 เลื่อนลง 900: ของที่ตรึงจบที่ y=529 แต่ thead อยู่ที่ y=-249
         คือหลุดพ้นจอไปแล้ว · ผู้ใช้เห็นเป็น "หัวบีบกันแล้วหายไป"
         → ให้กล่องตารางสูงเท่าที่เหลือจากของที่ตรึง แล้วเลื่อนในตัวเอง
           หัวคอลัมน์จึงตรึงอยู่ที่ขอบบนของกล่องได้จริง
         ผลพลอยได้: เหลือตัวเลื่อนชั้นเดียว (ของเดิมหน้าเลื่อน + หัวตรึง = สองความรู้สึก)
         ⚠ เฉพาะตอน bt-pinok · จอที่ไม่ตรึงยังเลื่อนทั้งหน้าเป็นชิ้นเดียวเหมือนเดิม
         ⚠ หัวคอลัมน์ต้องพื้นทึบ · ของเดิมเป็น #EDF0F5 อยู่แล้ว ไม่ต้องแตะ */
      #view-booking.bt-pinok .t2-wrap{max-height:var(--t2-wrap-max,60vh);overflow:auto}
      #view-booking.bt-pinok .t2-wrap table thead th{position:sticky;top:0;z-index:40}
      /* ══ §btFill · ที่ว่างใต้ตารางที่ไม่มีใครใช้ ═══════════════════════════
         วัดจริงที่ 1512x950 ก่อนแก้: ขอบล่างตารางอยู่ที่ 863 จอสูง 950
         = เหลือช่องว่าง 87px ใต้ตารางทั้งที่ยังมีแถวให้แสดงอีก
         ที่มา · .view{padding-bottom:64px} (01-base.css) + ระยะเผื่อ 14 ใน ctBtPinFit
         64px นั้นมีไว้กันหน้าจบชิดขอบตอนเลื่อนทั้งหน้า
         แต่ตอนตรึง กล่องตารางเลื่อนในตัวเองอยู่แล้ว หน้าไม่เลื่อน จึงไม่ต้องเผื่อ
         ซ้ำร้าย ctBtPinFit หัก scrollHeight ที่เกินออกจากกล่องอีกต่อ
         = 64px นั้นถูกหักจากความสูงตารางตรง ๆ กลายเป็นช่องว่างเปล่า
         ⚠ อยู่ในกรอบ min-width:821px เท่านั้น · จอแคบไม่ตรึงและยังต้องการที่หายใจ

         .t2-wrap เดิมมี padding-bottom:40 อยู่ข้างในกล่องเลื่อน
         ไม่กินความสูงกล่อง แต่เป็นช่องว่างค้างท้ายลิสต์ตอนเลื่อนสุด · เหลือ 12 พอ */
      #view-booking.bt-pinok{padding-bottom:0}
      #view-booking.bt-pinok .t2-wrap{padding-bottom:12px}
      /* ตัวสุดท้ายที่ยังกินอยู่คือ .main{padding-bottom:22px} ซึ่งอยู่นอก #view-booking
         ctBtPinFit หัก scrollHeight ที่เกินออกเหมือนกัน 22px นั้นจึงกลายเป็นช่องว่างอีก
         เหลือ 10 = เท่ากับระยะที่ sidebar เว้นจากขอบล่าง (bottom:10px)
         ขอบล่างของตารางจึงไปจบที่เดียวกับขอบล่างของ sidebar พอดี
         :has() ใช้อยู่แล้วในไฟล์นี้ (.main:has(#view-trippl.active)) ไม่ใช่ของใหม่ */
      .main:has(#view-booking.bt-pinok){padding-bottom:10px}
    }
    .bt-hdtop{position:relative;display:flex;align-items:center;gap:13px;padding:0 8px 7px}
    .bt-arw{width:27px;height:27px;flex:none;border:1px solid rgba(0,0,0,.13);background:#fff;border-radius:9px;
      display:flex;align-items:center;justify-content:center;color:#7d7a74;font-size:14px;cursor:pointer;font-family:inherit;line-height:1}
    /* §btNav · แถวหัวเป็น flex · ทุกชิ้นที่กว้างไม่คงที่ ดันปุ่ม › ให้ขยับตาม
       วัดแล้วปุ่ม › แกว่งได้ถึง 33px ระหว่างวัน · กดเลื่อนวันรัว ๆ แล้วปุ่มหนีมือ
       ต้นเหตุมีสามชิ้น ตรึงความกว้างทั้งสาม:
         เลขวัน   1 หลัก 21px / 2 หลัก 43px
         ชื่อวัน+เดือน  Wednesday/SEPTEMBER 2026 ยาวกว่า Thursday/DECEMBER 2026 อยู่ 6px
         ปุ่ม today  TODAY 67px / Go to today 100px */
    .bt-dnum{font-size:32px;font-weight:800;letter-spacing:-1px;line-height:1;font-family:'DM Mono',monospace;
      display:inline-block;min-width:43px;text-align:center;flex:none}
    .bt-dgrp{display:inline-block;min-width:118px;flex:none}
    .bt-dwk{display:block;font-size:15px;font-weight:800;line-height:1.05}
    .bt-dmo{position:relative;display:block;font-size:9px;font-weight:800;letter-spacing:.13em;
      color:#8d8880;text-transform:uppercase;cursor:pointer}
    .bt-dmo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
    .bt-today{background:#15201a;color:#fff;border:none;border-radius:999px;padding:5px 13px;
      font-size:11px;font-weight:700;font-family:inherit;flex:none;
      min-width:100px;text-align:center;box-sizing:border-box}
    .bt-today.gh{background:#fff;color:#5b5b55;border:1px solid rgba(0,0,0,.13);cursor:pointer}
    /* กลางจริง · margin:auto จะกลางแค่ "ที่ว่างที่เหลือ" ฝั่งซ้ายยาวกว่าเลยเบี้ยวไปขวา ~110px */
    .bt-brand{position:absolute;left:50%;transform:translateX(-50%);font-size:20px;font-weight:800;
      letter-spacing:.46em;padding-left:.46em;color:#1F2124;white-space:nowrap;pointer-events:none;
      max-width:44%;overflow:hidden;text-overflow:ellipsis}
    /* §mobBrandDup · จอแคบ .bt-hdtop ไม่มีที่พอให้ตัวหนังสือนี้ (กว้าง 44% ของแถวที่ล้นอยู่แล้ว)
       ตัวอักษรเลยไปทับ/แทรกกับ "Monday" ข้าง ๆ อ่านไม่ออก · มือถือมีแถบแบรนด์ลอยบนจอแยกอยู่แล้ว
       (body::before ใน la-mobile skin) → ซ่อนอันนี้ทิ้งไปเลยบนจอแคบ กันซ้ำ/กันทับ */
    @media (max-width:820px){ .bt-brand{display:none} }
    .bt-hgrid{display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,0.92fr) minmax(0,1.9fr);
      gap:9px;padding:0 8px;align-items:stretch}
    /* §cityTourView · Transfer/City Tour never has a boat to assign · drop the middle column
       instead of leaving an empty "no trip running" box */
    .bt-hgrid.bt-hgrid-noboat{grid-template-columns:minmax(0,1.28fr) minmax(0,1.9fr)}
    .bt-hgrid.bt-hgrid-noboat>div:nth-child(2){display:none}
    .bt-hgrid>div{display:flex;flex-direction:column;gap:9px;min-width:0}
    .bt-hgrid>div>.bt-c{flex:1 1 auto;display:flex;flex-direction:column}
    .bt-hgrid>div>.bt-c>.bt-pgbody,.bt-hgrid>div>.bt-c>.bt-blist,.bt-hgrid>div>.bt-c>.bt-tgl{flex:1 1 auto}
    /* §btEven (2026-11-10) · ขอบล่างของการ์ดหัว By trip เท่ากันทุกวัน */
    .bt-hgrid>div>.bt-c>.bt-pgbody{flex:1 1 214px;height:214px;max-height:none}
    @media (min-width:1741px){
      .bt-hgrid>.bt-col3 .bt-lockc>.bt-lkl,.bt-hgrid>.bt-col3 .bt-notice>.bt-ncb,
      .bt-hgrid>div>.bt-c.bt-boat>.bt-blist,.bt-hgrid>div>.bt-c.bt-boat>.bt-tgl{flex:1 1 0;height:0;min-height:0;max-height:none;overflow:auto}
    }
    /* จอแคบ · 3 กรอบเรียงกันแล้วการ์ดโหมดถูกบีบจนชื่อขาด · ยกกรอบขวาลงมาเต็มแถวแทน
       ความสูงหัวที่เปลี่ยนไปไม่เป็นไร เพราะชั้นที่ตรึงวัดจากของจริงหลัง render */
    @media (max-width:1740px){
      .bt-hgrid{grid-template-columns:minmax(0,1.18fr) minmax(0,1fr)}
      .bt-hgrid>div:nth-child(3){grid-column:1 / -1}
      .bt-col3{flex-direction:row;align-items:stretch}
      .bt-col3>.bt-pair{flex:1 1 46%}
      .bt-col3>.bt-pair2{flex:1 1 54%}
    }
    @media (max-width:1150px){
      .bt-hgrid{grid-template-columns:minmax(0,1fr)}
      .bt-hgrid>div:nth-child(3){grid-column:auto}
      .bt-col3{flex-direction:column}
      .bt-pair,.bt-pair2{grid-template-columns:minmax(0,1fr)}
    }
    .bt-c{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;overflow:hidden}
    /* §btTune · หัวการ์ดเคยดำเหมือนกันหมดสี่ใบ ตาต้องอ่านคำถึงจะรู้ว่ากรอบไหนเรื่องอะไร
       ให้สีประจำเรื่องไปเลย · ฟ้า=โปรแกรม แดง=เรือ ส้มแดง=ล็อคที่นั่ง ม่วง=Notice */
    .bt-ct{font-size:10px;font-weight:800;letter-spacing:.07em;color:#1F2124;text-transform:uppercase;
      padding:7px 11px 5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .bt-prog>.bt-ct,.bt-prog>.bt-ct .big{color:#12518F}
    .bt-boat>.bt-ct{color:#A32D2D}
    .bt-lockc>.bt-ct{color:#9A3B21}
    .bt-notice>.bt-ct{color:#5B289A}
    .bt-ct .big{font-size:13.5px;font-weight:800;letter-spacing:0;text-transform:none}
    .bt-ct .sp{margin-left:auto}
    .bt-cnt{background:#EFEBE7;color:#403833;border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:800;letter-spacing:0}
    .bt-cnt.over{background:#FBEAE7;color:#A32D2D}
    /* §btTune · พอชิปท่ามาอยู่แถวเดียวกัน ยอดรวมวันตกบรรทัด · .sp เดิมกินที่ว่าง
       ไปแล้วบรรทัดล่างจึงชิดซ้าย · ให้ยอดรวมดันตัวเองไปขวาไม่ว่าจะอยู่บรรทัดไหน */
    .bt-daytot{margin-left:auto;font-size:10.5px;color:#6b6660;font-weight:600;letter-spacing:0;text-transform:none;text-align:right;line-height:1.25}
    .bt-daytot b{font-family:'DM Mono',monospace;font-size:12.5px;font-weight:800;color:#3a3a36}
    .bt-daytot i{display:block;font-style:normal;font-family:'DM Mono',monospace;font-size:9.5px;color:#a3a099;font-weight:600}
    /* โปรแกรมวันนี้ */
    .bt-seg{display:inline-flex;border:1px solid #E0DBD5;border-radius:999px;overflow:hidden;background:#fff}
    .bt-seg-b{font-size:10px;font-weight:700;padding:3px 8px;color:#5b6472;background:transparent;border:none;cursor:pointer;font-family:inherit;letter-spacing:0;text-transform:none}
    .bt-seg-b.on{background:#22262e;color:#fff}
    .bt-clear{font-size:9.5px;font-weight:700;color:#A32D2D;background:#fff;letter-spacing:0;text-transform:none;
      border:1px solid #E6C9C3;border-radius:6px;padding:3px 7px;cursor:pointer;font-family:inherit}
    /* §btFix · ต่อไปทริปจะเยอะขึ้น · ถ้าปล่อยให้การ์ดยืดตามจำนวนทริป หัวจะสูงขึ้น
       เรื่อย ๆ แล้วกินพื้นที่ตารางไปหมด (แถมชั้นที่ตรึงต้องคำนวณใหม่ทุกครั้ง)
       ล็อกความสูงไว้ที่ราว 6 บรรทัด เกินนั้นไถในการ์ดเอง */
    /* §btTune · เว้นก้นกล่อง · ของเดิมแถวสุดท้ายชนขอบล่างพอดี ดูเหมือนโดนตัด */
    .bt-pgbody{padding-bottom:10px;overflow:auto;min-height:0;max-height:214px;scroll-padding-bottom:12px}
    .bt-tgl{max-height:196px}
    .bt-blist{max-height:196px;overflow:auto}
    .bt-pgf{display:flex;align-items:center;gap:8px;padding:5px 10px;border-radius:8px;margin:0 8px 3px;
      box-shadow:inset 4px 0 0 var(--e);cursor:pointer}
    .bt-pgf.on{box-shadow:inset 4px 0 0 var(--e),0 0 0 1.5px var(--e)}
    .bt-pgf .ar{color:#a6a29b;font-size:10px}
    .bt-pgf .dot{width:9px;height:9px;border-radius:50%;background:var(--e);flex:none}
    .bt-pgf .nm{min-width:0;font-size:12.5px;font-weight:800;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-pgf .n{font-family:'DM Mono',monospace;font-size:12.5px;font-weight:700;color:#4a4a45}
    /* §btLost3 · ป้าย −n ที่หัวโปรแกรม/ยอดวันเอาออกแล้ว (owner: เบียดชื่อ) · ดูที่แถว variant แทน */
    .bt-pgf .sp{margin-left:auto;display:flex;gap:6px}
    /* §famSum · ผลรวมของทุก variant บนแถวหัวโปรแกรม */
    .bt-pgf .bt-fsum{margin-left:auto;display:inline-flex;align-items:center;gap:7px;font-size:11.5px;color:#5B6275;white-space:nowrap}
    .bt-pgf .bt-fsum+.sp{margin-left:10px}
    .bt-pgf .bt-fsum .lk{font-weight:700;color:#6D28D9}
    .bt-pgf .bt-fsum .tt b{font-family:'DM Mono',monospace;font-weight:800;color:#0F1B3D}
    .bt-pgf .bt-fsum .tt{font-family:'DM Mono',monospace}
    .bt-tag{border-radius:6px;padding:1px 7px;font-size:9.5px;font-weight:700;white-space:nowrap}
    .bt-tag.run{background:#E6F5EC;color:#0F6E56}
    .bt-tag.no{background:#FBEDEA;color:#A32D2D}
    .bt-pgv{display:flex;align-items:center;gap:7px;padding:3px 10px 3px 24px;font-size:11px;color:#5b6472;
      margin:0 8px;white-space:nowrap;cursor:pointer;border-radius:7px}
    .bt-pgv:hover{background:#FAF8F5}
    .bt-pgv.on{background:#EFEAFB;box-shadow:inset 3px 0 0 #5B289A}
    .bt-pgv.off{opacity:.6;cursor:default}
    .bt-pgv .vn{flex:none;font-weight:700;color:#3a3a36}
    .bt-pgv .sp{margin-left:auto;display:flex;align-items:center;gap:6px;flex:none}
    .bt-seat{font-family:'DM Mono',monospace;font-size:11px;color:#8a8a82}
    .bt-seat b{color:#3a3a36;font-weight:800}
    .bt-lk{font-size:10px;font-weight:700;color:#8A5B00;background:#FBF0DA;border-radius:6px;padding:1px 6px}
    .bt-free{font-size:10px;font-weight:800;border-radius:6px;padding:1px 7px;white-space:nowrap}
    .bt-free.ok{background:#DCF4E8;color:#0C6B47}
    .bt-free.low{background:#FAEEDA;color:#854F0B}
    .bt-free.full{background:#FCEBEB;color:#A32D2D}
    .bt-free.none{background:#F1EFE8;color:#a3a099}
    .bt-cxl{font-size:10px;font-weight:800;border-radius:6px;padding:1px 7px;white-space:nowrap;background:#A32D2D;color:#fff;font-family:'DM Mono',monospace;margin-right:4px;cursor:help}   /* §btLost3 */
    .bt-none{padding:22px 14px;text-align:center;font-size:12px;color:#a8a49c}
    .bt-none2{display:block;padding:14px;text-align:center;font-size:11.5px;color:#a8a49c}
    /* เรือ */
    .bt-boat{border-left:4px solid var(--c)}
    .bt-boat .bt-ct{padding-bottom:2px}
    .bt-bnm{font-size:12.5px;font-weight:800;padding:2px 12px 6px;line-height:1.3}
    .bt-bnm span{display:block;font-size:10.5px;font-weight:600;color:#9b9088}
    .bt-avrow{display:flex;align-items:stretch;gap:0;padding:2px 8px 9px}
    .bt-av{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0}
    .bt-av .k{font-size:9.5px;color:#9b9088;font-weight:600;white-space:nowrap}
    .bt-av .v{font-family:'DM Mono',monospace;font-size:20px;font-weight:800;line-height:1.05;color:#3a3a36}
    .bt-av .v.dim{color:#b6b1a8}
    .bt-av .v.low{color:#854F0B}
    .bt-av .v.full{color:#A32D2D}
    .bt-av .v.lk{color:#A32D2D}
    .bt-avs{width:1px;background:#EFEBE5;margin:2px 0}
    .bt-blist{display:flex;flex-direction:column;gap:5px;padding:0 10px 10px}
    .bt-brow{display:flex;align-items:center;gap:8px;border:1.5px solid #E4E1DA;border-radius:10px;padding:5px 9px;background:#fff}
    .bt-brow.over{border-color:#F0BDB4;background:#FDF4F2}
    .bt-brow .d{width:10px;height:10px;border-radius:50%;flex:none}
    .bt-brow .nm{font-size:12.5px;font-weight:800;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    /* §btBd · แยก AD/CHD/INF/FOC · เล็ก จาง ไม่แสดงตัวที่เป็น 0 */
    .bt-bd{display:inline-flex;align-items:baseline;gap:7px;flex:none;white-space:nowrap;font-family:'DM Mono',monospace;font-size:10.5px;font-weight:500;color:#A2A8B4;line-height:1}
    .bt-bd b{font-weight:700;color:#4A5263;margin-right:1px}
    .bt-bd .foc b{color:#A32D2D}
    .bt-bd.f{margin-left:4px}
    .bt-av .bt-bd.s{display:flex;justify-content:center;gap:6px;margin-top:3px;font-size:10px}
    .bt-brow .ld{font-family:'DM Mono',monospace;font-size:11.5px;font-weight:700;background:#F3EFEB;
      border-radius:7px;padding:2px 8px;color:#3a3a36;white-space:nowrap}
    .bt-brow.over .ld{background:#F7DCD7;color:#A32D2D}
    /* เรือ · ตอนยังไม่เลือกทริป */
    .bt-tgl{display:flex;flex-direction:column;padding:2px 10px 8px;overflow:auto;min-height:0}
    .bt-tgp{padding:7px 0 8px;border-bottom:1px dashed #EAE5DE;cursor:pointer}
    .bt-tgp:last-child{border-bottom:0}
    .bt-tgh{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .bt-tgh i{width:9px;height:9px;border-radius:50%;background:var(--tc);flex:none}
    .bt-tgh .nm{font-size:12.5px;font-weight:800;color:var(--tc);line-height:1.2}
    .bt-tgh .tm{font-size:10px;color:#948f88;font-weight:600}
    .bt-tgh .sm{margin-left:auto;font-family:'DM Mono',monospace;font-size:11px;font-weight:700;color:#5b5b55;white-space:nowrap}
    .bt-tgh .sm em{font-style:normal;border-radius:5px;padding:1px 6px;margin-left:5px;font-weight:800}
    .bt-tgh .sm em.ok{background:#DCF4E8;color:#0C6B47}
    .bt-tgh .sm em.low{background:#FAEEDA;color:#854F0B}
    .bt-tgh .sm em.full{background:#FCEBEB;color:#A32D2D}
    /* §btGhost · ไม่มีที่นั่งเลย ไม่ใช่ "เต็ม" · สีเทา ไม่ใช่สีแดง จะได้ไม่ปนกับทริปที่ขายหมดจริง */
    .bt-tgh .sm em.idle{background:#F1EFEA;color:#7A756C}
    .bt-av .v.idle{color:#a8a49c}
    .bt-ghost{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:5px 10px 8px}
    .bt-ghost span{font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px;
      background:#F1EFEA;color:#6F6A62;border:1px solid #E3DFD7;line-height:1.5}
    .bt-ghost span.glock{background:#EFEAFB;color:#5B289A;border-color:#DCCFF4;cursor:pointer}
    .bt-ghost span.gpend{background:#FBEAE7;color:#A32D2D;border-color:#F2D4CE;cursor:pointer}
    .bt-ghost span.gresch{background:#FAEEDA;color:#854F0B;border-color:#EFDDBC}
    .bt-tgb{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px;padding-left:16px}
    .bt-tbc{display:inline-flex;align-items:center;gap:6px;border:1px solid #E6E2DB;border-radius:8px;
      padding:2px 8px;background:#fff;font-size:11px;font-weight:700;color:#3a3a36}
    .bt-tbc.over{border-color:#EFC5BD;background:#FDF4F2;color:#A32D2D}
    .bt-tbc.none{color:#a8a49c;font-weight:600;border-style:dashed}
    .bt-tbc i{width:7px;height:7px;border-radius:50%;flex:none}
    .bt-tbc s{text-decoration:none;font-family:'DM Mono',monospace;font-size:10.5px;font-weight:700;color:#8a857e}
    .bt-tbc.over s{color:#A32D2D}
    /* §ovnSpan · ลำที่ติดใบเหมาค้างเกาะ · ม่วง เหมือนสถานะในใบงานเรือ */
    .bt-brow .ld.ovn,.bt-tbc s.ovn{background:#F2EBFA;color:#5B3B96;font-weight:700;
      border-radius:6px;padding:1px 7px;font-family:inherit;letter-spacing:0}
    /* §ovnRow · แถวใบเหมาที่คาอยู่ระหว่างทาง · ไม่มีใครขึ้นเรือวันนี้ */
    .t2-ovnh{display:inline-block;background:#F2EBFA;color:#5B3B96;font-weight:800;font-size:11px;
      border-radius:7px;padding:2px 8px;font-family:inherit;white-space:nowrap}
    .t2-ovnh2{display:block;margin-top:3px;font-size:10px;color:#8b86a8;font-family:inherit;
      font-weight:600;white-space:nowrap}
    /* §btGap · ช่องว่างคั่นกลุ่มเหมาลำออกจากกลุ่มลูกค้าจอย */
    .t2-zgap td{height:26px;padding:0;border:0;background:transparent}
    /* §btChBand · ชิปเรือบนแถบเหมาลำ */
    .t2-zband-ch .zboats{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;margin-left:10px}
    .t2-zband-ch .zb{display:inline-flex;align-items:center;gap:7px;background:#F4EFFC;
      border:1px solid #DDD0F2;border-radius:9px;padding:3px 10px;font-size:11.5px;white-space:nowrap}
    .t2-zband-ch .zb b{color:#5B289A;font-weight:800}
    .t2-zband-ch .zb i{font-style:normal;background:#EBE2FA;color:#5B289A;border-radius:4px;
      padding:0 5px;font-size:9px;font-weight:800}
    .t2-zband-ch .zb s{text-decoration:none;color:#7A6FA8;font-family:'DM Mono',monospace}
    /* §chGap · ช่องว่างระหว่างใบจองเหมาลำคนละใบ */
    .t2-mtbl tr.t2-chgap>td{height:12px;padding:0;background:#F3F5F9;border-top:1px solid #E6E9F0;border-bottom:1px solid #E6E9F0}
    body.btl #view-booking .t2-mtbl tr.t2-chgap>td{height:12px!important;padding:0!important;background:var(--lybg,#F3F5F9)!important}
    .bt-tgfoot{padding:6px 12px 8px;border-top:1px solid #F2EEE9;font-size:10px;color:#948f88;text-align:center}
    /* §btTune · ไกด์ / อาหาร / เรือหางยาว · ของที่ต้องสั่งล่วงหน้า ควรเห็นตั้งแต่เปิดหน้า */
    .bt-prep{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 10px 9px;
      border-top:1px dashed #EAE5DE;margin-top:auto}
    .bt-prep .l{font-size:8.5px;font-weight:800;letter-spacing:.08em;color:#a09a92;text-transform:uppercase;flex:none}
    .bt-pc{font-size:9.5px;font-weight:700;border-radius:5px;padding:1px 7px;white-space:nowrap}
    /* โหมด + ค้นหา */
    .bt-col3{display:flex;flex-direction:column;gap:9px}
    .bt-pair{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:9px;align-items:stretch;flex:none}
    .bt-pair>.bt-c{display:flex;flex-direction:column}
    .bt-pair>.bt-c>.bt-mrow,.bt-pair>.bt-c>.bt-srow{flex:1 1 auto;align-items:stretch}
    .bt-pair2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:9px;align-items:stretch;flex:1 1 auto}
    .bt-pair2>.bt-c{display:flex;flex-direction:column}
    .bt-pair2>.bt-c>.bt-lkl,.bt-pair2>.bt-c>.bt-ncb{flex:1 1 auto}
    .bt-mrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr);gap:6px;padding:9px 10px 10px}
    .bt-mc{position:relative;border:1.5px solid #E4DEDA;border-radius:11px;padding:8px 9px 8px 12px;
      display:flex;align-items:center;gap:6px;background:#fff;overflow:hidden;--mc:#8a8078;
      cursor:pointer;font-family:inherit;text-align:left}
    .bt-mc::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--mc)}
    .bt-mc .tx{display:flex;flex-direction:column;min-width:0}
    .bt-mc .t{font-size:12.5px;font-weight:800;line-height:1.2;color:#1F2124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-mc .s{overflow:hidden;text-overflow:ellipsis}
    .bt-mc .s{font-size:9.5px;color:#8a7f78;white-space:nowrap;margin-top:1px}
    .bt-mc .n{margin-left:auto;flex:none;font-family:'DM Mono',monospace;font-size:14px;font-weight:800;
      line-height:1;border-radius:8px;padding:5px 7px;background:#F3EFEB;color:#5a504a}
    .bt-mc.warn .n{background:#FBEFD8;color:#8A5B00}
    .bt-mc.ok .n{background:#E4F3EA;color:#0F6E56;font-size:13px}
    .bt-mc.on{background:var(--mc);border-color:var(--mc);box-shadow:0 2px 7px rgba(0,0,0,.16)}
    .bt-mc.on::before{background:rgba(255,255,255,.55)}
    .bt-mc.on .t{color:#fff}
    .bt-mc.on .s{color:rgba(255,255,255,.86)}
    .bt-mc.on .n{background:rgba(255,255,255,.2);color:#fff}
    .bt-mc.dis{opacity:.45;cursor:not-allowed}
    .bt-mc .x{margin-left:5px;flex:none;width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.22);
      color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;font-weight:800}
    /* §btTune · การ์ดที่เปิดอยู่มีปุ่มกากบาทเพิ่มมา ชื่อโหมดเลยถูกบีบจนขาด ("V…")
       สีทึบกับกากบาทบอกอยู่แล้วว่ากำลังใช้โหมดนี้ · ซ่อนคำบรรยายใต้ชื่อตอนเปิด */
    .bt-mc.on .s{display:none}
    .bt-mc.on .t{font-size:13px}
    .bt-srow{display:flex;gap:7px;padding:9px 10px 10px;align-items:stretch}
    .bt-sbox{flex:1;display:flex;align-items:center;gap:7px;border:1px solid #E4DCD5;border-radius:10px;
      padding:4px 10px;background:#fff;min-width:0}
    .bt-sbox .ic{font-size:12px;color:#a49c94;flex:none}
    .bt-sbox input{flex:1;min-width:0;border:none;outline:none;background:transparent;font-family:inherit;
      font-size:12.5px;color:#22262e;padding:4px 0}
    .bt-sbox .clr{border:none;background:transparent;color:#a49c94;font-size:15px;cursor:pointer;line-height:1;padding:0 2px;font-family:inherit}
    .bt-shit{flex:none;align-self:center;font-size:10.5px;font-weight:800;color:#0C447C;background:#E7EEFA;border-radius:7px;padding:4px 9px;white-space:nowrap}
    /* Seat Lock */
    .bt-lkbadge{font-size:10.5px;font-weight:800;color:#fff;background:#C0392B;border-radius:7px;padding:2px 9px;letter-spacing:0}
    .bt-lkbtn{font-size:10.5px;font-weight:700;border-radius:7px;padding:3px 10px;border:1px solid #BFE3CC;
      background:#fff;color:#0F6E56;cursor:pointer;font-family:inherit;letter-spacing:0}
    .bt-lkbtn.gh{border-color:#E2D9D2;color:#5b6472}
    .bt-lkl{display:flex;flex-direction:column;padding:0 8px 8px;gap:2px;overflow:auto;min-height:0;max-height:101px}
    .bt-lkr{display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:8px;background:#fff;
      border:1px solid #EFE6E1;cursor:pointer}
    .bt-lkr:nth-child(even){background:#FDFBF9}
    .bt-lkr.done{border-color:#E8E4DD;background:#FAF9F6}
    .bt-lkr.gone{border-color:#EEEBE5;background:#FAF9F6;opacity:.72}
    .bt-lkr>i{width:8px;height:8px;border-radius:50%;flex:none;background:#C0392B}
    .bt-lkr.done>i{background:#C9C6BE}
    .bt-lkr.gone>i{background:#DAD6CE}
    .bt-lkr .nm{font-size:11.5px;font-weight:700;color:#3a3a36;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bt-lkr.done .nm,.bt-lkr.gone .nm{color:#8f8a82;font-weight:600}
    .bt-lkr .q{flex:none;display:flex;align-items:baseline;gap:4px;font-family:'DM Mono',monospace}
    .bt-lkr .q b{font-size:15px;font-weight:800;color:#A32D2D;line-height:1}
    .bt-lkr.done .q b{color:#9b9088}
    .bt-lkr .q s{text-decoration:none;font-size:10px;color:#9b9088;font-weight:600}
    .bt-lkr .sub{flex:none;font-size:9.5px;font-weight:800;border-radius:5px;padding:1px 6px;background:#EEEDFE;color:#534AB7}
    .bt-lkr .mg{flex:none;border:none;background:transparent;color:#a89a9a;font-size:12px;line-height:1;
      padding:2px 3px;cursor:pointer;font-family:inherit;border-radius:5px}
    .bt-lkr .mg:hover{background:#F2ECE8;color:#5b5b55}
    .bt-lkr.on{border-color:#C0392B;background:#FDF1EF;box-shadow:0 0 0 1.5px #C0392B33}
    .bt-lkhi{font-size:10px;font-weight:800;color:#fff;background:#C0392B;border-radius:6px;padding:2px 8px;letter-spacing:0}
    .bt-lkfoot{padding:5px 12px 8px;font-size:10px;color:#8a8078;border-top:1px solid #F2ECE8;
      display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .bt-lkfoot b{color:#3a3a36;font-family:'DM Mono',monospace}
    .bt-lkfoot .scr{font-size:9.5px;font-weight:800;color:#7A2B18;background:#FBEFEC;border-radius:5px;padding:1px 7px}
    .bt-lkfoot .hint{margin-left:auto;font-size:9.5px;color:#a89a9a;white-space:nowrap}
    /* Notice */
    .bt-notice{border-left:4px solid #6D28D9}
    /* ══ §btVanCard · การ์ดรถในโหมดจัดรถ ═══════════════════════════════════
       กรอบทั้งใบเป็นสีเข้ม ไม่ใช่ขีดข้างเดียว · ตอนติ๊กแถวเปลี่ยนทั้งใบเป็นน้ำเงิน */
    .bt-vans{flex:1 1 auto;display:flex;flex-direction:column;border:2px solid #0F6E56;
      max-height:268px;min-height:0;overflow:hidden;
      box-shadow:0 0 0 2px rgba(15,110,86,.14);transition:border-color .15s,box-shadow .15s}
    .bt-vans>.bt-ct,.bt-vans>.bt-vgrp{flex:none}
    .bt-vans>.bt-ct{color:#0C6B47;background:#F1FBF6;border-bottom:1px solid #DFF0E8}
    .bt-vans.act{border-color:#185FA5;box-shadow:0 0 0 3px rgba(24,95,165,.28)}
    .bt-vans.act>.bt-ct{color:#12518F;background:#EEF5FC;border-bottom-color:#D8E6F5}
    /* §btVanFit · ชิปรถกว้างพอดีเนื้อหา ไม่ใช่ยืดเต็มช่อง
       ของเดิมบังคับตาราง 3 คอลัมน์ ชิปจึงถูกยืดเป็น 1/3 ของการ์ดทุกใบ
       ทั้งที่เนื้อหากว้างราว 130px แต่ช่องกว้าง 443px = เหลือที่ว่างใบละ ~310px
       และพอรถไม่พอดี 3 ช่อง ก็ต้องขึ้นแถวใหม่ทั้งที่ยังมีที่เหลือเต็มไปหมด
       เปลี่ยนเป็นเรียงต่อกันแล้วตกบรรทัดเอง · คันที่รับหลายโซนกว้างขึ้นได้ตามจริง
       วัดวันที่ 21 ก.ค. (16 คัน 3 ทริป) แถวชิป 7 แถว -> 3 แถว */
    .bt-vgrid{display:flex;flex-wrap:wrap;gap:5px;
      padding:7px 9px 8px;overflow-y:auto;overflow-x:hidden;min-height:56px;max-height:196px;
      flex:1 1 auto;align-content:flex-start;overscroll-behavior:contain}
    .bt-vgrid::-webkit-scrollbar{width:8px}
    .bt-vgrid::-webkit-scrollbar-thumb{background:#CFE3D8;border-radius:4px}
    .bt-vgrid>*{min-width:0;max-width:100%}
    .bt-vtrip{flex:1 0 100%;display:flex;align-items:center;gap:7px;padding:3px 2px 1px}
    .bt-vtrip i{width:8px;height:8px;border-radius:50%;flex:none}
    .bt-vtrip b{font-size:10.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-vtrip span{font-size:9px;color:#948f88;font-weight:600;white-space:nowrap}
    .bt-vgrp{border-top:1px solid #E4EFE9}
    /* แถบ Grouping เดิมสูง 44px ตายตัว · ในการ์ดให้ยืดตามเนื้อหาและตัดขอบซ้ายทิ้ง */
    /* §vgrpWrap (2026-11-18) · owner: "มันล้นจอไป อันที่ล้นไปก็ไม่เห็น"
       เดิมเรียงแถวเดียวแล้วเลื่อนข้าง · 13 กรุ๊ป (Phi Phi SB 19 พ.ย.) ปุ่มท้าย ๆ หลุดขอบขวา ไม่มีแถบเลื่อนให้เห็น
       ตอนนี้ตกบรรทัดเอง · เกิน 3 แถวค่อยเลื่อนลง */
    .bt-vgrp>div{height:auto !important;min-height:46px;padding:6px 10px !important;
      border-top:0 !important;flex-wrap:wrap !important;row-gap:6px;overflow-x:hidden !important;
      overflow-y:auto !important;max-height:132px;overscroll-behavior:contain}
    .bt-vgrp>div+div{border-top:1px dashed #E4EFE9 !important}
    /* ป้ายชื่อทริปเหนือแถบจับกลุ่ม · โผล่เฉพาะตอนติ๊กข้ามทริปจนมีหลายแถบ */
    .bt-vgrpt{display:flex;align-items:center;gap:6px;padding:6px 11px 0;font-size:10px}
    .bt-vgrpt i{width:7px;height:7px;border-radius:50%;flex:none}
    .bt-vgrpt b{font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-vgrpt em{font-style:normal;font-size:9px;color:#8d97a4;font-weight:600;flex:none}
    .bt-vgrp>div+.bt-vgrpt{border-top:1px dashed #D8E6F5;margin-top:3px}
    /* §btTune · Notice เล็กลงทั้งบล็อก · เป็นของที่อ่านผ่าน ๆ ไม่ใช่ตัวเลขที่ต้องเพ่ง */
    .bt-ncb{display:flex;flex-direction:column;gap:4px;padding:2px 9px 8px;overflow:auto;min-height:0}
    .bt-nc{display:flex;gap:7px;border-radius:8px;padding:5px 8px;font-size:10.5px;line-height:1.4}
    .bt-nc .i{flex:none;font-weight:800}
    .bt-nc i{display:block;font-style:normal;font-size:9.5px;color:#7a8087;font-weight:400;margin-top:1px}
    .bt-nc.warn{background:#FDF6E9;color:#7A4A00}
    .bt-nc.ok{background:#F0F9F4;color:#0F6E56}
    /* แถบเตือนเดิมสองตัวถูกยกมาไว้ในการ์ด Notice · บีบให้พอดีกล่อง */
    /* §btUnit · แถบเตือนเดิมเป็นชมพูแดง · ในการ์ด Notice มันเป็นบล็อกสีเดียวที่หลุด
       จากโทนของการ์ด (เหลือง=ต้องทำ / เขียว=ทำแล้ว) · ปรับให้เข้าชุดกัน
       สีแดงสงวนไว้ให้เรื่องที่แก้ไม่ได้แล้ว เช่น เรือเกินความจุ */
    .bt-ncb .t2-hd-warn{margin:0;padding:5px 8px;border-radius:8px;flex-wrap:wrap;gap:5px;
      background:#FDF6E9;border-color:#EBD9B4}
    .bt-ncb .t2-hd-warntxt{font-size:10px}
    .bt-ncb .t2-hd-warnchip{font-size:9.5px;padding:2px 7px}
    .bt-ncb .t2-hd-warnchip b{font-size:10px}
    .bt-ncb > div[style*="F1F8F5"]{padding:4px 8px !important;gap:5px !important}
    .bt-ncb > div[style*="F1F8F5"] span{font-size:10px !important}
    .bt-ncb > div[style*="F1F8F5"] button{font-size:9.5px !important;padding:2px 7px !important}
    .bt-ncb .t2-hd-warnico{color:#B4560A}
    .bt-ncb .t2-hd-warntxt{color:#7A4A00}
    .bt-ncb > div[style*="F1F8F5"]{margin-top:0 !important}
    /* §mobTblSheet · เคยลองบีบตาราง t2-mtbl ให้แคบลงบนมือถือ (§mobTblFit) แล้วเอาออก
       ผู้ใช้อยากได้แบบ "ชีตเดิม" มากกว่า · คงขนาด/ฟอนต์/ความกว้างคอลัมน์เท่าเดสก์ท็อปทุกจอ
       ให้ .t2-wrap (overflow-x:auto) + pinch-zoom ของเบราว์เซอร์ (ปลดบล็อกแล้วใน §pinchZoom)
       เป็นตัวเลื่อน/ซูมดูเอง แทนการยุบคอลัมน์ให้อ่านลำบากลง */
  `;
