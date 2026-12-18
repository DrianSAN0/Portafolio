/* Motor de recomendación: elige un portafolio según el perfil y arma el plan de rebalanceo */
const Rec=(()=>{
const RULES={conservador:"entre los portafolios con riesgo igual o menor al actual, se elige el de mayor Sharpe.",
 moderado:"se elige el de mayor Sharpe entre los que no concentran más de 50% en un solo activo.",
 agresivo:"entre los que igualan o superan el Sharpe actual, se elige el de mayor retorno esperado."};
const f=(x,d=2)=>(x*100).toFixed(d).replace(".",",")+"%",s2=x=>x.toFixed(2).replace(".",",");
function make(R,A,o){const P=R.portfolios,cur=P[0],cand=P.slice(1),mx=p=>Math.max(...p.w);
 const maxBy=(a,k)=>a.reduce((x,y)=>y[k]>x[k]?y:x),minBy=(a,k)=>a.reduce((x,y)=>y[k]<x[k]?y:x);let pool,ch;
 if(o.perfil=="conservador"){pool=cand.filter(p=>p.s<=cur.s*1.0001);if(!pool.length)pool=[minBy(cand,"s")];ch=maxBy(pool,"sh")}
 else if(o.perfil=="agresivo"){pool=cand.filter(p=>p.sh>=cur.sh);if(!pool.length)pool=[maxBy(cand,"sh")];ch=maxBy(pool,"m")}
 else{pool=cand.filter(p=>mx(p)<=.5);if(!pool.length)pool=[cand.reduce((a,b)=>mx(b)<mx(a)?b:a)];ch=maxBy(pool,"sh")}
 const gain=ch.sh-cur.sh,go=gain>Math.max(.05,.05*Math.abs(cur.sh)),moves=A.map((a,i)=>{const d=ch.w[i]-cur.w[i];
  return{name:a.n,from:cur.w[i],to:ch.w[i],d,action:Math.abs(d)<.02?"Mantener":d>0?"Aumentar":"Reducir"}});
 const c=[];
 if(o.src&&o.src.t=="hist")c.push("Los retornos esperados salen del promedio histórico: son una estimación ruidosa del futuro. Revisa si son razonables antes de decidir.");
 else c.push("Las correlaciones son supuestos, no datos medidos. Sube un histórico de precios para calcularlas con datos reales.");
 if(o.src&&o.src.warn)c.push(o.src.warn);
 if(go)ch.w.forEach((x,i)=>{if(x>=o.hi[i]-1e-3&&o.hi[i]<.999)c.push(`La recomendación llega al límite de ${f(o.hi[i],0)} en «${A[i].n}»: depende mucho de ese activo.`);
  if(x>.05&&A[i].r/100<=o.rf)c.push(`«${A[i].n}» rinde menos que la tasa libre de riesgo (${f(o.rf)}) y aun así recibe ${f(x,1)}: se usa para reducir riesgo.`)});
 if(ch.name=="Black-Litterman"&&o.view)c.push(`Este resultado depende de tu vista: «${o.view.n}» con retorno de ${s2(o.view.q)}% y confianza de ${Math.round(o.view.c)}%.`);
 c.push("Cifras ilustrativas con fines académicos. No es asesoría financiera.");
 const text=go?`Con perfil ${o.perfil}, la mejor opción es el portafolio «${ch.name}»: sube el Sharpe de ${s2(cur.sh)} a ${s2(ch.sh)}, con retorno esperado de ${f(ch.m)} (hoy ${f(cur.m)}) y riesgo de ${f(ch.s)} (hoy ${f(cur.s)}).`
  :`Con perfil ${o.perfil}, ningún portafolio mejora de forma relevante al actual (el mejor candidato según tu perfil, «${ch.name}», tiene Sharpe ${s2(ch.sh)} frente a ${s2(cur.sh)} del actual). Conviene mantener la distribución actual.`;
 return{perfil:o.perfil,rule:RULES[o.perfil],chosen:ch,verdict:go?"rebalancear":"mantener",moves,cautions:c,text}}
return{make}})();
if(typeof module!=="undefined")module.exports=Rec;
