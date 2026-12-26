(()=>{ const s=window.__companion.stage, I=window.__in, d=window.__xr.d;
  const cw=new I.THREE.Vector3().setFromMatrixPosition(I.renderer.xr.getCamera().matrixWorld), off=[cw.x-d.position.x,cw.y-d.position.y,cw.z-d.position.z];
  window.__off=off; console.log('OFF',JSON.stringify(off));
  window.__hands=()=>{ const set=(c,pad,dx,dy,dz,yaw,pitch)=>{ const p=s.drums.padAt(pad); c.position.set(p[0]-off[0]+dx,p[1]-off[1]+dy,p[2]-off[2]+dz);
      const cy=Math.cos(yaw/2),sy=Math.sin(yaw/2),cx=Math.cos(pitch/2),sx=Math.sin(pitch/2); c.quaternion.set(cy*sx,sy*cx,-sy*sx,cy*cx); };
    set(d.controllers.right,2,.17,.17,.24,.55,-.55); set(d.controllers.left,1,-.17,.17,.24,-.55,-.55); };
})()
