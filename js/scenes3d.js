/* Scènes 3D du portfolio, pilotées par le défilement.
   Chaque <div class="s3d" data-scene="..."> d'index.html reçoit sa scène.
   Three.js n'est téléchargé qu'à l'approche d'une scène, et une seule est dessinée à la fois. */
(()=>{
const hosts=[...document.querySelectorAll('.s3d')];
if(!hosts.length)return;
const off=()=>hosts.forEach(h=>h.classList.add('off'));
hosts.forEach(h=>h.querySelector('.s3d-skip').addEventListener('click',()=>h.nextElementSibling.scrollIntoView({behavior:'smooth',block:'start'})));
let started=false;
const near=new IntersectionObserver(es=>{if(!started&&es.some(e=>e.isIntersecting)){started=true;near.disconnect();start().catch(e=>{console.warn('Scènes 3D indisponibles',e);off()})}},{rootMargin:'60% 0px'});
hosts.forEach(h=>near.observe(h));

async function start(){
const T=await import('three');
const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const small=Math.min(innerWidth,innerHeight)<600;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=(p,a,b)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x)};
const V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const ORANGE='#ff8c1a',BG='#080c10';
if(small)document.querySelectorAll('.s3d-few').forEach(e=>e.hidden=false);
const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
// sans carte graphique utilisable, on préfère masquer les scènes que figer la page
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!window.s3dForce});
R.shadowMap.autoUpdate=false;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;
const env=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const cam=new T.PerspectiveCamera(38,1,.05,400);

/* ---------- outils communs ---------- */
function stage(envI,fog){
  const s=new T.Scene();s.background=new T.Color(BG);s.environment=env;s.environmentIntensity=envI;
  if(fog)s.fog=new T.Fog(BG,...fog);return s;
}
function sun(s,color,power,pos,size){
  const l=new T.DirectionalLight(color,power);l.position.set(...pos);l.castShadow=true;
  l.shadow.mapSize.set(small?1024:2048,small?1024:2048);
  Object.assign(l.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:1,far:160});
  l.shadow.bias=-.0004;l.shadow.normalBias=.06;s.add(l);return l;
}
const mat=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.7,metalness:0,...o});
const D=new T.Object3D();
/* Kit : beaucoup de pièces identiques, chacune avec sa trajectoire de montage */
class Kit{
  constructor(material,geo=new T.BoxGeometry(1,1,1),shadow=true){this.m=material;this.g=geo;this.a=[];this.sh=shadow}
  add(pos,size,from=[0,0,0],t=[0,.001],rot=[0,0,0]){this.a.push({pos,size,from,t,rot});return this}
  build(s){this.i=new T.InstancedMesh(this.g,this.m,this.a.length);this.i.castShadow=this.sh;this.i.receiveShadow=true;this.i.frustumCulled=false;s.add(this.i);return this}
  set(p){
    if(p===this.p)return;this.p=p;
    this.a.forEach((k,n)=>{const q=1-ease(p,...k.t);
      D.position.set(k.pos[0]+k.from[0]*q,k.pos[1]+k.from[1]*q,k.pos[2]+k.from[2]*q);
      D.rotation.set(...k.rot);D.scale.set(...k.size);D.updateMatrix();this.i.setMatrixAt(n,D.matrix)});
    this.i.instanceMatrix.needsUpdate=true;
  }
}
/* barre entre deux points, axe Y */
const UP=V(0,1,0),dir=V(0,0,0);
function bar(a,b,r){dir.subVectors(b,a);D.position.copy(a).addScaledVector(dir,.5);D.scale.set(r,dir.length(),r);D.quaternion.setFromUnitVectors(UP,dir.normalize());D.updateMatrix();return D.matrix}
/* caméra : une position et une cible par étape */
function shots(list){const o={pos:V(0,0,0),at:V(0,0,0)};return p=>{
  const x=clamp(p)*(list.length-1),i=Math.min(list.length-2,Math.floor(x)),k=ease(x-i,.08,.92);
  o.pos.lerpVectors(V(...list[i][0]),V(...list[i+1][0]),k);o.at.lerpVectors(V(...list[i][1]),V(...list[i+1][1]),k);return o}}
function fade(m,o){m.opacity=o;const t=o<.995;if(m.transparent!==t){m.transparent=t;m.needsUpdate=true}m.depthWrite=!t}

/* ---------- 1. gymnase ---------- */
function gymnase(){
  const s=stage(.35,[95,210]);
  s.add(new T.HemisphereLight('#9dbbe0','#2a2015',.9));sun(s,'#ffd9a8',3.4,[-42,48,46],52);
  const M={steel:mat('#ff7a12',{roughness:.45,metalness:.25}),conc:mat('#6f757b'),slab:mat('#8d9296'),wall:mat('#6d7f4c'),roof:mat('#5c646b',{roughness:.5,metalness:.4}),
    glass:new T.MeshStandardMaterial({color:'#a9d3ea',transparent:true,opacity:.24,roughness:.08,metalness:.5,depthWrite:false,side:T.DoubleSide}),
    pv:mat('#1f46c8',{roughness:.22,metalness:.5,emissive:'#0b1f7a',emissiveIntensity:.6}),wood:mat('#c08a50',{roughness:.4}),line:mat('#ffffff'),seat:mat('#f2a533'),
    win:mat('#ffd9a0',{emissive:'#ffb45a',emissiveIntensity:1.5}),leaf:mat('#4e6238',{flatShading:true}),trunk:mat('#5b4a38')};
  const ground=new T.Mesh(new T.CircleGeometry(200,64),mat('#1c2521',{roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;s.add(ground);
  const K={};for(const k in M)K[k]=new Kit(M[k],k==='leaf'?new T.IcosahedronGeometry(1,1):undefined,k!=='glass');
  // dalles et abords
  K.conc.add([0,.06,2],[62,.12,54]).add([0,.3,-4],[50,.4,30]).add([2,.3,15.4],[46,.4,11]);
  K.wood.add([3,.55,-1.5],[36,.12,17],[0,2.2,0],[.3,.42]);
  for(const [x,z,w,d] of [[3,-9,32,.12],[3,6,32,.12],[-13,-1.5,.12,15],[19,-1.5,.12,15],[3,-1.5,.12,15],[-7,-1.5,.12,15],[13,-1.5,.12,15]])K.line.add([x,.63,z],[w,.04,d],[0,2.2,0],[.3,.42]);
  // ossature : 9 portiques
  for(let i=0;i<9;i++){const x=-24+i*6,d=i*.011;
    for(const z of [-18,10])K.steel.add([x,4.9,z],[.42,8.9,.42],[0,5,0],[.02+d,.12+d]);
    const t=[.12+d,.23+d],u=[0,11,0];
    K.steel.add([x,9.1,-4],[.26,.26,28],u,t).add([x,10.9,-4],[.3,.3,28],u,t);
    for(let j=0;j<8;j++){const z=-18+j*3.5,a=Math.atan2(1.8,3.5)*(j%2?1:-1);K.steel.add([x,10,z+1.75],[.15,.15,3.94],u,t,[a,0,0]);K.steel.add([x,10,z],[.13,1.8,.13],u,t)}
  }
  for(let j=0;j<9;j++)K.steel.add([0,11.15,-18+j*3.5],[48.4,.2,.18],[0,15,0],[.2+j*.008,.29+j*.008]);
  for(const x of [-21,21])for(const z of [-18,10])for(const r of [1,-1])K.steel.add([x,4.8,z],[.12,.12,10.4],[0,8,0],[.2,.3],[r*.93,Math.PI/2,0]);
  // gradins
  for(let r=0;r<5;r++){K.conc.add([0,.5+r*.35+.2,-12.2-r*1.05],[42,.7+r*.7,1.05],[0,5,-4],[.34+r*.012,.46+r*.012]);
    for(let i=0;i<52;i++){if(i%13===12)continue;K.seat.add([-20.3+i*.79,1.35+r*.7,-12.3-r*1.05],[.5,.42,.4],[0,8,-4],[.42+r*.012+i*.0006,.52+r*.012+i*.0006])}}
  // aile basse
  const w=[.36,.5];
  K.slab.add([2,3.6,15.4],[45,.3,10.4],[0,3,7],w).add([2,6.9,15.4],[45.6,.35,11],[0,9,7],[.42,.54]);
  for(let i=0;i<12;i++){const x=-20.2+i*4.04,d=i*.005,t=[.4+d,.53+d];
    K.wall.add([x,2,20.4],[.7,3,.4],[0,2,11],t);if(i>10)continue;
    K.glass.add([x+2,2,20.2],[3.3,3,.1],[0,2,13],t);
    K.wall.add([x+2,5.2,20.4],[4.04,2.9,.4],[0,5,13],t);
    K.win.add([x+1.2,5.3,20.62],[.8,1.7,.06],[0,5,15],t).add([x+2.9,5.3,20.62],[.8,1.7,.06],[0,5,15],t);
  }
  K.wall.add([-20.4,3.6,15.4],[.4,6.4,10],[-9,3,0],w).add([24.4,3.6,15.4],[.4,6.4,10],[9,3,0],w);
  // murs et vitrages du hall
  K.wall.add([0,3,-18.4],[48.8,5.4,.4],[0,2,-12],[.44,.56]).add([24.5,5.7,-4],[.4,10.8,28.6],[12,2,0],[.44,.56]).add([0,8,10.4],[48.8,1.2,.4],[0,6,5],[.46,.58]);
  for(let i=0;i<7;i++){const z=-16+i*4;K.glass.add([-24.4,5.7,z],[.12,10.6,3.8],[-13,2,0],[.44+i*.01,.56+i*.01]);K.roof.add([-24.45,5.7,z+2],[.2,10.6,.14],[-13,2,0],[.44+i*.01,.56+i*.01])}
  for(let i=0;i<8;i++){const x=-21+i*6;K.glass.add([x,9.7,10.4],[5.6,2.2,.12],[0,6,6],[.46+i*.006,.58+i*.006]).add([x,8.2,-18.4],[5.6,5,.12],[0,3,-13],[.46+i*.006,.58+i*.006])}
  // couverture en 4 travées
  for(let b=0;b<4;b++){for(let j=0;j<5;j++){const d=b*.007+j*.003;K.roof.add([-18+b*12,11.55,-15.3+j*5.75],[11.5,.28,5.6],[0,21+b*1.2,0],[.5+d,.61+d])}
    K.wall.add([-24.2+b*12,11.8,-4],[.35,.8,29],[0,21+b*1.2,0],[.5+b*.007,.61+b*.007])}
  K.wall.add([24.2,11.8,-4],[.35,.8,29],[0,25,0],[.54,.65]);
  // panneaux solaires
  for(let r=0;r<5;r++)for(let i=0;i<24;i++){const d=(r*2+i)*.0007;K.pv.add([-17+i*1.62,7.55,11.8+r*1.75],[1.5,.07,1.25],[0,16+r*.7,9],[.52+d,.62+d],[.32,0,0])}
  // arbres
  for(let i=0;i<26;i++){const a=2.75+i/26*4.4,r=54+rnd()*22,x=Math.cos(a)*r+6,z=Math.sin(a)*r*.86-8,h=2+rnd()*1.6;K.trunk.add([x,1.4,z],[.35,2.8,.35]);K.leaf.add([x,2.6+h*.7,z],[h*1.15,h,h*1.1],[0,0,0],[0,.001],[rnd(),rnd()*3,0])}
  for(const k in K)K[k].build(s);
  // réseaux
  const nets=[];
  const net=(pts,col,r)=>{const c=new T.CurvePath();for(let i=1;i<pts.length;i++)c.add(new T.LineCurve3(V(...pts[i-1]),V(...pts[i])));
    const seg=pts.length*24,g=new T.TubeGeometry(c,seg,r,10);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,toneMapped:false,depthTest:false,transparent:true}));m.renderOrder=5;s.add(m);nets.push([m,g.index.count])};
  for(const [col,o] of [['#38b6ff',0],['#ff5a3c',.8]]){
    net([[34,1+o*.4,12.4+o],[21,1+o*.4,12.4+o],[21,3+o*.4,12.4+o],[-18,3+o*.4,12.4+o]],col,.17);
    for(let i=0;i<8;i++){const x=-16.5+i*5+o;net([[x,3+o*.4,12.4+o],[x,3+o*.4,18.6],[x,1.2,18.6]],col,.1);if(i%2)net([[x+.6,3+o*.4,12.4+o],[x+.6,6,12.4+o],[x+.6,6,18],[x+.6,4.6,18]],col,.1)}
    net([[15+o,3+o*.4,12.4+o],[15+o,8.2+o*.4,12.4+o],[15+o,8.2+o*.4,-15],[-20,8.2+o*.4,-15]],col,.15);
  }
  const lamp=new T.PointLight('#ffb765',0,60,1.4);lamp.position.set(2,7,-3);s.add(lamp);
  return {s,exp:1.05,spin:.05,cam:shots([[[-62,36,72],[0,14,0]],[[-56,24,60],[0,6,2]],[[-48,27,56],[0,4,2]],[[-34,36,58],[1,2,5]]]),
    labels:[['Couverture',[18,34,-4],p=>p<.12],['Panneaux solaires',[12,24,24],p=>p<.12],['Poutres treillis',[-24,11,-4],p=>p>.28&&p<.4],['Eau froide',[34,2.4,12.4],p=>p>.93],['Eau chaude',[-20,8.6,-15],p=>p>.93]],
    update(p){for(const k in K)K[k].set(p);const x=ease(p,.72,.88);
      fade(M.wall,1-.92*x);fade(M.roof,1-.94*x);fade(M.pv,1-.85*x);fade(M.slab,1-.85*x);M.glass.opacity=.24-.19*x;M.win.opacity=1-x;fade(M.win,1-.8*x);
      K.slab.i.castShadow=K.wall.i.castShadow=K.roof.i.castShadow=K.pv.i.castShadow=x<.5;lamp.intensity=260*ease(p,.5,.66);
      const g=ease(p,.78,.97);for(const [m,n] of nets){m.visible=g>.001;m.geometry.setDrawRange(0,Math.floor(n*g/6)*6)}}};
}

/* ---------- 2. collecteur ---------- */
class Arc extends T.Curve{constructor(c,u,v){super();this.c=c;this.u=u;this.v=v}getPoint(t,o=V(0,0,0)){const a=t*Math.PI/2;return o.copy(this.c).addScaledVector(this.u,Math.cos(a)).addScaledVector(this.v,Math.sin(a))}}
function collecteur(){
  const s=stage(.75,[16,40]);s.add(new T.HemisphereLight('#a8c4e8','#1a1410',.5));sun(s,'#ffe2c0',2.6,[-5,12,8],11);
  const floor=new T.Mesh(new T.CircleGeometry(60,64),mat('#11181f',{roughness:.55,metalness:.3}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.6;floor.receiveShadow=true;s.add(floor);
  const steel=mat('#b9c3cc',{metalness:.92,roughness:.3}),inner=mat('#8a98a6',{metalness:.85,roughness:.42,side:T.BackSide}),dark=mat('#4b555f',{metalness:.85,roughness:.38}),red=mat('#e2231a',{roughness:.35}),bolt=mat('#d9b46a',{metalness:.9,roughness:.3});
  const wire=new T.LineBasicMaterial({color:'#c77dff',transparent:true,opacity:.75});
  const r=.5,L=(a,b)=>new T.LineCurve3(V(...a),V(...b)),A=(c,u,v)=>new Arc(V(...c),V(...u),V(...v));
  const parts=[];const part=(o,from,t,spin=0)=>{s.add(o);o.traverse(m=>{if(m.isMesh&&m.material!==inner){m.castShadow=m.receiveShadow=true}});parts.push({o,home:o.position.clone(),from:V(...from),t,spin});return o};
  const tube=(c,n,from,t)=>{const g=new T.Group();g.add(new T.Mesh(new T.TubeGeometry(c,n,r,48),steel),new T.Mesh(new T.TubeGeometry(c,n,r*.93,48),inner));
    s.add(new T.LineSegments(new T.EdgesGeometry(new T.TubeGeometry(c,Math.max(1,n/4|0),r,10),1),wire));return part(g,from,t)};
  tube(L([-8,2.2,0],[-5.62,2.2,0]),1,[-2.6,1,0],[.12,.3]);
  tube(L([-4.98,2.2,0],[-2.2,2.2,0]),1,[-1,2,0],[.1,.27]);
  tube(A([-2.2,1.2,0],[0,1,0],[1,0,0]),24,[.8,2.8,0],[.07,.25]);
  tube(L([-1.2,1.2,0],[-1.2,.8,0]),1,[1.5,1.6,1.4],[.05,.23]);
  tube(A([-.2,.8,0],[-1,0,0],[0,-1,0]),24,[-1.2,-.7,1.6],[.03,.21]);
  tube(L([-.2,-.2,0],[1.06,-.2,0]),1,[0,0,0],[0,.01]);
  { // té : corps vers les deux branches
    const g=new T.Group(),z=new T.CylinderGeometry(r,r,1.4,48,1,true);z.rotateX(Math.PI/2);g.add(new T.Mesh(z,steel));const zi=new T.CylinderGeometry(r*.93,r*.93,1.4,96,60,true);zi.rotateX(Math.PI/2);
    // on ouvre la paroi intérieure du côté de l'arrivée
    const ix=[];const q=zi.attributes.position,id=zi.index.array;for(let i=0;i<id.length;i+=3){const m=f=>(q[f](id[i])+q[f](id[i+1])+q[f](id[i+2]))/3,x=m('getX'),y=m('getY'),z=m('getZ');if(x>0||y*y+z*z>.465**2)ix.push(id[i],id[i+1],id[i+2])}zi.setIndex(ix);
    g.add(new T.Mesh(zi,inner));g.position.set(1.5,-.2,0);part(g,[1.3,1.5,0],[.06,.24])}
  for(const k of [1,-1]){tube(A([2.5,-.2,.7*k],[-1,0,0],[0,0,k]),24,[1.3,.5,1.5*k],[.09,.27]);tube(L([2.5,-.2,1.7*k],[5,-.2,1.7*k]),1,[2.6,.5,1.7*k],[.12,.3])}
  // brides percées
  const sh=new T.Shape().absarc(0,0,.86,0,6.2832);const hole=(x,y,q)=>{const h=new T.Path();h.absarc(x,y,q,0,6.2832,true);sh.holes.push(h)};hole(0,0,.465);for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;hole(Math.cos(a)*.68,Math.sin(a)*.68,.065)}
  const fg=new T.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:2,curveSegments:40});fg.rotateY(Math.PI/2);
  const hex=new T.CylinderGeometry(.1,.1,.09,6),rod=new T.CylinderGeometry(.05,.05,.78,12);hex.rotateZ(Math.PI/2);rod.rotateZ(Math.PI/2);
  const flange=(x,y,z,from,t)=>{const m=new T.Mesh(fg,dark);m.position.set(x,y,z);part(m,from,t)};
  flange(-5.62,2.2,0,[-1.9,1,0],[.14,.31]);flange(-5.12,2.2,0,[-.6,2,0],[.12,.29]);
  for(const k of [1,-1])flange(4.9,-.2,1.7*k,[3.6,.5,1.7*k],[.15,.32]);
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,g=new T.Group(),h=new T.Mesh(hex,bolt),n=new T.Mesh(hex,bolt);h.position.x=-.36;n.position.x=.36;g.add(new T.Mesh(rod,bolt),h,n);g.position.set(-5.3,2.2+Math.sin(a)*.68,Math.cos(a)*.68);part(g,[-3.6-i*.12,1,0],[.18+i*.007,.27+i*.006],8)}
  // vanne papillon
  const valve=new T.Group(),ringS=new T.Shape().absarc(0,0,.62,0,6.2832);{const h=new T.Path();h.absarc(0,0,.465,0,6.2832,true);ringS.holes.push(h)}
  const rg=new T.ExtrudeGeometry(ringS,{depth:.3,bevelEnabled:false,curveSegments:48});rg.rotateY(Math.PI/2);rg.translate(-.15,0,0);
  const disc=new T.Mesh(new T.CylinderGeometry(.455,.455,.05,48),bolt);disc.rotation.z=Math.PI/2;const discG=new T.Group();discG.add(disc);
  const stem=new T.Mesh(new T.CylinderGeometry(.07,.07,.8,16),dark);stem.position.y=.95;const lever=new T.Mesh(new T.BoxGeometry(1.25,.07,.13),red);lever.position.set(.5,1.34,0);const lev=new T.Group();lev.add(lever);
  valve.add(new T.Mesh(rg,mat('#2f6fb0',{metalness:.4,roughness:.4})),discG,stem,lev);valve.position.set(-5.3,2.2,0);part(valve,[-1.25,2.9,0],[.16,.32]);
  // piquages
  const inst=(x,build,from)=>{const g=new T.Group();build(g);g.position.set(x,-.2,0);part(g,from,[.2,.34])},cyl=(g,a,b,h,y,m)=>{const c=new T.Mesh(new T.CylinderGeometry(a,b,h,24),m);c.position.y=y;g.add(c);return c};
  inst(.05,g=>{cyl(g,.05,.07,.6,.8,dark);cyl(g,.09,.09,.9,1.5,bolt)},[-.2,2.2,0]);
  inst(.65,g=>{cyl(g,.05,.07,.5,.76,dark);const d=cyl(g,.28,.28,.14,1.25,dark);d.rotation.x=Math.PI/2;const f=cyl(g,.24,.24,.02,1.25,mat('#ffffff'));f.rotation.x=Math.PI/2;f.position.z=.075;const n=new T.Mesh(new T.BoxGeometry(.02,.2,.01),red);n.position.set(.05,1.3,.095);n.rotation.z=-.7;g.add(n)},[.3,2.6,0]);
  inst(.35,g=>{cyl(g,.09,.09,.4,-.72,bolt);const b=new T.Mesh(new T.SphereGeometry(.15,24,16),bolt);b.position.y=-.95;g.add(b);const l=new T.Mesh(new T.BoxGeometry(.5,.05,.09),red);l.position.set(.22,-.95,.16);g.add(l);cyl(g,.09,.09,.25,-1.15,bolt)},[0,-1,1.3]);
  // soudures
  const welds=[];const weld=(x,y,z,ax,t)=>{const m=new T.Mesh(new T.TorusGeometry(r+.005,.028,10,64),new T.MeshStandardMaterial({color:'#7d8790',metalness:.8,roughness:.5,emissive:'#ff5a00',emissiveIntensity:0}));m.position.set(x,y,z);if(ax==='x')m.rotation.y=Math.PI/2;if(ax==='y')m.rotation.x=Math.PI/2;s.add(m);welds.push([m,t])};
  weld(-2.2,2.2,0,'x',.27);weld(-1.2,1.2,0,'y',.25);weld(-1.2,.8,0,'y',.23);weld(-.2,-.2,0,'x',.21);weld(1.03,-.2,0,'x',.24);for(const k of [1,-1]){weld(1.5,-.2,.7*k,'z',.27);weld(2.5,-.2,1.7*k,'x',.3)}
  // écoulement
  const line=k=>{const c=new T.CurvePath();c.add(L([-8,2.2,0],[-2.2,2.2,0]));c.add(A([-2.2,1.2,0],[0,1,0],[1,0,0]));c.add(L([-1.2,1.2,0],[-1.2,.8,0]));c.add(A([-.2,.8,0],[-1,0,0],[0,-1,0]));c.add(L([-.2,-.2,0],[1.2,-.2,0]));c.add(new T.QuadraticBezierCurve3(V(1.2,-.2,0),V(1.5,-.2,0),V(1.5,-.2,.7*k)));c.add(A([2.5,-.2,.7*k],[-1,0,0],[0,0,k]));c.add(L([2.5,-.2,1.7*k],[7.5,-.2,1.7*k]));return c.getSpacedPoints(500)};
  const paths=[line(1),line(-1)],N=small?500:1000,drops=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),new T.MeshBasicMaterial({color:'#4fc3ff',transparent:true,opacity:.85,toneMapped:false}),N);drops.frustumCulled=false;s.add(drops);
  const dr=Array.from({length:N},(_,i)=>{const a=rnd()*6.283,q=Math.sqrt(rnd())*.4;return{k:i%2,u:rnd(),v:.05+.05*(1-q/.5),c:Math.cos(a)*q,s:Math.sin(a)*q,l:.12+rnd()*.25}});
  const at=(P,u,o)=>{const x=clamp(u,0,.9999)*(P.length-1),i=x|0;return o.lerpVectors(P[i],P[i+1],x-i)};
  const a=V(0,0,0),b=V(0,0,0),tg=V(0,0,0),n1=V(0,0,0),n2=V(0,0,0);
  const torch=new T.PointLight('#cfe6ff',0,9,1.6);s.add(torch);
  const orbit=shots([[[-4.5,5.6,17],[-1.6,1.9,0]],[[-6.5,4.8,12.5],[-2,.7,0]],[[3.2,4,11.5],[-1.4,.8,0]],[[3.2,4,11.5],[-1.4,.8,0]]]);
  const o={pos:V(0,0,0),at:V(0,0,0)},mouth=V(-11.5,2.25,.6);
  const dive=p=>{const c=orbit(p);if(p<.69)return c;const k=ease(p,.69,.82);
    if(k<1){o.pos.lerpVectors(c.pos,mouth,k);o.pos.z+=Math.sin(k*Math.PI)*3.5;o.at.lerpVectors(c.at,V(-6,2.2,0),k);return o}
    const u=ease(p,.8,1.03);const e=.5*u;if(e<.002){o.pos.copy(mouth);o.at.set(-6,2.2,0);return o}
    at(paths[0],e,b);const j=clamp(u/.12);b.z+=.2*(1-ease(u,.5,.7));o.pos.lerpVectors(mouth,b,j);at(paths[0],e+.045+.03*u,o.at);o.at.z*=.3;o.at.lerp(V(-6,2.2,0),1-j);return o};
  return {s,exp:1,spin:.06,cam:dive,free:p=>p>.7,labels:[['Coude à 90°',[-1.2,5.1,0],p=>p<.05],['Bride',[-7.6,4.2,0],p=>p<.05],['Té',[2.9,1.9,0],p=>p<.05],['Manomètre',[.65,1.5,0],p=>p>.3&&p<.4],['Vidange',[.35,-1.5,0],p=>p>.3&&p<.4],['Vanne papillon',[-5.3,3.9,0],p=>p>.3&&p<.7]],
    update(p,t){for(const q of parts){const k=1-ease(p,...q.t);q.o.position.copy(q.home).addScaledVector(q.from,k);if(q.spin)q.o.rotation.x=q.spin*k}
      wire.opacity=.75*(1-ease(p,.26,.36));
      for(const [m,w] of welds){m.visible=p>w-.015;m.material.emissiveIntensity=5*ease(p,w-.015,w)*(1-ease(p,w+.03,w+.13))}
      const open=ease(p,.42,.55);discG.rotation.y=open*Math.PI/2;lev.rotation.y=-open*Math.PI/2+Math.PI/2;
      const x=ease(p,.48,.6)*(1-ease(p,.74,.8));fade(steel,1-.78*x);inner.transparent=x>.01;inner.opacity=1-.85*x;inner.depthWrite=x<.01;
      const inside=ease(p,.78,.86);torch.intensity=7*inside;
      const gross=.013-.009*inside;this.fov=inside*34;drops.visible=open>.3;const reach=ease(p,.47,.64)*1.05;
      if(drops.visible){dr.forEach((d,i)=>{const u=(d.u+t*d.v)%1,P=paths[d.k];at(P,u,a);at(P,u+.004,b);tg.subVectors(b,a).normalize();n1.set(0,0,1).cross(tg);if(n1.lengthSq()<.02)n1.set(0,1,0);n1.normalize();n2.crossVectors(tg,n1);
        a.addScaledVector(n1,d.c).addScaledVector(n2,d.s);const l=d.l*(u<reach&&u<.93?1:0);b.copy(a).addScaledVector(tg,Math.max(l,.0001));drops.setMatrixAt(i,bar(a,b,l?gross:0))});drops.instanceMatrix.needsUpdate=true}
      this.torch=torch}};
}

/* ---------- 3. campus ---------- */
function campus(){
  const s=stage(.45,[45,95]);s.add(new T.HemisphereLight('#b8d0f0','#20262c',.8));sun(s,'#fff0dc',2.4,[-14,24,16],24);
  const floor=new T.Mesh(new T.CircleGeometry(120,64),mat('#0f161c',{roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.05;floor.receiveShadow=true;s.add(floor);
  // zones : deux ailes en équerre, comme le modèle Dimosim
  const Z=[];const wing=(cx,cz,rot,nx,floors)=>{const c=Math.cos(rot),q=Math.sin(rot);for(let f=0;f<2;f++)for(let i=0;i<nx;i++)for(const k of [-1,1]){if(!floors(i,f,k))continue;const x=(i-(nx-1)/2)*2.35,z=k*1.75;Z.push({x:cx+x*c+z*q,y:.95+f*1.9,z:cz-x*q+z*c,rot,w:2.25,h:1.8,d:3.3,t:rnd(),sun:k})}};
  wing(-7.2,-2.2,.42,6,()=>true);wing(6.6,-1.6,-.36,6,(i,f)=>f===0||i>1);
  const boxes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat('#ffffff',{roughness:.55,transparent:true}),Z.length);boxes.castShadow=boxes.receiveShadow=true;s.add(boxes);
  const shell=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#bfe8ff',transparent:true,opacity:0,roughness:.1,metalness:.3,depthWrite:false}),Z.length);s.add(shell);
  const ramp=['#2b6fe0','#37b7c9','#ffd24a','#ff8c1a','#e8321f'].map(c=>new T.Color(c)),heat=(v,o)=>{const x=clamp(v,0,.999)*4,i=x|0;return o.copy(ramp[i]).lerp(ramp[i+1],x-i)};
  const N=small?100000:300000,A=new Float32Array(N*3),B=new Float32Array(N*3),C=new Float32Array(N*3),S=new Float32Array(N),col=new T.Color();
  for(let i=0;i<N;i++){const x=rnd()*36-18,row=Math.floor(rnd()*56),z=(row/55-.5)*22,am=.45+.55*Math.sin(row*1.7)**2,day=Math.pow(Math.max(0,Math.sin(x*1.22+row*.05)),1.6)*(1-.45*ease(x,6,15)),y=.5+am*day*6+Math.sin(x*5+row)*.12+(rnd()-.5)*.14;
    A.set([x,y,z+(rnd()-.5)*.08],i*3);
    const b=Z[Math.floor(rnd()*Z.length)];let u=(rnd()-.5)*b.w,v=(rnd()-.5)*b.h,w=(rnd()-.5)*b.d;const f=rnd();if(f<.3)v=b.h/2;else if(f<.7)w=(rnd()<.5?-.5:.5)*b.d;else u=(rnd()<.5?-.5:.5)*b.w;
    const c=Math.cos(b.rot),q=Math.sin(b.rot);B.set([b.x+u*c+w*q,b.y+v,b.z-u*q+w*c],i*3);heat(.1+am*day*.95,col);C.set([col.r,col.g,col.b],i*3);S[i]=rnd()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(A,3));g.setAttribute('b',new T.BufferAttribute(B,3));g.setAttribute('c',new T.BufferAttribute(C,3));g.setAttribute('r',new T.BufferAttribute(S,1));
  const U={m:{value:0},t:{value:0},o:{value:1},px:{value:1}};
  const pts=new T.Points(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
    vertexShader:`uniform float m,t,px;attribute vec3 b,c;attribute float r;varying vec3 k;void main(){float q=smoothstep(0.,1.,clamp(m*1.7-r*.7,0.,1.));vec3 p=mix(position,b,q);p.y+=sin(t*.9+position.x*.6+position.z*.4)*.16*(1.-q);float w=sin(q*3.14159);float a=w*(1.5+r*2.);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p.y+=w*(2.+r*6.);k=mix(c,mix(c,vec3(1.,.62,.28),.75),q);vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=clamp(px*(.7+r*.7)/-e.z,1.,5.);}`,
    fragmentShader:`uniform float o;varying vec3 k;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(k,o);\n#include <colorspace_fragment>\n}`}));
  pts.frustumCulled=false;s.add(pts);
  // courbes de calibration
  const real=[47,125,120,10,35,125,120,11,35,107,95,8,40,120,100,0,0,0,112,9,0,0,21,0,0,0,0,0],sim0=[25,58,47,28,33,63,24,37,35,76,25,37,40,132,112,50,42,91,72,47,12,8,7,17,17,10,4,22],sim1=[25,105,88,28,27,105,81,35,27,104,82,34,22,129,111,38,31,105,94,36,5,5,5,13,14,9,4,19];
  const curve=c=>{const m=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10),new T.MeshBasicMaterial({color:c,toneMapped:false,transparent:true}),54);m.frustumCulled=false;s.add(m);return m};
  const cR=curve('#ffffff'),cS=curve(ORANGE),pt=(i,v,z)=>V(-12.5+i*.93,6.2+v*.034,z),a=V(0,0,0);
  const draw=(m,f,z,n)=>{for(let i=0;i<27;i++){const on=i<n;m.setMatrixAt(i,on?bar(pt(i,f(i),z),pt(i+1,f(i+1),z),.055):bar(a,UP,0));m.setMatrixAt(28+i-1,on?bar(pt(i+1,f(i+1),z),pt(i+1,f(i+1)+3,z),.075):bar(a,UP,0))}m.instanceMatrix.needsUpdate=true};
  return {s,exp:1.1,spin:.05,cam:shots([[[-4,12,33],[0,2,0]],[[-13,13,24],[0,1.6,0]],[[2,12,31],[0,5,0]],[[13,13,25],[0,1.4,0]]]),
    labels:[['Mesure',[12.8,7.2,0],p=>p>.6&&p<.74],['Simulation',[-13,7.4,0],p=>p>.6&&p<.74],['Nouvelle enveloppe',[-7.2,5.4,-2.2],p=>p>.92]],
    update(p,t){U.m.value=ease(p,.05,.32);U.t.value=t;U.o.value=.9*(1-ease(p,.4,.52));U.px.value=R.domElement.height*(small?.05:.042);pts.visible=U.o.value>.01;
      const o=ease(p,.38,.5),fix=ease(p,.8,.96);boxes.visible=o>.01;fade(boxes.material,o);
      Z.forEach((b,i)=>{D.position.set(b.x,b.y,b.z);D.rotation.set(0,b.rot,0);D.scale.set(b.w,b.h,b.d);D.updateMatrix();boxes.setMatrixAt(i,D.matrix);
        const wild=.5+(b.t-.5)*1.05+.13*Math.sin(t*.6+b.t*9),h=wild*(1-fix)+(.27+.04*Math.sin(t*.5+i))*fix;boxes.setColorAt(i,heat(h,col));
        const far=1-ease(p,.74+b.t*.08,.9+b.t*.06);D.position.x+=b.x*.35*far;D.position.y+=far*(3+b.y*1.6);D.position.z+=(b.z+b.sun)*.6*far;D.scale.set(b.w+.22,b.h+.16,b.d+.22);D.updateMatrix();shell.setMatrixAt(i,D.matrix)});
      boxes.instanceMatrix.needsUpdate=boxes.instanceColor.needsUpdate=shell.instanceMatrix.needsUpdate=true;
      shell.material.opacity=.3*ease(p,.74,.84);shell.visible=p>.73;
      const c=ease(p,.44,.52)*(1-ease(p,.74,.82));cR.visible=cS.visible=c>.01;cR.material.opacity=cS.material.opacity=c;
      if(c>.01){const n=28*ease(p,.44,.56),k=ease(p,.54,.65);draw(cR,i=>real[i],0,n);draw(cS,i=>sim0[i]+(sim1[i]-sim0[i])*k,.2,n)}}};
}

/* ---------- 4. arkhelys : direction artistique « Atlas » ---------- */
async function serif(){try{await Promise.race([document.fonts.load("700 80px 'Cormorant Garamond'",'ARKHELYS XVI'),new Promise(r=>setTimeout(r,2500))])}catch(e){}}
function marble(w,h,base,vein,n){ // plaque de marbre veiné, dessinée une fois
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){let x=rnd()*w*1.3-w*.15,y=-10,a=.9+rnd()*.7;g.beginPath();g.moveTo(x,y);while(y<h+10){a+=(rnd()-.5)*.7;a=clamp(a,.35,2.2);x+=Math.cos(a)*w*.035;y+=Math.sin(a)*w*.035;g.lineTo(x,y)}g.strokeStyle=vein;g.globalAlpha=.06+rnd()*.3;g.lineWidth=(.4+rnd()*rnd()*5)*w/512;g.stroke()}
  g.globalAlpha=1;return [c,g]}
const tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const ROMAN=n=>[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,r])=>{while(n>=v){s+=r;n-=v}return s},'');
function arkhelys(){
  const NIGHT='#060912',s=stage(.2,[26,62]);s.background=new T.Color(NIGHT);s.fog.color.set(NIGHT);
  s.add(new T.HemisphereLight('#7d88a8','#08080c',.32));sun(s,'#ffe9cf',2.3,[-17,15,9],19);
  const pourpre=new T.Color('#8248c4'),bronze=new T.Color('#c39a5c'),egee=new T.Color('#4fa9d2'),white=new T.Color('#ffffff');
  const mBronze=mat('#b08a52',{metalness:.95,roughness:.38}),mMarble=mat('#ffffff',{roughness:.42,map:tex(marble(512,512,'#c9c5bf','#6b6660',14)[0])});
  const add=(g,m,sh=true)=>{const o=new T.Mesh(g,m);o.castShadow=sh;o.receiveShadow=true;s.add(o);return o};
  const inst=(g,n,m)=>{const i=new T.InstancedMesh(g,m,n);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;s.add(i);return i};
  // sol d'obsidienne et médaillon gravé
  const floor=add(new T.CircleGeometry(80,64),mat('#070a12',{roughness:.62,metalness:.2,transparent:true,opacity:.86}),false);floor.rotation.x=-Math.PI/2;
  const [mc,mg]=marble(1024,1024,'#0e111a','#8b8fa3',12);mg.translate(512,512);mg.strokeStyle=mg.fillStyle='#b8935a';
  for(const [r,w] of [[500,3],[428,2],[418,2],[300,2]]){mg.lineWidth=w;mg.beginPath();mg.arc(0,0,r,0,7);mg.stroke()}
  for(let i=0;i<48;i++){mg.save();mg.rotate(i/48*Math.PI*2);mg.translate(0,-464);mg.scale(.9,.8);mg.lineWidth=3;mg.beginPath();mg.moveTo(-28,26);mg.lineTo(-28,-26);mg.lineTo(20,-26);mg.lineTo(20,10);mg.lineTo(-10,10);mg.lineTo(-10,-8);mg.moveTo(-28,26);mg.lineTo(30,26);mg.stroke();mg.restore()}
  mg.font="600 62px 'Cormorant Garamond',Georgia,serif";mg.textAlign='center';mg.textBaseline='middle';
  const motto='ARKHELYS II · ATLAS · ';for(let i=0;i<motto.length*2;i++){mg.save();mg.rotate(i/(motto.length*2)*Math.PI*2);mg.fillText(motto[i%motto.length],0,-358);mg.restore()}
  const medal=add(new T.CylinderGeometry(6,6.04,.1,128),[mBronze,mat('#ffffff',{map:tex(mc),roughness:.6,metalness:.1}),mBronze]);medal.position.y=.05;medal.rotation.y=Math.PI/2;
  // colonnade : 20 secteurs, en hémicycle
  const H=8.4,R0=13.6,flute=new T.CylinderGeometry(.36,.44,1,80,8);{const q=flute.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),k=1-.08*Math.abs(Math.cos(Math.atan2(z,x)*10));q.setX(i,x*k);q.setZ(i,z*k)}flute.computeVertexNormals()}
  const turn=a=>new T.LatheGeometry(a.map(([x,y])=>new T.Vector2(x,y)),40),base=turn([[.68,0],[.68,.1],[.62,.12],[.64,.2],[.6,.27],[.5,.3],[.52,.36],[.45,.42]]),cap=turn([[.36,0],[.4,.03],[.36,.06],[.38,.12],[.5,.25],[.58,.32],[.58,.36],[0,.36]]);
  const S=.178,iS=inst(flute,20,mMarble),iB=inst(base,20,mMarble),iC=inst(cap,20,mMarble),iP=inst(new T.BoxGeometry(1.24,.16,1.24),20,mMarble);
  for(let i=0;i<20;i++){const a=-Math.PI/2+(i-9.5)*S,x=Math.cos(a)*R0,z=Math.sin(a)*R0;D.rotation.set(0,-a,0);D.scale.set(1,1,1);D.position.set(x,0,z);D.updateMatrix();iB.setMatrixAt(i,D.matrix);D.position.y=.4+H;D.updateMatrix();iC.setMatrixAt(i,D.matrix);D.position.y=.84+H;D.updateMatrix();iP.setMatrixAt(i,D.matrix);D.scale.y=H+.04;D.position.y=.4+H/2;D.updateMatrix();iS.setMatrixAt(i,D.matrix)}
  const arc=(r0,r1,y,h,m)=>{const w=10.1*S,g=new T.Shape();g.absarc(0,0,r1,Math.PI/2-w,Math.PI/2+w,false);g.absarc(0,0,r0,Math.PI/2+w,Math.PI/2-w,true);const e=new T.ExtrudeGeometry(g,{depth:h,bevelEnabled:false,curveSegments:96}),o=add(e,m);o.rotation.x=-Math.PI/2;o.position.y=y;return o};
  const mBeam=mat('#c9c5bf',{roughness:.55}),beams=[arc(R0-.5,R0+.5,H+.92,.42,mBeam),arc(R0-.44,R0+.44,H+1.34,.06,mBronze),arc(R0-.48,R0+.48,H+1.4,.5,mBeam),arc(R0-.72,R0+.72,H+1.9,.2,mBeam)];
  const mirror=new T.Group();mirror.scale.y=-1;s.add(mirror);
  for(const i of [iS,iB,iC,iP]){const m=new T.InstancedMesh(i.geometry,i.material,20);m.instanceMatrix=i.instanceMatrix;m.frustumCulled=false;mirror.add(m)}
  for(const b of beams){const m=new T.Mesh(b.geometry,b.material);m.position.copy(b.position);m.rotation.copy(b.rotation);mirror.add(m)}
  // 27 dalles de marbre numérotées
  const [ac,ag]=marble(1536,1024,'#1b1e27','#a9adbb',30);ag.textAlign='center';ag.textBaseline='middle';
  const IN=[6],cards=Array.from({length:27},(_,i)=>{const a=i/27*6.2832,c=i%9,r=i/9|0,cw=1536/9,ch=1024/3,x=c*cw,y=r*ch;
    ag.lineWidth=2;ag.strokeStyle='#b8935a';ag.strokeRect(x+13,y+13,cw-26,ch-26);ag.font="600 54px 'Cormorant Garamond',Georgia,serif";ag.fillStyle='#d8b57c';ag.fillText(ROMAN(i+1),x+cw/2,y+ch/2,cw-44);
    const g=new T.PlaneGeometry(1.17,2.37),u=g.attributes.uv;for(let j=0;j<4;j++)u.setXY(j,(x+u.getX(j)*cw)/1536,1-(y+(1-u.getY(j))*ch)/1024);g.rotateX(-Math.PI/2);g.translate(0,.036,0);
    return{g,x:Math.cos(a)*8.7,z:Math.sin(a)*8.7,a}});
  const faceT=tex(ac),hotM=mat('#ffffff',{map:faceT,roughness:.55,emissive:'#ffffff',emissiveIntensity:0}),faceM=mat('#ffffff',{map:faceT,roughness:.55});
  const iF=inst(new T.BoxGeometry(1.2,.07,2.4),27,mat('#ffffff',{metalness:.6,roughness:.35}));
  cards.forEach((c,i)=>{c.m=add(c.g,IN.includes(i)?hotM:faceM,false)});
  const halo=new T.PointLight('#a566e0',0,8,1.6);s.add(halo);
  // le trajet d'une idée : 12 étapes sur un cercle armillaire, dans l'ordre du mode d'emploi
  // bleu : moi ; violet : Claude ; bronze : les machines
  const core=V(0,7.6,0),RA=6.3,YA=4.9,ME=egee,CL=pourpre,MA=bronze,UN=Math.PI/6;
  const path=[['Je nourris',ME],['Lit le dossier',CL],['Cherche',CL],['Juge',CL],['Écrit',CL],['Contrôle',CL],['Publie',CL],['GitHub',MA],['Cloudflare',MA],['Le site',MA],['Je décide',ME],["J'exécute",ME]].map(([n,col])=>({n,col,q:V(0,0,0),l:V(0,0,0)}));
  const aides=[['Avocat du diable',CL,3],['Professeur',CL,4],['Bot des cours',MA,7]].map(([n,col,i])=>({n,col,i,q:V(0,0,0),l:V(0,0,0)}));
  const ring=new T.Group();ring.position.y=YA;s.add(ring);
  for(const [r,w] of [[RA,.012],[RA+.26,.007]]){const o=new T.Mesh(new T.TorusGeometry(r,w,8,200),mBronze);o.rotation.x=Math.PI/2;ring.add(o)}
  const arcAt=(u,r=RA)=>V(Math.cos(u*UN)*r,0,-Math.sin(u*UN)*r);
  // tronçon i : de l'étape i à la suivante, le dernier referme la boucle
  const segs=path.map((_,i)=>{const pts=Array.from({length:13},(_,j)=>arcAt(i+j/12)),m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.034,8),new T.MeshBasicMaterial({color:path[(i+1)%12].col,toneMapped:false}));m.visible=false;ring.add(m);return m});
  const iA=inst(new T.SphereGeometry(1,28,20),37,mat('#ffffff',{roughness:.28,metalness:.55}));
  const rods=aides.map(a=>{const m=new T.Mesh(new T.CylinderGeometry(.012,.012,1,6),new T.MeshBasicMaterial({color:a.col,transparent:true}));s.add(m);return m});
  // la réflexion entre agents : trois tours en spirale, la sortie de l'un devient l'entrée du suivant
  const TURNS=3,NA=6,who=[['Macro',CL,1],['Secteur',CL,0],['Risques',CL,1],['Stratège',CL,2],['Avocat du diable',CL,2],['Mes idées',ME,2]].map(([n,col,k])=>({n,col,k,l:V(0,0,0)}));
  const spin3=new T.Group();s.add(spin3);
  const turnAt=x=>{const a=x/NA*6.2832+.35,r=2.1+x*.17;return V(Math.cos(a)*r,.8+x*.235,Math.sin(a)*r)}; // x : rang du passage, de 0 à 17
  const talk=Array.from({length:TURNS*NA},(_,i)=>turnAt(i)),coil=[],give=[];
  for(let k=0;k<TURNS;k++){const pts=Array.from({length:49},(_,j)=>turnAt(Math.min(k*NA+j/8,TURNS*NA-1))),m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),96,.026+.01*k,8),new T.MeshBasicMaterial({color:CL.clone().lerp(new T.Color('#c9a6f2'),k*.32),transparent:true,toneMapped:false}));spin3.add(m);coil.push(m)}
  for(let i=0;i+NA+2<talk.length;i++){const a=talk[i],b=talk[i+NA+2],m=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a,V((a.x+b.x)*.28,(a.y+b.y)/2,(a.z+b.z)*.28),b),20,.009,5),new T.MeshBasicMaterial({color:who[i%NA].col,transparent:true,toneMapped:false}));spin3.add(m);give.push(m)}
  // au centre : le sceau d'Arkhelys
  const seal=new T.Group();seal.position.copy(core);seal.scale.setScalar(.62);s.add(seal);const sealPart=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;seal.add(o);return o};
  const plate=sealPart(new T.CylinderGeometry(1.95,1.95,.08,96),new T.MeshBasicMaterial({color:'#070a13'}));plate.rotation.x=Math.PI/2;
  sealPart(new T.TorusGeometry(1.98,.055,16,128),mBronze);
  const pearls=new T.InstancedMesh(new T.SphereGeometry(.028,8,6),mBronze,96);for(let i=0;i<96;i++){const a=(i>>1)/48*6.2832;D.position.set(Math.cos(a)*1.66,Math.sin(a)*1.66,i%2?.05:-.05);D.rotation.set(0,0,0);D.scale.set(1,1,1);D.updateMatrix();pearls.setMatrixAt(i,D.matrix)}seal.add(pearls);
  const P2=a=>a.map(([x,y])=>new T.Vector2((x-128)/60,(134-y)/60)),A=new T.Shape(P2([[128,66],[174,180],[185,180],[185,193],[143,193],[143,180],[152,180],[147,166],[109,166],[104,180],[113,180],[113,193],[71,193],[71,180],[82,180]]));A.holes.push(new T.Path(P2([[128,100],[112,149],[144,149]])));
  const ag3=new T.ExtrudeGeometry(A,{depth:.2,bevelEnabled:true,bevelSize:.02,bevelThickness:.03,bevelSegments:2});ag3.translate(0,0,-.1);const mA=mBronze.clone();mA.emissive.set('#c07a1c');sealPart(ag3,mA);
  const slot=sealPart(new T.BoxGeometry(.8,.09,.3),mat('#0a0f1c',{roughness:.3}));slot.position.y=-.4;
  const lamp=new T.PointLight('#ffc98a',34,24,1.6);lamp.position.set(0,6.2,2);s.add(lamp);const back=new T.PointLight('#8d86d8',26,30,1.4);back.position.set(0,3.4,-11.6);s.add(back);
  // fils : ma demande -> première étape ; le site remet à jour toutes les dalles
  const LIFT=1.7,links=[],FRONT=6/27*6.2832;
  const tube=(c,r,k,i)=>{const m=new T.Mesh(new T.TubeGeometry(c,28,r,6),new T.MeshBasicMaterial({color:k?egee:bronze,transparent:true,toneMapped:false}));s.add(m);links.push({c,m,k,i,n:m.geometry.index.count})};
  // une carte = une société ; mes apports arrivent dessus, puis elle entre dans la chaîne
  const card=cards[IN[0]],feed=[['Articles',-1,3.4],['Données',-1,1.75],['Sources',1,3.4],['Mes avis',1,1.75]].map(([n,d,y])=>{const w=3.3*d;return{n,q:V(card.x+Math.sin(card.a)*w,y,card.z-Math.cos(card.a)*w),l:V(0,0,0)}});
  tube(new T.QuadraticBezierCurve3(V(card.x,LIFT+.4,card.z),V(card.x*.95,3.7,card.z*.95),V(Math.cos(FRONT)*RA,YA,Math.sin(FRONT)*RA)),.016,1,0);
  feed.forEach((f,i)=>tube(new T.QuadraticBezierCurve3(f.q,V((f.q.x+card.x)/2,f.q.y+.25,(f.q.z+card.z)/2),V(card.x+(f.q.x-card.x)*.16,LIFT+.5+(f.q.y-2.1)*.3,card.z+(f.q.z-card.z)*.16)),.014,1,i+1));
  cards.forEach((c,i)=>tube(new T.QuadraticBezierCurve3(V(Math.cos(c.a)*RA,YA,Math.sin(c.a)*RA),V(c.x*.96,4.2,c.z*.96),V(c.x,LIFT,c.z)),.007,0,i));
  const pulse=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:'#e9dcc6',toneMapped:false}),links.length*3+9+8);pulse.frustumCulled=false;s.add(pulse);
  const c=new T.Color(),edge=new T.Color('#5d4a2e'),cold=new T.Color('#2a2b31'),idle=new T.Color('#6b5638'),glow=new T.Color(),v=V(0,0,0);
  // u : étape placée face à la caméra ; hd : étape atteinte
  let u=0,hd=-1,near=3,it=0;
  const at=(p,l)=>{let r=l[0][1];for(let i=1;i<l.length;i++)r+=(l[i][1]-l[i-1][1])*ease(p,l[i-1][0],l[i][0]);return r};
  const seen=(i,p)=>p>.13&&it<.3&&Math.abs(i-u)<near&&hd>=i-.3;
  return {s,exp:1.15,spin:.07,cam:shots([[[0,7.2,30],[0,4.5,0]],[[2.5,7.8,24],[0,4,0]],[[2.5,8.6,23],[0,4.1,0]],[[-1.5,10,21],[0,3.7,0]],[[-2.5,9.4,25],[0,3.9,0]],[[2.5,8,23],[0,4.2,0]]]),
    labels:[...path.map((q,i)=>[q.n,q.l,p=>seen(i,p)]),...aides.map(a=>[a.n,a.l,p=>seen(a.i,p)]),...feed.map(q=>[q.n,q.l,p=>p>.16&&p<.27]),...who.map(q=>[q.n,q.l,p=>it>(q.k*NA+NA)/18.5])],
    update(p,t){
      near=wide?2.4:W>700?1.7:1.2;u=at(p,[[.23,0],[.38,3.5],[.66,3.5],[.78,8],[.83,8],[.97,10.5]]);hd=at(p,[[.1,-1],[.17,0],[.23,0],[.39,6],[.66,6],[.785,9],[.84,9],[.98,11]]);
      const drawn=ease(p,.44,.58),gone=ease(p,.65,.72);it=drawn*(1-gone);const calmer=ease(p,.43,.5)*(1-gone);
      const rot=FRONT+u*UN;ring.rotation.y=-rot; // la chaîne se lit de gauche à droite
      const ask=ease(p,.1,.17),claude=ease(p,.25,.35),pub=ease(p,.69,.78),intro=1-ease(p,.09,.15),wave=ease(p,.7,.8)*(1-ease(p,.86,.94)),loop=ease(p,.975,1);
      // couleur de la dalle demandée : la mienne, puis celle de Claude, puis celle du site
      glow.copy(egee).lerp(pourpre,claude).lerp(bronze,pub);
      cards.forEach((q,i)=>{const h=IN.includes(i),up=ease(p,.02+i*.002,.08+i*.002)*intro,k=h?Math.max(up,ask*(1-calmer)):Math.max(up,clamp(wave*1.5-i*.018)),y=.05+k*(LIFT-.05)+(h?.4*ask*(1-calmer):0)+k*Math.sin(t*.9+i*.7)*.03;
        D.position.set(q.x,y,q.z);D.rotation.set(0,Math.PI/2-q.a,0);D.rotateX(k*.95);D.scale.set(1,1,1);D.updateMatrix();iF.setMatrixAt(i,D.matrix);iF.setColorAt(i,h?c.copy(edge).lerp(glow,ask):c.copy(edge).lerp(cold,.5*(1-intro)*(1-wave)));q.m.position.copy(D.position);q.m.quaternion.copy(D.quaternion);
        if(i===IN[0]){halo.position.set(q.x*.94,y+1.2,q.z*.94);halo.color.copy(glow);halo.intensity=4*ask*(1-.5*pub)}});
      hotM.emissive.copy(glow);hotM.emissiveIntensity=.2*ask*(1-.6*pub);faceM.color.copy(white).lerp(cold,.55*(1-intro)*(1-wave));
      const bead=(n,q,size,col,on,z=1)=>{D.position.copy(q);D.rotation.set(0,0,0);D.scale.setScalar(Math.max(.0001,z*size*(.75+.25*on)));D.updateMatrix();iA.setMatrixAt(n,D.matrix);iA.setColorAt(n,c.copy(idle).lerp(col,on))};
      path.forEach((q,i)=>{const a=rot-i*UN;q.q.set(Math.cos(a)*RA,YA,Math.sin(a)*RA);q.l.copy(q.q);q.l.y+=.62+.8*Math.max(0,Math.abs(i-u)-1.7);bead(i,q.q,.23,q.col,clamp((hd-i+.6)/.6)*(1-calmer),1-calmer)});
      aides.forEach((q,i)=>{const o=path[q.i].q,on=clamp((hd-q.i+.2)/.6)*(1-calmer);q.q.set(o.x,YA-1.05*on,o.z);q.l.copy(q.q);q.l.y-=i===1?.85:.45;bead(12+i,q.q,.13*Math.max(on,.001),q.col,on);const m=rods[i];m.position.set(o.x,YA-.52*on,o.z);m.scale.y=Math.max(.001,1.05*on);m.material.opacity=on*.8});
      segs.forEach((m,i)=>{const g=i===11?loop:clamp(hd-i);m.visible=g>.01;m.geometry.setDrawRange(0,Math.floor(24*g)*48);m.visible=m.visible&&calmer<.98;m.material.transparent=calmer>0;m.material.opacity=1-calmer});
      // spirale : chaque passage s'allume quand le précédent a produit sa sortie
      const x3=drawn*18.6,sw=Math.sin(t*.22)*.12;spin3.rotation.y=sw;spin3.visible=it>.005;
      coil.forEach((m,k)=>{const g=clamp((x3-k*NA)/NA);m.visible=g>.01;m.geometry.setDrawRange(0,Math.floor(96*g)*48);m.material.opacity=1-gone});
      give.forEach((m,i)=>{const g=clamp((x3-i-NA)/2);m.visible=g>.01;m.geometry.setDrawRange(0,Math.floor(20*g)*30);m.material.opacity=.55*(1-gone)});
      talk.forEach((q,i)=>{const w=who[i%NA],on=clamp(x3-i)*(1-gone);v.copy(q).applyAxisAngle(UP,sw);bead(15+i,v,(.13+.035*Math.floor(i/NA))*Math.max(on,.001),w.col,on);if(Math.floor(i/NA)===w.k){w.l.copy(v);w.l.y+=.6}});
      feed.forEach((f,i)=>{const on=ask*(1-ease(p,.24,.3));bead(33+i,f.q,.17*Math.max(on,.001),ME,on);f.l.copy(f.q);f.l.y+=.5});
      for(const q of [iF,iA])q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;
      seal.rotation.y=Math.atan2(cam.position.x,cam.position.z)*.8+Math.sin(t*.3)*.08;mA.emissiveIntensity=.05+.2*clamp(hd/6);lamp.intensity=34+14*clamp(hd/6);
      let n=0;const dot=(q,z)=>{D.position.copy(q);D.rotation.set(0,0,0);D.scale.setScalar(z);D.updateMatrix();pulse.setMatrixAt(n++,D.matrix)};
      for(const l of links){const g=l.k?ask*(1-ease(p,.22,.27)):clamp(wave*1.6-l.i*.02);l.m.visible=g>.01;l.m.geometry.setDrawRange(0,Math.floor(l.n*g/6)*6);l.m.material.opacity=l.k?.9*g:.4*g;
        for(let j=0;j<3;j++){l.c.getPoint((t*.25+j/3+l.i*.07)%1,v);dot(v,g>=.98?(l.k?.05:.024):0)}}
      // impulsions qui suivent la chaîne, jusqu'à l'étape atteinte
      for(let j=0;j<9;j++){const x=(t*.5+j*12/9)%12,a=rot-x*UN;v.set(Math.cos(a)*RA,YA,Math.sin(a)*RA);dot(v,(x<hd||loop>.98)&&calmer<.5?.06:0)}
      for(let j=0;j<8;j++){const x=(t*1.5+j*17/8)%17;v.copy(turnAt(x)).applyAxisAngle(UP,sw);dot(v,x<x3&&gone<.5?.065:0)}
      pulse.instanceMatrix.needsUpdate=true}};
}

/* ---------- défilement et rendu ---------- */
if(hosts.some(h=>h.dataset.scene==='arkhelys'))await serif();
const EN={"Couverture": "Roofing", "Panneaux solaires": "Solar panels", "Poutres treillis": "Truss beams", "Eau froide": "Cold water", "Eau chaude": "Hot water", "Coude à 90°": "90° elbow", "Bride": "Flange", "Té": "Tee", "Manomètre": "Pressure gauge", "Vidange": "Drain", "Vanne papillon": "Butterfly valve", "Mesure": "Measured", "Simulation": "Simulated", "Nouvelle enveloppe": "New envelope", "Je nourris": "I feed in", "Articles": "Articles", "Données": "Data", "Sources": "Sources", "Mes avis": "My views", "Mes idées": "My ideas", "Macro": "Macro", "Secteur": "Sector", "Risques": "Risk", "Stratège": "Strategist", "Lit le dossier": "Reads the file", "Cherche": "Searches", "Juge": "Judges", "Écrit": "Writes", "Contrôle": "Checks", "Publie": "Publishes", "Le site": "The site", "Je décide": "I decide", "J'exécute": "I execute", "Avocat du diable": "Devil's advocate", "Professeur": "Teacher", "Bot des cours": "Price bot"};
const makers={gymnase,collecteur,campus,arkhelys},built=new Map();
function get(h){if(!built.has(h)){const o=makers[h.dataset.scene]();o.stage=h.querySelector('.s3d-stage');o.box=h.querySelector('.s3d-labels');o.k=null;
  o.l=o.labels.filter(l=>l[0]).map(([n,q,f])=>{const e=document.createElement('span');e.dataset.fr=n;e.dataset.en=EN[n]||n;e.textContent=typeof lang!=='undefined'&&lang==='en'?e.dataset.en:n;o.box.append(e);return{e,q:q.isVector3?q:V(...q),f}});built.set(h,o)}return built.get(h)}
/* qualité : la définition baisse si les images prennent trop de temps, et les scènes s'arrêtent en dernier recours */
const levels=[Math.min(devicePixelRatio||1,1.5),1,.7];let level=0,slow=0,seen=0;
function pace(gap){if(document.hidden||gap>3000){seen=0;return true}
  if(seen++<8)return true; // le démarrage d'une scène est toujours plus lent
  slow=slow*.9+(gap>45?gap:0)*.1;
  if(slow<38)return true;
  slow=0;seen=0;if(level<levels.length-1){level++;W=0;return true}
  return gap<200}
let shP=-1,shH=null;
let fov0=38,W=0,H=0,wide=true,cur=null,mx=0,my=0;const pv=V(0,0,0),dv=V(0,0,0);
function size(st){const w=st.clientWidth,h=st.clientHeight;if(w===W&&h===H)return;W=w;H=h;wide=w>1000;R.setPixelRatio(levels[level]);R.setSize(w,h,false);
  const a=w/h;cam.aspect=a;fov0=a<1.25?Math.min(78,2*Math.atan(Math.tan(.3316)*1.25/a)*57.3):38;
  cam.setViewOffset(w,h,wide?-.15*w:0,wide?0:.17*h,w,h)}
function render(h,p,t){const o=get(h);if(cur!==h){o.stage.prepend(canvas);cur=h}
  size(o.stage);o.update(p,t);const c=o.cam(p);cam.position.copy(c.pos);cam.fov=Math.min(85,fov0+(o.fov||0));cam.updateProjectionMatrix();
  if(!o.free?.(p)){dv.subVectors(c.pos,c.at).applyAxisAngle(UP,(calm?0:Math.sin(t*.25)*o.spin)+mx*.12);dv.y+=my*dv.length()*.05;cam.position.copy(c.at).add(dv)}
  cam.lookAt(c.at);if(o.torch)o.torch.position.copy(cam.position);R.toneMappingExposure=o.exp;if(h!==shH||Math.abs(p-shP)>1e-4){R.shadowMap.needsUpdate=true;shH=h;shP=p}cam.updateMatrixWorld();R.render(o.s,cam);
  for(const l of o.l){pv.copy(l.q).project(cam);const x=(pv.x+1)/2*W,y=(1-pv.y)/2*H,show=l.f(p)&&pv.z<1&&x>(wide?450:64)&&x<W-60&&y>24&&y<H*(wide?.95:.66);l.e.style.opacity=show?1:0;l.e.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`}}
/* scène la plus visible, et sa progression de 0 à 1 */
function where(){let best=null,area=0;const vh=innerHeight,sub=document.querySelector('.sub-section.active');
  for(const h of hosts){if(sub&&!sub.contains(h))continue;const b=h.getBoundingClientRect(),v=Math.min(b.bottom,vh)-Math.max(b.top,0);if(b.height&&v>area){area=v;best={h,p:clamp(-b.top/(b.height-h.firstElementChild.clientHeight))}}}
  return best}
let last=0,clock=0,run=true,sm=0;
function tick(ms){if(!run||document.hidden){if(run)requestAnimationFrame(tick);return}requestAnimationFrame(tick);const gap=ms-last,dt=Math.min(.05,gap/1000);last=ms;const w=where();if(!w){seen=0;return}
  if(w.h!==cur)seen=0;else if(!pace(gap)){run=false;off();return}
 
  clock+=calm?0:dt;sm=calm||w.h!==cur?w.p:sm+(w.p-sm)*(1-Math.exp(-dt*7));render(w.h,sm,clock)}
if(matchMedia('(pointer:fine)').matches&&!calm)addEventListener('pointermove',e=>{mx+=((e.clientX/innerWidth-.5)*2-mx)*.08;my+=((e.clientY/innerHeight-.5)*2-my)*.08});
requestAnimationFrame(tick);
/* essai image par image, depuis la console : s3d.stop() puis s3d.show('campus',.5) */
window.s3d={get level(){return level},stop(){run=false},show(n,p,t=3){render(hosts.find(h=>h.dataset.scene===n),p,t)}};
}
})();
