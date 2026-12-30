/* report-css.js — تنسيق ورقة التقرير (يستعمل متغيرات --paper* من theme.css) */
window.RPT_VARS = ['--paper','--paper-text','--paper-muted','--paper-line','--paper-soft','--paper-accent','--paper-accent-soft','--paper-warn','--paper-danger','--font','--font-mono'];
window.RPT_CSS = `
.rp{background:var(--paper);color:var(--paper-text);font-family:var(--font);font-size:11.5pt;line-height:1.65;max-width:210mm;margin:0 auto;padding:16mm 15mm;box-shadow:0 6px 30px rgba(0,0,0,.35);border-radius:4px}
.rp *{box-sizing:border-box}
.rp-head{display:flex;gap:14px;align-items:center;background:var(--paper-accent-soft);border:1px solid var(--paper-line);border-radius:10px;padding:12px 16px;margin-bottom:12px}
.rp-badge{background:var(--paper-accent);color:#fff;font-weight:700;border-radius:8px;padding:6px 12px;font-size:14pt}
.rp h1{font-size:16pt;margin:0;color:var(--paper-text)}
.rp-head p{margin:0;color:var(--paper-muted);font-size:10.5pt}
.rp h2{font-size:13pt;color:var(--paper-accent);border-bottom:2px solid var(--paper-accent);padding-bottom:3px;margin:20px 0 8px;break-after:avoid}
.rp h3{font-size:11.5pt;margin:12px 0 4px;color:var(--paper-text)}
.rp p{margin:5px 0}
.rp .muted{color:var(--paper-muted);font-size:10pt}
.rp table{border-collapse:collapse;width:100%}
.rp table.id td{border:1px solid var(--paper-line);padding:5px 10px}
.rp table.id td:nth-child(odd){background:var(--paper-soft);color:var(--paper-muted);width:14%}
.rp table.dt{direction:ltr;text-align:center;margin:8px 0;font-size:10pt}
.rp .dt th,.rp .dt td{border:1px solid var(--paper-line);padding:3px 6px;font-family:var(--font-mono);color:var(--paper-text);background:none}
.rp .dt th{background:var(--paper-soft);color:var(--paper-accent);font-family:var(--font)}
.rp .dt th.rh{text-align:start}
.rp .vals{display:flex;flex-wrap:wrap;gap:6px 18px;direction:ltr;font-family:var(--font-mono);font-size:10.5pt;margin:6px 0}
.rp .vals span{background:var(--paper-soft);border:1px solid var(--paper-line);border-radius:6px;padding:2px 9px}
.rp .math{direction:ltr;unicode-bidi:isolate}
.rp .math var{font-style:italic;font-family:'Cambria Math','STIX Two Math','Times New Roman',serif}
.rp .eq{direction:ltr;text-align:center;margin:8px 0;padding:6px 8px;background:var(--paper-soft);border:1px solid var(--paper-line);border-radius:6px;font-size:11.5pt;overflow-x:auto;break-inside:avoid}
.rp .frac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 .2em}
.rp .frac>span:first-child{border-bottom:1.3px solid currentColor;padding:0 .3em .1em}
.rp .frac>span:last-child{padding:.1em .3em 0}
.rp .ans{border-inline-start:3px solid var(--paper-accent);padding:1px 10px;margin:9px 0;break-inside:avoid}
.rp .ans>b.q{display:block;color:var(--paper-accent)}
.rp .res{margin:10px 0;padding:8px 12px;border:1.5px solid var(--paper-accent);background:var(--paper-accent-soft);border-radius:8px;text-align:center;font-size:12.5pt;break-inside:avoid}
.rp .box{border:1.5px solid var(--paper-accent);border-radius:6px;padding:2px 10px;font-weight:600}
.rp .note{margin:8px 0;padding:6px 10px;border-radius:6px;border:1px solid var(--paper-line);background:var(--paper-soft);font-size:10pt}
.rp .note.warn{border-color:var(--paper-warn);color:var(--paper-warn)}
.rp .note.err{border-color:var(--paper-danger);color:var(--paper-danger)}
.rp .note.info,.rp .note.ok{color:var(--paper-muted)}
.rp img.fig{display:block;max-width:100%;height:auto;margin:8px auto;border:1px solid var(--paper-line);border-radius:6px;break-inside:avoid}
.rp ol,.rp ul{margin:4px 0;padding-inline-start:1.5em}
.rp li{margin:2px 0}
.rp .kpis{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}
.rp .kpi{border:1px solid var(--paper-line);border-radius:6px;padding:4px 12px;background:var(--paper-soft)}
.rp .kpi small{display:block;color:var(--paper-muted);font-size:9pt}
.rp .kpi b{font-family:var(--font-mono);color:var(--paper-accent)}
.rp .expl h3{color:var(--paper-accent)}
@media print{.rp{padding:0;box-shadow:none;border-radius:0}}
`;
