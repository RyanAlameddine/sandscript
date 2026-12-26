// Small 3D helper: hexahedra in real perspective, faces painted cream, ink, or cream with woodcut cuts.
const n1=n=>Math.round(n*100)/100
let s0=7; const rnd=()=>((s0=(s0*16807)%2147483647)/2147483647)
export const seed=n=>{s0=n*7919+1}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}
export const camera=(eye,at,f,cx=50,cy=50)=>{
  const w=unit(sub(at,eye)),r=unit(cross(w,[0,1,0])),u=cross(r,w)
  const P=p=>{const d=sub(p,eye),z=dot(d,w);return[n1(cx+f*dot(d,r)/z),n1(cy-f*dot(d,u)/z)]}
  P.eye=eye;return P}
export const path=ps=>'M'+ps.map(p=>p.join(' ')).join('L')+'Z'
/** Tapered cuts on quad a,b,c,d starting along edge a-b and running toward d-c; only between u0 and u1, longest at u1. */
export const cuts=([a,b,c,d],n,len,w=.6,col='@i',u0=0,u1=1,fall=.5)=>{
  const at=(u,v)=>[0,1].map(k=>(1-v)*((1-u)*a[k]+u*b[k])+v*((1-u)*d[k]+u*c[k]))
  const W=(u1-u0)/n;let o='';for(let i=0;i<n;i++){const t=(i+.5)/n,u=u0+(i+.4+rnd()*.2)*W,h=w*W/2,l=Math.min(1,len*(1-fall*(1-t))*(.72+rnd()*.42))
  const p=at(u-h,0),q=at(u,l),r=at(u+h,0),m1=at(u-h*.8,l*.5),m2=at(u+h*.8,l*.5);o+=`M${p.map(n1).join(' ')}L${m1.map(n1).join(' ')}L${q.map(n1).join(' ')}L${m2.map(n1).join(' ')}L${r.map(n1).join(' ')}Z`}
  return`<path d="${o}" fill="${col}"/>`}
/** Hexahedron: b = 4 base points, t = 4 top points, both counter-clockwise from above starting front-left: FL, FR, BR, BL. */
export const hexa=(P,b,t,style={},w=1.6)=>{
  const F={back:[b[2],b[3],t[3],t[2]],bottom:[b[3],b[2],b[1],b[0]],left:[b[3],b[0],t[0],t[3]],right:[b[1],b[2],t[2],t[1]],top:[t[0],t[1],t[2],t[3]],front:[b[0],b[1],t[1],t[0]]}
  const mid=q=>[0,1,2].map(k=>q.reduce((s,p)=>s+p[k],0)/4)
  let o=''
  for(const[k,q]of Object.entries(F)){
    const n=cross(sub(q[1],q[0]),sub(q[3],q[0]));if(dot(n,sub(P.eye,mid(q)))<=0)continue
    o+=face(q.map(P),style[k]??style.all??'c',w)}
  return o}
/** style: 'c' | 'i' | {n,len,w,from} with from = bottom|top|left|right | {ink:true,...cuts in cream} */
export const face=(q,st,w=1.6)=>{
  const ink=st==='i'||st.ink
  let o=`<path d="${path(q)}" fill="${ink?'@i':'@c'}" stroke="${ink?'@c':'@i'}" stroke-width="${ink?w*.55:w}"/>`
  if(ink)o=`<path d="${path(q)}" fill="@i" stroke="@i" stroke-width="${w}"/>`
  if(st.edge)o+=`<path d="${path(q)}" fill="none" stroke="@c" stroke-width="${st.edge}"/>`
  if(typeof st==='object'&&st.n){const[a,b,c,d]=q,r={bottom:[a,b,c,d],top:[d,c,b,a],left:[d,a,b,c],right:[b,c,d,a]}[st.from??'top'];o+=cuts(r,st.n,st.len,st.w,ink?'@c':'@i',st.u0,st.u1,st.fall)}
  return o}
export const box=(P,x0,x1,y0,y1,z0,z1,style,w)=>hexa(P,[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]],[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],style,w)
/** Prism between two rectangles [x0,x1,z0,z1] at heights y0,y1. */
export const loft=(P,y0,[a,b,c,d],y1,[e,f,g,h],style,w)=>hexa(P,[[a,y0,d],[b,y0,d],[b,y0,c],[a,y0,c]],[[e,y1,h],[f,y1,h],[f,y1,g],[e,y1,g]],style,w)
export const line=(P,ps,w=1,col='@i')=>`<path d="M${ps.map(p=>P(p).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="${w}"/>`
