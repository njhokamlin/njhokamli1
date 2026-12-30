'use strict';
/* ========= Springs Lab — offline, no dependencies ========= */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const LN=['ar','fr','en'];

/* ---------- i18n: key:[ar,fr,en]  ({0},{1}.. = args) ---------- */
const D={
title:[`مختبر النوابض`,`Labo des ressorts`,`Springs Lab`],
sub:[`محاكاة تفاعلية: ثابتة الصلابة (ستاتيكي/ديناميكي) وتركيب النوابض مع تقرير جاهز`,`Simulation interactive : raideur statique/dynamique, association de ressorts et rapport prêt`,`Interactive simulation: spring constant (static/dynamic), combinations and ready report`],
sample:[`بيانات التجربة`,`Données du TP`,`Load lab data`],clear:[`مسح`,`Effacer`,`Clear`],
auto:[`ملء تلقائي (محاكاة)`,`Remplissage auto (simulé)`,`Auto-fill (simulated)`],
s1:[`ستاتيكي · نابض 1`,`Statique · R1`,`Static · S1`],d1:[`ديناميكي · نابض 1`,`Dynamique · R1`,`Dynamic · S1`],
s2:[`نابض 2 (ستاتيكي)`,`Ressort 2 (statique)`,`Spring 2 (static)`],ser:[`على التوالي`,`En série`,`Series`],par:[`على التوازي`,`En parallèle`,`Parallel`],
rep:[`📄 التقرير`,`📄 Rapport`,`📄 Report`],
mrow:[`m (غ)`,`m (g)`,`m (g)`],X0:[`X₀ طول النابض الفارغ (سم)`,`X₀ longueur à vide (cm)`,`X₀ rest length (cm)`],
rX:[`X (سم)`,`X (cm)`,`X (cm)`],rx:[`x = X − X₀ (سم)`,`x = X − X₀ (cm)`,`x = X − X₀ (cm)`],
r10:[`10T (ث)`,`10T (s)`,`10T (s)`],rT:[`T (ث)`,`T (s)`,`T (s)`],rT2:[`T² (ث²)`,`T² (s²)`,`T² (s²)`],
empty:[`بدون كتلة`,`À vide`,`No mass`],rec:[`📏 سجّل القياس`,`📏 Enregistrer`,`📏 Record`],
pull:[`اسحب وحرّر`,`Tirer et lâcher`,`Pull & release`],start:[`⏱ ابدأ`,`⏱ Démarrer`,`⏱ Start`],stop:[`⏹ أوقف وسجّل`,`⏹ Stop et noter`,`⏹ Stop & record`],a10:[`10T تلقائي`,`10T auto`,`Auto 10T`],
osc:[`تذبذبات`,`oscillations`,`oscillations`],set:[`إعدادات النابض الحقيقي (للمحاكاة)`,`Paramètres du ressort simulé`,`Simulated spring settings`],
m0:[`كتلة النابض m₀ (غ)`,`Masse ressort m₀ (g)`,`Spring mass m₀ (g)`],noise:[`خطأ القراءة (سم)`,`Erreur de lecture (cm)`,`Reading error (cm)`],
name:[`الاسم`,`Nom`,`Name`],group:[`الفوج`,`Groupe`,`Group`],print:[`🖨 طباعة / PDF`,`🖨 Imprimer / PDF`,`🖨 Print / PDF`],
language:[`اللغة`,`Langue`,`Language`],
slope:[`الميل`,`Pente`,`Slope`],
cS:[`مقارنة k₁ₛ و k₁d`,`Comparaison k1s / k1d`,`Compare k1s and k1d`],
cSer:[`1/k₁ + 1/k₂ مقابل 1/kₛ`,`1/k₁ + 1/k₂ vs 1/kₛ`,`1/k₁ + 1/k₂ vs 1/kₛ`],
cPar:[`k₁ + k₂ مقابل kₚ`,`k₁ + k₂ vs kₚ`,`k₁ + k₂ vs kₚ`],
gap:[`الفرق`,`Écart`,`Gap`],need:[`أكمل التجارب السابقة للمقارنة`,`Complétez les mesures précédentes`,`Complete the previous experiments to compare`],
vgood:[`التوافق جيد ✔`,`Bon accord ✔`,`Good agreement ✔`],vbad:[`فرق ملحوظ، سببه أساسًا دقة المسطرة.`,`Écart notable, dû surtout à la précision de la règle.`,`Noticeable gap, mainly due to ruler precision.`],
rTitle:[`تقرير TP: دراسة النوابض`,`Compte rendu de TP : Étude de ressorts`,`Lab report: Study of springs`],
rObj:[`الهدف`,`Objectif`,`Objective`],rTh:[`الجانب النظري`,`Partie théorique`,`Theory`],rData:[`القياسات والنتائج`,`Mesures et résultats`,`Measurements and results`],
rCmp:[`المقارنة`,`Comparaisons`,`Comparisons`],rEx:[`شرح مفصل للتجربة`,`Explication détaillée`,`Detailed explanation`],rConc:[`الاستنتاج`,`Conclusion`,`Conclusion`],
obj:[`تحديد ثابتة الصلابة k لنابضين بالطريقتين الستاتيكية والديناميكية، ثم التحقق من قانوني التركيب على التوالي وعلى التوازي.`,`Déterminer la constante de raideur k de deux ressorts (méthodes statique et dynamique) et vérifier les lois d'association en série et en parallèle.`,`Determine the spring constant k of two springs (static and dynamic methods) and verify the series and parallel combination laws.`],
th:[`ستاتيكي: mg = kx ⇒ m = (k/g)·x، الميل p = k/g ⇒ k = p·g.<br>ديناميكي: T = 2π√(m/k) ⇒ m = (k/4π²)·T²، الميل p = k/4π² ⇒ k = 4π²·p.<br>توالي: 1/kₛ = 1/k₁ + 1/k₂ . توازي: kₚ = k₁ + k₂ .`,`Statique : mg = kx ⇒ m = (k/g)·x, pente p = k/g ⇒ k = p·g.<br>Dynamique : T = 2π√(m/k) ⇒ m = (k/4π²)·T², pente p = k/4π² ⇒ k = 4π²·p.<br>Série : 1/kₛ = 1/k₁ + 1/k₂ . Parallèle : kₚ = k₁ + k₂ .`,`Static: mg = kx ⇒ m = (k/g)·x, slope p = k/g ⇒ k = p·g.<br>Dynamic: T = 2π√(m/k) ⇒ m = (k/4π²)·T², slope p = k/4π² ⇒ k = 4π²·p.<br>Series: 1/kₛ = 1/k₁ + 1/k₂ . Parallel: kₚ = k₁ + k₂ .`],
ex1:[`نعلّق كتلة m فيستطيل النابض بمقدار x؛ عند التوازن mg = kx. نرسم m بدلالة x فنحصل على مستقيم يمر من الأصل ميله p₁ = {0} kg/m، ومنه k₁ₛ = p₁·g = {1} N/m.`,`On suspend une masse m : le ressort s'allonge de x ; à l'équilibre mg = kx. La droite m = f(x) passe par l'origine, de pente p₁ = {0} kg/m, d'où k₁ₛ = p₁·g = {1} N/m.`,`Hang a mass m: the spring stretches by x; at equilibrium mg = kx. The line m = f(x) passes through the origin with slope p₁ = {0} kg/m, so k₁ₛ = p₁·g = {1} N/m.`],
ex2:[`نزيح الكتلة قليلاً ونتركها فتتذبذب بدور T = 2π√(m/k)؛ نقيس مدة 10 تذبذبات ونقسمها على 10 لتقليل الخطأ. المنحنى m = f(T²) مستقيم ميله p₂ = {0} kg/s²، ومنه k₁d = 4π²p₂ = {1} N/m. الفرق عن الستاتيكية {2}%. المقطع على محور الكتل ≈ −m₀/3 يعطي كتلة النابض m₀ ≈ {3} g، لذلك تخرج القيمة الديناميكية أكبر قليلاً (أهملنا m₀).`,`On écarte légèrement la masse puis on la lâche : T = 2π√(m/k). On mesure 10 oscillations puis on divise par 10 pour réduire l'erreur. La droite m = f(T²) a pour pente p₂ = {0} kg/s², d'où k₁d = 4π²p₂ = {1} N/m. Écart avec le statique : {2}%. L'ordonnée à l'origine ≈ −m₀/3 donne m₀ ≈ {3} g : on a négligé la masse du ressort.`,`Pull the mass slightly and release: T = 2π√(m/k). Time 10 oscillations and divide by 10 to cut error. The line m = f(T²) has slope p₂ = {0} kg/s², so k₁d = 4π²p₂ = {1} N/m. Gap vs static: {2}%. The intercept ≈ −m₀/3 gives m₀ ≈ {3} g: the spring mass was neglected.`],
ex3:[`الطريقة الستاتيكية أدق: خطؤها الوحيد قراءة الطول بالمسطرة، أما الديناميكية فتتراكم فيها أخطاء إعطاء التذبذبات وتشغيل/إيقاف الميقت وعدّ التذبذبات؛ لذلك نعتمد الستاتيكية في بقية التجارب.`,`La méthode statique est plus précise : une seule erreur (lecture de longueur) contre plusieurs en dynamique (lancement, chronomètre, comptage). On l'utilise pour la suite.`,`The static method is more precise: one error source (length reading) versus several in the dynamic one (launch, stopwatch, counting). It is used for the rest.`],
ex4:[`بالطريقة الستاتيكية نفسها: p₃ = {0} kg/m إذن k₂ = p₃·g = {1} N/m.`,`Même méthode statique : p₃ = {0} kg/m, d'où k₂ = p₃·g = {1} N/m.`,`Same static method: p₃ = {0} kg/m, so k₂ = p₃·g = {1} N/m.`],
ex5:[`على التوالي يتحمل النابضان التوتر نفسه وتتجمع استطالتاهما x = x₁ + x₂ فيكون 1/kₛ = 1/k₁ + 1/k₂. وجدنا kₛ = {0} N/m، أي 1/kₛ = {2} مقابل 1/k₁ + 1/k₂ = {1}، بفرق {3}%. kₛ أصغر من k₁ ومن k₂: النظام أسهل استطالة.`,`En série, les deux ressorts subissent la même tension et les allongements s'ajoutent x = x₁ + x₂, d'où 1/kₛ = 1/k₁ + 1/k₂. On trouve kₛ = {0} N/m, soit 1/kₛ = {2} contre 1/k₁ + 1/k₂ = {1}, écart {3}%. kₛ est plus petit que k₁ et k₂.`,`In series both springs carry the same tension and extensions add x = x₁ + x₂, so 1/kₛ = 1/k₁ + 1/k₂. We found kₛ = {0} N/m, i.e. 1/kₛ = {2} versus 1/k₁ + 1/k₂ = {1}, gap {3}%. kₛ is smaller than k₁ and k₂.`],
ex6:[`على التوازي يستطيل النابضان بالمقدار نفسه وتتجمع قوتاهما فيكون kₚ = k₁ + k₂. وجدنا kₚ = {0} N/m مقابل k₁ + k₂ = {1} N/m، بفرق {2}%. kₚ أكبر من k₁ ومن k₂: النظام أصلب.`,`En parallèle, les deux ressorts ont le même allongement et les forces s'ajoutent : kₚ = k₁ + k₂. On trouve kₚ = {0} N/m contre k₁ + k₂ = {1} N/m, écart {2}%. kₚ est plus grand que k₁ et k₂.`,`In parallel both springs share the same extension and forces add: kₚ = k₁ + k₂. We found kₚ = {0} N/m versus k₁ + k₂ = {1} N/m, gap {2}%. kₚ is larger than k₁ and k₂.`],
conc:[`ثابتة الصلابة تتعلق بالنابض وبطريقة التركيب: تنقص على التوالي وتزداد على التوازي. الطريقة الستاتيكية أدق من الديناميكية. لنتائج أفضل: استطالات كبيرة، قراءة المسطرة عموديًا، واستعمال الانحدار الخطي على كل النقاط.`,`La raideur dépend du ressort et du montage : elle diminue en série et augmente en parallèle. La méthode statique est plus précise. Pour de meilleurs résultats : grands allongements, lecture perpendiculaire de la règle, régression linéaire sur tous les points.`,`The stiffness depends on the spring and the arrangement: it decreases in series and increases in parallel. The static method is more precise. For better results: large extensions, read the ruler perpendicularly, use linear regression on all points.`]
};
const t=(k,...a)=>{
 const values=D[k],languageIndex=LN.indexOf(L);
 const value=values?.[languageIndex]??values?.[0]??k;
 return value.replace(/\{(\d)\}/g,(_,i)=>a[i]??'—');
};

/* ---------- state ---------- */
const fresh=()=>({name:'',group:'',m:[50,100,150,200],g:9.81,sim:{k1:19.6,k2:33.3,m0:30,noise:.2},
 d:{s1:{X0:'',X:['','','','']},d1:{T:['','','','']},s2:{X0:'',X:['','','','']},ser:{X0:'',X:['','','','']},par:{X0:'',X:['','','','']}}});
let S;try{S=JSON.parse(localStorage.getItem('lab'))||fresh()}catch(e){S=fresh()}
let L='ar',cur='s1',ex='s1';
try{const storedLang=localStorage.getItem('lang');if(LN.includes(storedLang))L=storedLang}catch(e){}
const save=()=>{try{localStorage.setItem('lab',JSON.stringify(S))}catch(e){}};
const SAMPLE={name:'Ben Hamou Mohamed',group:'3',m:[50,100,150,200],d:{s1:{X0:19,X:[21.5,24,26.5,29]},d1:{T:[3.62,4.16,5.26,6.2]},s2:{X0:19.5,X:[20.5,22.5,23.5,25]},ser:{X0:39.5,X:[43.5,47,50,55]},par:{X0:20.5,X:[22,22.5,23.5,24]}}};
const EX={s1:{ty:'s',sp:'k1',L0:19},d1:{ty:'d',sp:'k1',L0:19},s2:{ty:'s',sp:'k2',L0:19.5},ser:{ty:'s',sp:'ks',L0:39.5},par:{ty:'s',sp:'kp',L0:20.5}};
const K=sp=>{const{k1,k2}=S.sim;return sp=='k1'?k1:sp=='k2'?k2:sp=='ks'?k1*k2/(k1+k2):k1+k2};
const num=v=>v===''||v==null?NaN:parseFloat(String(v).replace(',','.'));
const f=(v,d=2)=>typeof v=='number'&&isFinite(v)?v.toFixed(d):'—';
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=Math.random();return(u-3)/.707};
const cmp=(a,b)=>Math.abs(a-b)/b*100;
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------- regression ---------- */
function calc(id){const e=EX[id],d=S.d[id],pts=[];
 S.m.forEach((m,i)=>{m=num(m);const x=e.ty=='s'?num(d.X[i])-num(d.X0):(num(d.T[i])/10)**2;if(isFinite(x)&&isFinite(m))pts.push({x,y:m})});
 const r={pts};if(pts.length<2)return r;
 const mx=avg(pts.map(p=>p.x)),my=avg(pts.map(p=>p.y));let sxy=0,sxx=0,syy=0;
 pts.forEach(p=>{sxy+=(p.x-mx)*(p.y-my);sxx+=(p.x-mx)**2;syy+=(p.y-my)**2});
 if(!sxx)return r;
 r.pd=sxy/sxx;r.b=my-r.pd*mx;r.r2=syy?sxy*sxy/(sxx*syy):1;
 r.p=e.ty=='s'?r.pd*.1:r.pd*1e-3;const n=pts.length;if(n>2){const sse=Math.max(syy-sxy*sxy/sxx,0);r.dk=Math.abs(Math.sqrt(sse/(n-2)/sxx)/r.pd);}r.k=e.ty=='s'?r.p*S.g:4*Math.PI**2*r.p;if(r.dk!=null)r.dk*=r.k;return r}

/* ---------- plot (works for screen & report) ---------- */
function ticks(a,b){const raw=(b-a)/5,mg=10**Math.floor(Math.log10(raw||1)),q=raw/mg,st=(q<1.5?1:q<3?2:q<7?5:10)*mg,o=[];for(let v=Math.ceil(a/st)*st;v<=b+1e-9;v+=st)o.push(+v.toFixed(10));return o}
function plot(c,r,id,pal,w,h,dpr){c.width=w*dpr;c.height=h*dpr;const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
 x.fillStyle=pal.bg;x.fillRect(0,0,w,h);const P={l:50,r:16,t:14,b:38},W=w-P.l-P.r,H=h-P.t-P.b;
 let xm=Math.max(...r.pts.map(p=>p.x),.01)*1.15,ym=Math.max(...r.pts.map(p=>p.y),1)*1.1,y0=0;
 if(r.pd!=null){ym=Math.max(ym,r.pd*xm+r.b);y0=Math.min(0,r.b*1.3)}
 const X=v=>P.l+v/xm*W,Y=v=>P.t+H-(v-y0)/(ym-y0)*H;
 x.font='12px '+css('--font');x.lineWidth=1;
 ticks(0,xm).forEach(v=>{x.strokeStyle=pal.grid;x.beginPath();x.moveTo(X(v),P.t);x.lineTo(X(v),P.t+H);x.stroke();x.fillStyle=pal.axis;x.textAlign='center';x.fillText(+v.toFixed(3),X(v),h-20)});
 ticks(y0,ym).forEach(v=>{x.strokeStyle=pal.grid;x.beginPath();x.moveTo(P.l,Y(v));x.lineTo(P.l+W,Y(v));x.stroke();x.fillStyle=pal.axis;x.textAlign='right';x.fillText(Math.round(v),P.l-6,Y(v)+4)});
 x.fillStyle=pal.text;x.textAlign='center';x.fillText(EX[id].ty=='s'?'x (cm)':'T² (s²)',P.l+W/2,h-4);
 x.save();x.translate(12,P.t+H/2);x.rotate(-Math.PI/2);x.fillText('m (g)',0,0);x.restore();
 x.strokeStyle=pal.axis;x.strokeRect(P.l,P.t,W,H);
 if(r.pd!=null){x.strokeStyle=pal.line;x.lineWidth=2.4;x.shadowColor=pal.glow||'transparent';x.shadowBlur=pal.glow?10:0;x.beginPath();x.moveTo(X(0),Y(r.b));x.lineTo(X(xm),Y(r.pd*xm+r.b));x.stroke();x.shadowBlur=0}
 x.fillStyle=pal.pt;r.pts.forEach(p=>{x.beginPath();x.arc(X(p.x),Y(p.y),5,0,7);x.fill()})}
const screenPal=()=>({bg:css('--plot-bg'),grid:css('--plot-grid'),axis:css('--plot-axis'),text:css('--plot-text'),pt:css('--plot-point'),line:css('--plot-line'),glow:css('--accent-glow')});
const paperPal=()=>({bg:css('--paper-bg'),grid:css('--paper-line'),axis:css('--paper-muted'),text:css('--paper-text'),pt:css('--paper-point'),line:css('--paper-accent')});

/* ---------- simulator ---------- */
const sim={mi:0,th:0,rel:null,sw:null};const cv=$('#sim');let C={};
const readC=()=>C={spring:css('--spring'),s2:css('--spring-2'),mass:css('--mass'),edge:css('--mass-edge'),sup:css('--support'),rul:css('--ruler'),acc:css('--accent'),glow:css('--accent-glow'),bp:css('--blueprint'),txt:css('--text'),font:css('--mono')};
const mkg=()=>sim.mi?num(S.m[sim.mi-1])/1000||0:0;
const omega=()=>Math.sqrt(K(EX[ex].sp)/(mkg()+S.sim.m0/3000));
const xe=()=>mkg()*S.g/K(EX[ex].sp)*100;
function pos(now){if(!sim.mi)return 0;const tt=(now-sim.th)/1000,w=omega(),x0=xe();
 if(sim.rel!=null&&EX[ex].ty=='d'){const r=(now-sim.rel)/1000;return x0+2.5*Math.cos(w*r)*Math.exp(-.02*r)}
 return x0*(1-Math.exp(-4*tt)*Math.cos(w*tt))}
function zig(x,cx,y1,y2,a,col,n=14){x.strokeStyle=col;x.lineWidth=2.6;x.lineJoin='round';x.shadowColor=C.glow;x.shadowBlur=8;x.beginPath();x.moveTo(cx,y1);const s=7,Ln=Math.max(y2-y1-2*s,2);x.lineTo(cx,y1+s);for(let i=0;i<n;i++)x.lineTo(cx+(i%2?a:-a),y1+s+Ln*(i+.5)/n);x.lineTo(cx,y2-s);x.lineTo(cx,y2);x.stroke();x.shadowBlur=0}
const needAnim=n=>n-sim.th<3000||sim.rel!=null||sim.sw;
function draw(now){if(cur=='rep'||!(sim.dirty||needAnim(now)))return requestAnimationFrame(draw);sim.dirty=false;const dpr=Math.min(devicePixelRatio||1,2),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!=Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);x.strokeStyle=C.bp;x.lineWidth=1;x.beginPath();for(let i=20;i<w;i+=20){x.moveTo(i,0);x.lineTo(i,h)}for(let i=20;i<h;i+=20){x.moveTo(0,i);x.lineTo(w,i)}x.stroke();
 const e=EX[ex],sc=(h-120)/62,y0=30,cx=w*.4,xt=pos(now),yb=y0+(e.L0+xt)*sc,rx=w-50;
 x.fillStyle=C.sup;x.fillRect(cx-70,y0-16,140,16);
 // ruler
 x.strokeStyle=C.rul;x.fillStyle=C.rul;x.font='11px '+C.font;x.textAlign='right';x.lineWidth=1;
 x.beginPath();x.moveTo(rx,y0);x.lineTo(rx,y0+62*sc);x.stroke();
 for(let c=0;c<=62;c++){const y=y0+c*sc,l=c%5?5:11;x.beginPath();x.moveTo(rx,y);x.lineTo(rx-l,y);x.stroke();if(!(c%5))x.fillText(c,rx-14,y+4)}
 // springs
 const k1=S.sim.k1,k2=S.sim.k2;
 if(ex=='ser'){const ext=xt,ym=y0+(19+ext*k2/(k1+k2))*sc;zig(x,cx,y0,ym,14,C.spring);zig(x,cx,ym,yb,14,C.s2)}
 else if(ex=='par'){zig(x,cx-22,y0,yb,12,C.spring,12);zig(x,cx+22,y0,yb,15,C.s2,10);x.fillStyle=C.edge;x.fillRect(cx-30,yb-3,60,5)}
 else zig(x,cx,y0,yb,16,ex=='s2'?C.s2:C.spring);
 // mass
 if(sim.mi){const bh=22+mkg()*70,bw=58;const gr=x.createLinearGradient(cx-bw/2,0,cx+bw/2,0);gr.addColorStop(0,C.mass);gr.addColorStop(.5,'#34443d');gr.addColorStop(1,C.mass);x.fillStyle=gr;x.strokeStyle=C.edge;x.lineWidth=2;x.beginPath();x.roundRect(cx-bw/2,yb+8,bw,bh,6);x.fill();x.stroke();x.fillStyle=C.txt;x.textAlign='center';x.font='bold 12px '+C.font;x.fillText(S.m[sim.mi-1]+' g',cx,yb+8+bh/2+4)}
 // pointer
 x.strokeStyle=C.acc;x.setLineDash([4,4]);x.beginPath();x.moveTo(cx+(ex=='par'?34:12),yb);x.lineTo(rx,yb);x.stroke();x.setLineDash([]);
 x.fillStyle=C.acc;x.beginPath();x.moveTo(rx,yb);x.lineTo(rx+9,yb-5);x.lineTo(rx+9,yb+5);x.fill();
 const X=Math.round((e.L0+xt)/.5)*.5;$('#rd').textContent=`X ≈ ${X.toFixed(1)} cm`;
 if(sim.sw){const el=(now-sim.sw)/1000;$('#swv').textContent=`⏱ ${el.toFixed(2)} s · ${Math.floor(el/(2*Math.PI/omega()))} ${t('osc')}`}
 requestAnimationFrame(draw)}

/* ---------- actions ---------- */
function record(){const e=EX[ex],d=S.d[ex];if(e.ty!='s')return;
 const v=Math.round((e.L0+xe()+gauss()*S.sim.noise)/.5)*.5;if(!sim.mi)d.X0=v;else d.X[sim.mi-1]=v;commit();toast((sim.mi?'X = ':'X₀ = ')+v.toFixed(1)+' cm')}
function T10(){return 10*2*Math.PI/omega()}
function stopSw(){if(sim.sw&&sim.mi){S.d[ex].T[sim.mi-1]=+((performance.now()-sim.sw)/1000).toFixed(2);commit()}sim.sw=null;sim.dirty=true;$('#swv').textContent=''}
function autoFill(){const e=EX[ex],d=S.d[ex],keep=sim.mi;
 for(let i=1;i<=4;i++){sim.mi=i;if(e.ty=='s')d.X[i-1]=Math.round((e.L0+xe()+gauss()*S.sim.noise)/.5)*.5;else d.T[i-1]=+(T10()+gauss()*.06).toFixed(2)}
 if(e.ty=='s'){sim.mi=0;d.X0=Math.round((e.L0+gauss()*S.sim.noise)/.5)*.5}
 sim.mi=keep;commit()}
const commit=()=>{save();sim.dirty=true;table();refresh()};
let tt;const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),1400);navigator.vibrate&&navigator.vibrate(12)};

/* ---------- UI ---------- */
function tabs(){$('#tabs').innerHTML=[...Object.keys(EX),'rep'].map(k=>`<button type="button" data-t="${k}" class="${k==cur?'on':''}" aria-current="${k==cur?'page':'false'}">${t(k)}</button>`).join('')}
function chips(){$('#chips').innerHTML=[0,1,2,3,4].map(i=>`<button type="button" data-c="${i}" class="${i==sim.mi?'on':''}" aria-pressed="${i==sim.mi}">${i?S.m[i-1]+' g':t('empty')}</button>`).join('')}
function table(){const e=EX[ex],d=S.d[ex],inp=(a,i,v,label)=>`<td><input ${a}="${i}" value="${v}" aria-label="${label} ${i+1}" inputmode="decimal"></td>`;
 let h=`<table><tr><th>${t('mrow')}</th>${S.m.map((m,i)=>inp('data-m',i,m,t('mrow'))).join('')}</tr>`;
 if(e.ty=='s')h+=`<tr><th>${t('X0')}</th><td colspan=4><input data-x0 value="${d.X0}" aria-label="${t('X0')}" inputmode="decimal"></td></tr><tr><th>${t('rX')}</th>${d.X.map((v,i)=>inp('data-x',i,v,t('rX'))).join('')}</tr><tr><th>${t('rx')}</th>${[0,1,2,3].map(i=>`<td class=c id=c${i}></td>`).join('')}</tr>`;
 else h+=`<tr><th>${t('r10')}</th>${d.T.map((v,i)=>inp('data-t',i,v,t('r10'))).join('')}</tr><tr><th>${t('rT')}</th>${[0,1,2,3].map(i=>`<td class=c id=c${i}></td>`).join('')}</tr><tr><th>${t('rT2')}</th>${[0,1,2,3].map(i=>`<td class=c id=e${i}></td>`).join('')}</tr>`;
 $('#tbl').innerHTML=h+'</table>'}
function refresh(){let dn=0;$$('#tabs button').forEach(b=>{const o=EX[b.dataset.t]&&calc(b.dataset.t).k!=null;b.classList.toggle('done',!!o);dn+=o?1:0});$('#prog i').style.width=dn/5*100+'%';$('#prog').setAttribute('aria-valuenow',dn);const e=EX[ex],d=S.d[ex],r=calc(ex);
 for(let i=0;i<4;i++){const c=$('#c'+i);if(!c)continue;if(e.ty=='s')c.textContent=f(num(d.X[i])-num(d.X0),1);else{const T=num(d.T[i])/10;c.textContent=f(T,3);$('#e'+i).textContent=f(T*T,4)}}
 $('#res').innerHTML=r.k!=null?`<span class=pill>${t('slope')} p = ${f(r.p,3)} ${e.ty=='s'?'kg/m':'kg/s²'}</span><span class=pill>k = ${f(r.k,1)}${r.dk!=null?' ± '+f(r.dk,1):''} N/m</span><span class=pill>R² = ${f(r.r2,3)}</span>`:'';
 const c=$('#plot');plot(c,r,ex,screenPal(),c.clientWidth||500,c.clientHeight||280,Math.min(devicePixelRatio||1,2));
 const R=cmps();$('#cmp').innerHTML=R[ex]||'';
}
function cmps(){const a={s1:calc('s1'),d1:calc('d1'),s2:calc('s2'),ser:calc('ser'),par:calc('par')},o={},box=(l,x,y,g)=>`<div class="cmp ${g<10?'':'bad'}"><b>${l}</b><br>${f(x,4)} ↔ ${f(y,4)} · ${t('gap')} = ${f(g,1)}%<br>${t(g<10?'vgood':'vbad')}</div>`;
 if(a.s1.k&&a.d1.k)o.d1=box(t('cS'),a.d1.k,a.s1.k,cmp(a.d1.k,a.s1.k));
 if(a.s1.k&&a.s2.k&&a.ser.k){const s=1/a.s1.k+1/a.s2.k,m=1/a.ser.k;o.ser=box(t('cSer'),s,m,cmp(s,m))}
 if(a.s1.k&&a.s2.k&&a.par.k){const s=a.s1.k+a.s2.k;o.par=box(t('cPar'),s,a.par.k,cmp(s,a.par.k))}
 if(!o.d1&&ex=='d1'||!o.ser&&ex=='ser'||!o.par&&ex=='par')o[ex]=`<div class="cmp bad">${t('need')}</div>`;return o}

function setTab(k){cur=k;sim.dirty=true;if(k!='rep'){ex=k;sim.mi=0;sim.rel=sim.sw=null;sim.th=performance.now();chips();table();refresh();const dy=EX[ex].ty=='d';$('#bRec').hidden=dy;['#bPull','#bStart','#bStop','#bA10'].forEach(s=>$(s).hidden=!dy)}
 $('#lab').hidden=k=='rep';$('#repw').hidden=k!='rep';tabs();if(k=='rep')report()}

/* ---------- report ---------- */
function tblH(id){const e=EX[id],d=S.d[id],row=(l,a)=>`<tr><th>${l}</th>${a.map(v=>`<td>${v}</td>`).join('')}</tr>`;let h='<table>';
 if(e.ty=='s'){const X0=num(d.X0);h+=`<caption>X₀ = ${d.X0===''?'—':d.X0} cm</caption>`+row('m (g)',S.m)+row('X (cm)',d.X.map(v=>v===''?'—':v))+row('x (cm)',d.X.map(v=>f(num(v)-X0,1)))}
 else h+=row('m (g)',S.m)+row('10T (s)',d.T.map(v=>v===''?'—':v))+row('T (s)',d.T.map(v=>f(num(v)/10,3)))+row('T² (s²)',d.T.map(v=>f((num(v)/10)**2,4)));return h+'</table>'}
function report(){$('#nm').value=S.name;$('#gr').value=S.group;
 const R={};for(const id in EX)R[id]=calc(id);const k1=R.s1.k,k2=R.s2.k,pal=paperPal();
 const img=id=>{if(R[id].pts.length<2)return'';const c=document.createElement('canvas');plot(c,R[id],id,pal,620,340,2);return`<img src="${c.toDataURL()}" alt="">`};
 const sec=id=>`<h2>${t(id)}</h2>${tblH(id)}${img(id)}${R[id].k!=null?`<p>p = <span class=k>${f(R[id].p,3)} ${EX[id].ty=='s'?'kg/m':'kg/s²'}</span> &nbsp; k = <span class=k>${f(R[id].k,1)}${R[id].dk!=null?' ± '+f(R[id].dk,1):''} N/m</span></p>`:''}`;
 const cm=cmps(),b=R.d1.b,m0=b<0?-3*b:NaN;
 const ex5=R.ser.k&&k1&&k2?t('ex5',f(R.ser.k,1),f(1/k1+1/k2,4),f(1/R.ser.k,4),f(cmp(1/k1+1/k2,1/R.ser.k),1))+' '+t(cmp(1/k1+1/k2,1/R.ser.k)<10?'vgood':'vbad'):'';
 const ex6=R.par.k&&k1&&k2?t('ex6',f(R.par.k,1),f(k1+k2,1),f(cmp(k1+k2,R.par.k),1))+' '+t(cmp(k1+k2,R.par.k)<10?'vgood':'vbad'):'';
 $('#paper').innerHTML=`<h1>${t('rTitle')}</h1><p class=meta>${S.name||'—'} · ${t('group')}: ${S.group||'—'} · ${new Date().toLocaleDateString(L)}</p>
 <h2>${t('rObj')}</h2><p>${t('obj')}</p><h2>${t('rTh')}</h2><p>${t('th')}</p><h2>${t('rData')}</h2>${Object.keys(EX).map(sec).join('')}
 <h2>${t('rCmp')}</h2>${['d1','ser','par'].map(k=>cm[k]||'').join('')}
 <h2>${t('rEx')}</h2><p>${R.s1.k?t('ex1',f(R.s1.p,3),f(k1,1)):''}</p><p>${R.d1.k&&k1?t('ex2',f(R.d1.p,3),f(R.d1.k,1),f(cmp(R.d1.k,k1),1),f(m0,0)):''}</p><p>${t('ex3')}</p><p>${k2?t('ex4',f(R.s2.p,3),f(k2,1)):''}</p><p>${ex5}</p><p>${ex6}</p>
 <h2>${t('rConc')}</h2><p>${t('conc')}</p>`}

/* ---------- i18n apply & events ---------- */
function applyLang(){if(!LN.includes(L))L='ar';sim.dirty=true;document.documentElement.lang=L;document.documentElement.dir=L=='ar'?'rtl':'ltr';try{localStorage.setItem('lang',L)}catch(e){}
 $$('[data-i]').forEach(n=>n.textContent=t(n.dataset.i));$('#langs').value=L;
 tabs();chips();table();refresh();if(cur=='rep')report()}
$('#langs').onchange=e=>{L=e.target.value;applyLang()};
$('#tabs').onclick=e=>{if(e.target.dataset.t)setTab(e.target.dataset.t)};
$('#chips').onclick=e=>{if(e.target.dataset.c!=null){sim.dirty=true;sim.mi=+e.target.dataset.c;sim.th=performance.now();sim.rel=sim.sw=null;chips()}};
$('#tbl').oninput=e=>{const a=e.target.dataset,v=e.target.value,d=S.d[ex];
 if('m'in a)S.m[a.m]=v;else if('x0'in a)d.X0=v;else if('x'in a)d.X[a.x]=v;else if('t'in a)d.T[a.t]=v;save();refresh();if('m'in a)chips()};
$('#bRec').onclick=record;$('#bAuto').onclick=autoFill;
const pull=()=>{if(sim.mi&&EX[ex].ty=='d')sim.rel=performance.now()};$('#bPull').onclick=pull;cv.onpointerdown=pull;
$('#bStart').onclick=()=>{sim.sw=performance.now()};$('#bStop').onclick=stopSw;
$('#bA10').onclick=()=>{if(sim.mi){S.d[ex].T[sim.mi-1]=+(T10()+gauss()*.06).toFixed(2);commit()}};
$('#bSample').onclick=()=>{S.name=SAMPLE.name;S.group=SAMPLE.group;S.m=[...SAMPLE.m];S.d=JSON.parse(JSON.stringify(SAMPLE.d));commit();if(cur=='rep')report()};
$('#bClear').onclick=()=>{const s=S.sim,g=S.g;S=fresh();S.sim=s;S.g=g;commit();if(cur=='rep')report()};
$('#nm').oninput=e=>{S.name=e.target.value;save();report()};$('#gr').oninput=e=>{S.group=e.target.value;save();report()};
$('#bPrint').onclick=()=>print();
[['sk1','k1'],['sk2','k2'],['sm0','m0'],['snz','noise']].forEach(([i,k])=>{$('#'+i).value=S.sim[k];$('#'+i).oninput=e=>{const v=num(e.target.value);if(v>=0){S.sim[k]=v;save()}}});
$('#sg').value=S.g;$('#sg').oninput=e=>{const v=num(e.target.value);if(v>0){S.g=v;save();refresh()}};
let rz;new ResizeObserver(()=>{sim.dirty=true;cancelAnimationFrame(rz);rz=requestAnimationFrame(()=>cur!='rep'&&refresh())}).observe($('#plot'));new ResizeObserver(()=>sim.dirty=true).observe(cv);

readC();applyLang();setTab('s1');requestAnimationFrame(draw);
