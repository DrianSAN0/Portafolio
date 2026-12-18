/* Lectura de archivos (Excel/CSV) y cálculo de estadísticas desde un histórico */
const Data=(()=>{
const norm=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
function cell(x){if(typeof x=="number")return x;if(x==null||x instanceof Date)return NaN;let s=String(x).replace(/[%\s]/g,"");if(!/^[-+]?[\d.,]+$/.test(s)||!/\d/.test(s))return NaN;
 if(s.includes(",")&&s.includes(".")){const d=s.lastIndexOf(",")>s.lastIndexOf(".")?",":".";s=d==","?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"")}
 else if((s.match(/\./g)||[]).length>1)s=s.replace(/\./g,"");else s=s.replace(",",".");return parseFloat(s)}
function csv(t){const L=t.replace(/^\uFEFF/,"").split(/\r?\n/).filter(l=>l.trim()),f=L[0],d=[";","\t",","].map(c=>[c,f.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
 return L.map(l=>{const o=[];let c="",q=false;for(const ch of l){if(ch=='"')q=!q;else if(ch==d&&!q){o.push(c);c=""}else c+=ch}o.push(c);return o.map(x=>x.trim())})}
function read(file){return new Promise((ok,no)=>{const r=new FileReader(),isT=/\.(csv|txt)$/i.test(file.name);r.onerror=()=>no(new Error("No se pudo leer el archivo."));
 r.onload=()=>{try{if(isT)return ok(csv(r.result));const wb=XLSX.read(new Uint8Array(r.result),{type:"array",cellDates:true});
 ok(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:null}))}catch(e){no(new Error("El archivo no se pudo interpretar. ¿Es un Excel o CSV válido?"))}};
 isT?r.readAsText(file):r.readAsArrayBuffer(file)})}
function hist(rows,h,o){const skip=/fecha|date|period|^mes$|^dia$|^t$/,cols=[];
 for(let j=0;j<h.length;j++){if(skip.test(h[j]))continue;const v=rows.slice(1).map(r=>cell(r[j]));if(v.filter(x=>!isNaN(x)).length>=.8*v.length)cols.push(j)}
 if(cols.length<2)return{error:"No encontré al menos 2 columnas numéricas de activos."};
 let warn="";if(cols.length>8){cols.length=8;warn="Se usaron solo las primeras 8 columnas."}
 const M=rows.slice(1).map(r=>cols.map(j=>cell(r[j]))).filter(r=>r.every(x=>!isNaN(x)));
 const all=M.flat(),med=[...all].sort((a,b)=>a-b)[all.length>>1],tipo=o.tipo!="auto"?o.tipo:(all.every(x=>x>0)&&med>1.5?"precios":"retornos");
 let Rt;if(tipo=="precios"){if(all.some(x=>x<=0))return{error:"Hay precios menores o iguales a 0."};Rt=M.slice(1).map((r,t)=>r.map((x,j)=>x/M[t][j]-1))}
 else Rt=Math.max(...all.map(Math.abs))>1?M.map(r=>r.map(x=>x/100)):M;
 const T=Rt.length;if(T<12)return{error:`Solo hay ${T} observaciones utilizables; se necesitan al menos 12.`};
 if(T<36)warn+=(warn?" ":"")+"Pocas observaciones (menos de 36): las estimaciones son poco confiables.";
 const n=cols.length,f=o.freq,mean=[...Array(n)].map((_,j)=>Rt.reduce((s,r)=>s+r[j],0)/T),
 sd=mean.map((m,j)=>Math.max(Math.sqrt(Rt.reduce((s,r)=>s+(r[j]-m)**2,0)/(T-1)),1e-6));
 const corr=[...Array(n)].map((_,a)=>[...Array(n)].map((_,b)=>a==b?1:+(Rt.reduce((s,r)=>s+(r[a]-mean[a])*(r[b]-mean[b]),0)/((T-1)*sd[a]*sd[b])).toFixed(3)));
 const r3=x=>+x.toFixed(3),FN={252:"diaria",52:"semanal",12:"mensual"};
 const out=cols.map((j,k)=>[String(rows[0][j]??"Activo "+(k+1)).trim(),r3(100/n),r3(mean[k]*f*100),r3(sd[k]*Math.sqrt(f)*100)]);
 return{kind:"hist",rows:out,corr,warn,T,series:Rt,freq:f,msg:`Estadísticas calculadas con ${T} observaciones (${FN[f]}, ${tipo}). Retornos y volatilidades anualizados y correlaciones reales del histórico. Los pesos actuales se cargaron en partes iguales: edítalos en la tabla.`}}
function stats(Rt,f){const T=Rt.length,n=Rt[0].length,m=[...Array(n)].map((_,j)=>Rt.reduce((s,r)=>s+r[j],0)/T),sd=m.map((x,j)=>Math.max(Math.sqrt(Rt.reduce((s,r)=>s+(r[j]-x)**2,0)/(T-1)),1e-6));
 return{mu:m.map(x=>x*f),vol:sd.map(x=>x*Math.sqrt(f)),corr:m.map((_,a)=>m.map((_,b)=>a==b?1:Rt.reduce((s,r)=>s+(r[a]-m[a])*(r[b]-m[b]),0)/((T-1)*sd[a]*sd[b])))}}
function parse(rows,o){rows=rows.filter(r=>r&&r.some(c=>c!==null&&c!==""));if(rows.length<3)return{error:"El archivo necesita un encabezado y al menos 2 filas de datos."};
 const h=rows[0].map(norm),ci=k=>h.findIndex(x=>x.includes(k)),iw=ci("peso"),ir=ci("retorno")>=0?ci("retorno"):ci("rendim"),iv=ci("volat");
 if(iw>=0&&ir>=0&&iv>=0){const nm=h.findIndex((x,i)=>![iw,ir,iv].includes(i)&&/activo|nombre|instrumento/.test(x)),ni=nm>=0?nm:0;
  const out=rows.slice(1).map(r=>[String(r[ni]??"").trim(),cell(r[iw]),cell(r[ir]),cell(r[iv])]).filter(r=>r[0]&&r.slice(1).every(x=>!isNaN(x)));
  if(out.length<2)return{error:"No pude leer al menos 2 activos con peso, retorno y volatilidad."};
  [1,2,3].forEach(k=>{const mx=Math.max(...out.map(r=>Math.abs(r[k])));if(mx>0&&mx<=1.0001)out.forEach(r=>r[k]=+(r[k]*100).toFixed(4))});
  return{kind:"tabla",rows:out.slice(0,8),msg:`Tabla de portafolio cargada (${Math.min(out.length,8)} activos). Las correlaciones siguen siendo supuestos: edítalas abajo o sube un histórico.`}}
 return hist(rows,h,o)}
return{read,parse,csv,cell,stats}})();
if(typeof module!=="undefined")module.exports=Data;
