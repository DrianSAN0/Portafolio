/* Backtest (prueba ciega) e informe con IA */
let BT=null,REPORT="";
const _show2=show;show=function(hi){_show2(hi);backtest()};
const _sum=summary;summary=function(){return _sum()+(BT?"\nBacktest (prueba ciega, "+BT.te+" de "+BT.T+" observaciones): "+BT.res.map(r=>`${r.name}: acumulado ${pc(r.cum)}, caída máxima ${pc(r.dd)}`).join("; "):"")};
function backtest(){const box=$("#btbox");BT=null;
 if(SRC.t!="hist"||!SRC.series||SRC.series[0].length!=A.length){box.innerHTML='<p class="note">Sube un histórico de precios o retornos para ver cómo habría funcionado cada portafolio en un período que el modelo no vio.</p>';return}
 const S=SRC.series,T=S.length;if(T<24){box.innerHTML='<p class="note">El backtest necesita al menos 24 observaciones.</p>';return}
 const k=Math.floor(T*.7),tr=S.slice(0,k),te=S.slice(k),st=Data.stats(tr,SRC.freq),f=SRC.freq,rf=num($("#rf").value)/100,sw=A.reduce((s,a)=>s+(+a.w||0),0)||1,w0=A.map(a=>(+a.w||0)/sw);
 let C0=st.corr;if(!Fin.isPSD(C0))C0=Fin.shrinkPSD(C0);
 const r=Fin.run({mu:st.mu,vol:st.vol,C:C0,w0,lo:LIM.lo,hi:LIM.hi,rf,tau:num($("#tau").value)||.05,views:[]});
 const res=r.portfolios.map(p=>{let v=100,pk=100,dd=0;const path=[100],rets=[];te.forEach(row=>{const x=row.reduce((s,y,i)=>s+y*p.w[i],0);rets.push(x);v*=1+x;path.push(v);pk=Math.max(pk,v);dd=Math.min(dd,v/pk-1)});
  const m=rets.reduce((a,b)=>a+b,0)/rets.length,sd=Math.sqrt(rets.reduce((a,b)=>a+(b-m)**2,0)/(rets.length-1))||1e-9;
  return{name:p.name,path,cum:v/100-1,dd,vol:sd*Math.sqrt(f),sh:(m*f-rf)/(sd*Math.sqrt(f))}});
 BT={res,T,te:te.length,k};const W=640,H=300,L=44,B=28,mn=Math.min(...res.flatMap(r=>r.path))*.995,mx=Math.max(...res.flatMap(r=>r.path))*1.005,N=te.length;
 const X=i=>L+i/N*(W-L-10),Y=v=>H-B-(v-mn)/(mx-mn||1)*(H-B-10);
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de Bs 100 en el período de prueba"><line x1="${L}" y1="${H-B}" x2="${W-8}" y2="${H-B}" stroke="#555"/><line x1="${L}" y1="8" x2="${L}" y2="${H-B}" stroke="#555"/>`;
 for(let i=0;i<=4;i++){const v=mn+(mx-mn)*i/4;s+=`<text class="m" x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v.toFixed(1).replace(".",",")}</text>`}
 s+=`<text class="m" x="${W/2}" y="${H-6}" text-anchor="middle">Períodos de prueba (1 a ${N})</text>`;
 res.forEach((r,i)=>s+=`<polyline fill="none" stroke="${COL[i]}" stroke-width="${i==0?3:2}" ${i==0?'stroke-dasharray="6 4"':""} points="${r.path.map((v,j)=>X(j)+","+Y(v)).join(" ")}"/>`);
 const best=res.slice(1).reduce((a,b)=>b.sh>a.sh?b:a),act=res[0],rc=res.find(x=>x.name==REC.chosen.name);
 box.innerHTML=`<p class="note">Se optimizó con las primeras ${k} observaciones y se evaluó en las últimas ${N}, que el modelo no vio. Se supone rebalanceo en cada período y que el pasado no garantiza el futuro.</p>`+s+"</svg>"+
 `<div class="leg">${res.map((r,i)=>`<span><span class="dot" style="background:${COL[i]}"></span>${r.name}</span>`).join("")}</div><div class="scroll"><table><tr><th>Portafolio</th><th>Bs 100 → </th><th>Retorno acumulado</th><th>Caída máxima</th><th>Volatilidad</th><th>Sharpe</th></tr>`+
 res.map((r,i)=>`<tr><td><span class="dot" style="background:${COL[i]}"></span>${r.name}</td><td>${r.path[r.path.length-1].toFixed(1).replace(".",",")}</td><td class="${r.cum>=act.cum?"pos":"neg"}">${pc(r.cum)}</td><td>${pc(r.dd)}</td><td>${pc(r.vol)}</td><td>${r.sh.toFixed(2).replace(".",",")}</td></tr>`).join("")+"</table></div>"+
 `<p>La estrategia recomendada («${rc.name}») terminó con ${pc(rc.cum)} frente a ${pc(act.cum)} del portafolio actual en el período de prueba. La de mejor Sharpe fue «${best.name}».</p>`}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function md(t){let h="",ul=false;const cl=()=>{if(ul){h+="</ul>";ul=false}};
 esc(t).split("\n").forEach(l=>{if(/^\s*#{1,4}\s/.test(l)){cl();h+=`<h3 style="font-size:16px;margin:16px 0 4px">${l.replace(/^\s*#+\s/,"")}</h3>`}else if(/^\s*[-*]\s/.test(l)){if(!ul){h+="<ul>";ul=true}h+=`<li>${l.replace(/^\s*[-*]\s/,"")}</li>`}else if(l.trim()){cl();h+=`<p>${l}</p>`}else cl()});cl();return h.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>")}
function reportPrompt(){return `Eres analista financiero. Redacta en español un informe ejecutivo (máximo 600 palabras) para la gerencia de ${$("#aent").value||"la entidad"}, con sus resultados de optimización de portafolio. Usa EXCLUSIVAMENTE las cifras de abajo; no inventes datos ni porcentajes. Estructura con estos títulos (formato markdown con #): Resumen ejecutivo; Situación actual; Alternativas evaluadas; Recomendación y plan de acción; Riesgos y supuestos; Conclusión. Usa listas con guiones y no uses tablas. Explica sin jerga. Aclara que las cifras son ilustrativas y no son asesoría financiera.

Perfil del inversionista: ${REC.perfil}. Tasa libre de riesgo: ${$("#rf").value}%.
Origen de los datos: ${SRC.t=="hist"?SRC.msg:"tabla ingresada o cargada por el usuario; las correlaciones son supuestos."}
Activos: ${A.map(a=>`${a.n} (retorno ${a.r}%, volatilidad ${a.v}%)`).join("; ")}.
Resultados:
${summary()}
Veredicto del sistema: ${REC.verdict}. ${REC.text}
Advertencias: ${REC.cautions.join(" ")}`}
$("#akey").value=sessionStorage.getItem("ak")||"";
$("#ai").onclick=async()=>{const key=$("#akey").value.trim(),out=$("#aout");if(!key){out.innerHTML='<div class="alert bad">Pega tu API key de Anthropic.</div>';return}
 sessionStorage.setItem("ak",key);out.innerHTML='<p class="note">Generando informe…</p>';$("#ai").disabled=true;
 try{const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:$("#amodel").value.trim(),max_tokens:2000,messages:[{role:"user",content:reportPrompt()}]})});
  const d=await r.json();if(!r.ok)throw new Error((d.error&&d.error.message)||"Error "+r.status);
  REPORT=d.content.filter(b=>b.type=="text").map(b=>b.text).join("\n");out.innerHTML=md(REPORT);$("#acp").hidden=$("#adoc").hidden=false}
 catch(e){out.innerHTML=`<div class="alert bad">${esc(e.message)}${/fetch/i.test(e.message)?" Si abriste la página con doble clic, sírvela en local: en PowerShell, dentro de la carpeta, ejecuta <code>python -m http.server 8000</code> y abre http://localhost:8000":""}</div>`}
 $("#ai").disabled=false};
$("#acp").onclick=()=>navigator.clipboard.writeText(REPORT).then(()=>{$("#acp").textContent="Copiado"});
$("#adoc").onclick=()=>dl("informe.doc",`<html><head><meta charset="utf-8"><title>Informe</title></head><body style="font-family:Calibri,Arial"><h1>Informe de optimización de portafolio</h1><p><i>${new Date().toLocaleDateString("es-BO")}</i></p>${md(REPORT)}</body></html>`,"application/msword");
backtest();
