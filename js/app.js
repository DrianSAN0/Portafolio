const $=s=>document.querySelector(s),COL=["#e5766b","#6ea8fe","#5ec2a0","#c9a96a","#b48ee0","#e08ec1","#8ad0e0","#a3a3a3"];
const DEMO=[["Caja de ahorro MN",25,2,.5],["Cuenta corriente MN",15,.2,.1],["DPF 360 días BOB",40,5.5,1.2],["Depósito / instrumento USD",20,3,4.5]];
const DC=[[1,.5,.4,.1],[.5,1,.3,.1],[.4,.3,1,.1],[.1,.1,.1,1]];
let A,C,R,SRC={t:"demo"},LIM={lo:[],hi:[]};
const pc=(x,d=2)=>(x*100).toFixed(d).replace(".",",")+"%";
const num=s=>{const m=String(s).match(/-?\d+(?:[.,]\d+)?/);return m?parseFloat(m[0].replace(",",".")):NaN};
function setData(rows,corr,src){if(src)SRC=src;A=rows.map(r=>({n:r[0],w:r[1],r:r[2],v:r[3],lo:r[4],hi:r[5]}));const n=A.length;C=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i==j?1:corr&&corr[i]&&corr[i][j]!=null?corr[i][j]:.3));draw()}
function draw(){
 $("#ta").innerHTML="<tr><th>Activo</th><th>Peso %</th><th>Retorno %</th><th>Volatilidad %</th><th>Mín %</th><th>Máx %</th></tr>"+A.map((a,i)=>`<tr><td><input class="n" aria-label="Nombre" data-i="${i}" data-k="n" value="${a.n}"></td>`+["w","r","v","lo","hi"].map(k=>`<td><input type="number" step="0.1" data-i="${i}" data-k="${k}" value="${a[k]??""}" placeholder="${k=="lo"?"mín":k=="hi"?"máx":""}"></td>`).join("")+"</tr>").join("");
 $("#tc").innerHTML="<tr><th></th>"+A.map((a,i)=>`<th title="${a.n}">A${i+1}</th>`).join("")+"</tr>"+A.map((a,i)=>`<tr><td>A${i+1} · ${a.n}</td>`+A.map((b,j)=>i==j?"<td>1</td>":j<i?`<td style="color:var(--mut)">${C[i][j]}</td>`:`<td><input type="number" step="0.05" min="-1" max="1" data-c="${i},${j}" value="${C[i][j]}"></td>`).join("")+"</tr>").join("");
 $("#vi").innerHTML=A.map((a,i)=>`<option value="${i}">${a.n}</option>`).join("");$("#vi").value=Math.min(3,A.length-1);calc()}
function calc(){
 const n=A.length,rf=num($("#rf").value)/100,hi=num($("#cap").value)/100,lo=num($("#min").value)/100,tau=num($("#tau").value)||.05;
 const sw=A.reduce((s,a)=>s+(+a.w||0),0)||1,w0=A.map(a=>(+a.w||0)/sw);
 const dq=[];dq.push(`<div class="alert ${Math.abs(sw-100)<.01?"":"bad"}">Suma de pesos: ${sw.toFixed(2).replace(".",",")}% ${Math.abs(sw-100)<.01?"(correcta)":"(se normaliza a 100%)"}</div>`);
 dq.push(SRC.t=="hist"?`<div class="alert">${SRC.msg}${SRC.corrEdit?" Las correlaciones fueron editadas a mano.":""}</div>`:`<div class="alert">Datos del documento: activos, pesos, retornos y volatilidades. <span class="tag s">supuesto</span> correlaciones, límites por activo y vistas. No vienen en el documento: montos, tipo de cambio BOB/USD y horizonte.</div>`);
 A.forEach(a=>{if(a.r/100<=rf)dq.push(`<div class="alert bad">«${a.n}» rinde ${pc(a.r/100)}, igual o menos que la tasa libre de riesgo (${pc(rf)}).</div>`)});
 const LO=A.map(a=>a.lo==null||isNaN(a.lo)?lo:a.lo/100),HI=A.map(a=>a.hi==null||isNaN(a.hi)?hi:a.hi/100);LIM={lo:LO,hi:HI};if(HI.reduce((s,x)=>s+x,0)<1-1e-9||LO.reduce((s,x)=>s+x,0)>1+1e-9||LO.some((x,i)=>x>HI[i])){$("#dq").innerHTML=dq.join("");$("#alerts").innerHTML='<div class="alert bad">Los límites por activo son incompatibles: los máximos deben sumar al menos 100% y los mínimos, como mucho 100%.</div>';return}
 if(!Fin.isPSD(C)){C=Fin.shrinkPSD(C);dq.push('<div class="alert bad">La matriz de correlaciones no era válida; se ajustó automáticamente.</div>')}
 $("#dq").innerHTML=dq.join("");
 const views=$("#von").value=="1"?[{i:+$("#vi").value,q:num($("#vq").value)/100,c:num($("#vc").value)/100}]:[];
 R=Fin.run({mu:A.map(a=>a.r/100),vol:A.map(a=>a.v/100),C,w0,lo:LO,hi:HI,rf,tau,views});
 $("#bln").textContent=`δ implícito del portafolio actual: ${R.delta.toFixed(1).replace(".",",")}. Retornos de equilibrio: ${R.bl.pi.map(x=>pc(x)).join(" · ")}. Con la vista: ${R.bl.mu.map(x=>pc(x)).join(" · ")}.`;
 show(hi)}
function show(hi){const P=R.portfolios,c0=P[0],al=[];
 $("#tr").innerHTML="<tr><th>Portafolio</th><th>Retorno</th><th>Riesgo</th><th>Sharpe</th><th>Δ retorno</th><th>Δ riesgo</th></tr>"+P.map((p,i)=>`<tr><td><span class="dot" style="background:${COL[i]}"></span>${p.name}</td><td>${pc(p.m)}</td><td>${pc(p.s)}</td><td>${p.sh.toFixed(2).replace(".",",")}</td><td class="${p.m>=c0.m?"pos":"neg"}">${i?pc(p.m-c0.m):"–"}</td><td class="${p.s<=c0.s?"pos":"neg"}">${i?pc(p.s-c0.s):"–"}</td></tr>`).join("");
 P.slice(1).forEach(p=>{p.w.forEach((x,i)=>{if(x>=LIM.hi[i]-1e-3&&LIM.hi[i]<.999)al.push(`«${p.name}» toca el límite de ${pc(LIM.hi[i],0)} en «${A[i].n}».`)})});
 $("#alerts").innerHTML=al.map(t=>`<div class="alert">${t}</div>`).join("");
 const top=(p)=>{const i=p.w.indexOf(Math.max(...p.w));return `${A[i].n} (${pc(p.w[i],0)})`},ms=P[2],rc=c0.rc,ri=rc.indexOf(Math.max(...rc));
 $("#txt").innerHTML=`<p>Hoy el portafolio rinde ${pc(c0.m)} con riesgo de ${pc(c0.s)} (Sharpe ${c0.sh.toFixed(2).replace(".",",")}). El activo que más riesgo aporta es «${A[ri].n}» (${pc(rc[ri],0)} del riesgo total).</p>
 <p>El de <b>máximo Sharpe</b> sube el Sharpe a ${ms.sh.toFixed(2).replace(".",",")}, con retorno de ${pc(ms.m)} y riesgo de ${pc(ms.s)}; se concentra en ${top(ms)}. El de <b>mínimo riesgo</b> baja la volatilidad a ${pc(P[1].s)} pero deja el retorno en ${pc(P[1].m)}. <b>Paridad de riesgo</b> reparte el riesgo en partes iguales (${pc(P[3].s)} de volatilidad) y <b>Black-Litterman</b>, con tu vista, propone un punto intermedio con retorno de ${pc(P[4].m)}.</p>
 <p class="note">Interpretación generada con reglas a partir de los resultados; el informe completo lo redacta la IA en el paso 3.</p>`;
 frontier();bars("#wb",P.map(p=>p.w),P);bars("#rb",P.map(p=>p.rc),P);
 $("#wl").innerHTML=$("#rl")?"":A.map((a,i)=>`<span><span class="dot" style="background:${COL[i]}"></span>${a.n}</span>`).join("")}
function frontier(){const F=R.frontier,P=R.portfolios,W=640,H=340,L=52,B=34;
 const pts=F.concat(P).map(p=>p),ax=A.map(a=>({s:a.v/100,m:a.r/100})),all=pts.concat(ax);
 const x0=0,x1=Math.max(...all.map(p=>p.s))*1.08,y0=Math.min(...all.map(p=>p.m))*.9,y1=Math.max(...all.map(p=>p.m))*1.08;
 const X=v=>L+(v-x0)/(x1-x0)*(W-L-14),Y=v=>H-B-(v-y0)/(y1-y0)*(H-B-14);
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Frontera eficiente de riesgo y retorno"><line x1="${L}" y1="${H-B}" x2="${W-8}" y2="${H-B}" stroke="#555"/><line x1="${L}" y1="8" x2="${L}" y2="${H-B}" stroke="#555"/>`;
 for(let i=0;i<=4;i++){const xv=x0+(x1-x0)*i/4,yv=y0+(y1-y0)*i/4;s+=`<text class="m" x="${X(xv)}" y="${H-B+16}" text-anchor="middle">${pc(xv,1)}</text><text class="m" x="${L-6}" y="${Y(yv)+4}" text-anchor="end">${pc(yv,1)}</text>`}
 s+=`<text class="m" x="${W/2}" y="${H-3}" text-anchor="middle">Riesgo (volatilidad)</text><text class="m" x="12" y="${H/2}" transform="rotate(-90 12 ${H/2})" text-anchor="middle">Retorno</text>`;
 s+=`<polyline fill="none" stroke="#c9a96a" stroke-width="2" points="${F.map(p=>X(p.s)+","+Y(p.m)).join(" ")}"/>`;
 ax.forEach((p,i)=>s+=`<circle cx="${X(p.s)}" cy="${Y(p.m)}" r="4" fill="none" stroke="#9aa0a8"><title>${A[i].n}</title></circle>`);
 P.forEach((p,i)=>s+=`<circle cx="${X(p.s)}" cy="${Y(p.m)}" r="7" fill="${COL[i]}"><title>${p.name}: ${pc(p.m)} / ${pc(p.s)}</title></circle>`);
 $("#fr").innerHTML=s+"</svg>";
 $("#frl").innerHTML='<span><span class="dot" style="background:#c9a96a"></span>Frontera eficiente</span><span><span class="dot" style="border:1px solid #9aa0a8"></span>Activos individuales</span>'+P.map((p,i)=>`<span><span class="dot" style="background:${COL[i]}"></span>${p.name}</span>`).join("")}
function bars(sel,data,P){let s=`<svg viewBox="0 0 640 ${P.length*38+8}" role="img">`;
 P.forEach((p,i)=>{let x=140;s+=`<text x="0" y="${i*38+24}">${p.name}</text>`;data[i].forEach((v,j)=>{const wd=Math.max(v,0)*480;s+=`<rect x="${x}" y="${i*38+8}" width="${wd}" height="24" rx="3" fill="${COL[j]}"><title>${A[j].n}: ${pc(v)}</title></rect>`;if(v>.07)s+=`<text x="${x+wd/2}" y="${i*38+25}" text-anchor="middle" style="fill:#111;font-weight:500">${Math.round(v*100)}%</text>`;x+=wd})});
 $(sel).innerHTML=s+"</svg>"}
function summary(){return R.portfolios.map(p=>`${p.name}: retorno ${pc(p.m)}, riesgo ${pc(p.s)}, Sharpe ${p.sh.toFixed(2)}, pesos: ${p.w.map((x,i)=>A[i].n+" "+pc(x,1)).join("; ")}`).join("\n")}
function dl(name,txt,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click()}
document.addEventListener("input",e=>{const t=e.target;
 if(t.dataset.k){const k=t.dataset.k,a=A[+t.dataset.i];if(k=="n")a.n=t.value;else if(k=="lo"||k=="hi"){const v=num(t.value);a[k]=isNaN(v)?undefined:v}else a[k]=num(t.value)||0;calc()}
 else if(t.dataset.c){const[i,j]=t.dataset.c.split(",").map(Number);let v=num(t.value);v=isNaN(v)?0:Math.max(-1,Math.min(1,v));C[i][j]=C[j][i]=v;SRC.corrEdit=true;calc()}
 else if(t.closest("#alerts,#ta,#tc")==null&&["rf","cap","min","tau","vi","vq","vc","von","perfil","capital"].includes(t.id))calc()});
document.addEventListener("change",e=>{if(["vi","von"].includes(e.target.id))calc()});
document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{const p=+b.dataset.p;C=C.map((r,i)=>r.map((x,j)=>i==j?1:p));SRC.corrEdit=true;draw()});
$("#add").onclick=()=>{if(A.length<8){setData(A.map(a=>[a.n,a.w,a.r,a.v,a.lo,a.hi]).concat([["Nuevo activo",0,4,3]]),C)}};
$("#del").onclick=()=>{if(A.length>2)setData(A.slice(0,-1).map(a=>[a.n,a.w,a.r,a.v,a.lo,a.hi]),C)};
$("#demo").onclick=()=>{init()};
$("#load").onclick=()=>{const rows=$("#paste").value.split(/\n/).map(l=>l.split(/[;\t]/)).filter(c=>c.length>=4).map(c=>[c[0].trim(),num(c[1]),num(c[2]),num(c[3])]).filter(r=>r.slice(1).every(x=>!isNaN(x)));if(rows.length>=2)setData(rows.slice(0,8),null,{t:"tabla"})};
$("#cp").onclick=async()=>{const t=`Actúa como analista financiero. Redacta un informe ejecutivo en español (máx. 1 página, listo para Word) sobre la optimización del portafolio de Inversiones Sur SRL (La Paz, Bolivia). Incluye: situación actual, comparación de portafolios, recomendación, riesgos y supuestos. Aclara que las correlaciones son supuestos y que las cifras son ilustrativas.\nTasa libre de riesgo: ${$("#rf").value}%.\nResultados:\n${summary()}`;
 try{await navigator.clipboard.writeText(t);$("#ok").textContent="Copiado. Pégalo en ChatGPT, Gemini o Claude."}catch{prompt("Copia el texto:",t)}};
$("#csv").onclick=()=>dl("resultados.csv","portafolio;retorno;riesgo;sharpe;"+A.map(a=>a.n).join(";")+"\n"+R.portfolios.map(p=>[p.name,p.m,p.s,p.sh,...p.w].join(";")).join("\n"),"text/csv");
$("#js").onclick=()=>dl("resultados.json",JSON.stringify({activos:A,correlaciones:C,portafolios:R.portfolios.map(({name,w,m,s,sh})=>({name,w,m,s,sh}))},null,2),"application/json");
function init(){$("#rf").value=1.5;$("#cap").value=60;$("#min").value=0;$("#tau").value=.05;$("#vq").value=4;$("#vc").value=50;setData(DEMO,DC,{t:"demo"})}
