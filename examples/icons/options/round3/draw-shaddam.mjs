import {I,C,O,S,L,K,T,B,G,HI,HC,circ,range,dots,glint,reseed,both,brush,pol} from '../ink.mjs'
import {camera,box,loft,hexa,face,cuts,line,path,seed} from './solid.mjs'
const side='evil'
const riser={n:3,len:.7,w:.6,from:'right',fall:.4}
// G
const orb=(x,cy,R)=>S(circ(x,cy,R+1),1.4)+K(circ(x,cy,R-1.5),1.2)
const Gz=(()=>{seed(5);reseed(5)
  const P=camera([60,44,150],[0,8,0],192,50,82)
  let o='';const n=4,h=4.2
  for(let i=0;i<n;i++){const r=33-i*6.4
    o+=loft(P,i*h,[-r,r,-r,r],(i+1)*h,[-r+1.6,r-1.6,-r+1.6,r-1.6],{front:{n:3,len:.7,w:.55,from:'right',fall:.4},right:'i',top:'c'},1.6)
  }
  const y=n*h
  o+=loft(P,y,[-7,7,-7,7],y+9,[-4.4,4.4,-4.4,4.4],{front:{n:4,len:.7,w:.5,from:'bottom',u0:.45},right:'i',top:'c'},1.7)
  let s=orb(50,22,37)
  s+=C('M15.2 26C21 28 26 23 32 16.6C37 22 42 27.6 48 28.6C55 27 60 21 66.6 12.6C71 18 78 24 84.8 24.4C84 44 69 57.6 50 57.6C31 57.6 16.6 44 15.2 26Z')
  s+=I('M32 16.6C37 22 42 27.6 48 28.6C45 31 41 32.4 37 32.8C38.6 28 36 22 32 16.6Z')+I('M66.6 12.6C71 18 78 24 84.8 24.4C84.6 28 84 31 83 33.6C79 34.6 75 34.4 71 33.4C73.4 27 70.6 19 66.6 12.6Z')
  s+=B('19,37 32,39.6 46,37 58,30.6 63,26',2.2)+B('60,42 70,41.4 80,38.4',2.2)+B('25,45.6 33,47 42,45.6',2)
  s+=C('M23 9C29 -4.6 40 -11.6 52 -11.8C42 -7 34.6 1 31.8 13C30.6 18 23.8 17.6 22.2 13.8C21.6 12 22 10.6 23 9Z')
  s=s.replace('M23 9C29 -4.6 40 -11.6 52 -11.8C42 -7 34.6 1 31.8 13C30.6 18 23.8 17.6 22.2 13.8C21.6 12 22 10.6 23 9Z','M22.4 6C28 -5.6 39 -11.8 50 -12C41 -8 34 -2 30.6 7C29 11 22.4 11.4 21.4 9C21 8 21.6 7.4 22.4 6Z')+HC(31.4,6,36,-5,50,-11.8,38,9,9,1.7)
  return T('translate(0 5) translate(50 22) scale(.98) translate(-50 -22)',s)+o})()
// H the hall
const Hh=(()=>{seed(9);reseed(9)
  let o=S(circ(50,46,47),2)
  o+=range(4,i=>K(circ(50,46-i*.9,44-i*4),i%2?.7:1.5))
  o+=C(circ(50,41,29))+HI(74,24,86,42,72,62,186,11,15,1.7)+HI(27,22,13,42,28,62,-6,5,12,1.3)
  // throne
  o+=S('M32 71L44.4 -9L49.2 -12.4V71Z',1.6)+S('M68 71L55.6 -9L50.8 -12.4V71Z',1.6)+I('M46 16H54L58 71H42Z')
  o+=G('36.4,69 41.4,38 45.8,-5',2.2)+G('64.4,69 60.8,44 57.4,18',1.2)+C('M49.2 -10H50.8L50.6 20H49.4Z')
  o+=G('46.6,48 47.6,36 48.4,26',1.2)+G('53.4,48 52.4,36 51.6,26',1.2)
  o+=O('M43 56H57L59 60.4H41Z',1.2)+O('M41 60.4H59V71H41Z',1.2)+HI(41.6,60.8,50,60.8,58.6,60.8,90,7,8,1.3)
  o+=O('M37.4 51H42.6V71H36.4Z',1.3)+O('M57.4 51H62.6L63.6 71H57.4Z',1.3)+I('M59.6 53H62.4L63 71H60.4Z')+O('M36.4 48.6H43.6V52H36Z',1.3)+O('M56.4 48.6H63.6L64 52H56.4Z',1.3)
  // stairs
  const N=6;let y=70,hw=20
  for(let i=0;i<N;i++){const h=2.6+i*.75,t=1.3+i*.45,nw=hw+2.2+i*.9
    o+=O(`M${50-hw} ${y}H${50+hw}L${50+nw} ${y+t}H${50-nw}Z`,1)+I(`M${50-nw} ${y+t}H${50+nw}V${y+t+h}H${50-nw}Z`)
    y+=t+h-.2;hw=nw}
  return o})()
// I spice throne
const Ii=(()=>{seed(11);reseed(11)
  const P=camera([42,44,130],[0,24,4],176,50,46)
  let o=box(P,-27,27,0,4,-14,27,{front:riser,right:'i',top:'c'},1.9)
  const y=4
  o+=loft(P,y,[-10,10,-12,-9],y+44,[-4,4,-12,-9],{all:'i'},1.4)
  o+=loft(P,y,[-18,-9.5,-13,-3],y+56,[-6,-1.6,-12,-8],{front:{n:3,len:.8,w:.45,from:'bottom',u0:.45},right:'i',top:'c'},1.9)
  o+=loft(P,y,[9.5,18,-13,-3],y+56,[1.6,6,-12,-8],{front:{n:3,len:.8,w:.45,from:'bottom',u0:.45},right:{ink:true,n:3,len:.7,w:.25,from:'bottom'},top:'c'},1.9)
  const E={ink:true,edge:.8}
  o+=box(P,-18,-9.5,y,y+22,-6,13,{front:'c',right:E,top:'c'},1.9)
  o+=box(P,-9.5,9.5,y,y+11,-8,10,{front:{n:7,len:.75,w:.5,from:'top',fall:.3},right:'i',top:'c'},1.9)
  o+=box(P,9.5,18,y,y+22,-6,13,{front:'c',right:{ink:true,edge:.8,n:4,len:.6,w:.25,from:'bottom'},top:'c'},1.9)
  for(const x of[-13.75,13.75]){const[c,d]=P([x,y,19])
    o+=I(path([[x-2.9,y,13.1],[x+2.9,y,13.1],[x+2.9,y+18.5,13.1],[x-2.9,y+18.5,13.1]].map(P)))
    const[a,b]=P([x,y+18,13.2])
    o+=O(`M${c-13} ${d+5}C${c-9} ${d+2} ${c-5} ${d-5} ${c-2} ${d-9}Q${c} ${d-11} ${c+2.4} ${d-9}C${c+6} ${d-5} ${c+9} ${d+1} ${c+14} ${d+5}C${c+8} ${d+9} ${c-7} ${d+9} ${c-13} ${d+5}Z`,1.8)
    o+=HI(c+3,d-7.4,c+7,d-1,c+12,d+4.6,203,9,7,1.5)+dots([c-3,d+1,.8],[c-7,d+4,.8],[c-1.4,d-3,.7],[c,d+5,.9],[c-4,d+5.6,.6],[c+4,d+6,.6])
    o+=C(`M${a-2.6} ${b}H${a+2.6}C${a+2.6} ${b+5} ${c+1.6} ${b+10} ${c+2} ${d-7}Q${c} ${d-5} ${c-2} ${d-7}C${c-1.6} ${b+10} ${a-2.6} ${b+5} ${a-2.6} ${b}Z`)
    o+=B(`${a+1.2},${b-1} ${c+.8},${b+9} ${c+.8},${d-9}`,.9)+B(`${a-.8},${b-1} ${c-.5},${b+8} ${c-.6},${d-13}`,.7)}
  return T('translate(50 50) scale(1.1) translate(-50 -48)',o)})()
// J sceptre
const J=(()=>{seed(13);reseed(13)
  let v=O('M45.4 44H54.6L53 104H47Z',2.2)+I('M50.6 44H54.6L53 104H50.4Z')
  v+=range(3,i=>O(`M42.6 ${64+i*15}H57.4V${69+i*15}H42.6Z`,2)+I(`M52 ${64+i*15}H57.4V${69+i*15}H52Z`))
  v+=O('M45 103H55L58.6 110L50 121L41.4 110Z',2.2)+I('M50 121L58.6 110L55 103H51Z')
  v+=orb(50,4,22)
  v+=C('M29.8 8.6Q50 16.4 70.2 8.6C68 18.6 60 24.6 50 24.6C40 24.6 32 18.6 29.8 8.6Z')+I('M37 11.8C42 10.6 45 7 49 4L52 4C55 7.6 58 10.6 63 11.8Q50 14.8 37 11.8Z')+B('36,16.6 46,19.2 63,15.6',1.7)
  v+=C('M33.6 -2C37 -10 43.6 -14 51 -14C45 -11 41 -7 39.2 0C38.6 3 34.4 3 33.4 .8C33 -.2 33.2 -1 33.6 -2Z')+HC(39.4,0,42,-9,51.6,-13.8,35,6,8,1.5)
  v+=O('M42.6 42C28 35 19 18 23 -9C26.6 10 33 22 47.6 30L49.4 42Z',2.2)+HI(27,15,31,29,44,38,-52,7,8,1.3)
  v+=S('M57.4 42C72 35 81 18 77 -9C73.4 10 67 22 52.4 30L50.6 42Z',1.4)
  v+=range(3,i=>O(`M${38+i*2} ${40+i*5}H${62-i*2}V${45+i*5}H${38+i*2}Z`,2)+I(`M52.4 ${40+i*5}H${62-i*2}V${45+i*5}H52.4Z`))
  return T('rotate(33 50 50) translate(4 4) scale(.92)',v)})()
// K open sphere with stairway
const Kk=(()=>{seed(17);reseed(17)
  let o=orb(50,38,40)
  o+=C('M20 26C24.4 12 36 2.6 50 1.6C39 6 30.4 15 27.6 28C26.6 32.6 19.6 32 19.4 28.4Z')+HC(28,27,31.6,12,50,1.8,33,10,11,1.7)+HC(86,44,86,60,72,70,190,10,9,1.5)
  o+=C('M37 62L46.4 17H53.6L63 62Z')+I('M46.4 17H53.6L52 23H48Z')
  o+=HI(62,58,58,40,53.6,20,180,5,11,1.3)
  let y=61,hw=13
  for(let i=0;i<7;i++){const h=1.7+i*.6,t=1.6+i*.55,nw=hw+1.6+i*1.1
    o+=O(`M${50-hw} ${y}H${50+hw}L${50+nw} ${y+t}H${50-nw}Z`,1.1)+I(`M${50-nw} ${y+t}H${50+nw}V${y+t+h}H${50-nw}Z`)
    y+=t+h-.2;hw=nw}
  o+=I('M50 44.6C51.6 44.6 52.4 45.7 52.4 47C52.4 48.2 51.9 49.2 51.2 49.7C54 50.4 55 52 55.4 54.4L57 64.5H43L44.6 54.4C45 52 46 50.4 48.8 49.7C48.1 49.2 47.6 48.2 47.6 47C47.6 45.7 48.4 44.6 50 44.6Z')
  return o})()
export default [
  {name:'shaddamiv-f',side,body:Kk,note:'The mirrored sphere ship stands open, its split doorway lit behind the Emperor at the head of a great stair; the ship and split tower shape are from Part Two, joined here as one image.'},
  {name:'shaddamiv-g',side,body:Hh,note:'The split tower throne, empty, rising out of the glowing round hall at the top of its steps, from Part Two.'},
  {name:'shaddamiv-h',side,body:Ii,note:'The split tower throne with spice pouring from both arms, one stream for each player he pays; the throne shape is from Part Two, the spice is invented.'},
  {name:'shaddamiv-i',side,body:Gz,note:'The mirrored sphere ship above the stepped pyramid on Arrakis, with the dunes reflected in its side, from Part Two.'},
  {name:'shaddamiv-j',side,body:J,note:'A sceptre holding the sphere ship as an imperial orb; the sphere is from Part Two, the sceptre is invented.'},
]
