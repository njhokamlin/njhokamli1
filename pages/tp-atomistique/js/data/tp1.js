const TP1_CARDS = [
  { title: "خطوات Orbital Viewer (تتكرر في كل تجربة)", open: true, html: String.raw`${list(["<b>File / New</b>", "<b>Display / Orbitals</b> (أيقونة ψ=): أدخل n و l و m، وضع Protons = Z", "اترك Factor والزوايا و x,y,z كما هي", "<b>Display / Render</b>: اختر Points أو Polygons. إذا كان Quick Rendering مفعلاً يُرسم رسم سريع ثم الدقيق", "<b>Point Options</b>: عدد النقاط. <b>Polygon</b>: قيمة Psi^2 probability 10^ (الأكثر سلبية تعطي سطحاً أبعد، والكبيرة جداً قد تُخفي المدار)", "<b>Cutaway</b>: Plane (1/2)، Corner (1/4)، Wedge (1/8)", "<b>Asymptote Options</b>: لإظهار العناصر العقدية"])}
<p>Points: كثافة النقاط تمثل كثافة الاحتمال. Polygons: سطح تساوي الاحتمال $|\Psi|^2=cste$ وليس حدوداً صلبة للذرة.</p>` },
  { title: "I. الهيدروجين Z=1", open: true, html: String.raw`<p>1) $1s^1$ &nbsp; 2) خانة التكافؤ ${boxes("1")}
</p>
<p>3) $n=1,\ l=0,\ m=0$ أي $\Psi_{1,0,0}$ مع $s=+\frac12$</p>
<p>4) أدخل 1,0,0. في Points: سحابة كروية كثيفة قرب النواة. في Polygons: كرة. في القطع: لا توجد أي طبقة فارغة (0 عقدة).</p>
<p>$$\Psi_{1s}=\frac{1}{\sqrt{\pi a_0^3}}e^{-r/a_0}$$</p>
${french("L’orbitale 1s est sphérique, centrée sur le noyau, sans nœud. Les points représentent la densité de probabilité ; la surface est une surface d’isodensité.")}` },
  { title: "II. الكربون Z=6", open: false, html: String.raw`<p>1) $1s^2\,2s^2\,2p^2$</p>
<p>2) 2s ${boxes("2")}
 2p ${boxes("110")}
</p>
<p>3) $\Psi_{2,0,0},\ \Psi_{2,1,-1},\ \Psi_{2,1,0},\ \Psi_{2,1,1}$</p>
<p>4) <b>2s</b> (أدخل 2,0,0): كروي، وفي القطع ترى كرة داخلية ثم فراغاً ثم قشرة خارجية: عقدة كروية واحدة عند $r=2a_0/Z$. مقارنة بـ 1s: أكبر حجماً وله عقدة. إذا لم تظهر الكرة الداخلية غيّر قيمة Psi^2.</p>
<p>5) <b>2p</b> (l=1 و m=-1,0,1): فصان بطورين متعاكسين وعقدة مستوية واحدة.</p>
${table([["المدار", "المحور", "المستوى العقدي"], ["$2p_x$", "x", "(yOz)"], ["$2p_y$", "y", "(xOz)"], ["$2p_z$ (m=0)", "z", "(xOy)"]])}
<p class=n>ربط m=±1 بـ x أو y اصطلاح، فتأكد من المحاور على الشاشة.</p>
${french("La 2s est sphérique, plus grande que la 1s, avec un nœud sphérique. Chaque 2p a deux lobes de phases opposées et un plan nodal ; les trois sont perpendiculaires.")}` },
  { title: "III. الحديد Z=26", open: false, html: String.raw`<p>1) $1s^2\,2s^2\,2p^6\,3s^2\,3p^6\,4s^2\,3d^6=[Ar]\,3d^6\,4s^2$</p>
<p>2) 4s ${boxes("2")}
 3d ${boxes("21111")}
 (4 إلكترونات عازبة)</p>
<p>3) $\Psi_{4,0,0}$ و $\Psi_{3,2,m}$ مع $m\in\{-2,-1,0,1,2\}$</p>
<p>4) <b>4s</b>: كرة بها 3 عقد كروية. التدرج: 1s (0) ثم 2s (1) ثم 4s (3)، ويزداد الحجم مع n.</p>
<p>5) <b>3d</b>: لا عقد شعاعية، وعقدتان زاويتان.</p>
${table([["المدار", "الشكل", "العناصر العقدية"], ["$d_{xy}$", "4 فصوص بين x و y", "(xOz), (yOz)"], ["$d_{xz}$", "4 فصوص بين x و z", "(xOy), (yOz)"], ["$d_{yz}$", "4 فصوص بين y و z", "(xOy), (xOz)"], ["$d_{x^2-y^2}$", "4 فصوص على المحورين", "المستويان $y=\\pm x$"], ["$d_{z^2}$", "فصان وحلقة", "مخروطان $\\theta\\approx54.7^\\circ,125.3^\\circ$"]])}
${french("Les orbitales 3d possèdent deux surfaces nodales : deux plans pour quatre d’entre elles, deux cônes pour d(z²).")}` }
];
