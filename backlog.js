// Deterministic flights. The same heap can be sampled at any time, even backwards.
function makeBacklog(scene) {
  let seed=496;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const {clamp}=Desk;
  const heap=[];
  for(let layer=0;layer<10;layer++) {
    for(let row=-2;row<=3;row++) {
      for(let col=-6;col<=6;col++) {
        const x=col*1.12+(rand()-.5)*.72;
        const z=row*1.23+1.52+(rand()-.5)*.74;
        const y=.18+.44*layer+.25*rand();
        const top=4.62-.085*x*x-.28*(z-1.55)**2+rand()*.55;
        if (y>top) continue;
        // In the first few seconds the backlog forms on the edges of the desk.
        let land=14.3+.62*layer+.44*rand()-.51*Math.abs(x);
        if(Math.abs(x)<2.2 && z>.2) land=Math.max(land,17+rand()+layer*.15);
        heap.push({x,y,z,land,rx:-1.35+(rand()-.5)*1.27,ry:rand()*.85-.42,rz:rand()*6.28,
          dx:rand()*5+3.4,rz0:rand()*8-4,ry0:rand()*6-3,rx0:rand()*7-3.5,
          jump:rand()*4+.45, flight:rand()*.47+.58,scale:rand()*.35+.85 });
      }
    }
  }
  heap.sort((a,b)=>a.land-b.land);
  heap.forEach((p,i)=>p.land=13.4+4.32*Math.pow(i/heap.length,.43));

  // One instanced, bevelled handset mesh. Each batch has its own screen graphic.
  const vertices=[],uv=[],colors=[];
  function corner(i,w,h,r,d) {
    const corner=[ [w-r,h],[w,h-r],[w,-h+r],[w-r,-h],[-w+r,-h],[-w,-h+r],[-w,h-r],[-w+r,h] ][i%8];
    return [...corner,d];
  }
  function tri(a,b,c,paint) {
    const col=new THREE.Color(paint);
    for(const p of [a,b,c]) {
      colors.push(col.r,col.g,col.b);
      vertices.push(...p);
      if(paint===0xffffff) uv.push(.5+p[0]/.81,.5+p[1]/1.475);
      else uv.push(.005,.005);
    }
  }
  const levels=[[.4,.73,.07,-.105],[.46,.79,.08,-.06],[.46,.79,.08,.065],
    [.435,.765,.075,.101],[.39,.715,.06,.105]];
  for(let i=0;i<8;i++) {
    const ring=levels.map(p=>[corner(i,...p),corner(i+1,...p)]);
    tri([0,0,-.105],...ring[0],0x344253);
    for(let j=1;j<levels.length;j++) {
      const [a,b]=ring[j-1], [c,d]=ring[j], color=[0,0x232936,0x617082,0x202937,0x0f1723][j];
      tri(a,c,b,color); tri(b,c,d,color);
    }
    tri([0,0,.105],ring[4][1],ring[4][0],0xffffff);
  }
  const geom=new THREE.BufferGeometry();
  for(const [attr,data,n] of [['position',vertices,3],['uv',uv,2],['color',colors,3]])
    geom.setAttribute(attr,new THREE.Float32BufferAttribute(data,n));
  geom.computeVertexNormals();
  const sets=[0,1,2,3,6,10,13,28].map((idx,i)=>{
    const c=Art.canvas(128,232);
    c.fillStyle=['#d3e2e4','#9bbacb','#f2dbb7','#b0c1c6'][i%4]; c.fillRect(0,0,128,232);
    Art.icon(c,apps[idx],64,83,74);
    for(const [y,w] of [[19,40],[144,74],[162,54],[215,32]]) Art.round(c,64-w/2,y,w,7,4,'#415267');
    c.fillStyle='#fff'; c.fillRect(0,229,3,3);
    const map=new THREE.CanvasTexture(c.canvas); map.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.MeshLambertMaterial({map,vertexColors:true});
    const batch=new THREE.InstancedMesh(geom,m,128);
    batch.castShadow=true; batch.frustumCulled=false; scene.add(batch);
    return batch;
  });
  const dummy=new THREE.Object3D();
  function put(id,x,y,z,rx,ry,rz,scale) {
    const batch=sets[id%sets.length];
    dummy.position.set(x,y,z); dummy.rotation.set(rx,ry,rz);
    dummy.scale.setScalar(scale); dummy.updateMatrix();
    batch.setMatrixAt(batch.count++,dummy.matrix);
  }
  return function update(distance,t) {
    sets.forEach(b=>b.count=0);
    if(t<18) {
      for(let i=0;i<16;i++) {
        const x=(i*1.46+2400*1.46-distance)%(16*1.46)-11.68;
        if(Math.abs(x)<2.35) continue;
        put(i,x,.155,2.55,-1.55,0,.12*Math.sin(i*42),1.25);
      }
    }
    if(t>12) {
      for(let i=heap.length-1;i>=0;i--) {
        const p=heap[i], u=(p.land-t)/p.flight;
        if(u>1 || (t>17.99 && (p.y<2.3 || Math.abs(p.x)>5))) continue;
        const a=clamp(u);
        const bounce=u>0?0:.17*Math.sin(Math.PI*clamp(-u*3));
        put(i,p.x+a*p.dx,
          p.y+4*a*(1-a)*p.jump+a*(.8-p.y)+bounce,
          p.z+(2.5-p.z)*a,
          p.rx+p.rx0*a,p.ry+p.ry0*a,p.rz+p.rz0*a,p.scale);
      }
    }
    sets.forEach(b=>b.instanceMatrix.needsUpdate=true);
  };
}

