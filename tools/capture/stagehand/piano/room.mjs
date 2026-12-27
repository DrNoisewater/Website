// The made-up music studio (@iwer/sem's own), with a stage piano whose keys are the real size. Writes studio.glts here.
//   SEM_ROOM=/path/node_modules/@iwer/sem/rooms/music_studio.js node room.mjs
import fs from 'node:fs';
import path from 'node:path';
let s=(await import(path.resolve(process.env.SEM_ROOM||'node_modules/@iwer/sem/rooms/music_studio.js'))).default;
const a=s.indexOf('// Upright piano facing +Z with 52'), b=s.indexOf('// Padded piano bench.');
s=s.slice(0,a)+`
function studioPiano(g: THREE.Object3D) {
  const W=1.31, top=0.735, z0=0.13, dark=paintMaterial('#1b1c20',0.45), metal=paintMaterial('#26272b',0.35,0.6);
  // legs
  for (const x of [-0.5,0.5]) { box([0.05,0.62,0.05],metal,[x,0.31,-0.06],g); box([0.05,0.035,0.42],metal,[x,0.02,0.04],g); }
  box([1.0,0.04,0.04],metal,[0,0.5,-0.06],g);
  // the body: a low slab, a panel behind the keys
  box([W,0.075,0.34],dark,[0,top-0.075,z0-0.075],g);
  box([W,0.055,0.14],dark,[0,top-0.012,z0-0.165],g);
  for (const x of [-W/2+0.02,W/2-0.02]) box([0.04,0.05,0.19],dark,[x,top-0.02,z0-0.005],g);
  box([0.09,0.004,0.025],paintMaterial('#0c2a33',0.2),[-0.12,top+0.0165,z0-0.165],g);
  for (let i=0;i<5;i++) cylinder(0.007,0.007,0.008,metal,[0.02+i*0.03,top+0.019,z0-0.165],g,16);
  cylinder(0.011,0.011,0.014,metal,[-0.3,top+0.021,z0-0.165],g,20);
  box([W-0.1,0.003,0.006],paintMaterial('#7a1f1f',0.9),[0,top-0.002,z0-0.09],g);
  const pitch=0.0235, keys=52, K:any={}, wg=own(new THREE.BoxGeometry(pitch-0.0012,0.02,0.148)), bg=own(new THREE.BoxGeometry(0.0105,0.022,0.095));
  let midi=21;
  const pc=[0,2,3,5,7,8,10]; // from A
  const add=(geo,mat,x,y,z,m)=>{const k=new THREE.Mesh(geo,mat);k.position.set(x,y,z);k.castShadow=k.receiveShadow=true;k.userData.xrGlobalMesh=false;K[m]={mesh:k,y};return k;};
  const list:any[]=[], KW=new THREE.MeshStandardMaterial({color:'#fbf8f1',roughness:.32,emissive:'#8a8578',emissiveIntensity:.35}), KB=new THREE.MeshStandardMaterial({color:'#141417',roughness:.38});
  for (let i=0;i<keys;i++) { const m=21+12*Math.floor(i/7)+pc[i%7], x=(i-25.5)*pitch; list.push(add(wg,KW,x,top-0.01,z0,m)); }
  for (let m=22;m<108;m++) if(!K[m]) { const lo=K[m-1].mesh.position.x, q=m%12, off=({1:-0.0022,3:0.0022,6:-0.003,8:0,10:0.003} as any)[q]||0; list.push(add(bg,KB,lo+pitch/2+off,top+0.004,z0-0.0265,m)); }
  (globalThis as any).__piano={keys:K,list,group:g,top,z0};
  volume('other',[W,0.8,0.36],[0,0.4,0.04],g,0.5);
  return g;
}

`+s.slice(b);
// the piano goes on the back wall under the window, so you face the stage; the desk moves out of the way
s=s.replace("studioPiano(room.against('left', -1.0, 0.6))","studioPiano(room.place(1.5, -2.36))").replace(/const studioDesk = desk\([\s\S]*?taskChair\(room\.place\(1\.1[^\n]*\n/,'').replace("studioDiffuser(room.onWall('left', -1.0, 1.85), 0.8, 6, 3);","");
s=s.replace("floorLamp(room.place(2.15, -2.55), { lit: true });","floorLamp(room.place(0.42, -2.6), { lit: true });");
s=s.replace("wall: '#ede7dd'","wall: '#5f6675'");
s=s.replace('toneMappingExposure = 0.95','toneMappingExposure = 1.2');
s=s.replace('room.finish();',`room.finish();
{ const P=(globalThis as any).__piano; for (const k of P.list) P.group.add(k); P.group.updateWorldMatrix(true,true); }`);
fs.writeFileSync('studio.glts',s);
