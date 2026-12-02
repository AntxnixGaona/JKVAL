import * as T from '../vendor/three.module.js';
export function tileTexture(renderer){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.fillStyle='#8e887c';x.fillRect(0,0,256,256);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const light=150+((row*17+col*11)%27);x.fillStyle=`rgb(${light+8},${light+5},${light})`;x.fillRect(col*32+1,row*32+1,30,30);
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(18,23);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return texture;
}
function block(group,size,pos,material){const mesh=new T.Mesh(new T.BoxGeometry(...size),material);mesh.position.set(...pos);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;}
export function decorateCourtyard(world,boxes){
  const trim=new T.MeshStandardMaterial({color:0x9b5840,roughness:1});
  for(const [x,y,z,w,h,d] of boxes){
    block(world,[w+.12,.16,d+.12],[x,y+h/2+.08,z],trim);
    const panel=new T.MeshStandardMaterial({color:0xb89c76,roughness:1});
    if(w>d)for(let dx=-w/2+2;dx<w/2;dx+=4)block(world,[.065,h,.06],[x+dx,y,z+d/2+.035],panel);
    else for(let dz=-d/2+2;dz<d/2;dz+=4)block(world,[.06,h,.065],[x+w/2+.035,y,z+dz],panel);
  }
  const plaster=new T.MeshStandardMaterial({color:0xc1a18a,roughness:.95});
  const windows=new T.MeshStandardMaterial({color:0x42595c,roughness:.5});
  for(const [x,z,w,h] of [[-21,-25,12,8],[-8,-31,13,9],[8,-32,16,10],[23,-25,12,8]]){
    block(world,[w,h,7],[x,h/2,z],plaster);
    const roof=new T.Mesh(new T.ConeGeometry(w*.77,2.5,4),trim);roof.rotation.y=Math.PI/4;roof.position.set(x,h+1.15,z);roof.scale.z=.65;world.add(roof);
    for(let j=-w/2+1.5;j<w/2;j+=2.5)block(world,[1.1,1.5,.08],[x+j,h-2,z+3.55],windows);
    block(world,[w+.3,.2,7.3],[x,h,z],trim);
  }
}
export function makeDummy(){
  const group=new T.Group();
  const armor=new T.MeshStandardMaterial({color:0x373c42,roughness:.65,metalness:.25});
  const red=new T.MeshStandardMaterial({color:0xcf5947,emissive:0x8c2018,emissiveIntensity:.25,roughness:.65});
  const joints=new T.MeshStandardMaterial({color:0x22282c,roughness:.8});
  const body=block(group,[.43,.53,.25],[0,1.09,0],armor);
  block(group,[.36,.13,.28],[0,1.28,.015],red);
  block(group,[.30,.21,.22],[0,.72,0],joints);
  const limbs=[];
  for(const side of [-1,1]){
    const hip=new T.Group();hip.position.set(side*.13,.69,0);group.add(hip);
    block(hip,[.13,.57,.14],[0,-.28,0],armor);
    block(hip,[.17,.1,.26],[0,-.62,-.045],joints);
    const shoulder=new T.Group();shoulder.position.set(side*.29,1.26,0);group.add(shoulder);
    block(shoulder,[.13,.44,.15],[side*.04,-.22,0],red);
    block(shoulder,[.13,.18,.14],[side*.06,-.50,-.035],joints);
    limbs.push({hip,shoulder,side});
  }
  const head=new T.Mesh(new T.SphereGeometry(.17,16,12),red);head.scale.set(.85,1.12,.9);head.position.y=1.56;head.castShadow=true;group.add(head);
  block(group,[.23,.055,.035],[0,1.57,.145],new T.MeshStandardMaterial({color:0x71e5d7,emissive:0x35b3ab,emissiveIntensity:.6}));
  const hitMeshes=[];group.traverse(o=>{if(o.isMesh)hitMeshes.push(o);});return {group,body,head,hitMeshes,limbs};
}
export function buildRifle(gun){
  const metal=new T.MeshStandardMaterial({color:0x252a2e,metalness:.7,roughness:.36});
  const dark=new T.MeshStandardMaterial({color:0x101619,roughness:.8});
  const skin=new T.MeshStandardMaterial({color:0xae8068,roughness:.9});
  const sleeve=new T.MeshStandardMaterial({color:0x25333c,roughness:1});
  block(gun,[.11,.14,.48],[0,0,-.05],metal);
  block(gun,[.085,.10,.27],[0,.025,-.40],metal);
  block(gun,[.035,.035,.26],[0,.025,-.65],dark);
  block(gun,[.07,.06,.31],[0,.10,-.10],dark);
  block(gun,[.025,.035,.045],[0,.145,-.28],metal);
  const magazine=block(gun,[.065,.23,.10],[0,-.15,-.09],metal);magazine.rotation.x=-.16;
  const grip=block(gun,[.07,.16,.08],[0,-.11,.12],dark);grip.rotation.x=.25;
  block(gun,[.10,.13,.19],[0,-.02,.27],dark);
  for(let n=0;n<6;n++)block(gun,[.094,.015,.025],[0,.085,-.48+n*.04],dark);
  const right=block(gun,[.10,.22,.13],[.035,-.18,.15],skin);right.rotation.z=-.25;
  const forearm=block(gun,[.13,.15,.38],[.07,-.27,.35],sleeve);forearm.rotation.x=-.3;
  const left=block(gun,[.11,.11,.18],[-.10,-.10,-.31],skin);left.rotation.z=-.4;
  const supporting=block(gun,[.12,.13,.46],[-.22,-.20,-.13],sleeve);supporting.rotation.y=-.5;supporting.rotation.z=-.3;
}
export function daylightSky(){
  const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
  const gradient=x.createLinearGradient(0,0,0,512);gradient.addColorStop(0,'#568fbe');gradient.addColorStop(1,'#c8dbe3');x.fillStyle=gradient;x.fillRect(0,0,1024,512);
  for(const [cx,cy] of [[100,100],[400,180],[760,90],[940,250]])for(let j=0;j<7;j++){
    const r=24+(j%3)*12,px=cx+j*16,py=cy+Math.sin(j*2)*12;const cloud=x.createRadialGradient(px,py,0,px,py,r);cloud.addColorStop(0,'rgba(255,255,255,.75)');cloud.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=cloud;x.fillRect(px-r,py-r,r*2,r*2);
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
