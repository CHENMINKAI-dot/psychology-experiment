/* Storm keep — local procedural meshes, authored in metres. No external requests. */
(() => {
'use strict';
if (!window.THREE) return;
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), pi=Math.PI, {sin,cos,exp,pow,min,max,abs}=Math;
const clamp=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=x=>x*x*(3-2*x), S=(a,b,t)=>smooth(clamp((t-a)/(b-a)));
const vec=a=>Array.isArray(a)?V(...a):a;
function create(host){
 let seed=5729;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 const canvas=renderer.domElement,scene=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.045,90);
 canvas.className='battle3d'; canvas.setAttribute('aria-hidden','true');
 const steel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x8684a3,shininess:58});
 const scale=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x605475,shininess:21});
 const dull=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x261e32,shininess:9});
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const group=(parent=scene,x=0,y=0,z=0)=>{let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
 function mesh(p,g,m){let obj=new T.Mesh(g,m);p.add(obj);return obj}
 // Batch all fixed plates of a joint by material. Each joint remains independently poseable.
 const batches=new Map();
 function batch(g,m){
   if(!batches.has(g))batches.set(g,new Map());
   let map=batches.get(g);if(!map.has(m))map.set(m,{p:[],c:[],i:[]});return map.get(m)
 }
 function add(g,m,col,points,faces){
   let b=batch(g,m),base=b.p.length/3,c=new T.Color(col);
   for(const pt of points){let a=vec(pt);b.p.push(a.x,a.y,a.z);b.c.push(c.r,c.g,c.b)}
   for(const i of faces)b.i.push(base+i)
 }
 function finish(){
  for(let [g,map] of batches)for(let [m,b] of map){
    let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));geo.setIndex(b.i);geo.computeVertexNormals();
    if(m===steel){
     const uv=[];
     for(let k=0;k<b.p.length;k+=3){
       const x=b.p[k],y=b.p[k+1],z=b.p[k+2];
       uv.push(1.75*x+.61*z-.16*y,1.35*y+.88*z)
     }
     geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
mesh(g,geo,m);
  }
  batches.clear();
 }
 const tri=(g,m,c,a,b,d)=>add(g,m,c,[a,b,d],[0,1,2]);
 // Cross sections perpendicular to Y, Z or to a curved centreline.
 function sweep(g,m,col,path,n=10,mode='',phase=0){
   let points=[],faces=[],last=null,centers=path.map(a=>V(...a));
   for(let j=0;j<path.length;j++){
     let a=path[j],v=centers[j],t=centers[min(j+1,path.length-1)].clone().sub(centers[max(j-1,0)]).normalize();
     let u,w;
     if(mode==='y'){u=V(1,0,0);w=V(0,0,1)}
     else if(mode==='z'){u=V(1,0,0);w=V(0,1,0)}
     else{u=(last|| (abs(t.x)<.88?V(1):V(0,0,1)));u=u.clone().addScaledVector(t,-u.dot(t)).normalize();last=u;w=V().crossVectors(t,u)}
     for(let i=0;i<n;i++){
       let ang=2*pi*i/n+phase,k=j*n+i,l=j*n+(i+1)%n;
       points.push(v.clone().addScaledVector(u,a[3]*cos(ang)).addScaledVector(w,(a[4]??a[3])*sin(ang)));
       if(j)faces.push(k-n,l-n,k,l-n,l,k);
     }
   }
   let k=points.length-n;for(let i=1;i<n-1;i++)faces.push(0,i+1,i,k,k+i,k+i+1);
   add(g,m,col,points,faces);
 }
 const rod=(g,m,c,a,b,r,s=r,n=8)=>sweep(g,m,c,[[...a,r],[...b,s]],n);
 const orbGeo=new T.SphereGeometry(1,14,10);
 function orb(g,m,c,x,y,z,rx,ry,rz,rot=0,tilt=0,turn=0){
   let p=orbGeo.attributes.position,points=[],e=new T.Euler(tilt,turn,rot);
   for(let i=0;i<p.count;i++)points.push(V(p.getX(i)*rx,p.getY(i)*ry,p.getZ(i)*rz).applyEuler(e).add(V(x,y,z)));
   add(g,m,c,points,orbGeo.index.array)
 }
 function plate(g,m,c,loop,peak){
   let center=vec(peak);
   for(let i=0;i<loop.length;i++)tri(g,m,c,center,loop[i],loop[(i+1)%loop.length])
 }
 const gold=0xbd854d,edge=0xffda83,black=0x151323,armor=0x48425c,bright=0xa4a9bc,crimson=0x981226;
 const hide=0x29243b,night=0x181624,slate=0x393550,horn=0x68566a,ivory=0xd5b897;

 // Dragon. Jaw pivot sits behind the hinge of the snout.
 const asset=window.buildAshcrown(T,window.ashGLB);
 const {Dragon:dragon,Thorax:chest,Neck:neck,Skull:head,Jaw:jaw,WingL,WingR}=asset.joints;
 scene.add(dragon);dragon.scale.setScalar(1.94);dragon.position.set(0,0,-2.58);
 const mineral=asset.mats.find(m=>m.name==='Volcanic lamella');
 steel.map=mineral.map;steel.bumpMap=mineral.roughnessMap;steel.bumpScale=.009;
 for(const m of asset.mats){
   if(m.name==='Cavity'){m.roughness=.96;m.metalness=0}
   if(m.name==='Volcanic lamella'){m.color.setRGB(.78,.71,.88);m.roughness=.81}
 }

 const wings=[WingL,WingR],flames=[];
 const hero=window.buildAshcrown(T,window.oathGLB),J=hero.joints;
 const {Paladin:knight,Pelvis:hips,Cuirass:torso,Helm:helm,Brand:sword}=J;
 // Coalesce rigid sub-meshes per joint and material. No per-frame rebuilding.
 for(const joint of Object.values(J)){
   const parts=new Map();
   for(const child of joint.children){
     if(!child.children.length||!child.children.every(c=>c.isMesh))continue;
     child.updateMatrix();
     for(const item of child.children){
       const g=item.geometry;g.applyMatrix4(child.matrix);
       if(!parts.has(item.material))parts.set(item.material,[]);
       parts.get(item.material).push(g)
     }
     child.clear()
   }
   for(const [mat,geos] of parts){
     if(geos.length===1){mesh(joint,geos[0],mat);continue}
     const combined=new T.BufferGeometry(),indices=[];
     for(const name of Object.keys(geos[0].attributes)){
       if(!geos.every(g=>g.hasAttribute(name)))continue;
       const exemplar=geos[0].getAttribute(name);
       const buf=new exemplar.array.constructor(geos.reduce((s,g)=>s+g.getAttribute(name).array.length,0));
       let offset=0;
       for(const g of geos){
         const a=g.getAttribute(name).array;buf.set(a,offset);offset+=a.length
       }
       combined.setAttribute(name,new T.BufferAttribute(buf,exemplar.itemSize,exemplar.normalized))
     }
     let start=0;
     for(const g of geos){
       for(const i of g.index.array)indices.push(start+i);
       start+=g.attributes.position.count;g.dispose()
     }
     combined.setIndex(indices);mesh(joint,combined,mat)
   }
 }
 scene.add(knight);J.Mantle.visible=false;
 const rank=d=>Math.round(d)>=280?3:Math.round(d)>=200?2:Math.round(d)>=120?1:0;
 let tier=0;
 const limbs=[-1,1].map(s=>{let h=s<0?'L':'R';return {s,foot:J['Foot'+h],arm:J['Arm'+h],fore:J['Fore'+h],thigh:J['Thigh'+h],shin:J['Shin'+h]}});
 // The scabbard is attached at the belt. Both pieces share a moving axis while the blade slides home.
 const rack=group(torso,-.306,.038,-.155),up=V(0,1,0);
 sweep(rack,dull,0x200f20,[[0,0,0,.113,.059],[0,.084,0,.106,.053],[0,.215,0,.105,.049],[0,1.07,0,.073,.04],[0,1.28,0,.057,.031],[0,1.384,0,.021,.018]],16,'y');
 for(const [y,w,d,h] of [[0,.124,.069,.038],[.061,.111,.06,.009],[.201,.111,.058,.026],[1.18,.078,.045,.019],[1.304,.061,.038,.042],[1.355,.04,.03,.045]]){
   sweep(rack,steel,0xc49552,[[0,y,0,w,d],[0,y+h,0,w*.965,d*.976]],16,'y')
 }
 for(let f of [-1,1])rod(rack,steel,0xb58856,[f*.095,.023,0],[f*.062,1.31,0],.008,.004,5);
 // Blend in elbow and hand space so opposite quaternion arcs cannot flip the wrist.
 function reach(arm,fore,target,weight,guide){
   if(weight<=0)return;
   const down=V(0,-1,0),s=arm.position.x<0?-1:1;
   const oldElbow=V(0,-.335,0).applyQuaternion(arm.quaternion);
   const oldHand=V(0,-.371,0).applyQuaternion(fore.quaternion).applyQuaternion(arm.quaternion).add(oldElbow);
   const delta=oldHand.lerp(target.clone().sub(arm.position),weight);
   const d=min(.704,max(.098,delta.length())),axis=delta.normalize();
   const along=(.335*.335-.371*.371+d*d)/(2*d),side=Math.sqrt(max(0,.335*.335-along*along));
   const pole=guide||V(s,-.59,.36);
   pole.addScaledVector(axis,-axis.dot(pole)).normalize();
   const elbow=oldElbow.addScaledVector(axis,-axis.dot(oldElbow));
   elbow.lerp(pole.multiplyScalar(.17),weight);
   elbow.addScaledVector(axis,-elbow.dot(axis)).normalize().multiplyScalar(side).addScaledVector(axis,along);
   const qA=new T.Quaternion().setFromUnitVectors(down,elbow.clone().normalize());
   const qF=new T.Quaternion().setFromUnitVectors(down,axis.multiplyScalar(d).sub(elbow).normalize());
   arm.quaternion.copy(qA);fore.quaternion.copy(qA.invert().multiply(qF));
 }
 const trailTip=group(sword,0,1.54,0);
 const decoded=[];
 const sheets=Object.fromEntries(Object.entries(window.keepMaps).map(([k,data])=>{
   let finish;decoded.push(new Promise(r=>{finish=r}));const t=new T.TextureLoader().load(data,()=>finish(),undefined,()=>finish());t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
   return [k,t]
 }));
 for(let m of hero.mats){
  if(m.name==='Blued steel'){m.roughness=.29;m.metalness=.51;m.normalScale.setScalar(.42)}
  if(m.name==='Antique gilt'){m.metalness=.43;m.roughness=.33}
 }
 // Woven mantle with prebaked body collisions.
 const cloth=new T.PlaneGeometry(1,1,36,40),paint=document.createElement('canvas');paint.width=384;paint.height=512;
 const ctx=paint.getContext('2d');ctx.fillStyle='#701726';ctx.fillRect(0,0,384,512);
 // Worn crimson linen. Alpha notches follow the length of the warp.
 ctx.fillStyle='#871729';ctx.fillRect(0,0,384,512);
 const mottled=ctx.createLinearGradient(0,0,384,41);
 for(let i=0;i<=18;i++)mottled.addColorStop(i/18,i%2?'#1f041153':'#f96f3c12');
 ctx.fillStyle=mottled;ctx.fillRect(0,0,384,512);
 const dye=ctx.createLinearGradient(0,0,0,512);
 dye.addColorStop(0,'#250610aa');dye.addColorStop(.32,'#47132122');dye.addColorStop(.64,'#28051430');dye.addColorStop(1,'#130311ab');
 ctx.fillStyle=dye;ctx.fillRect(0,0,384,512);
 let clothSeed=487;
 const rnd=()=>{clothSeed=(1664525*clothSeed+1013904223)>>>0;return clothSeed/4294967296};
 for(let i=0;i<24500;i++){
  ctx.fillStyle=i%2?'rgba(28,1,14,.43)':'rgba(255,175,157,.15)';
  ctx.fillRect(rnd()*384,rnd()*512,.31+rnd()*1.81,1+rnd()*5)
 }
 for(let i=0;i<420;i++){
   const u=rnd(),v=rnd();
   ctx.fillStyle='rgba(255,209,217,'+(.08+rnd()*.4)+')';
   ctx.fillRect(u*384,v*512,.36+rnd()*1.8,.9+2.3*rnd())
 }
 function tear(x,y,w,h,lean){
   ctx.beginPath();
   const n=16;
   for(let i=0;i<=n*2;i++){
     const t=1-abs(1-i/n),a=t*lean;
     let dx=(i>n?1:-1)*w*(.42+.7*rnd())*sin(pi*t)**.65;
     let px=x+dx+a+2.5*sin(t*19)+2*rnd(),py=y-t*h;
     if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py)
   }
   ctx.closePath();ctx.globalCompositeOperation='source-over';
   ctx.strokeStyle='rgba(231,117,101,.37)';ctx.lineWidth=2.2;ctx.stroke();
   ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';ctx.fill()
 }
 for(let i=0;i<36;i++)tear(rnd()*384,527,1+rnd()*12,30+148*rnd()**3,22*rnd()-11);
 for(let side of [0,384])for(let j=0;j<22;j++)tear(side,148+382*rnd(),4+rnd()*13,11+rnd()*77,(side?-1:1)*24*rnd());
 for(let i=0;i<28;i++)tear(rnd()*384,113+391*rnd(),1+6*rnd(),5+37*rnd(),10*rnd()-5);
 for(let [x,h,w,l] of [[80,173,21,13],[297,189,23,-9],[218,125,12,12],[366,121,16,-9]])tear(x,531,w,h,l);
 ctx.globalCompositeOperation='source-over';
 const fabric=new T.CanvasTexture(paint);fabric.colorSpace=T.SRGBColorSpace;
 fabric.anisotropy=6;
 const cloak=mesh(torso,cloth,new T.MeshStandardMaterial({map:fabric,normalMap:sheets.weave,normalScale:new T.Vector2(.48,.48),alphaTest:.48,side:T.DoubleSide,roughness:.93,metalness:0,envMapIntensity:.39,vertexColors:true}));
 cloak.frustumCulled=false;cloak.receiveShadow=true;
 const yarn=new Float32Array(37*41*3);
 for(let j=0;j<=40;j++)for(let i=0;i<=36;i++){
   const u=i/18-1,v=j/40,stitch=(.85-.16*cos(u*14+v*3.7))*(.66+.34*S(0,.18,v))*(1-.31*v*v);
   const k=3*(j*37+i);yarn[k]=stitch;yarn[k+1]=stitch*.86;yarn[k+2]=stitch*.75;
 }
 cloth.setAttribute('color',new T.BufferAttribute(yarn,3));
 // CLOAK BEGIN
 const packed=atob(window.mantleData),rawCloth=new Uint8Array(packed.length);
 for(let i=0;i<packed.length;i++)rawCloth[i]=packed.charCodeAt(i);
 const path=new Int16Array(rawCloth.buffer),midCloth=new Float32Array(21*37*3);
 cloak.name='Wind mantle';
 // Grazing light on the nap, kept below the metal highlights.
 cloak.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float nap=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=vec3(.087,.029,.039)*nap;
    #include <opaque_fragment>
   `)
 };
 function cubic(a,b,c,d,r){return b+.5*r*(c-a+r*(2*a-5*b+4*c-d+r*(3*(b-c)+d-a)))}
 function billow(now){
  const idle=feedback.t<0,clock=idle?.16*sin(1.4*now):feedback.t;
  const pose=max(0,min(419.99999,feedback.t*120)),at=Math.floor(pose),alpha=pose-at;
  const k0=(tier*421+at)*819,points=cloth.attributes.position;
  const read=(i)=>mix(path[k0+i],path[k0+819+i],alpha)*.0001;
  for(let y=0;y<21;y++)for(let x=0;x<37;x++){
    const i=Math.floor(x/3),r=x/3-i;
    for(let c=0;c<3;c++){
      const b=y*39+i*3+c;
      midCloth[(y*37+x)*3+c]=cubic(read(b-(i?3:0)),read(b),read(b+(i<12?3:0)),read(b+min(12-i,2)*3),r)
    }
  }
  for(let y=0;y<41;y++)for(let x=0;x<37;x++){
    const k=y*37+x,u=x/18-1,v=y/40,j=y>>1;
    const phase=clock*6.8-5*v+u*3;
    const f=sin(14*u+v*3.7+.83*sin(phase))+.44*cos(28*u-1.7*v+phase*.55);
    const w=S(0,.155,v);
    const air=S(.08,.38,clock)*(1-S(1.51,1.86,clock));
    const folds=(.022+.032*v)*f*w;
    for(let c=0;c<3;c++){
      const h=(j*37+x)*3+c;
      const base=y%2?cubic(midCloth[h-(j?111:0)],midCloth[h],midCloth[h+111],midCloth[h+(j<19?222:111)],.5):midCloth[h];
      const flutter=(idle?.043:.013)*sin(phase+u*2.4)*v*v;
      points.array[k*3+c]=base+(c===0?.28*folds+flutter:c===1?air*folds-.016*w*cos(8*u)+flutter*.6:(1-.38*air)*folds+flutter*.68)
    }
  }
  points.needsUpdate=true;cloth.computeVertexNormals()
 }
 // CLOAK END
 // Rain-slick battlements. Ground highlights are view dependent and broken up by the paving.
 sheets.sky.colorSpace=T.SRGBColorSpace;
 sheets.sky.wrapS=sheets.sky.wrapT=T.ClampToEdgeWrapping;
 // The horizon is graded separately to keep the armor and fire readable.
 const sky=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,depthTest:false,fog:false,toneMapped:false,
   uniforms:{backdrop:{value:sheets.sky},offsetSky:{value:sheets.sky.offset},spanSky:{value:sheets.sky.repeat},timeSky:{value:0},silver:{value:0}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D backdrop;uniform vec2 offsetSky,spanSky;uniform float timeSky,silver;
    void main(){
      vec2 uv=offsetSky+v*spanSky;
      vec3 raw=texture2D(backdrop,uv).rgb;
      float y=dot(raw,vec3(.23,.68,.09));
      vec3 cold=mix(y*vec3(.79,.62,1.23),raw,.28);
      float hearth=smoothstep(.05,.28,raw.r-raw.b);
      vec3 c=mix(cold,raw,hearth)*(.69+.23*smoothstep(.38,.66,y));
      float mist=exp(-abs(uv.y-.462+.021*sin(uv.x*21.+timeSky*.32)+.012*sin(uv.x*41.-timeSky*.44))*13.);
      c+=vec3(.04,.021,.064)*mist;
      vec2 opening=(uv-vec2(.343,.621))*vec2(5.4,3.9);
      float breakInClouds=exp(-dot(opening,opening))*silver;
      c+=breakInClouds*(c*.64+vec3(.049,.024,.097));
      gl_FragColor=vec4(c,1.);
    }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-999;
 // Softbox-shaped highlights in a dim, storm-lit environment.
 const envW=384,envH=192,envPixels=new Uint16Array(envW*envH*4);
 for(let j=0;j<envH;j++)for(let i=0;i<envW;i++){
   const a=(i/envW-.5)*pi*2,e=(j/envH-.5)*pi;
   let x=cos(e)*cos(a),y=sin(e),z=cos(e)*sin(a);
   const haze=.032+.146*max(0,y), high=pow(max(0,y*.62-z*.73-x*.29),17)*3;
   const soft=.91*((y>.24&&y<.62&&x<-.68&&z>-.06)?1.53:0)+((x>.26&&x<.59&&z>.71&&y>.24)?1.18:0);
   const orange=(abs(x)>.89&&y>-.17&&y<.25?max(.12,sin(a*49)*.6+.63)*1.34:0);
   const v=high+soft+haze+pow(max(0.,x*.62+y*.681-z*.387),44)*4.2+pow(max(0.,x*.64+y*.366+z*.674),109)*6.4;
   const vals=[v*.85+orange*1.41,v*.79+orange*.59,v*1.19+orange*.16,1];
   for(let c=0;c<4;c++)envPixels[4*(j*envW+i)+c]=T.DataUtils.toHalfFloat(vals[c])
 }
 const env=new T.DataTexture(envPixels,envW,envH,T.RGBAFormat,T.HalfFloatType);
 env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;scene.environment=env;
 // Tempered plate, softer oxide in low spots and warmer burnished brass.
 for(const m of hero.mats){
  const iron=m.name==='Blued steel',trim=m.name==='Antique gilt';
  if(iron||trim){
    m.map=sheets.mColor;m.normalMap=sheets.mNorm;m.roughnessMap=sheets.mRough;
    m.metalness=iron?.861:.84;m.envMapIntensity=iron?1.71:1.16;
    m.normalScale.setScalar(iron?.76:.45);
    m.customProgramCacheKey=()=>iron?'blued18':'brass18';
    m.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec2 grainUV=vMapUv*vec2(1.,.58);
       vec3 grain=texture2D(map,grainUV).rgb;
       float score=texture2D(map,grainUV*vec2(2.,5.)).b;
       float fleck=texture2D(map,grainUV*vec2(8.,11.)).r;
       float oxide=smoothstep(.39,.82,grain.r*.76+score*.24);
       float polish=1.-smoothstep(.0,.052,min(vMapUv.y,1.-vMapUv.y));
       diffuseColor.rgb*=clamp(.39+grain*.56+score*.39+fleck*.26,vec3(.49),vec3(1.39));
       diffuseColor.rgb*=mix(vec3(.67,.70,.78),vec3(1.05,1.05,1.),oxide);
       diffuseColor.rgb+=vec3(.096,.067,.052)*polish*(.18+score);
     `).replace('#include <roughnessmap_fragment>',`
       float wear=texture2D(roughnessMap,grainUV).g;
       float roughnessFactor=clamp(.327+.44*(wear-.38)+.23*(.5-score)+.142*(.5-fleck)-.115*polish,.237,.618);
     `);
    };
  }else{
    m.roughness=.81;m.metalness=0;m.envMapIntensity=.31;m.normalMap=sheets.weave;
    m.normalScale.setScalar(.54)
  }
 }
 for(const m of asset.mats){
  m.envMapIntensity=.147;
  if(m.name==='Membrane'){m.roughness=.86;m.envMapIntensity=.14;m.normalMap=sheets.weave;m.normalScale.setScalar(.41);}
  if(['Leather','Volcanic lamella','Keratin'].includes(m.name)){
   const dark=m.name==='Leather',horn=m.name==='Keratin';
   m.metalness=dark?.015:horn?.054:.084;m.roughness=1;
   m.color.setRGB(dark?.57:.88,dark?.50:.755,dark?.735:1.13);
   m.normalMap=sheets.rNorm;m.map=sheets.rColor;m.roughnessMap=sheets.rRough;
   m.normalScale.setScalar(dark?.81:horn?.44:.595);
   m.customProgramCacheKey=()=>m.name;
   m.onBeforeCompile=shader=>{
    const freq=dark?'vec2(.721,.55)':horn?'vec2(.336,.61)':'vec2(.33,.264)';
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 stone=texture2D(map,vMapUv*${freq}).rgb;
     float pit=dot(stone,vec3(.32,.5,.18));
     diffuseColor.rgb*=clamp((pit-.29)*2.82+.66,.232,1.39);
    `).replace('#include <roughnessmap_fragment>',`
     float gr=texture2D(roughnessMap,vRoughnessMapUv*${freq}).g;
     float localWear=texture2D(roughnessMap,vRoughnessMapUv*.69).g;
     float roughnessFactor=clamp(${dark?'.37':horn?'.232':'.251'}+gr*.43+.24*(localWear-.48),.37,.806);
    `).replace('texture2D( normalMap, vNormalMapUv )','texture2D( normalMap, vNormalMapUv * '+freq+' )');
   }
  }
 }
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene.fog=new T.FogExp2(0x3a3055,.033);
 const hemi=new T.HemisphereLight(0xd6c8ff,0x534358,.421);scene.add(hemi);
 function sun(color,power,x,y,z){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l}
 const moon=sun(0xefe3ff,2.86,-5.1,10,7.6);
 moon.target.position.set(0,1,3.2);scene.add(moon.target);
 moon.castShadow=true;Object.assign(moon.shadow.camera,{left:-8,right:8,top:9,bottom:-8,near:.1,far:29});
 moon.shadow.mapSize.set(2048,2048);moon.shadow.normalBias=.012;moon.shadow.bias=-.00029;
 for(let root of [dragon,knight])root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
 const rim=sun(0xe0d3ff,6.25,1.8,3.6,-5.6);
 sun(0xffb05d,2.19,6,1,-4);
 const edgeMoon=sun(0xc1a7ff,2.35,-6,4,-2.5);
 const silver=lamp(scene,0xd6bdff,0,5.1,-2.52,5.08,5.98);
 const scaleLight=lamp(scene,0xff882f,0,6.7,0,1.3,2.2);
 const bounce=lamp(scene,0xffae50,0,2.6,0,1,1);
 const torch=lamp(scene,0xff641e,7,7,-3.4,1.67,3.4);
 lamp(scene,0xff8537,10,6,3.2,1.58,2.17);
 lamp(scene,0xffa356,5.4,4,-.18,1.82,6.23);
 function lamp(g,c,intensity,distance,x,y,z){let l=new T.PointLight(c,intensity,distance);l.position.set(x,y,z);g.add(l);return l}
 const breath=lamp(head,0xff4505,2,2.77,0,-.53,.91),impact=lamp(scene,0xff9834,0,6,0,2,2.9);
 const flareTex=document.createElement('canvas');flareTex.width=flareTex.height=128;
 let brush=flareTex.getContext('2d'),grad=brush.createRadialGradient(64,64,0,64,64,64);
 for(let [k,c] of [[0,1],[.12,.71],[.35,.22],[.7,.052],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+c+')');
 brush.fillStyle=grad;brush.fillRect(0,0,128,128);
 let map=new T.CanvasTexture(flareTex);
 function glow(g,c,x,y,z,size,a){
   let sp=new T.Sprite(new T.SpriteMaterial({map,color:c,transparent:true,blending:T.AdditiveBlending,opacity:a,depthWrite:false,fog:false}));
   sp.position.set(x,y,z);sp.scale.setScalar(size);g.add(sp);return sp
 }
 let mouth=glow(head,0xff6510,0,-.515,1.06,1.12,.4);
 for(let s of [-1,1])glow(head,0xff5708,s*.333,.005,.818,.83,.75);
 const ground=new T.ShaderMaterial({
   uniforms:{rainN:{value:sheets.cobble},stone:{value:sheets.paving},flash:{value:0},clock:{value:0},hero:{value:V()},heelL:{value:V()},heelR:{value:V()}},
   vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:`varying vec3 wp; uniform float flash,clock; uniform vec3 hero,heelL,heelR; uniform sampler2D rainN,stone,mirrorMap;uniform vec2 res;uniform float refl;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
     vec2 x=wp.xz; vec2 uv=x/5.8;vec3 p=texture2D(stone,uv).rgb;
     vec2 tilt=texture2D(rainN,uv).rg-.5;
     vec2 rip=x*2.55;float seed=hash(floor(rip));float t=fract(clock*1.84+seed);
     float d=length(fract(rip)-.5);
     float ring=(1.-smoothstep(.012,.03,abs(d-t*.385)))*(1.-t)*step(.72,seed);
     tilt+=ring*.063+texture2D(rainN,x*.62+vec2(clock*.013,0.)).rg*.065-.0325;
     vec3 view=normalize(cameraPosition-wp);
     float fres=pow(1.-max(0.,view.y),3.);
     float q=clamp((p.g-.18)*3.8,0.,1.);
     float ripples=texture2D(rainN,x*vec2(.21,1.76)+vec2(0.,clock*.058)).r;
     float sparkle=pow(clamp(.44+3.6*tilt.g+3.4*(ripples-.5)+.18*ring,0.,1.),5.);
     float pool=smoothstep(.28,.65,texture2D(stone,x*.097).g);
     sparkle+=pow(smoothstep(.44,.66,ripples),3.)*pool*.39;
     vec3 color=vec3(.017,.025,.036)*p*vec3(.71,.74,.89)+vec3(.006,.011,.018)*q;
     float mid=x.x+1.04+.32*sin(x.y*.8)+tilt.x*4.;
     float cold=exp(-abs(mid)*1.12)+.49*exp(-abs(mid-2.84)*1.76);
     float fire=exp(-2.8*abs(abs(x.x+tilt.x*2.5)-2.94));
     // Irregular reflected sky patches in a wet, staggered flagstone surface.
     vec2 paving=x*vec2(.88,1.48);
     paving.x+=.48*mod(floor(paving.y),2.);
     vec2 joint=abs(fract(paving)-.5)*2.;
     vec2 fw=min(fwidth(paving)*1.8,vec2(.44));
     float seam=1.-max(smoothstep(.982-fw.x,1.02+fw.x,joint.x),smoothstep(.96-fw.y,1.017+fw.y,joint.y));
     vec2 noiseUV=x*vec2(.29,.72);
     float broken=texture2D(stone,noiseUV).g;
     float low=texture2D(stone,x*vec2(.061,.153)).g;
     vec2 n2=texture2D(rainN,noiseUV+vec2(clock*.001,0.)).rg-.5;
     vec2 spread=x+vec2(.92,.38)*tilt+vec2(1.7,.45)*n2;
     float wetPatch=smoothstep(.22,.56,.63*broken+.37*low);
     float grain=smoothstep(.44,.64,texture2D(rainN,spread*vec2(.29,.73)).r);
     float lobe=exp(-2.3*abs(spread.x-.18+4.17*tilt.x+1.78*n2.x));
     float fL=exp(-3.8*abs(abs(spread.x+.75*tilt.y)-2.76));
     float gleam=pow(clamp(.44+1.41*tilt.y+1.74*n2.x+.92*(ripples-.5),.0,1.),4.);
     vec3 wetLight=vec3(.57,.43,.89)*(.19+.93*lobe+.3*cold)+vec3(1.,.425,.114)*(1.48*fL+.068+flash*exp(-abs(x.x)));
     vec2 mirroredUV=gl_FragCoord.xy/res+tilt*vec2(.081,.224)+vec2(.026*n2.x,(ripples-.5)*.083);
     vec3 reflection=texture2D(mirrorMap,mirroredUV).rgb;
     color+=.034*vec3(.63,.53,.93)*(.22+wetPatch)*(.39+q);
     color=mix(color,reflection*vec3(.92,.81,1.),refl*clamp(.32+.18*wetPatch+fres*.22,.08,.78));
     color+=wetLight*((.004+.082*wetPatch)*(.26+fres)+1.82*gleam+.5*ring+.27*grain*grain*wetPatch);
          // Broken, anisotropic torch and storm highlights. Fade only sub-pixel glints.
     vec2 tile=x*vec2(8.1,35.);
     vec2 base=floor(tile),f=fract(tile); f=f*f*(3.-2.*f);
     float fleck=mix(mix(hash(base),hash(base+vec2(1.,0.)),f.x),mix(hash(base+vec2(0.,1.)),hash(base+1.),f.x),f.y);
     float fine=smoothstep(.54,.92,fleck+.15*(grain-.5)+.56*tilt.x);
     float smear=sin(x.y*21.+3.*sin(x.x*3.+x.y*3.))*.13+tilt.x*2.5;
     float reach=exp(-abs(x.x-.36+smear)*4.5)+.46*exp(-abs(x.x+1.65-smear)*6.);
     float flame=exp(-abs(abs(x.x+smear)-2.7)*5.2)+.73*exp(-abs(x.x-1.38+.64*smear)*7.);
     vec3 hue=vec3(.83,.63,1.)*reach+vec3(1.,.415,.087)*flame;
     float aa=1.-smoothstep(.84,4.,fwidth(tile.y));
     color+=hue*(.085+aa*2.85*fine*fine)*(.23+.77*seam)*(.49+fres);
     color*=.38+.62*seam;
     color*=1.-.67*exp(-length((x-hero.xz)*vec2(1.9,3.)));
     float ocL=length((x-heelL.xz)*vec2(6.,4.2))+max(heelL.y,0.)*4.;
     float ocR=length((x-heelR.xz)*vec2(6.,4.2))+max(heelR.y,0.)*4.;
     color*=1.-.91*exp(-1.22*min(ocL,ocR));
     color*=1.-.93*exp(-length((x-vec2(0.,.13))*vec2(.42,.72)));
     color*=1.-.88*exp(-length(vec2(abs(x.x)-2.7,x.y-.53)*vec2(2.,2.5)));
     gl_FragColor=vec4(mix(color,vec3(.02,.034,.05),smoothstep(9.,31.,distance(cameraPosition,wp))),1.);
     #include <colorspace_fragment>
    }`});
 let floor=mesh(scene,new T.PlaneGeometry(8.91,23),ground);floor.rotation.x=-pi/2;floor.position.z=4.2;
 // Off-screen scene in linear light. UI remains in the DOM above it.
 const filmScene=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const hdr=renderer.capabilities.isWebGL2&&renderer.extensions.has("EXT_color_buffer_float");
 const frameBuffer=new T.WebGLRenderTarget(1280,720,{type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:hdr?2:0});
 const finalMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{tension:{value:0},frame:{value:frameBuffer.texture},sprint:{value:0},impact:{value:0},pixel:{value:new T.Vector2(1/1280,1/720)}},
 vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D frame; uniform float sprint,impact,tension;uniform vec2 pixel;
 float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 highlight(vec2 p){vec3 col=texture2D(frame,p).rgb; return min(vec3(2.9),col)*smoothstep(.39,1.63,dot(col,vec3(.34,.54,.12)));}
 void main(){
   vec2 apex=vec2(.632,.57),dir=v-apex;
   float mask=smoothstep(.13,.71,length(dir*vec2(1.38,1.)));
   vec2 pulseDir=v-vec2(.586,.59);
   float hitMask=smoothstep(.036,.461,length(pulseDir));
   vec3 c=texture2D(frame,v-pulseDir*.026*impact*hitMask).rgb;
   float luma0=dot(c,vec3(.299,.587,.114));
   c=mix(c,vec3(luma0)*vec3(1.,.93,.897),min(1.,impact*.69));
   c*=1.+impact*(.27-.72*hitMask);
   if(sprint>.02){
    vec2 delta=dir*mask*sprint*.105;
    vec3 blurred=vec3(0.);
    for(int i=0;i<7;i++)blurred+=texture2D(frame,v-delta*(float(i)/6.)).rgb;
    c=mix(c,blurred/7.,mask*sprint*.84);
   }
   vec3 gl=vec3(0.);float d=noise(gl_FragCoord.xy);
   for(int i=0;i<12;i++){
    float a=float(i)*2.39996+d*.23;
    float r=1.8+float(i*i)*.156;
    gl+=highlight(v+vec2(cos(a),sin(a))*pixel*r);
   }
   c+=gl*(.219+.079*impact)/12.;
   // Lens shading in linear light, ahead of the display transform and behind the HUD.
   vec2 radial=(v-vec2(.506,.512))*vec2(1.12,1.);
   float radius=length(radial);
   float vignette=smoothstep(.195,.784,radius);
   float falloff=1.-.854*vignette;
   float luma=dot(c,vec3(.2126,.7152,.0722));
   float warmth=smoothstep(.012,.23,c.r-c.b);
   float exposure=1.10-.13*(1.-warmth);
   c*=exposure*falloff*(1.-tension*(.07+.19*vignette));
   // Roll off the highlights without turning hot sparks and torchlight grey.
   float mid=1.-smoothstep(.025,.36,luma);
   vec3 shadows=vec3(.95,.87,1.06);
   c*=mix(vec3(1.),shadows,mid*.79*(1.-warmth));
   c=max(c-.0019,vec3(0.));
   vec3 h=max(c-.344,vec3(0.));
   c=min(c,vec3(.344))+.656*(1.-exp(-h*1.524));
   float lum=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(lum),c,.87+.20*warmth);
   c+=vec3(.00085,.00145,.00255);
   gl_FragColor=vec4(max(c,vec3(0.)),1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(d-.5)*.009;
 }`});
 const quad=mesh(filmScene,new T.PlaneGeometry(2,2),finalMat);
 const puddles=new T.WebGLRenderTarget(480,270,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const reflected=new T.PerspectiveCamera();reflected.matrixAutoUpdate=false;
 const flip=new T.Matrix4().makeScale(1,-1,1);
 const shade=mesh(scene,new T.PlaneGeometry(8.91,23),new T.ShadowMaterial({color:0x0a0615,opacity:.43,depthWrite:false}));
 shade.rotation.x=-pi/2;shade.position.set(0,.004,4.2);shade.receiveShadow=true;
 const localShadow=new T.MeshBasicMaterial({map,color:0x080418,transparent:true,opacity:.86,depthWrite:false});
 const pads=[];for(const x of [-2.72,2.72,0]){
  const pad=mesh(scene,new T.PlaneGeometry(x?4.11:8.5,x?3.89:9.23),localShadow);
  pad.rotation.x=-pi/2;pad.position.set(x,.008,x?.32:-2.14);pad.userData.rest=pad.position.z;pads.push(pad)
 }
 const shoe=mesh(scene,new T.PlaneGeometry(1.96,1.65),localShadow);shoe.rotation.x=-pi/2;
 ground.uniforms.mirrorMap={value:puddles.texture};
 ground.uniforms.res={value:new T.Vector2(1,1)};
 ground.uniforms.refl={value:0};
 const keep=group();
 const pyre=new T.ShaderMaterial({uniforms:{clock:{value:0},distort:{value:sheets.streak}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}`,
 fragmentShader:`uniform float clock;uniform sampler2D distort;varying vec2 v;
 void main(){
  float t=clock;
  float n=texture2D(distort,vec2(v.y-.76*t,v.x*.71+t*.08)).r;
  float f=texture2D(distort,vec2(v.y*.54-t*.4,v.x*.37-t*.13)).r;
  float x=abs(v.x-.5+.24*v.y*v.y+(.07+v.y*.19)*(f-.59)+.036*sin(11.*v.y+t*6.));
  float k=clamp((.74-v.y-x*1.55-.27*(.58-n))*(.43+f)*1.95,0.,1.);
  k*=smoothstep(0.,.115,v.y);
  gl_FragColor=vec4(mix(vec3(1.,.295,.049),vec3(1.,.97,.64),k*k),smoothstep(.04,.82,k));
 }`});
 const iron=0x221829;
 function post(x,z,y,r){
   sweep(keep,steel,iron,[[x,0,z,r*1.25],[x,y*.12,z,r*1.26],[x,y*.19,z,r],[x,y*.8,z,r*.75],[x,y*.91,z,r],[x,y,z,r]],12,'y');
   for(let k of [.1,.2,.84,.94])rod(keep,steel,0x64403d,[x,y*k,z],[x,y*k+.03,z],r*1.09,r*1.15,12)
 }
 for(let s of [-1,1]){
  const x=s*4.26;
  for(let i=0;i<40;i++){
   let z=4.66-i*.514;
   if(i%8===0){
    post(x,z,1.29,.182);
    rod(keep,steel,iron,[x,1.24,z],[x,1.86,z],.143,.005,7)
   }else{
    rod(keep,steel,iron,[x,.03,z],[x,.87,z],.072,.05,7);
    rod(keep,steel,0x564254,[x,.72,z],[x,1.135,z],.066,.008,6)
   }
  }
  for(let h of [.13,.72,.83])rod(keep,steel,iron,[x,h,4.78],[x,h,-16],.049,.049,7);
  for(let i=0;i<4;i++){
   const x=(3.72+i*.09)*s,z=2.54-4.37*i,y=1.065;
   post(x,z,y*.78,.178);
   sweep(keep,steel,iron,[[x,.706,z,.166],[x,.86,z,.323],[x,1.026,z,.392],[x,1.05,z,.39]],18,'y');
   for(let j=0;j<12;j++){
    let u=cos(j*.524),v=sin(j*.524);
    rod(keep,steel,0x6d4940,[x+.178*u,.747,z+.178*v],[x+.415*u,1.171,z+.415*v],.029,.008,6);
    rod(keep,steel,0x664235,[x+.398*u,1.04,z+.398*v],[x+.398*cos((j+1)*.524),1.04,z+.398*sin((j+1)*.524)],.024,.024,6);
   }
   const fl=mesh(scene,new T.PlaneGeometry(1.08,1.57),pyre);fl.position.set(x,1.57,z);
   flames.push(fl);glow(scene,0xff5910,x,1.28,z,2.52,.82);glow(scene,0xffba47,x,1.13,z,.89,.84)
  }
 }
 // Distant stone balustrade closes the far edge of the terrace.
 for(let i=0;i<64;i++){
  let x=(i-32)*.488,z=-5.2;
  if(abs(x)<3.45)continue;
  let y=i%6===0?1.45:1.02;
  rod(keep,steel,iron,[x,0,z],[x,y,z],.135,.096,8);
  if(i%6===0)rod(keep,steel,0x443245,[x,1.42,z],[x,2.08,z],.175,.002,7)
 }
 for(let y of [.18,.86,1.02])rod(keep,steel,0x433338,[-16,y,-5.2],[16,y,-5.2],.092,.092,8);
finish();orbGeo.dispose();
 const rainCount=1080,rainBuf=new Float32Array(rainCount*6),drops=Array.from({length:rainCount},()=>[rand()*20-10,rand()*9,rand()*20-10,10+rand()*6]);
 function lines(data,c,opacity){
  let geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(data,3));
  let l=new T.LineSegments(geometry,new T.LineBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));scene.add(l);l.frustumCulled=false;return l
 }
 const rain=lines(rainBuf,0xc1b6eb,.15);
 // Warm blade shimmer: the luminous edge follows the actual hilt and tip.
 const edgeGeo=new T.PlaneGeometry(1,1);
 const bladeLight=mesh(scene,edgeGeo,new T.ShaderMaterial({
   uniforms:{energy:{value:0},pulse:{value:0}},
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float energy,pulse;
    void main(){
     float x=abs(v.x-.5),t=v.y;
     float width=.15*(1.-.79*t);
     float d=abs(x-width*.52);
     float sheen=exp(-d*86.)*(.76+.24*sin(t*14.+pulse*2.));
     float aura=exp(-x*9.)+.31*exp(-x*4.1);
     vec3 c=vec3(1.7,.72,.13)*aura*.263+vec3(3.1,1.87,.6)*sheen;
     float f=smoothstep(0.,.136,t)*(1.-smoothstep(.855,1.,t))*(1.-smoothstep(.097,.49,x));
     gl_FragColor=vec4(c,energy*f);
   }`
 }));bladeLight.renderOrder=81;
 const surfaceDrops=lines(new Float32Array(7*110*6),0xded9ff,.91);
 const waterBeats=[.208,.343,.453,.565,1.552,1.611,2.427];
 function scatter(t){
   const positions=surfaceDrops.geometry.attributes.position;
   let n=0;
   for(let event=0;event<waterBeats.length;event++){
    const strike=waterBeats[event],elapsed=t-strike;
    if(elapsed<0||elapsed>.40)continue;
    const landing=event===4||event===5;
     const anchor=[stepsR[1],stepsL[1],stepsR[2],stepsL[2],landR,landL,finishL][event];
     const gx=anchor[2],gz=anchor[3]+.078;
     for(let k=0;k<(event===6?28:landing?110:74);k++){
     const f=sin(k*17.71+event*39.43),g=cos(k*21.55),h=sin(k*1.77);
     const age=elapsed-.043*g*g;
     const a=k*2.39996+event*.79;
     const launch=(1.03+2.89*f*f)*(landing?1.18:event===6?.55:.94);
     if(age<0||age>launch/12.)continue;
     const speed=.68+1.51*h*h,drift=event>=4?0:1.58;
     for(let v=0;v<2;v++){
       let tau=max(0,age-v*(.005+.021*g*g));
       positions.setXYZ(n++,gx+cos(a)*speed*tau,.014+launch*tau-12.*tau*tau,
           gz+sin(a)*speed*tau+drift*tau)
     }
    }
   }
   surfaceDrops.visible=n>0;if(n){surfaceDrops.geometry.setDrawRange(0,n);positions.needsUpdate=true}
 }
 function glintEdge(t,clock){
   const a=grip.clone().lerp(tip,.155),l=tip.clone().sub(a);
   const heat=.86*S(1.26,1.548,t)*(1-S(1.737,2.0,t))+(.71+.14*cos(clock*3.1)+.37*S(.2,.53,t))*(1-S(.713,.829,t))+.25*S(.79,.891,t)*(1-S(1.27,1.53,t));
   bladeLight.visible=heat>.01;
   if(!bladeLight.visible)return;
   const mid=a.lerp(tip,.5),y=l.clone().normalize(),x=y.clone().cross(camera.position.clone().sub(mid)).normalize();
   bladeLight.position.copy(mid).addScaledVector(camera.position.clone().sub(mid).normalize(),.065);bladeLight.scale.set(.57,l.length(),1);
   bladeLight.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));
   bladeLight.material.uniforms.energy.value=heat*(1.+.87*(1-S(.04,.31,t)));
   bladeLight.material.uniforms.pulse.value=clock;
 }
 const sparks=Array.from({length:110},()=>{let a=rand()*pi*2,b=1.2+rand()*8;return [cos(a)*b,sin(a)*b+2,(rand()-.5)*7,rand()*.07,.1+rand()*.37]});
 const fire=lines(new Float32Array(sparks.length*6),0xffb542,.98);
 const flash=glow(scene,0xff7821,0,2,2.8,4,0),core=glow(scene,0xffefa3,0,2,2.8,1.35,0);
 const dust=lines(new Float32Array(3*32*6),0xb9dcff,.68);
 const arcGeo=new T.BufferGeometry(),arcPoints=new T.BufferAttribute(new Float32Array(32*6),3),indices=[];
 for(let j=0;j<31;j++){let a=j*2;indices.push(a,a+1,a+2,a+2,a+1,a+3)}
 arcGeo.setIndex(indices);arcGeo.setAttribute('position',arcPoints);
 const uvs=[];
 for(let i=0;i<32;i++)uvs.push(i/31,0,i/31,1);
 arcGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 const arc=mesh(scene,arcGeo,new T.ShaderMaterial({uniforms:{thread:{value:sheets.streak},strength:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D thread;uniform float strength;
 void main(){float line=texture2D(thread,vec2(v.x*.52,v.y*.76)).r;
 float spine=exp(-abs(v.y-.065)*46.)+.4*exp(-abs(v.y-.23)*103.);
 float k=strength*smoothstep(.038,.48,v.x)*(1.-v.y);
 gl_FragColor=vec4(vec3(1.,.29,.025)*((.21+.67*line*line)*k)+vec3(1.,.93,.69)*spine*k*2.65,1.);}`}));
 arc.frustumCulled=false;
 const rush=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{boost:{value:0},clock:{value:0},pulse:{value:0}},
 transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform float boost,clock,pulse;
 float h(float x){return fract(sin(x*17.71)*2837.31);}
 void main(){
  vec2 xy=(v-vec2(.60,.53))*vec2(1.65,1.);float r=length(xy);float a=atan(xy.y,xy.x)*65.;
  float i=floor(a), b=h(i);
  float line=pow(max(0.,1.-abs(fract(a)-.5)*2.),12.)*step(.57,b);
  float phase=fract(clock*(2.+b*3.)+h(i+7.));
  float trail=1.-smoothstep(.012,.21,abs(r-.22-phase*.82));
  float mask=smoothstep(.23,.78,r);
  gl_FragColor=vec4(vec3(.59,.54,.81)*boost*.315*mask*(.041+line*trail*.79)+
   vec3(1.,.48,.14)*.68*pulse*(line*trail+.06)*smoothstep(.17,.53,r),1.);
 }`}));
 for(const layer of [rush,arc]){
    Object.assign(layer.material,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
   }
   rush.frustumCulled=false;rush.renderOrder=87;
 const slash=glow(scene,0xffc75c,0,0,0,1,0);
 slash.scale.set(4.4,.114,1);slash.material.rotation=.48;
 const skid=lines(new Float32Array(54*6),0xc7e3ff,.87);
 const smears=lines(new Float32Array(34*6),0xffda88,.92);
 // The choreography uses seconds from the click, independent of display refresh.
 const contact=1.09, hitPoint=V(), grip=V(),tip=V(),bladeAxis=V(0,1,0);
 let strikeOrigin=V(),restYaw=-.245,orbit=0;
  const wakeGeo=new T.BufferGeometry(),wakePos=new T.BufferAttribute(new Float32Array(25*6),3);
 const ids=[],uvs2=[];
 for(let j=0;j<25;j++){
  const i=2*j;uvs2.push(j/24,0,j/24,1);if(j)ids.push(i-2,i-1,i,i,i-1,i+1)
 }
 wakeGeo.setIndex(ids);wakeGeo.setAttribute('position',wakePos);wakeGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs2,2));
 const wake=mesh(scene,wakeGeo,new T.ShaderMaterial({
  uniforms:{power:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float power;void main(){
   float z=v.y-.5;
   float hot=exp(-abs(z)*29.)+.44*exp(-abs(z+.172-.038*sin(v.x*14.))*53.);
   float a=pow(v.x,.74)*power;
   gl_FragColor=vec4(vec3(1.,.338,.026)*.85+vec3(2.6,2.,1.)*hot,clamp(a*(hot*3.+.78*exp(-abs(z)*6.)),0.,1.));}`
 }));
 wake.frustumCulled=false;
 const scrape=lines(new Float32Array(63*6),0xffd065,1);
 const glint=glow(scene,0xffac29,0,0,0,.765,0),hotSpot=glow(scene,0xffec9c,0,0,0,.238,0);
 const hotLight=lamp(scene,0xff8519,0,1.79,0,.14,0);
 const lockStar=glow(scene,0xffbd55,0,0,0,.55,0);
 const spall=lines(new Float32Array(136*6),0xffbd6c,.69);
 const chipGeo=new T.DodecahedronGeometry(1,0),stoneBits=new T.InstancedMesh(chipGeo,new T.MeshStandardMaterial({color:0x54485a,roughness:.82}),36);
 stoneBits.frustumCulled=false;scene.add(stoneBits);
 // Kenney's CC0 luminance masks. Layered in world space so a camera change preserves contact.
 function stamp(tex,color,z){
   const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,fog:false,color}));
   scene.add(sprite);sprite.renderOrder=z;sprite.visible=false;return sprite
 }
 const gleam=stamp(sheets.star,0xffe59b,89),burst=stamp(sheets.flare,0xffb443,90),volt=stamp(sheets.volt,0xffbc36,88);
 const blaze=stamp(sheets.star,0xfff0b5,91);
 const particles=Array.from({length:109},(_,i)=>{
   const ang=i*2.39996+.19*sin(i*3.07), speed=3.7+rand()*14,side=rand()-.5;
   return [cos(ang)*speed,sin(ang)*speed*.74+.77,side*speed*.86,i<53?0:rand()*.093,.146+rand()*.38,.25+rand()*.75]
 });
 const embGeo=new T.BufferGeometry(),embPos=new T.BufferAttribute(new Float32Array(particles.length*12),3);
 const splinterFaces=[],tints=[];
 for(let i=0;i<particles.length;i++){
   let a=i*4;splinterFaces.push(a,a+1,a+2,a,a+2,a+3);
   tints.push(.94,.15,.009, 2.2,.63,.045, 3.1,2.2,.89, 1.47,.296,.017)
 }
 embGeo.setIndex(splinterFaces);embGeo.setAttribute('position',embPos);embGeo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 const splinters=mesh(scene,embGeo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false}));
 splinters.frustumCulled=false;splinters.renderOrder=86;
 const motes=lines(new Float32Array(42*6),0xffda68,.9);
 const shine=glow(scene,0xffb234,0,0,0,1,.62);
 shine.material.depthTest=false;
 function festival(t,dt,p){
   const wind=S(tier>0?.951:.79,.995,t)*(1-S(1.025,1.09,t)),h=dt<0||p<=0?0:exp(-dt*10.8)*(.62+.54*p);
   gleam.visible=motes.visible=shine.visible=wind>.003;
   if(gleam.visible){
     const m=motes.geometry.attributes.position;
     for(let i=0;i<42;i++){
       const angle=i*2.4, z=sin(i*1.325)*.73;
       for(let j=0;j<2;j++){
         let u=((t-.76)*4.77+i*.618+1)%1,rad=(1-u+j*.078)*(.46+.43*sin(i*27)**2);
         m.setXYZ(2*i+j,tip.x+rad*cos(angle),tip.y+rad*sin(angle),tip.z+rad*z)
       }
     }
     m.needsUpdate=true;motes.material.opacity=.75*levels[tier].arc*wind;
     shine.position.copy(tip);shine.position.lerp(grip,.387);shine.material.opacity=.52*wind;
     shine.scale.setScalar((1.09+.30*tier)*wind)
   }
   if(gleam.visible){
     gleam.position.copy(tip);gleam.scale.setScalar(.18+(.54+.182*tier)*wind);
     gleam.material.opacity=wind*1.71;gleam.material.rotation=.48+wind*1.6
   }
   burst.visible=volt.visible=blaze.visible=h>.016;
   if(burst.visible){
    for(const obj of [burst,volt,blaze])obj.position.copy(strikeOrigin);
    burst.material.opacity=2.14*h;burst.material.rotation=.107;
    burst.scale.set(7.84+4.6*dt,2.68,1);
    volt.scale.setScalar(1.74+.84*p+dt*5.4);volt.material.opacity=h*.96;volt.material.rotation=-.69-dt*2.3;
    blaze.scale.set(1.18+1.37*h,2.01+2.55*h,1);blaze.material.opacity=h*2.4;blaze.material.rotation=.44+dt*1.1;
   }
   splinters.visible=feedback.active?.kind==="finish"&&dt>=0&&dt<.63&&p>0;
   if(!splinters.visible)return;
   particles.forEach(([x,y,z,delay,life,w],i)=>{
    const d=dt-delay+.014,f=d/life;
    if(f<=0||f>=1||i>45+64*p){for(let j=0;j<4;j++)embPos.setXYZ(4*i+j,0,0,0);return}
    const v=(.74+.38*p)*(1-.46*f),s=w*(1-f),a=(i%3===0?.057:.023)*s;
    const u=V(x,y-9*d,z).normalize(),side=V(-u.y,u.x,.27*u.x).normalize();
    const q=strikeOrigin.clone().add(V(x*d*v,y*d*v-5.8*d*d,z*d*v+.095));
    for(let k=0;k<4;k++){
     const j=k===0?-a*6.7:k===2?a*2.45:0,l=k===1?a:k===3?-a*.74:0;
     embPos.setXYZ(4*i+k,q.x+j*u.x+l*side.x,q.y+j*u.y+l*side.y,q.z+j*u.z+l*side.z)
    }
   });embPos.needsUpdate=true;
 }
 // Reuse the stored trajectory for glow and the reflected trail.
 const histories=new Map();
 function trailSample(t,step){
   const pos=Math.max(0,t*step);
   const index=Math.floor(pos),u=pos-index;
   function record(j){
     const id=tier*1000000+step*1000+j;
     let sample=histories.get(id);
     if(!sample){
       const time=j/step;
       rigHero(time,time,false);sample=[tip.clone(),grip.clone()];histories.set(id,sample)
     }
     return sample
   }
   const a=record(index),b=record(index+1);
   tip.copy(a[0]).lerp(b[0],u);grip.copy(a[1]).lerp(b[1],u)
 }
 function gildedWake(t,now){
  const a=S(.002,.135,t)*(1-((tier===1||tier===2)?S(.639,.693,t):S(.642,.783,t)));
  wake.visible=glint.visible=hotSpot.visible=a>.001;scrape.visible=t>.045&&t<((tier===1||tier===2)?.684:.796);
  hotLight.intensity=a*(2.9+.49*sin(now*54));
  if(a>.001){
   wake.material.uniforms.power.value=a*1.91;
   for(let j=0;j<25;j++){
    const u=j/24,old=max(0,t-(1-u)*.321);
    trailSample(old,148);
    const w=(.07+.132*u)*(1+.82*S(.621,.79,old));
    const h=.022+.172*S(.621,.79,old);
    wakePos.setXYZ(2*j,tip.x-w,max(.013,tip.y-h),tip.z-.018);
    wakePos.setXYZ(2*j+1,tip.x+w,tip.y+h,tip.z+.014);
   }
   wakePos.needsUpdate=true;
   glint.position.copy(tip);hotSpot.position.copy(tip);hotLight.position.copy(tip);hotLight.position.y+=.088;
   glint.material.opacity=a;hotSpot.material.opacity=a*1.44;
  }
  if(scrape.visible){
   const buf=scrape.geometry.attributes.position;
   for(let i=0;i<63;i++){
    let age=t-(.078+(i%21)*.028);
    const j=clamp(1-age/.321)*24|0;
    const x=(wakePos.getX(j*2)+wakePos.getX(j*2+1))*.5,z=wakePos.getZ(j*2);
    for(let k=0;k<2;k++){
     let d=max(0,age-.028*k);
     const y=(.77+2.05*(i%7)/6)*d-6.38*d*d;
     buf.setXYZ(i*2+k,x+sin(i*3.63)*d*1.91,age<0||age>.31?-2:y+.021,z+d*(1.93+sin(i*7.38)*1.38));
    }
   }
   buf.needsUpdate=true;scrape.material.opacity=1-S(.66,(tier===1||tier===2)?.684:.929,t)
  }
 }
 function collapse(t,p){
   const back=S(1.155,2.017,t),drop=max(0,t-1.699),flail=S(1.17,1.63,t),roll=S(1.5,2.26,t);
   dragon.position.set(.576*back,1.12*sin(pi*back)-21.8*drop*drop,-2.58-(7.84+.57*p)*back);
   dragon.rotation.set(-.48*flail+.71*roll,.27*back,-.125*flail-.53*roll);
   dragon.visible=t<2.65;localShadow.opacity=.86;
   for(const side of [-1,1]){
    const wing=side<0?WingL:WingR;
    wing.rotation.y+=side*(.52*flail-.87*roll);wing.rotation.z+=side*(.22*flail-.68*roll)
   }
   for(const pad of pads){pad.visible=t<1.83;pad.position.z=pad.userData.rest-6.8*back}
   const b=spall.geometry.attributes.position,at=t-1.533;
   spall.visible=stoneBits.visible=at>0&&at<1.075;
   if(!spall.visible)return;
   const m=new T.Object3D();
   for(let i=0;i<136;i++){
    const dt=at-(i%13)*.014,x=sin(i*7.88)*3.61;
    for(let k=0;k<2;k++){
     const d=max(0,dt-.022*k),y=.73+d*(2.98+2.72*sin(i*2.671))-8.6*d*d;
     m.position.set(x*(1+d*.63),dt<0?-3:y,-5.29+d*(2.74*cos(i*6.1)-.91));
     b.setXYZ(i*2+k,m.position.x,m.position.y,m.position.z);
     if(!k&&i<36){
      m.rotation.set(i+d*6,d*11,i*.273+d*8);
      m.scale.set(.073+i%6*.026,.052+.017*(i%7),.131);m.updateMatrix();stoneBits.setMatrixAt(i,m.matrix)
     }
    }
   }stoneBits.instanceMatrix.needsUpdate=true;b.needsUpdate=true;spall.material.opacity=.83*(1-S(.32,.83,at))
 }
 // An opening rising arc, a lunging extension and a full airborne turn are layered on the base jump.
 // Reference motion captured from KayKit CC0 animations at 30 Hz.
 const curves=window.kayMotion;
 function trace(name,u){
   const track=curves[name],lo=max(0,min(track.length-2,Math.floor(u))),k=clamp(u-lo);
   const before=track[max(0,lo-1)],after=track[min(track.length-1,lo+2)];
   return track[lo].map((v,i)=>{
     const w=track[lo+1][i],a=(w-before[i])*.5,b=(after[i]-v)*.5;
     return mix(v,w,smooth(k))+k*(1-k)*(a*(1-k)-b*k)
   })
 }
 const finishTime=1.96;
 const routes=[
   [],
   [['rise',1.21,.817,.080]],
   [['rise',.925,.817,.064],['jab',1.16,.858,.048],['jab',1.374,.897,.044],['jab',1.596,.936,.052]],
   [['wheel',.80,.817,.060],['jab',1,.851,.036],['jab',1.133,.868,.033],['jab',1.266,.885,.033],['jab',1.392,.902,.032],['jab',1.508,.919,.031],['jab',1.63,.936,.043]]
 ].map(list=>list.map(([kind,at,key,hold],i)=>({kind,at,key,hold,i})));
 const plan=n=>routes[n];
 const lanes=[0,.235,-.16,.336,-.096,.144,.313];
 const across=[0,-.14,.115,-.045,.205,-.19,.08];
 const target=i=>V(-.085+across[i],3.755+lanes[i],3.104-.022*(i%2));
 let feedback={};
 function timing(elapsed,p){
   const dt=elapsed-finishTime,pause=p>0?.095+.082*p:0;
   const hits=plan(tier),end={kind:'finish',at:finishTime,key:contact,hold:pause,i:hits.length};
   let active=null;
   const keys=[[0,0],[.23,.31],[tier===0?.852:tier===1?.762:tier===2?.56:.46,.678]];
   for(const hit of hits){
     keys.push([hit.at,hit.key],[hit.at+hit.hold,hit.key]);
     if(elapsed>=hit.at)active=hit;
   }
   keys.push([1.782,.982],[1.85,1.018],[finishTime,contact]);
   let t=0;
   if(elapsed<0)t=-1;
   else if(dt<0){
     const right=keys.findIndex(k=>k[0]>elapsed),[x,y]=keys[right-1],[xx,yy]=keys[right];
     const k=clamp((elapsed-x)/(xx-x));
     // Match the first derivative where adjacent beats carry momentum.
     const length=xx-x,slope=(yy-y)/length;
     const velocity=i=>{
       if(i<=0||i>=keys.length-1)return slope;
       const [at,v]=keys[i],[before,b]=keys[i-1],[next,n]=keys[i+1];
       const left=(v-b)/(at-before),right=(n-v)/(next-at);
       if(left===0)return .6*right;
       if(right===0)return left;
       return 2*left*right/(left+right)
     };
     const first=velocity(right-1),last=yy===contact?1.56*slope:velocity(right);
     t=y===yy?y:mix(y,yy,smooth(k))+length*k*(1-k)*(first*(1-k)-last*k);

   }else{
     active=end;
     const r=max(0,dt-pause);
     const followTime=clamp((r-.048)/.054);
     t=contact+r*.64+1.04*(max(0,r-.102)+.054*followTime**2*(1-.5*followTime));
     const local=elapsed-.5;
     if(local>1.68)t=mix(t,1.57+(local-1.965)*1.47,S(1.68,1.965,local));
     if(local>2.55)t=mix(t,local,S(2.55,2.91,local));
   }
   const age=active?elapsed-active.at:-1,after=active?age-active.hold:-1;
   return {t,active,age,after,dt,release:max(0,dt-pause),hits,held:!!active&&after<=0}
 }
 function moves(t){
   const spin=tier===3?S(.673,.815,t):0;
   const turn=trace('swing',19.5+16.5*spin);
   const rotation=mix(spin,clamp((-.18-turn[1])/5.647),.55)*2*pi;
   return {rotation,spin:sin(pi*spin),turn}
 }
 function prep(t){
   const {rotation,spin,turn}=moves(t);
   const group=plan(tier);
   const cut=tier===1||tier===2?S(.344,.63,t)*(1-S(.82,tier===1?.925:.844,t)):tier?S(.655,.733,t)*(1-S(.818,tier===1?.91:.844,t)):0;
   const sweep=S(.737,.84,t);
   const flow=tier>1?S(.818,.844,t)*(1-S(.943,.989,t)):0;
   let sample=9.8,which=1,effort=0;
   for(const h of group){
    if(h.kind!=='jab')continue;
    const half=(h.key===.936&&t>.936)?.0255:tier===3?.0085:.0195;
    const phase=(t-h.key)/(h.i===1&&t<h.key?.018:half);
    if(abs(phase)<=1){
      which=h.i;effort=1-abs(phase);sample=9.8+3.51*effort;break;
    }
   }
   const a=trace('jab',sample),jab=mix(clamp((.122-a[6])/.388),smooth(effort),.935);
   const weight=1-clamp(cut+flow);
   return {cut,jab,flow,rotation,spin,sweep,weight,a,turn,which,effort}
 }
 // World-space footprints: plant the toe, roll through the ankle, then push off.
 // Each event is [plant, release, toe x, toe z, yaw, toe-off pitch, clearance].
 const stepsL=[[-1,.185,-1.75,7.894,-.108,.71,.215],[.343,.419,-1.405,6.927,-.09,.91,.299],[.565,.65,-1.17,5.787,-.19,.81,.29]];
 const stepsR=[[-1,.075,-1.223,7.931,-.33,.54,.136],[.208,.296,-1.18,7.54,-.167,.84,.292],[.453,.534,-.908,6.386,-.144,.93,.36]];
 const landL=[1.613,1.868,-1.357,4.776,-.11,.46,.203],landR=[1.551,5,-.697,4.521,-.33,0,0];
 const finishL=[2.427,5,-.132,4.62,-2.832,0,0];
 function footprint(t,s){
   const left=s<0,walk=t<1,marks=walk?(left?stepsL:stepsR):(left?[landL,finishL]:[landR]);
   let i=0;while(i+1<marks.length&&marks[i+1][0]<=t)i++;
   const [start,end,x,z,yaw,kick,lift]=marks[i],next=marks[i+1];
   const push=S(end-(walk?.055:.108),end,t);
   let tx=x,tz=z,heading=yaw,pitch=kick*push,clearance=.003;
   if(walk&&start>0)pitch+=.13*(1-S(start,start+.023,t));
   if(t>end&&next){
     const f=clamp((t-end)/(next[0]-end)),k=S(.156,.95,f),h=sin(pi*f)**2;
     tx=mix(x,next[2],smooth(f))+(left?-.049:.049)*h;
     tz=mix(z,next[3],k)+(walk?.385:-.372)*h*(1.-f);
     if(!walk){tx-=.23*sin(2*pi*f)*h;tz-=.31*h}
     pitch=mix(kick,walk?.13:0,S(.26,.968,f))+(walk?.41:.2)*h;
     heading=mix(yaw,next[4],smooth(f));
     clearance+=lift*h
   }else if(t>end){
     const f=S(end,.723,t);
     clearance+=f*lift;tz+=.09*f;pitch+=.21*f
   }
   if(!walk){
     const landAt=left?1.611:1.552;
     const float=1-S(1.432,landAt,t);
     clearance+=float*(left?.56:.36);
     pitch+=.47*(1-S(landAt-.069,landAt+.081,t));
     if(!left){
       // Unload the heel during the turn, keeping pressure under the ball of the foot.
       const pivot=S(1.921,2.41,t);
       heading=mix(yaw,-3.015,pivot);pitch+=.31*sin(pi*pivot);
       const travel=.202*cos(pitch);
       tx+=-.202*sin(.33)-travel*sin(heading);tz+=.202*cos(.33)-travel*cos(heading);
     }
   }
   const q=new T.Quaternion().setFromEuler(new T.Euler(-pitch,heading,0,'YXZ'));
   const ankle=V(tx,clearance,tz).sub(V(0,-.11227,-.257).applyQuaternion(q));
   return {q,ankle};
 }
 function legs(t,air,turn,pivot,run,land){
   const support=1-S(.647,.738,t)*(1-S(1.321,1.565,t));
   // Momentum through takeoff and a staggered landing instead of snapping the lowest foot down.
   const windup=S(.005,.139,t)*(1-S(.128,.25,t));
   const landing=S(1.534,1.649,t)*(1-S(1.659,1.967,t));
   
   const height=1.022-.127*windup-run*(.114+.047*cos(2*pi*(t-.241)/.116))-.121*S(.524,.59,t)*(1-S(.59,.655,t));
   if(t<.75)hips.position.y=mix(height,hips.position.y,S(.633,.711,t));
   if(t>1.29){
      const sink=.974-.223*landing-.049*sin(pi*turn)-.04*S(2.26,2.444,t)*(1-S(2.46,2.71,t));
      const path=1.026+6.93*(1.552-t);
      const contactBlend=clamp((t-1.516)/.136);
      const arrival=t<1.516?path:t>1.652?sink:mix(1.27548,.751,smooth(contactBlend))-.94248*contactBlend*(1-contactBlend)**2;
      hips.position.y=mix(hips.position.y,arrival,S(1.29,1.49,t));
      hips.position.y+=.026*sin(5.1*t+.38)*S(2.49,2.69,t)+.044*S(2.42,2.84,t)-.024*S(3.035,3.13,t)*(1-S(3.13,3.38,t));
      knight.position.x+=.1*landing-.03*S(1.69,1.849,t)+.1*turn-.021*S(2.455,2.82,t);
      knight.position.z-=.094*landing+.343*turn;
   }
   const rootQ=knight.quaternion.clone(),inv=rootQ.clone().invert();
   const plans=limbs.map(l=>footprint(t,l.s));
   // Allow the pelvis to drop if a fully straight knee would be out of reach.
   if(support>.001)for(let i=0;i<2;i++){
     const l=limbs[i],goal=plans[i].ankle;
     const hip=hips.localToWorld(l.thigh.position.clone());
     const dist=(hip.x-goal.x)**2+(hip.z-goal.z)**2;
     const leg=l.shin.position.length()+l.foot.position.length()-.008;
     const maxY=goal.y+Math.sqrt(max(.02,leg*leg-dist));
     const delta=hip.y-maxY;
     const excess=.5*(delta+Math.sqrt(delta*delta+.00012));
     hips.position.y-=excess*(t>1?S(1.54,1.586,t):1-S(.614,.669,t));
   }
   for(let i=0;i<2;i++){
     const {thigh,shin,foot,s}=limbs[i],goal=plans[i];
     const point=.32*air+(s<0?.38:.049)*air+.055*air*sin(12*t+s);
     const ankleQ=thigh.quaternion.clone().multiply(shin.quaternion).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(-point,-.085*s,.06*s*air)));
     foot.quaternion.copy(ankleQ);
     if(support<.0001)continue;
     const local=hips.worldToLocal(goal.ankle.clone()).sub(thigh.position);
     const A=shin.position.length(),B=foot.position.length(),d=min(A+B-.0001,max(.15,local.length())),axis=local.normalize();
     const along=(A*A-B*B+d*d)/(2*d),off=Math.sqrt(max(0,A*A-along*along));
     const pole=V(s*.19,0,-1).applyQuaternion(goal.q).applyQuaternion(inv);
     pole.lerp(V(.19*s,0,-1),.55);
     pole.addScaledVector(axis,-axis.dot(pole)).normalize();
     const knee=axis.clone().multiplyScalar(along).addScaledVector(pole,off);
     const down=V(0,-1,0);
     const upper=new T.Quaternion().setFromUnitVectors(down,knee.clone().normalize());
     const lower=new T.Quaternion().setFromUnitVectors(down,axis.multiplyScalar(d).sub(knee).normalize());
     const sole=inv.clone().multiply(goal.q);
     thigh.quaternion.slerp(upper,support);
     shin.quaternion.slerp(upper.clone().invert().multiply(lower),support);
     foot.quaternion.slerp(lower.clone().invert().multiply(sole),support)
   }
 }
 function rigHero(t,now,updateCloth){
   const {cut,jab,rotation,spin,sweep,weight,flow,a,turn:sw,which}=prep(t);
   const load=S(0,.136,t)*(1-S(.17,.34,t)),run=S(.072,.235,t)*(1-S(.584,.763,t)),jump=clamp((t-.645)/.929);
   const airborne=4*jump*(1-jump),land=S(1.467,1.61,t)*(1-S(1.617,2.075,t)),follow=S(1.018,1.185,t)*(1-S(1.48,2.07,t));
   const wind=S(.65,.935,t)*(1-S(1.037,1.133,t));
   let progress=S(.076,1.044,t),cycle=(t-.146)*pi*7.78;
   knight.position.set(-1.25-.297*(1-S(.04,.45,t))+.26*progress,0,8.15-3.78*progress+.34*S(1.34,1.55,t));
   knight.rotation.y=restYaw+.15*run-rotation;
   knight.position.z+=cut*(-.106+.38*sw[2])+flow*(.403+.197*a[2]);
   knight.position.x+=.108*cut+.075*flow+.046*flow*jab;
   hips.position.y=1.041-.18*load-run*(.085+.057*cos(cycle*2))+2.058*airborne-.19*land+.009*sin(now*2.5);
   torso.rotation.set(-.147-.306*load-.429*run+.226*wind-.323*follow-.24*land,.08-.23*wind+.73*follow+.13*run*sin(cycle),-.09*load-.12*wind+.246*follow-.055);
   helm.rotation.set(.022+.28*load+.38*run, .28-torso.rotation.y*.69,-.092);
   for(let {s,arm,fore,thigh,shin} of limbs){
    const stride=sin(cycle-.088)*s;
    let bent=.16+1.21*load+land*.89+run*(.61+.79*(Math.sqrt(stride*stride+.028)-stride)*.5)+airborne*(.65+.49*s);
    thigh.rotation.set(bent*.5+s*.057+run*stride*.657+airborne*s*.65,-s*.11,s*(.135+.166*land));
    shin.rotation.x=-bent;
    arm.rotation.set(.091+s*.12+.32*load-run*stride*.65,-s*.07,s*(.16+.264*run));fore.rotation.set(.31+.62*run+.68*load,0,0);
    if(s>0){
      arm.rotation.x+=1.9*wind+1.44*follow;arm.rotation.z+=.46*wind-.64*follow;
      fore.rotation.x+=.45*wind+.15*follow;
    }else{
      arm.rotation.x+=.72*wind-.37*follow;arm.rotation.z-=.42*follow;
    }
   }
   // Plant the lead foot, turn through the hips and let the shoulders settle last.
   const turn=S(1.84,2.49,t), pivotStep=sin(pi*turn),settle=S(2.2,2.6,t);
   const cross=S(2.22,2.593,t),insert=S(2.59,3.064,t),lock=S(3.055,3.128,t);
   const seat=.94*insert+.06*lock,bank=sin(pi*clamp((t-2.19)/.917));
   knight.rotation.y+=-2.671*turn-.097*pivotStep;
   knight.position.x+=.445*turn;knight.position.z+=.24*turn;
   hips.position.y+=.042*pivotStep-.053*bank;
   torso.rotation.y+=-.657*sin(pi*S(1.74,2.392,t))+.48*bank-.185*settle;
   torso.rotation.x+=.129*settle-.18*bank;
   torso.rotation.z+=.07*settle-.127*bank;
   helm.rotation.y+=-.581*sin(pi*S(1.647,2.29,t))-.317*settle+.22*lock;
   helm.rotation.x+=-.236*bank+.131*lock;
   for(let {s,thigh,shin,arm,fore} of limbs){
    thigh.rotation.z+=s*.126*turn;
    thigh.rotation.x+=s*.14*turn+(s===-1?.78:.03)*pivotStep;
    shin.rotation.x-=(s===-1?1.32:.06)*pivotStep;
    if(s>0){
     const drag=1-S(.636,.918,t);
     arm.rotation.x=mix(arm.rotation.x,-.207-.421*run+.07*sin(cycle),drag);
     arm.rotation.z+=.154*drag+.55*pivotStep;
     fore.rotation.x=mix(fore.rotation.x,.218+.09*load,drag);
     arm.rotation.x-=pivotStep*.712;
    }else{arm.rotation.z-=.376*pivotStep;fore.rotation.x+=.52*bank}
   }
   const high=S(.681,.947,t)*(1-S(1.014,1.09,t))*weight,gather=S(.715,.98,t)*(1-S(1.014,1.09,t))*weight;
   const gait=trace('run',24*((cycle/(2*pi)+10)%1));
   const over=trace('chop',13+7*S(.986,1.19,t));
   const fall=trace('land',S(1.49,1.84,t)*19);
   const strike=S(.958,1.038,t)*(1-S(1.135,1.36,t));
   const recoilBody=flow*(1-jab);
   knight.rotation.y+=flow*(a[1]*.112+.134)+.22*run*gait[1]+strike*.27*over[1];
   hips.position.y+=flow*(.151*(1-S(.84,.936,t))+.026*jab)+.43*strike*(over[3]-.39)+.22*run*(gait[3]-.41);
   torso.rotation.y+=run*.69*gait[0]+cut*(-.57+1.02*sweep)+spin*(sw[0]-sw[1])*.62+strike*.405*over[0];
   torso.rotation.x+=run*(gait[17]+.19)+cut*(-.271+.42*sweep)+.62*strike*over[17]+land*(fall[17]+.12)*.74;
   torso.rotation.z+=.163*spin+gait[16]*run*1.43-.215*cut*sin(pi*sweep)+.31*strike*over[16];
   torso.rotation.y=mix(torso.rotation.y,.222+.266*a[0]+.042*cos(141*t),flow);
   torso.rotation.x=mix(torso.rotation.x,-.175+.61*a[17],flow);
   torso.rotation.z+=flow*(1.46*a[16]-.067*jab);
   helm.rotation.y+=.55*spin-.25*flow*a[0]-.25*cut*(sweep-.5);
   helm.rotation.x+=.061*flow*jab-.11*cut;
   limbs[0].thigh.rotation.x-=.34*spin+.05*flow*jab;limbs[0].shin.rotation.x-=.91*spin+.39*flow;
   limbs[1].thigh.rotation.x+=.51*spin+.108*recoilBody;limbs[1].shin.rotation.x-=.19*flow;
   torso.rotation.y-=.846*high;torso.rotation.x-=.158*high;torso.rotation.z-=.137*high;
   helm.rotation.y+=.89*high;helm.rotation.x+=.16*high;
   // Uppercut: settle on the last running step. Hips turn first, followed by chest and wrist.
   const rising=tier===1||tier===2;
   const brace=rising?S(.508,.621,t)*(1-S(.626,.697,t)):0;
   const carry=rising?S(.36,.615,t)*(1-S(.819,tier===1?.935:.844,t)):0;
   const drive=S(.694,.813,t),uncoil=S(.724,.832,t);
   const finishLift=S(.817,tier===1?.877:.835,t);
   if(carry>0){
     knight.rotation.y+=carry*(-.21+.435*drive-.23*finishLift);
     knight.position.z+=carry*(.105+.018*drive);
     torso.rotation.y=mix(torso.rotation.y,-.31+.64*uncoil-.39*finishLift,carry);
     torso.rotation.x=mix(torso.rotation.x,-.56-.18*brace+.68*drive-.15*finishLift,carry);
     torso.rotation.z=mix(torso.rotation.z,-.17-.15*sin(pi*drive)+.32*uncoil,carry);
     helm.rotation.y=mix(helm.rotation.y,.70-.97*drive+.26*finishLift,carry);
     helm.rotation.x=mix(helm.rotation.x,.39-.58*drive,carry);
     for(const {s,thigh,shin} of limbs){
       thigh.rotation.x+=brace*(.44-.105*s);shin.rotation.x-=brace*(.95+.09*s);
       thigh.rotation.x+=carry*(s*.26-.15)*S(.64,.71,t);
       shin.rotation.x-=carry*S(.633,.714,t)*(s>0?.32:.66);
     }
   }
   // The sword catches first. Chest extension peaks after hit stop, then releases into the next move.
   const arch=rising ? S(.776,tier===1?.85:.836,t)*(1-S(tier===1?.867:.827,tier===1?.989:.85,t)) : 0;
   const openChest=rising ? S(.758,.815,t)*(1-S(.818,tier===1?.867:.842,t)) : 0;
   if(arch+openChest>0){
      const extension=(tier===1?.635:.526)*arch+.045*openChest;
      torso.rotation.x+=extension;
      torso.rotation.z+=.145*arch+.042*openChest;
      torso.rotation.y+=.172*arch;
      helm.rotation.x-=.81*extension;
      helm.rotation.y-=.14*arch;
      helm.rotation.z-=.106*arch;
      knight.position.z-=.235*openChest+.065*arch;
      knight.position.x+=.043*arch;
      limbs[0].thigh.rotation.x-=.154*arch;limbs[0].shin.rotation.x+=.66*arch;
      limbs[1].thigh.rotation.x+=.407*arch;
      limbs[1].shin.rotation.x-=.37*arch;
   }
   // A quiet counter-rotation through the ribs. Keep the breastplate ahead of the cape.
   const breath=(t<0?sin(now*1.74):sin(t*4.38))*.022;
   const idle=1-S(.0,.21,t),easeOut=S(3.11,3.52,t),settling=S(1.47,1.68,t)*(1-S(1.7,1.97,t));
   const balance=.079*run*sin(cycle-.41);
   hips.position.x=.039*run*sin(cycle-.21)+.04*settling-.024*easeOut;
   torso.rotation.x+=breath*idle-.148*settling-.052*easeOut-.021*run*sin(2*cycle-.41);
   torso.rotation.z+=balance-.08*settling+.063*easeOut;
   torso.rotation.y-=.14*settling+.112*easeOut;
   helm.rotation.z-=.56*balance+.064*easeOut;
   limbs[0].thigh.rotation.x-=.088*easeOut;limbs[1].thigh.rotation.x+=.085*easeOut;
   helm.rotation.x+=.106*settling-.027*easeOut-breath*.42*idle;
   helm.rotation.y+=.071*settling-.132*easeOut;
   // Let the relaxed arm and fingers finish after the torso.
   const relax=S(3.11,3.49,t);
   limbs[1].arm.rotation.x+=.137*relax+.025*idle*breath;
   limbs[1].arm.rotation.z-=.107*relax;
   limbs[1].fore.rotation.x+=.043*relax;
   limbs[0].arm.rotation.z-=.133*run+.16*settling;
   limbs[0].fore.rotation.x+=.21*run+.15*settling;
   const readyStance=1-S(.005,.263,t);
   torso.rotation.x-=.094*readyStance;helm.rotation.x-=.053*readyStance;
   torso.rotation.y+=.107*readyStance;
   limbs[1].arm.rotation.z+=.157*readyStance;
   limbs[1].fore.rotation.x+=.073*readyStance;
   // Shift pressure onto each supporting hip. Chest leads the off arm, head stays on target.
   const strideBeat=(t-.24)*pi/.116;
   const plantDrive=run*cos(strideBeat);
   const coil=S(.057,.186,t)*(1-S(.19,.336,t));
   const launch=S(.503,.615,t)*(1-S(.627,.748,t));
   const catchLanding=S(1.487,1.631,t)*(1-S(1.648,1.936,t));
   const checkTurn=S(1.729,1.976,t)*(1-S(2.059,2.398,t));
   const settleBody=S(2.305,2.5,t)*(1-S(2.519,2.81,t));
   const counter=sin(pi*S(1.935,2.495,t));
   knight.rotation.y+=.086*plantDrive-.07*coil+.052*launch-.123*catchLanding-.081*checkTurn;
   hips.position.x+=.031*plantDrive-.038*coil-.035*launch+.058*checkTurn+.024*settleBody;
   torso.rotation.y+=-.217*run*cos(strideBeat-.39)+.19*coil-.089*launch+.196*catchLanding-.138*checkTurn+.128*settleBody;
   torso.rotation.z+=-.051*plantDrive-.046*launch+.112*catchLanding-.16*counter+.078*settleBody;
   torso.rotation.x+=-.056*coil-.051*run-.039*launch-.105*catchLanding-.081*counter+.037*settleBody;
   helm.rotation.y+=.144*run*cos(strideBeat-.62)-.102*coil-.28*S(1.787,1.974,t)*(1-S(2.02,2.329,t))+.14*counter-.116*settleBody;
   helm.rotation.x+=.062*run+.073*launch+.092*catchLanding+.065*counter;
   helm.rotation.z+=.062*plantDrive+.052*launch+.094*counter-.089*catchLanding;
   // Allow the free elbow to trail and recover, with offset starts, peaks and releases.
   limbs[0].arm.rotation.x+=-.27*run*sin(strideBeat+.03)+.258*coil-.29*catchLanding-.158*checkTurn;
   limbs[0].arm.rotation.z-=.19*launch+.26*catchLanding+.115*checkTurn;
   limbs[0].fore.rotation.x+=.392*run*(.5+.5*cos(strideBeat-.44))+.295*catchLanding;
   limbs[1].arm.rotation.x+=.08*run*cos(strideBeat-.51)+.134*launch-.104*catchLanding;
   limbs[1].fore.rotation.x+=.12*run*sin(strideBeat-.74)+.109*catchLanding;
   const drawBack=S(1.18,1.36,t)*(1-S(1.398,1.674,t));
   torso.rotation.y+=.129*drawBack;helm.rotation.y-=.108*drawBack;
   // The quiet beats still breathe after the hand lets go.
   const releaseBody=S(3.066,3.266,t)*(1-S(3.266,3.61,t));
   helm.rotation.x-=.076*releaseBody;torso.rotation.x+=.042*releaseBody;
   torso.rotation.z-=.04*releaseBody;
   const tuck=S(.691,.891,t)*(1-S(1.10,1.418,t));
   // Scissor the knees through the apex, then extend the leading foot before landing.
   const releaseKick=S(1.04,1.202,t)*(1-S(1.22,1.474,t));
   limbs[1].thigh.rotation.x+=.24*tuck-.353*releaseKick;
   limbs[1].shin.rotation.x-=.19*tuck-.29*releaseKick;
   limbs[0].thigh.rotation.x+=.19*releaseKick-.104*tuck;
   limbs[0].shin.rotation.x-=.52*releaseKick+.064*tuck;
   const followHead=S(.775,.951,t)*(1-S(.963,1.091,t))*weight;
   const openElbow=S(.662,.784,t)*(1-S(.878,.958,t))*weight;
   torso.rotation.y-=.334*openElbow;
   torso.rotation.z+=.106*openElbow;
   helm.rotation.y+=.325*openElbow+.083*followHead;
   helm.rotation.x-=.108*followHead;
   limbs[1].thigh.rotation.x+=.117*openElbow;
   limbs[0].thigh.rotation.x-=.169*openElbow;
   const dock=V(-.306,.052,-.194);
   dock.x-=.15*cross*(1-seat)-.038*seat;
   dock.z-=.038*cross+.048*seat;
   dock.y+=.013*cross-.058*bank;
   rack.position.copy(dock);
   const rest=V(-.347,-.419,.889).normalize(),feed=V(-.899,-.427,.091).normalize();
   let axis=rest.clone().lerp(feed,cross*(1-S(2.804,3.074,t))).normalize();
   const liftSwing=rising?S(.605,.786,t)*(1-S(.857,1.02,t)):0;
   if(liftSwing>0){
     // The belt turns with the ribs, but the heavy end trails the hips.
     axis.lerp(V(-.39,-.31,.916).normalize().applyQuaternion(torso.quaternion.clone().invert()),liftSwing*.96).normalize();
     limbs[0].thigh.rotation.x=mix(limbs[0].thigh.rotation.x,-.515,liftSwing);
     limbs[0].shin.rotation.x=mix(limbs[0].shin.rotation.x,-.295,liftSwing);
     limbs[1].thigh.rotation.x+=.135*liftSwing;
   }
   const trailSheath=S(.703,.864,t)*(1-S(1.159,1.522,t))*(1-.53*spin);
   if(trailSheath>0){
      const rear=V(-.36,-.251+.081*sin(13.2*t),.905).normalize();
      axis.lerp(rear.applyQuaternion(torso.quaternion.clone().invert()),.853*trailSheath).normalize();
   }
   rack.quaternion.setFromUnitVectors(up,axis);
   rack.rotateY(.64);
   const length=1.554-1.304*seat;
   const extend=cross*(1-S(2.62,2.84,t));
   limbs[1].arm.position.set(.285+.046*extend-.043*seat*(1-S(3.205,3.47,t)),.458+.013*extend,-.087*extend-.106*seat*(1-S(3.205,3.47,t)));
   if(t>.681&&t<1.099){
     const loadArc=S(.705,.88,t)*(1-S(.955,1.077,t));
     reach(limbs[1].arm,limbs[1].fore,V(.409+.157*loadArc,1.059-.087*loadArc,.204+.258*loadArc),high,V(.731,-.393,.703));
     reach(limbs[0].arm,limbs[0].fore,V(-.505-.046*loadArc,.278+.112*loadArc,-.592+.16*loadArc),gather);
     limbs[0].shin.rotation.x-=.52*high;
     limbs[1].thigh.rotation.x+=.23*high;
   }
   if(cut+flow>.00001){
     const {arm,fore}=limbs[1];
     const pull=S(.716,.827,t);
     if(rising){
       // A long shoulder-led pendulum. Lead hand counterbalances the sword arm.
       const pass=S(.703,.835,t),swivel=.96-2.71*pass-.32*finishLift;
       const extent=.54+.146*sin(pi*pass);
       const hand=V(.438+.21*sin(pi*pass)-.12*pass,
           .458-extent*cos(swivel),extent*sin(swivel));
       reach(arm,fore,hand,cut);
     }else{
       reach(arm,fore,V(.626-.42*pull,-.012+.646*pull,-.244-.384*pull),cut);
       reach(arm,fore,V(.85,.21+.24*pull,-.3),spin*.9);
     }
     if(flow>0){
       const reachY=.332+(a[5]+.35)*1.9+.58*lanes[which]*jab;
       const loadX=.462+(a[4]-.34)*.27-.093*jab;
       reach(arm,fore,V(loadX,reachY-.016*(1-jab),-.158-.502*jab),flow,V(.76,-.88,1.26));
     }
     if(rising)reach(limbs[0].arm,limbs[0].fore,V(-.48,.28+.225*sin(pi*drive),-.53+1.02*drive).lerp(V(-.60+.15*jab,.235+.18*a[11],.095+.37*jab),flow),max(cut,flow));
     else reach(limbs[0].arm,limbs[0].fore,V(-.60+.15*jab,.235+.195*spin+.18*a[11],.095+.37*jab+.23*spin),max(flow,cut));
   }
   legs(t,airborne,turn,pivotStep,run,land);
   const aim=dock.clone().addScaledVector(axis,-length);
   if(cross>0){
     reach(limbs[1].arm,limbs[1].fore,aim,cross*(1-S(3.2,3.487,t)));
     reach(limbs[0].arm,limbs[0].fore,dock.clone().addScaledVector(axis,.147),cross*.963)
   }
   limbs[1].fore.updateWorldMatrix(true,false);
   grip.set(0,-.371,0).applyMatrix4(limbs[1].fore.matrixWorld);
   const bearing=new T.Quaternion();
   torso.getWorldQuaternion(bearing);
   if(cross>0){
     const want=aim.clone().applyMatrix4(torso.matrixWorld);
     const lip=dock.clone().applyMatrix4(torso.matrixWorld);
     if(insert<.999){
       const excess=max(0,grip.distanceTo(lip)-length);
       if(excess>.001)grip.lerp(want,cross*min(.84,excess*5));
     }
     if(seat>.77)grip.lerp(want,S(.77,1,seat));
   }
   sword.position.copy(knight.worldToLocal(grip.clone()));
   let swing=S(1.029,1.223,t),ready=S(.681,.99,t)*(1-S(1.37,1.9,t));
   const rise=S(.64,.915,t);
   const down=clamp((grip.y-.024)/1.54),span=Math.sqrt(1-down*down);
   const dragging=V(.928*span,-down,.37258*span);
   let dir=V(.86,-.29,-.52).lerp(V(1.41-2.89*swing,1.34-3.05*swing,-.34-1.18*sin(pi*swing)),ready).normalize();
   const lift=S(.66,.905,t)*(1-S(1.014,1.09,t));
   const drawn=S(.826,1.015,t);
   dir.lerp(dragging,1-rise).normalize();
   dir.lerp(V(.105-.204*drawn-(tier===0?.235:0)*(1-drawn),.955-.09*drawn,.225+.38*drawn+(tier===0?.346:0)*(1-drawn)).normalize(),lift).normalize();
   if(cut+flow>.00001){
     const pull=S(.741,.843,t);
     const intended=target(0).sub(grip).normalize().applyQuaternion(knight.quaternion.clone().invert());
     const sweepDir=V(.484-.66*pull,-.90+1.49*pull,-.305-.52*sin(pi*pull)).normalize();
     sweepDir.lerp(V(.905,.04+.25*pull,-.446).normalize(),spin).normalize();
     sweepDir.lerp(intended,S(.784,.817,t)*(1-S(.817,.837,t))).normalize();
     if(!rising)dir.lerp(sweepDir,cut).normalize();
     if(flow>0){
       const retract=V(.198,.35,-1).normalize().applyQuaternion(knight.quaternion.clone().invert());
       const aim=target(which).sub(grip).normalize().applyQuaternion(knight.quaternion.clone().invert());
       dir.lerp(retract.lerp(aim,jab).normalize(),flow).normalize()
     }
   }
   if(rising&&t<.94){
     const groundAngle=Math.asin(down),off=S(.642,.704,t);
     const angle=mix(groundAngle,.545,off)+4.29*S(.704,.874,t);
     const side=.17+.35*S(.714,.803,t)-.36*S(.82,.879,t);
     const v=V(side,-sin(angle)*Math.sqrt(1-side*side),cos(angle)*Math.sqrt(1-side*side));
     v.lerp(V(.18*span,-down,.9836666*span),1-off).normalize();
     v.lerp(target(0).sub(grip).normalize(),.76*S(.792,.817,t)*(1-S(.817,tier===1?.856:.834,t))).normalize();
     v.applyQuaternion(knight.quaternion.clone().invert());
     dir.lerp(v,1-S(.823,tier===1?.922:.841,t)).normalize();
   }
   if(t<.248){
      const out=1-S(.012,.241,t);
      const bearing=V(.836*span,-down,-.549*span).applyQuaternion(knight.quaternion.clone().invert());
      const horizontal=V(dir.x,0,dir.z).normalize().lerp(V(bearing.x,0,bearing.z).normalize(),out).normalize();
      dir.set(horizontal.x*span,-down,horizontal.z*span);
   }
   dir.lerp(V(.995,.095,.06),S(1.81,2.245,t)).normalize();
   dir.lerp(V(.194,.968,-.21),S(2.22,2.394,t)).normalize();
   // Cushion the follow-through as the landing knee bends.
   if(t>1.23 && t<2.22){
     const limit=clamp((grip.y-.102)/1.54),margin=dir.y+limit;
     if(margin<.12){
      const bottom=-limit+.12*exp((margin-.12)/.12);
      const f=Math.sqrt(max(0,1-bottom*bottom)/max(.00001,1-dir.y*dir.y));
      dir.set(dir.x*f,bottom,dir.z*f).normalize();
     }
   }
   sword.quaternion.setFromUnitVectors(bladeAxis,dir);
   sword.rotateY(pi*.5*ready+.74*(1-rise));
   if(cross>0){
     const q=torso.quaternion.clone().multiply(rack.quaternion);
     sword.quaternion.slerp(q,S(2.333,2.593,t));
     const lip=dock.clone().applyMatrix4(torso.matrixWorld);
     if(t>=2.593 && seat<1){
       const actual=lip.clone().sub(grip).normalize().applyQuaternion(knight.quaternion.clone().invert());
       const align=new T.Quaternion().setFromUnitVectors(up,actual);
       sword.quaternion.copy(align);sword.rotateY(.64);rack.quaternion.copy(torso.quaternion.clone().invert().multiply(sword.quaternion));
     }
   }
   sword.updateWorldMatrix(true,false);trailTip.getWorldPosition(tip);
   if(updateCloth)billow(now);
 }
 function poseDragon(t,now,p,recoil){
   const inhale=sin(now*1.89),alarm=S(.03,.89,t)*(1-S(1.02,1.19,t)),kick=recoil*(.23+.77*p);
   chest.position.y=1.56+.055*inhale;chest.rotation.x=-kick*.122;
   const {active,after}=feedback;
   const tap=active&&active.kind!=='finish',duration=tap&&active.kind==='jab'?.074:.128;
   const liftHit=tap&&active.kind==='rise'?S(0,.049,after)*(1-S(.055,.157,after)):0;
   const flinch=tap?S(0,duration*.34,after)*(1-S(duration*.36,duration,after))*(active.kind==='jab'?.73:1.20):0;
   const lean=tap&&active.i%2?1:-1;
   neck.position.y=.527+.113*liftHit+.073*(1-alarm);
   neck.rotation.set(-.214+.022*inhale+.195*alarm-.107*kick-.042*flinch+.13*S(1.55,2.48,t),-.035+.019*sin(now*.97)-.19*kick,-.07*kick);
   head.rotation.set(.083-.018*inhale+.084*alarm-.271*kick-.069*flinch-.069*liftHit+.18*S(1.48,2.42,t),-.093+.041*S(.4,1,t)-.31*kick+.049*lean*flinch,.036*sin(now*1.4)-.373*kick-.114*flinch*lean);
   const prowl=1-S(.144,.609,t);
   neck.rotation.x+=.64*prowl;
   neck.rotation.y+=.128*prowl;
   head.rotation.x-=.312*prowl;
   head.rotation.y-=.108*prowl;
   jaw.rotation.x=.105+.104*prowl+.021*inhale+.18*alarm+.145*kick+.079*flinch;
   breath.intensity=1.46+2.2*prowl+.31*inhale+alarm*2.94;mouth.material.opacity=.42+.21*prowl+.06*inhale+alarm*.29;
   for(let i=0;i<2;i++){
    let w=wings[i];w.rotation.z=(i?1:-1)*(.066*sin(now*1.89-.83)+alarm*.075+.205*kick);
    w.rotation.y=(i?1:-1)*(.042*sin(now*1.89-.21)+.17*kick)
   }
 }
 function effects(t,now,p,dt){
   const surge=S(.45,.71,t)*(1-S(.94,1.088,t)),pop=dt<0||p<=0?0:exp(-13*dt)*(.56+.44*p);
   rush.material.uniforms.boost.value=surge;rush.material.uniforms.pulse.value=pop;
   rush.material.uniforms.clock.value=now;
   rush.visible=surge+pop>.002;
   slash.material.opacity=pop*1.5;slash.position.copy(strikeOrigin);slash.position.z+=.11;
   const kickup=skid.geometry.attributes.position;skid.visible=t>.3&&t<1.2;
   if(skid.visible){
    for(let i=0;i<54;i++){
     const age=t-.475-(i%18)*.021,s=i%2?1:-1;
     for(let k=0;k<2;k++){
      const f=max(0,age-k*.038);
      kickup.setXYZ(i*2+k,-1.21+s*(.095+f*(1.3+sin(i*18))),age<0?-5:.03+f*(1.47+sin(i*37))-7*f*f,7.98-3.52*S(.472,1.03,.475+(i%18)*.021)+f*3.81)
     }
    }kickup.needsUpdate=true
   }
   const glints=smears.geometry.attributes.position;smears.visible=dt>=0&&dt<.24&&p>0;
   if(smears.visible){
    for(let i=0;i<34;i++){
     const ang=i*2.39996,q=(.55+p*.45)*(8+6*cos(i*6.53));
     for(let k=0;k<2;k++){
      const h=clamp((dt+.018-k*.041)/.22)*.22*q;
      glints.setXYZ(i*2+k,strikeOrigin.x+h*cos(ang),strikeOrigin.y+h*sin(ang)*.79,strikeOrigin.z+.14+h*sin(i*52.4)*.7)
     }
    }glints.needsUpdate=true;smears.material.opacity=pop*1.05
   }
   rim.intensity=6.95+.19*sin(now*1.67)+1.5*surge;
   const throughCloud=S(.427,.953,t)*(1-S(1.148,1.59,t));
   sky.material.uniforms.silver.value=throughCloud+.53*(1-S(.05,.49,t));
   silver.intensity=8.4+17.1*throughCloud;
   // Warm light reflected by the lower plates as the head recoils.
   scaleLight.position.copy(chest.localToWorld(V(.182,.15,2.364)));
   scaleLight.position.z+=1.29;
   scaleLight.intensity=.42+.55*(1-S(.15,.52,t))+2.32*throughCloud+12.4*S(1.073,1.34,t)*(1-S(1.593,2.21,t));
   torch.intensity=7+.74*sin(now*15)+.5*cos(now*24);
   let f=clamp(1-max(0,dt)/.215)**2*(dt>=0?1:0)*(p<=0?0:.18+.82*p);
   flash.position.copy(strikeOrigin);flash.position.z+=.25;core.position.copy(flash.position);impact.position.copy(strikeOrigin);impact.position.z+=.21;
   flash.material.opacity=f;core.material.opacity=min(f*2,1);impact.intensity=f*24;ground.uniforms.flash.value=f*3;
   ground.uniforms.clock.value=now;ground.uniforms.hero.value.copy(knight.position);
   const a=fire.geometry.attributes.position;fire.visible=feedback.active?.kind==="finish"&&dt>=0&&dt<.56&&p>0;
   if(fire.visible){
    sparks.forEach(([x,y,z,delay,life],i)=>{
     let age=dt-delay;
     if(age<0||age>life||i>32+78*p){a.setXYZ(2*i,0,-3,0);a.setXYZ(2*i+1,0,-3,0);return}
     for(let j=0;j<2;j++){
       let h=max(0,age-.027*j),d=h*(.54+.76*p);
       a.setXYZ(2*i+j,strikeOrigin.x+x*d,strikeOrigin.y+y*d-6.6*h*h,strikeOrigin.z+z*d)
     }
    });a.needsUpdate=true
   }
   let buf=dust.geometry.attributes.position;dust.visible=t>.36&&t<1.78;
   if(dust.visible){
     for(let i=0;i<96;i++){
       const n=Math.floor(i/32),age=t-[.48,.72,1.584][n],ang=i*2.4;
       for(let j=0;j<2;j++){
         let d=max(0,age-j*.019),h=d*(1+i%8*.264)-8*d*d;
         buf.setXYZ(i*2+j,-1+n*.18+cos(ang)*d*2.45,age<0?-2:h, [7.54,5.84,4.71][n]+sin(ang)*d*2.45)
       }
     }buf.needsUpdate=true
   }
   drops.forEach(([x,y,z,v],i)=>{let h=9-((y+now*v)%9);rainBuf[i*6]=x;rainBuf[i*6+1]=h;rainBuf[i*6+2]=z;rainBuf[i*6+3]=x-.04;rainBuf[i*6+4]=h-.183;rainBuf[i*6+5]=z});
   rain.geometry.attributes.position.needsUpdate=true;
   pyre.uniforms.clock.value=now;
 }
 // Each stream is born along the actual thrust vector. Trailing ribbons fade in world space.
 const trails=group(scene),segments=18;
 const echoes=Array.from({length:6},(_,index)=>{
   const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((segments+1)*6),3),uv=[],ids=[];
   for(let i=0;i<=segments;i++){
    const j=2*i;uv.push(i/segments,0,i/segments,1);
    if(i)ids.push(j-2,j-1,j,j,j-1,j+1)
   }
   geo.setIndex(ids);geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const obj=mesh(trails,geo,new T.ShaderMaterial({
     transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.AdditiveBlending,
     uniforms:{fade:{value:0},front:{value:0},shift:{value:index}},
     vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 v;uniform float fade,front,shift;
     void main(){
       float s=v.x,x=v.y*2.-1.;
       float spread=sin(shift*5.13+10.*s)*.1;
       float tube=exp(-abs(x)*10.);
       float filament=exp(-abs(x-.334-spread)*49.)+exp(-abs(x+.245-spread*.6)*55.);
       float tail=smoothstep(.0,.21,s)*(1.-smoothstep(front-.135,front,s));
       float lead=exp(-abs(s-front+.08)*13.);
       vec3 glow=vec3(1.,.365,.018)*exp(-abs(x)*3.9)+vec3(2.8,1.49,.265)*(tube+.49*filament)+vec3(2.,1.97,1.55)*tube*(.26+lead);
       gl_FragColor=vec4(glow,tail*fade);
     }`
   }));obj.frustumCulled=false;obj.renderOrder=83;
   return {obj,pos}
 });
 function flowLines(elapsed,hits,clock){
   trails.visible=false;
   echoes.forEach(({obj,pos},i)=>{
     const hit=hits[i+1];
     const delta=hit?elapsed-hit.at:-2;
     obj.visible=delta>=-.056&&delta<.475;
     if(!obj.visible)return;
     trails.visible=true;
     const u=obj.material.uniforms,fade=1-S(.046,.475,delta);
     u.fade.value=fade*levels[tier].arc*(1.00+.69*(1-S(.008,.075,delta)))*S(-.056,-.015,delta);
     u.front.value=.17+.97*S(-.054,.001,delta);
     const w=fade*(tier===3?.188:.137)+.046;
     trailSample(hit.key,1000);
     const end=tip.clone(),start=grip.clone().lerp(end,-.39);
     const bias=(i%2===0?1:-1);
     for(let j=0;j<=segments;j++){
       const a=j/segments,v=start.clone().lerp(end,a);
       v.y+=sin(pi*a)*bias*(.082+.37*max(0,delta))+.052*max(0,delta);
       v.x+=.055*cos(i*17.2)*sin(pi*a);v.y+=.13*bias*(1-a)*max(0,delta)*4;
       const width=w*(.47+.55*sin(a*pi));
       pos.setXYZ(2*j,v.x-.17*width,v.y-width,v.z-.025*width);
       pos.setXYZ(2*j+1,v.x+.17*width,v.y+width,v.z+.025*width)
     }
     pos.needsUpdate=true
   });
 }
 // Persist separate bursts across hits. A single dynamic mesh handles the whole volley.
 const levels=[
   {finish:22, first:0, jab:0, reach:.66, flare:.66, arc:.74, dust:0},
   {finish:55, first:29, jab:0, reach:.80, flare:.79, arc:.92, dust:.24},
   {finish:104,first:53, jab:38,reach:.97, flare:.93, arc:1.04,dust:.62},
   {finish:162,first:88, jab:68,reach:1.14,flare:1.08,arc:1.19,dust:1}
 ];
 const limitSparks=640,hotGeo=new T.BufferGeometry(),hotIndices=[];
 const streamAttr=(key,n)=>{
   const data=new T.BufferAttribute(new Float32Array(limitSparks*4*n),n);
   data.setUsage(T.DynamicDrawUsage);hotGeo.setAttribute(key,data);return data
 };
 const hotPos=streamAttr('position',3),hotPath=streamAttr('path',3),hotTint=streamAttr('tint',3);
 const hotUV=[];
 for(let i=0;i<limitSparks;i++){
   const k=4*i;hotUV.push(0,-1,0,1,1,-1,1,1);hotIndices.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 hotGeo.setAttribute('uv',new T.Float32BufferAttribute(hotUV,2));hotGeo.setIndex(hotIndices);
 const spray=mesh(scene,hotGeo,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 path,tint;
    varying vec2 v; varying vec2 warmth;
    void main(){
     vec3 c=(modelViewMatrix*vec4(position,1.)).xyz;
     vec3 a=mat3(modelViewMatrix)*path;
     vec2 direction=normalize(a.xy+vec2(.000001));
     c+=a*(uv.x-.89);
     c.xy+=vec2(-direction.y,direction.x)*uv.y*tint.x;
     v=uv;warmth=tint.yz;
     gl_Position=projectionMatrix*vec4(c,1.);
    }`,
   fragmentShader:`varying vec2 v,warmth;
    void main(){
      float head=exp(-pow(abs(v.x-.78)*5.,2.));
      float line=smoothstep(.0,.62,v.x)*(1.-smoothstep(.80,1.,v.x));
      float w=abs(v.y);
      float hot=exp(-w*(14.-6.*head));
      float soft=exp(-w*w*5.9);
      vec3 core=mix(vec3(2.6,.32,.021),vec3(4.5,2.87,.98),warmth.y);
      vec3 glow=core*hot*(.33+head)+vec3(1.,.20,.004)*soft*(.12+.23*head);
      gl_FragColor=vec4(glow,line*warmth.x);
    }`
 }));
 spray.renderOrder=87;spray.frustumCulled=false;
 // Repeatable random numbers keep individual particles identical when scrubbing or replaying.
 const patterns=Array.from({length:8},(_,k)=>{
   let seed=57941+k*13099;
   const u=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   return Array.from({length:162},(_,j)=>[u(),u(),u(),u(),u(),u(),u(),u(),u(),u()])
 });
 const anchors=new Map();
 function originFor(h){
   const id=tier*16+h.i;
   if(!anchors.has(id)){
     rigHero(h.key,h.key,false);
     anchors.set(id,grip.clone().lerp(tip,h.kind==='finish'?.877:.987))
   }
   return anchors.get(id)
 }
 let liveSparks=0,liveBursts=0;
 function sprayAt(elapsed,p,hits){
   const power=levels[tier];
   liveSparks=liveBursts=0;
   function write(o,x,y,z,dx,dy,dz,w,b,temp){
     if(liveSparks>=limitSparks||b<.012)return;
     const start=4*liveSparks++;
     for(let n=start;n<start+4;n++){
       hotPos.setXYZ(n,o.x+.79*x+.25*y+.56*z,o.y+.925*y-.38*z,o.z-.612*x+.30*y+.73*z);
       hotPath.setXYZ(n,.79*dx+.25*dy+.56*dz,.925*dy-.38*dz,-.612*dx+.30*dy+.73*dz);
       hotTint.setXYZ(n,w,b,temp)
     }
   }
   function emit(h){
     const age=elapsed-h.at;
     const last=h.kind==='finish',jab=h.kind==='jab';
     if(age<0||age>(last?.87:jab?.36:.49))return;
     const o=originFor(h), count=last?power.finish:jab?power.jab:power.first;
     const intensity=last?1:jab?.69:.83,side=h.i%2===0?1:-1;
     const spread=power.reach*intensity*(.93+.09*p)*(jab?1.15:1);
     const table=patterns[h.i%8],initial=liveSparks;
     for(let j=0;j<count;j++){
       const [r,s,a,b,c,d,e,f,g,l]=table[j];
       const coal=j%4===3&&tier>0, jet=j%5===0&&!coal;
       const delay=coal?(.044+.104*d)*intensity:j%3===1?d*.052*intensity:0;
       const life=(coal?.364+.34*b:.138+.216*c)*intensity;
       const t=age-delay+(jab?.020:.012);
       if(t<=0||t>=life)continue;
       const q=t/life;
       // Angular fans for the sweep and alternating diagonal jets for the stabs.
       const axis=last?-.68:jab?(.71+.12*sin(h.i*2))*side:1.16;
       const phi=(j%3===0||coal)?r*2*pi:axis+(a-.5)*(jet?.49:1.8)+(r<.5?pi:0);
       const speed=(coal?3+s*6:jet?13+8*s:5+12*s)*spread;
       const vx=speed*cos(phi),vy=speed*sin(phi)+(coal?2.6:1.1)*intensity,vz=(e-.41)*speed*.88;
       const u=t/(1+2.6*t),k=1/((1+2.6*t)**2),gravity=coal?9.6:6.8;
       const x=vx*u,y=vy*u-gravity*t*t,z=vz*u;
       const length=(coal?.012:jet?(jab?.070:.061):.016+f*.025)*(1-.54*q)*intensity;
       const dx=vx*k*length,dy=(vy*k-2*gravity*t)*length,dz=vz*k*length;
       const heat=coal?.57*(1-q):1-.82*q;
       const b1=(jab?1.27:1)*(1-S(.36,1,q))*(.81+.57*l)*(.65+.42*intensity)*(coal?.71+.29*cos(56*t+e*15):1);
       const width=(.024+.046*g)*(jet?1.3:1)*(.60+.47*intensity)*(1-.42*q)*(jab?1.19:1);
       write(o,x,y,z,dx,dy,dz,width,b1,heat);
       if(jet&&tier>1&&q>.25){
         const m=(q-.25)*.72*(a<.5?1:-1);
         write(o,x-.23*m*vy*u,y+.23*m*vx*u,z,dx-m*dy,dy+m*dx,dz,width*.66,b1*power.dust*S(.25,.44,q),heat*.71)
       }
     }
     if(liveSparks>initial)liveBursts++
   }
   if(p>0){
     for(const h of hits)emit(h);
     if(elapsed>=finishTime)emit(feedback.active);
   }
   spray.visible=liveSparks>0;
   hotGeo.setDrawRange(0,6*liveSparks);
   if(spray.visible)for(const attr of [hotPos,hotPath,hotTint])attr.needsUpdate=true
 }
 // Bake the world-space uppercut once per route, not once per frame.
 const arcs=new Map();
 function upperSample(clock){
   const offset=clamp((clock-.704)/.114)*96;
   const i=min(95,Math.floor(offset)),f=offset-i;
   const point=j=>{
      const id=100*tier+j;
      if(!arcs.has(id)){
        const sample=.704+.114*j/96;
        rigHero(sample,sample,false);
        arcs.set(id,[tip.clone(),grip.clone()])
      }
      return arcs.get(id)
   };
   const a=point(i),b=point(i+1);
   tip.copy(a[0]).lerp(b[0],f);grip.copy(a[1]).lerp(b[1],f)
 }
 function draw(elapsed,now,damage){
   // Hold the charge pose in between clicks.
   const p=clamp(damage/400);
   tier=rank(damage);
   feedback=timing(elapsed,p);
   const {dt,t,release,active,age,after,hits}=feedback;
   const minor=active&&active.kind!=='finish';
   const actorTime=t<0?now:t;
   const r=t-contact;
   const recoil=damage<=0?0:S(0,.107,r)*(1-S(.172,.83,r));
   poseDragon(t,actorTime,p,recoil);
   collapse(t,p);
   gildedWake(t,actorTime);
   const power=levels[tier];
   const rising=tier===1||tier===2;
   const opener=rising?t>.703&&t<(tier===1?.87:.847):tier===3&&t>.739&&t<.849;
   arc.visible=(opener||t>1.012&&t<1.334)&&p>0;
   if(arc.visible){
     for(let j=0;j<32;j++){
      let u=j/31;
      const crescent=rising&&opener;
      const headTime=crescent?min(t,.817):t;
      const tailTime=crescent?mix(.705,.784,S(.821,tier===1?.875:.852,t)):opener?max(.694,t-.053):max(1.011,t-.161);
      const sampleTime=mix(tailTime,headTime,u);
      if(crescent)upperSample(sampleTime);else trailSample(sampleTime,opener?512:300);
      let f=tip.clone().lerp(grip,(crescent?.132+.326*sin(u*pi):opener?.315+.205*sin(u*pi):.64+.26*sin(u*pi))*Math.sqrt(u));
      arcPoints.setXYZ(j*2,tip.x,tip.y,tip.z);arcPoints.setXYZ(j*2+1,f.x,f.y,f.z)
     }
     arcPoints.needsUpdate=true;arc.material.uniforms.strength.value=rising&&opener?(tier===1?1.01:1.18)*S(.711,.762,t)*(1-S(.817,tier===1?.87:.847,t)):opener?(tier===3?1.2:.83)*S(.742,.79,t)*(1-S(.818,.849,t)):(.94+1.18*p)*power.arc*S(1.012,1.075,t)*(1-S(1.172,1.325,t))
   }
   flowLines(elapsed,hits,actorTime);
   sprayAt(elapsed,p,hits);
   if(active&&age<.72)strikeOrigin.copy(originFor(active));
   else strikeOrigin.set(0,0,0);
   rigHero(t,actorTime,true);
   if(rising&&opener&&t<.817){
     const edge=S(.707,.752,t)*(1-S(.802,.817,t));
     glint.visible=hotSpot.visible=true;
     glint.position.copy(tip);hotSpot.position.copy(tip);
     glint.material.opacity=.53*edge;hotSpot.material.opacity=.97*edge;
     hotLight.position.copy(tip);hotLight.intensity=2.46*edge;
   }
   lockStar.position.copy(rack.getWorldPosition(V()));lockStar.position.z+=.112;lockStar.material.opacity=S(3.04,3.128,t)*(1-S(3.132,3.346,t));
   const scale=minor?(active.kind==='jab'?.291:active.kind==='rise'?.571:.43)*power.flare:1;
   const fxClock=minor?age*(active.kind==='jab'?2.48:active.kind==='rise'?1.37:1.82):dt;
   effects(t,now,p*scale,fxClock);festival(t,fxClock,p*scale);
   if(minor){
     for(const obj of [burst,volt,blaze]){obj.scale.multiplyScalar(scale*1.36);obj.material.opacity*=scale*1.78}
     volt.visible=false;
     flash.material.opacity*=scale;core.material.opacity*=.7;impact.intensity*=scale*(1.42+tier*.41);
     slash.material.opacity*=scale;smears.material.opacity*=scale;
     rush.material.uniforms.pulse.value*=scale;
   }else{
     splinters.material.opacity=.47+.095*tier;fire.material.opacity=.28+.086*tier;
     if(dt>=0){
       impact.intensity*=1.52*power.flare;blaze.scale.multiplyScalar(.62+.16*tier);
       burst.scale.multiplyScalar(.69+.11*tier);volt.material.opacity*=power.flare;blaze.material.opacity*=power.flare;
       burst.material.opacity*=1.06*power.flare;
     }
   }
   const dash=S(.189,1.085,t),anticipate=S(0,.31,t)*(1-S(.37,.69,t)),returning=S(1.218,2.18,t),crane=S(.568,1.018,t);
   const upperKick=rising&&active?.kind==='rise'?S(0,.034,age)*(1-S(.041,.147,age)):0;
   const bump=minor?.008*scale*2.6*sin(age*99)*exp(-age*24):dt<0?0:.019*p*exp(-16*dt)*sin(dt*85)+.011*p*exp(-21*release)*sin(release*69);
   const pull=S(.064,.456,t)*(1-S(.56,.807,t));
   let cx=.06+2.58*dash+.65*pull-1.67*returning,cy=1.17-.31*anticipate-.59*dash+.46*returning+.012*sin(now*1.3),cz=10.92-3.58*dash+1.003*pull+2.34*returning-.16*anticipate;
   camera.position.set(cx-.225*pull,cy-.089*(1-S(.0,.264,t))-.12*pull,cz+.26*pull-.19*(dt<0?0:p*exp(-12*dt)));
   camera.rotation.order='YXZ';
   camera.rotation.set(.043*(1-S(0,.256,t))-.005+.528*crane-.252*returning+.042*anticipate+bump,.205+.454*dash-.351*returning+.117*pull+bump,-.061*crane+.061*returning+.073*pull);
   camera.fov=40.5-1.9*anticipate+13.5*pull+9.3*crane+1.36*returning;camera.updateProjectionMatrix();
   const focus=S(1.89,3.109,t),landView=S(1.31,1.841,t);
   camera.position.lerp(V(1.327,1.29,7.495),focus);
   camera.rotation.x=mix(camera.rotation.x-.078*landView,-.024,focus);
   camera.rotation.y=mix(camera.rotation.y,.503,focus);
   const frameLift=S(.65,.855,t)*(1-S(1.038,1.135,t));
   camera.rotation.x-=.101*S(1.39,1.68,t)*(1-S(1.83,2.45,t));camera.rotation.x+=.086*frameLift+.022*crane*(1-returning);camera.rotation.z-=.06*frameLift;
   // Track the landing rather than leaving the knees outside the frame.
   const footfall=S(1.213,1.523,t)*(1-S(1.658,1.992,t));
   camera.rotation.x-=.111*footfall;
   camera.position.z+=.377*footfall;
   camera.position.x+=.081*footfall;
   const close=tier>1?S(.79,.86,t)*(1-S(.94,.99,t)):0;
   camera.rotation.x-=.045*close;
   camera.rotation.z+=.078*close;
   camera.fov=mix(camera.fov,40.65,focus)+6.70*frameLift+4.5*moves(t).spin-4.6*close+5.3*footfall+1.32*focus;camera.updateProjectionMatrix();
   if(rising){
     const profile=.29*S(.201,.653,t)*(1-S(.72,.905,t))+.105*S(.795,.848,t)*(1-S(.849,.968,t));
     const pan=S(.54,.724,t)*(1-S(.819,.926,t));camera.rotation.x+=.014*upperKick-.082*pan-.055*S(.748,.806,t)*(1-S(.823,.887,t));camera.rotation.y+=.095*pan;if(tier===1)camera.rotation.x+=.056*S(.823,.865,t)*(1-S(.876,.991,t));camera.fov+=4.9*pan;camera.updateProjectionMatrix();
     const focus=V(-.525,1.7,8.15-3.78*S(.076,1.044,t));
     camera.position.sub(focus).applyAxisAngle(up,profile).add(focus);camera.rotation.y+=profile;
   }
   if(orbit){
     const aim=V(0,1.37+2.21*crane,2.61).lerp(V(-.535,1.07,4.9),focus),offset=camera.position.clone().sub(aim).applyAxisAngle(V(0,1,0),orbit);
     camera.position.copy(aim).add(offset);camera.lookAt(aim)
   }
   scatter(t);glintEdge(t,actorTime);
   bounce.position.copy(grip).lerp(tip,.36);bounce.position.y+=.18;
   bounce.intensity=1.33*S(1.31,1.55,t)*(1-S(1.718,1.983,t))+.79*(1-S(.5,.79,t))+.99*S(.72,.829,t)*(1-S(1.21,1.55,t))+.24*impact.intensity;
   const skim=S(1.423,1.559,t)*(1-S(1.709,1.894,t));
   if(skim>0){
     glint.visible=hotSpot.visible=true;glint.position.copy(tip);hotSpot.position.copy(tip);
     glint.material.opacity=.68*skim;hotSpot.material.opacity=.978*skim;
     hotLight.position.copy(tip);hotLight.position.y+=.105;hotLight.intensity=2.75*skim;
   }
   const glide=clamp(dash-.43*returning);
   const upSky=S(.314,.87,t)*(1-.78*focus);
   sky.material.uniforms.timeSky.value=now;
   sheets.sky.repeat.set(.83-.135*upSky,.783-.131*upSky);
   sheets.sky.offset.set(.031+.081*glide-.021*orbit,.196+.146*upSky);
   ground.uniforms.heelL.value.copy(limbs[0].foot.localToWorld(V(0,-.108,-.063)));
   ground.uniforms.heelR.value.copy(limbs[1].foot.localToWorld(V(0,-.108,-.063)));
   shoe.position.set(knight.position.x,.012,knight.position.z);
   const full=quality>.81||frozen;
   if(full&&crane-returning<.914){
    camera.updateMatrixWorld(true);reflected.matrix.multiplyMatrices(flip,camera.matrixWorld);
    reflected.projectionMatrix.copy(camera.projectionMatrix);
    reflected.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    floor.visible=shade.visible=shoe.visible=false;renderer.shadowMap.autoUpdate=false;
    const overlays=[bladeLight,surfaceDrops,spray,trails,motes,shine,splinters,gleam,burst,volt,blaze,wake,glint,hotSpot,lockStar,rush,arc,rain,flash,slash,core,skid,dust,smears,fire],visible=overlays.map(o=>o.visible);
    overlays.forEach(o=>o.visible=false);
    renderer.setRenderTarget(puddles);
    renderer.render(scene,reflected);
    renderer.setRenderTarget(null);
    floor.visible=shade.visible=shoe.visible=true;renderer.shadowMap.autoUpdate=true;
    overlays.forEach((o,i)=>o.visible=visible[i]);
   }
   renderer.getDrawingBufferSize(ground.uniforms.res.value);
   ground.uniforms.refl.value=full?1-S(.81,.914,crane-returning):0;
   const w=canvas.width,h=canvas.height;
   if(w!==frameBuffer.width||h!==frameBuffer.height)frameBuffer.setSize(w,h);
   finalMat.uniforms.pixel.value.set(1/w,1/h);
   finalMat.uniforms.sprint.value=pull;finalMat.uniforms.tension.value=S(.71,.974,t)*(1-S(1.017,1.09,t));
   finalMat.uniforms.impact.value=dt<0?0:p*exp(-12*dt);
   renderer.setRenderTarget(frameBuffer);renderer.render(scene,camera);renderer.setRenderTarget(null);
   renderer.info.autoReset=false;renderer.render(filmScene,screenCam);renderer.info.autoReset=true;
 }

 let quality=1,previous=0;
 let request=0,started=null,created=performance.now(),damage=236,disposed=false,frozen=false,rate=1,slow=0;
 const resize=()=>{let w=(host.clientWidth||min(innerWidth,innerHeight*16/9)||960)*quality;renderer.setSize(min(1600,Math.round(w*min(devicePixelRatio,1.4))),min(900,Math.round(w*min(devicePixelRatio,1.4)*9/16)),false)};
 resize();
 function dispose(){
   if(disposed)return;
   disposed=true;cancelAnimationFrame(request);
   window.removeEventListener('resize',resize);
   canvas.removeEventListener('webglcontextlost',lost);
   quad.geometry.dispose();finalMat.dispose();frameBuffer.dispose();moon.shadow.dispose();puddles.dispose();env.dispose();const resources=new Set([map,fabric,...asset.images,...asset.mats,...hero.images,...hero.mats,...Object.values(sheets)]);
   scene.traverse(obj=>{if(obj.geometry)resources.add(obj.geometry);if(obj.material)resources.add(obj.material)});
   resources.forEach(r=>r.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();host.classList.remove('live3d')
 }
 function lost(e){e.preventDefault();dispose()}
 function tick(now){
   if(disposed||frozen)return;
   if(!host.isConnected){park();return}
   if(previous&&now-previous>42&&now-previous<500&&started===null){
     if(++slow===10&&host.clientWidth>820){quality=.78;resize()}
   }
   previous=now;
   const elapsed=started===null?-1:(now-started)/1000/rate;
   try{draw(min(elapsed,4),elapsed<0?(now-created)/1000:elapsed,damage)}
   catch(e){console.error(e);dispose();return}
   request=requestAnimationFrame(tick)
 }
 canvas.addEventListener('webglcontextlost',lost);
 // Decode and upload once, warm shaders for every pass, then park without an RAF loop.
 function park(){
   cancelAnimationFrame(request);frozen=true;previous=0;
   window.removeEventListener('resize',resize);
   canvas.remove();host.classList.remove('live3d');host=parking;
 }
 function attach(target){
   host=target;host.prepend(canvas);resize();created=performance.now();previous=0;
   started=null;rate=1;orbit=0;frozen=false;cancelAnimationFrame(request);
   // Match the resting grip to the upcoming route, including when reusing a parked scene.
   damage=Number(host.querySelector('#power')?.textContent??document.querySelector('#damage')?.value??236);
   window.addEventListener('resize',resize);draw(-1,0,damage);
   host.classList.add('live3d');request=requestAnimationFrame(tick)
 }
 async function warm(progress){
   const images=[...asset.images,...hero.images,...Object.values(sheets)];
   await Promise.all([...images.map(tex=>tex.image?.decode?.()),...decoded]);
   if(disposed)throw Error('WebGL context lost');
   progress(.42);
   for(let tex of images)renderer.initTexture(tex);
   for(const route of [1,2]){tier=route;for(let i=0;i<=96;i+=2)upperSample(.704+.114*i/96)}
   const samples=[0,.39,.76,.81,1.163,1.812,2.06,2.63,3.64];
   frozen=true;
   for(let i=0;i<samples.length;i++){
    await new Promise(r=>setTimeout(r,0));
    if(disposed)throw Error('WebGL context lost');
    draw(samples[i],samples[i],340);progress(.46+.50*(i+1)/samples.length);
   }
   const gl=renderer.getContext();
   if(gl.fenceSync){
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
    if(fence){
      const limit=performance.now()+1800;
      while(performance.now()<limit&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)await new Promise(r=>setTimeout(r,12));
      gl.deleteSync(fence);
    }
   }
   park();progress(1)
 }
 if(host!==parking)attach(host);
 return {
   park,attach,warm,
   sequence(d){return [...plan(rank(d)),{kind:"finish",at:finishTime,hold:d>0?.095+.082*clamp(d/400):0,key:contact}]},
   play(d,s=1,offset=0){orbit=0;damage=d;rate=s;started=performance.now()-offset*1000*s;frozen=false;cancelAnimationFrame(request);request=requestAnimationFrame(tick)},
   seek(t,d=236,angle=0){orbit=angle;frozen=true;cancelAnimationFrame(request);draw(t,max(0,t),d)},
   idle(){orbit=0;started=null;frozen=false;cancelAnimationFrame(request);request=requestAnimationFrame(tick)},
   models(){return {knight,dragon}},
   stats(){return {...renderer.info.render,tier,chest:torso.rotation.x,shoulders:torso.rotation.z,liveSparks,liveBursts,held:feedback.held,hit:feedback.active?.i,beat:feedback.active?.kind,pose:feedback.t,active:!disposed,feet:limbs.map(l=>l.foot.localToWorld(V(0,-.11227,0)).toArray()),grip:grip.toArray(),tip:tip.toArray(),snout:head.localToWorld(V(0,-.25,1.45)).toArray(),contact:strikeOrigin.toArray(),dragon:dragon.position.toArray(),sheathed:rack.localToWorld(V(0,1.288,0)).distanceTo(tip),hilt:limbs[1].fore.localToWorld(V(0,-.371,0)).distanceTo(grip),lip:rack.getWorldPosition(V()).distanceTo(tip),bladeIn:tip.distanceTo(rack.localToWorld(V(0,1.29,0)))}},
   dispose
 }
}
const parking=document.createElement('div');
let resident=null,preparing=null,unavailable=false,builds=0;
window.StormBattle={
 async preload(progress=()=>{}){
   if(preparing)return preparing;
   return preparing=(async()=>{
    let temp,timer,deadline;
    try{
      await new Promise(r=>setTimeout(r,18));
      temp=create(parking);builds++;progress(.18);
      // Allow slow drivers to finish compiling while warm-up is making progress.
      // A stalled GPU still falls back to the offline storyboard.
      let reset;
      const guard=new Promise((_,reject)=>{
        const stop=()=>reject(Error('预热超时'));
        reset=()=>{clearTimeout(timer);timer=setTimeout(stop,12000)};
        deadline=setTimeout(stop,24000);reset()
      });
      await Promise.race([temp.warm(value=>{if(!unavailable){reset();progress(value)}}),guard]);
      resident=temp;return true
    }catch(e){temp?.dispose();unavailable=true;console.warn('启动预热不可用，保留本地分镜。',e);return false}
    finally{clearTimeout(timer);clearTimeout(deadline)}
   })()
 },
 mount(host){
   if(unavailable)return null;
   try{
     if(resident?.stats().active){resident.attach(host);return resident}
     builds++;return resident=create(host)
   }catch(e){console.warn('3D 不可用，使用本地分镜。',e);resident?.dispose();resident=null;host.querySelector('.battle3d')?.remove();host.classList.remove('live3d');return null}
 },
 release(){resident?.dispose();resident=null;preparing=null},
 status(){return {builds,ready:!!resident?.stats().active}}
};
window.addEventListener('pagehide',e=>{if(!e.persisted)window.StormBattle.release()});
})();