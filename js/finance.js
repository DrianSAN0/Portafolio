/* Núcleo financiero de OptiPortafolio (sin dependencias). Pesos largos, suma 1, límites por activo. */
const Fin=(()=>{
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const mv=(M,v)=>M.map(r=>dot(r,v));
function cov(vol,C){const n=vol.length;return Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>vol[i]*vol[j]*C[i][j]+(i==j?1e-8:0)))}
// Proyección sobre {lo<=w<=hi, suma=1} por bisección
function proj(v,lo,hi){let a=Math.min(...v.map((x,i)=>x-hi[i])),b=Math.max(...v.map((x,i)=>x-lo[i]));
 for(let k=0;k<70;k++){const m=(a+b)/2,s=v.reduce((q,x,i)=>q+Math.min(hi[i],Math.max(lo[i],x-m)),0);s>1?a=m:b=m}
 const m=(a+b)/2;return v.map((x,i)=>Math.min(hi[i],Math.max(lo[i],x-m)))}
// min 0.5 w'Sw - t mu'w  (FISTA proyectado)
function solve(S,mu,t,lo,hi,w0){const L=S.reduce((s,r,i)=>s+r[i],0)||1;let w=w0,y=w0,tk=1;
 for(let k=0;k<2000;k++){const g=mv(S,y).map((x,i)=>x-t*mu[i]);const wn=proj(y.map((x,i)=>x-g[i]/L),lo,hi);
 const tn=(1+Math.sqrt(1+4*tk*tk))/2;y=wn.map((x,i)=>x+(tk-1)/tn*(x-w[i]));w=wn;tk=tn}return w}
function stats(w,mu,S,rf){const m=dot(w,mu),s=Math.sqrt(Math.max(dot(w,mv(S,w)),1e-14));return{m,s,sh:(m-rf)/s}}
// Frontera de Markowitz: barrido del parámetro t (0 = mínima varianza)
function frontier(mu,S,lo,hi,rf,K=100){const n=mu.length;let w=proj(Array(n).fill(1/n),lo,hi);const pts=[];
 for(let k=0;k<=K;k++){const t=k==0?0:Math.pow(10,-3+6.5*(k-1)/(K-1));w=solve(S,mu,t,lo,hi,w);pts.push({w,...stats(w,mu,S,rf)})}
 const minVar=pts[0],maxSharpe=pts.reduce((a,b)=>b.sh>a.sh?b:a);
 const clean=[];let best=-1;pts.forEach(p=>{if(p.m>best+1e-9){clean.push(p);best=p.m}});return{pts:clean,minVar,maxSharpe}}
function riskContrib(w,S){const g=mv(S,w),tot=dot(w,g)||1;return w.map((x,i)=>x*g[i]/tot)}
function riskParity(S){const n=S.length;let w=S.map((r,i)=>1/Math.sqrt(r[i]));const s0=w.reduce((a,b)=>a+b,0);w=w.map(x=>x/s0);
 for(let k=0;k<1000;k++){const rc=riskContrib(w,S).map(x=>Math.max(x,1e-12));w=w.map((x,i)=>x*Math.sqrt((1/n)/rc[i]));const s=w.reduce((a,b)=>a+b,0);w=w.map(x=>x/s)}return w}
function inv(M){const n=M.length,A=M.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>+(i==j))]);
 for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];const d=A[i][i];for(let j=0;j<2*n;j++)A[i][j]/=d;
 for(let r=0;r<n;r++)if(r!=i){const f=A[r][i];for(let j=0;j<2*n;j++)A[r][j]-=f*A[i][j]}}return A.map(r=>r.slice(n))}
// Black-Litterman: pi = rf + delta*S*wref ; vistas absolutas {i,q,c} con confianza c en (0,1)
function impliedDelta(wref,mu,S,rf){const v=dot(wref,mv(S,wref)),d=(dot(wref,mu)-rf)/v;return d>0?d:2.5}
function blReturns(S,wref,delta,rf,tau,views){const n=S.length,pi=mv(S,wref).map(x=>rf+delta*x);if(!views.length)return{pi,mu:pi};
 const A=inv(S.map(r=>r.map(x=>x*tau)));const M=A.map(r=>r.slice()),rhs=mv(A,pi);
 views.forEach(({i,q,c})=>{c=Math.min(.99,Math.max(.01,c));const om=(1/c-1)*tau*S[i][i];M[i][i]+=1/om;rhs[i]+=q/om});
 return{pi,mu:mv(inv(M),rhs)}}
// Matriz de correlación: semidefinida positiva (Cholesky con tolerancia)
function isPSD(C){const n=C.length,L=Array.from({length:n},()=>Array(n).fill(0));
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=C[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];
 if(i==j){if(s<-1e-9)return false;L[i][i]=Math.sqrt(Math.max(s,0))}else L[i][j]=L[j][j]>1e-9?s/L[j][j]:0}return true}
function shrinkPSD(C){let a=0,R=C;while(!isPSD(R)&&a<1){a+=.05;R=C.map((r,i)=>r.map((x,j)=>i==j?1:x*(1-a)))}return R}
function run({mu,vol,C,w0,lo,hi,rf,tau,views}){const S=cov(vol,C),fr=frontier(mu,S,lo,hi,rf);
 const delta=impliedDelta(w0,mu,S,rf),bl=blReturns(S,w0,delta,rf,tau,views),frBL=frontier(bl.mu,S,lo,hi,rf,60);
 const mk=(name,w,m)=>({name,w,...stats(w,mu,S,rf),rc:riskContrib(w,S)});
 return{S,delta,bl,frontier:fr.pts,portfolios:[mk("Actual",w0),mk("Mínimo riesgo",fr.minVar.w),mk("Máximo Sharpe",fr.maxSharpe.w),mk("Paridad de riesgo",riskParity(S)),mk("Black-Litterman",frBL.maxSharpe.w)]}}
return{cov,proj,solve,stats,frontier,riskContrib,riskParity,inv,impliedDelta,blReturns,isPSD,shrinkPSD,run}})();
if(typeof module!=="undefined")module.exports=Fin;
