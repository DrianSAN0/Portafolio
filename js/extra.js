/* Carga de archivos, recomendación y arranque */
let REC,LASTROWS;
function loadRows(rows){const res=Data.parse(rows,{tipo:$("#ftipo").value,freq:+$("#ffreq").value});
 if(res.error){$("#fmsg").innerHTML=`<div class="alert bad">${res.error}</div>`;return}
 $("#fmsg").innerHTML=`<div class="alert">Archivo cargado correctamente.</div>`+(res.warn?`<div class="alert bad">${res.warn}</div>`:"");
 setData(res.rows,res.corr||null,{t:res.kind=="hist"?"hist":"tabla",msg:res.msg,warn:res.warn,series:res.series,freq:res.freq});$("#von").value="0";calc()}
$("#file").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{LASTROWS=await Data.read(f);loadRows(LASTROWS)}catch(err){$("#fmsg").innerHTML=`<div class="alert bad">${err.message}</div>`}};
["ftipo","ffreq"].forEach(id=>$("#"+id).onchange=()=>LASTROWS&&loadRows(LASTROWS));
const _show=show;show=function(hi){_show(hi);rec()};
function rec(){const cap=num($("#capital").value)||0,view=$("#von").value=="1"?{n:A[+$("#vi").value].n,q:num($("#vq").value),c:num($("#vc").value)}:null;
 REC=Rec.make(R,A,{perfil:$("#perfil").value,rf:num($("#rf").value)/100,hi:LIM.hi,view,src:SRC});
 const go=REC.verdict=="rebalancear",sg=d=>(d>=0?"+":"")+(d*100).toFixed(1).replace(".",",");
 $("#recbox").innerHTML=`<p><span class="badge ${go?"go":"keep"}">${go?"REBALANCEAR":"MANTENER"}</span></p><p style="font-size:18px">${REC.text}</p>`+
 (go?`<div class="scroll"><table><tr><th>Activo</th><th>Hoy</th><th>Recomendado</th><th>Cambio</th><th>Acción</th>${cap?"<th>Monto (Bs)</th>":""}</tr>`+
  REC.moves.map(m=>`<tr><td>${m.name}</td><td>${pc(m.from,1)}</td><td>${pc(m.to,1)}</td><td class="${m.d>=0?"pos":"neg"}">${sg(m.d)} pp</td><td>${m.action}</td>${cap?`<td>${m.d>=0?"+":""}${Math.round(m.d*cap).toLocaleString("es-BO")}</td>`:""}</tr>`).join("")+"</table></div>":"")+
 `<h3 style="font-size:15px;margin:18px 0 6px">A tener en cuenta</h3>`+REC.cautions.map(t=>`<div class="alert">${t}</div>`).join("")+
 `<p class="note"><b>Regla del perfil ${REC.perfil}:</b> ${REC.rule}</p>`}
function summary(){return R.portfolios.map(p=>`${p.name}: retorno ${pc(p.m)}, riesgo ${pc(p.s)}, Sharpe ${p.sh.toFixed(2)}, pesos: ${p.w.map((x,i)=>A[i].n+" "+pc(x,1)).join("; ")}`).join("\n")+"\nRecomendación: "+REC.text+"\nAcciones: "+REC.moves.map(m=>`${m.name} ${m.action} (${pc(m.from,1)} → ${pc(m.to,1)})`).join("; ")}
init();
