// The desk controls and their printing surfaces are actual parts of the scene.
const Desk = (() => {
  const PI = Math.PI, Z = 2.72, Y = 1.02, tilt = -1.125;
  const colors = new Map();
  const basic = color => new THREE.MeshBasicMaterial({ color });
  const clamp = x => Math.max(0, Math.min(x, 1));
  function ease(x) { x=clamp(x); return x*x*(3-2*x); }
  function at(parent, obj, x=0, y=0, z=0) {
    parent.add(obj); obj.position.set(x,y,z); return obj;
  }
  function mesh(parent, geo, color, x,y,z) {
    if(typeof color==='number') {
      if(!colors.has(color)) colors.set(color,new THREE.MeshLambertMaterial({color}));
      color=colors.get(color);
    }
    const part=at(parent,new THREE.Mesh(geo,color),x,y,z);
    part.receiveShadow = part.castShadow = !color.isMeshBasicMaterial;
    return part;
  }
  function box(parent,color,x,y,z,w,h,d,r=0) {
    return mesh(parent, r? new THREE.RoundedBoxGeometry(w,h,d,1,r) : new THREE.BoxGeometry(w,h,d),color,x,y,z);
  }
  function surface(parent,c,x,y,z,w,h) {
    const map = new THREE.CanvasTexture(c.canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=2;
    const mat = new THREE.MeshBasicMaterial({map, alphaTest:.3});
    return mesh(parent,new THREE.PlaneGeometry(w,h),mat,x,y,z);
  }
  function board(scene) {
    const root=at(scene, new THREE.Group(),0,4.82,-2.9);
    const panel=at(root,new THREE.Group());
    panel.rotation.x=-.25;
    for(const side of [-1,1]) {
      box(root,0x212935,side*2.14,3,0,.085,5,.085);
      box(panel,0x435463,side*2.14,1.105,0,.33,.22,.27,.045);
    }
    box(panel,0x14212d,0,0,-.11,6.72,2.32,.43,.13);
    box(panel,0x667581,0,0,.12,6.66,2.24,.15,.065);
    box(panel,0x0c131c,0,0,.19,6.49,2.10,.12,.055);
    const c=Art.canvas(1280,386);
    const face=surface(panel,c,0,0,.254,6.33,1.92);
    let last;
    return (n, pulse, fall, lift) => {
      if (last!==n) {
        Art.counter(c,n,n>=10000);
        face.material.map.needsUpdate=true;
        last=n;
      }
      root.scale.setScalar(1+pulse*.032);
      root.rotation.z=fall*-.32;
      root.position.y=4.99-fall*6+lift;
      root.visible=fall<1;
    };
  }

  function conveyor(scene) {
    const belt=at(scene,new THREE.Group(),0,0,Z);
    box(belt,0x1b2330,0,-.69,0,44,1.08,4.12);
    const c=Art.canvas(512,1024);
    const g=c.createLinearGradient(0,0,0,1024);
    g.addColorStop(0,'#242b32'); g.addColorStop(.4,'#414955'); g.addColorStop(1,'#242c38');
    c.fillStyle=g; c.fillRect(0,0,512,1024);
    for(const x of [0,256]) {
      c.fillStyle='#191f29'; c.fillRect(x,0,9,1024);
      c.fillStyle='#5e646a'; c.fillRect(x+9,2,4,1020);
      for(const y of [90,930]) {
        Art.round(c,x+34,y,16,16,8,'#1c2028');
        Art.round(c,x+36,y+1,12,11,6,'#63696c');
      }
      for(const y of [32,990]) {
        c.beginPath(); c.moveTo(x+92,y); c.lineTo(x+109,y-18); c.lineTo(x+171,y-18);
        c.lineTo(x+154,y); c.lineTo(x+171,y+18); c.lineTo(x+109,y+18);
        c.fillStyle='#f5b952'; c.fill();
      }
    }
    const top=surface(belt,c,0,-.035,0,44,3.95); top.rotation.x=-PI/2;
    const map=top.material.map;
    map.wrapS=THREE.RepeatWrapping; map.repeat.x=22;
    top.material=new THREE.MeshLambertMaterial({map});
    top.receiveShadow=true;
    for(const s of [-1,1]) {
      box(belt,0x536273,0,-.16,s*2.06,44,.36,.19,.034);
      box(belt,0x919698,0,.018,s*2.06,44,.032,.135);
    }
    box(belt,0x323d4c,0,-.63,2.02,44,.70,.17);
    box(belt,0xe09f43,0,-.35,2.109,44,.078,.047);
    for(let i=-9;i<=9;i++) {
      box(belt,0x1d2733,i*1.8,-.75,2.1,1.45,.16,.03,.014);
      box(belt,0x505964,i*1.8,-.83,2.116,1.45,.025,.024);
    }
    return distance => {map.offset.x=distance*.5;};
  }

  function phone(scene) {
    const group=at(scene,new THREE.Group(),0,Y,Z);
    group.rotation.x=tilt;
    box(group,0x182334,0,0,-.03,3.03,4.14,.32,.16);
    box(group,0x97a7af,0,0,.04,3.05,4.14,.19,.092);
    box(group,0x151922,0,0,.108,3.01,4.11,.17,.085);
    box(group,0x738797,1.536,.72,.014,.048,.57,.12,.02);
    for (const y of [.35,.89]) box(group,0x929ea7,-1.531,y,.02,.053,.39,.13,.024);
    const c=Art.canvas(800,1100);
    const face=surface(group,c,0,0,.195,2.80,3.86);
    let key;
    return (x, index, side, reason, demo, dip, drag=0, gameWidth=0) => {
      group.visible = Math.abs(x)<4.755;
      if (!group.visible) return;
      // The phone retracts past the stamp pads before moving sideways on the belt.
      const travel = demo===true ? 0 : Math.abs(x)/4.76;
      const slide = ease(travel/.58);
      const scale = 1-slide*.62;
      const offset = demo===true ? x : Math.sign(x)*2.94*ease((travel-.14)/.69);
      group.scale.setScalar(scale);
      if (gameWidth) group.scale.x *= gameWidth-(gameWidth-1)*slide;
      group.position.set(offset+drag,Y-.082*dip-slide*.59-ease((travel-.65)/.35),Z-slide*1.81);
      group.rotation.x=tilt-.037*dip;
      const next=[index,side,reason,demo,gameWidth].join('/');
      if (next===key) return;
      key=next;
      if (gameWidth) Art.application(c,index,side,gameWidth*1.14);
      else Art.screen(c,index,side,reason,demo);
      face.material.map.needsUpdate=true;
    };
  }
  function stamper(scene, side) {
    const red=side===-1, color=red?0xed382d:0x16b574, dark=red?0x9c1a1b:0x08744c;
    const stand=at(scene,new THREE.Group(),side*2.97,0,Z);
    box(stand,0x121d27,0,.05,.07,2.53,.36,2.66,.10);
    box(stand,0x475567,0,.205,.08,2.49,.19,2.56,.07);
    box(stand,0x212631,0,.3,-.31,2.28,.16,1.57,.068);
    box(stand,dark,0,.355,-.31,2.18,.12,1.46,.05);
    const plaque=at(stand,new THREE.Group(),0,.48,1.15);
    plaque.rotation.x=-.85;
    box(plaque,dark,0,0,0,2.38,.84,.26,.095);
    const c=Art.canvas(740,246);
    Art.round(c,1,1,738,244,32,red?'#d63428':'#00845b',red?'#ff8472':'#4adfa3',15);
    Art.print(c,red?'REJECT':'APPROVE',370-side*67,111,'800 162px Narrow','#fff9ee',502);
    c.translate(370+side*271,122); c.scale(side,1);
    c.strokeStyle='#fff9ee'; c.lineWidth=25; c.lineJoin=c.lineCap='round';
    c.stroke(new Path2D('M-53 0H53M8 -45L53 0L8 45'));
    surface(plaque,c,0,0,.135,2.32,.78);
    const stamp=at(scene,new THREE.Group());
    box(stamp,0x231d22,0,.07,0,2,.14,.98,.04);
    box(stamp,0x973d1a,0,.18,0,2.06,.18,1.08,.05);
    box(stamp,0xe9a24f,0,.30,0,2.1,.21,1.10,.065);
    box(stamp,0xffcd7d,0,.40,0,2.0,.046,1.01,.018);
    const handle=new THREE.MeshPhongMaterial({color,flatShading:true,shininess:27,specular:0x644339});
    function ring(top,bottom,y,h,mat) {
      mesh(stamp,new THREE.CylinderGeometry(top,bottom,h,14),mat,0,y,0);
    }
    ring(.41,.51,.48,.15,dark);
    ring(.27,.41,.62,.15,handle);
    ring(.28,.27,.78,.25,handle);
    ring(.49,.26,1.02,.25,handle);
    ring(.59,.49,1.21,.17,handle);
    ring(.59,.59,1.36,.14,handle);
    ring(.48,.59,1.50,.15,handle);
    const mark=Art.canvas(200,200);
    mark.strokeStyle='#fffbed'; mark.lineCap='round'; mark.lineWidth=28;
    mark.stroke(new Path2D(red?'M49 49L151 151 M49 151L151 49':'M36 99L82 145L161 57'));
    surface(stamp,mark,0,1.578,0,.84,.84).rotation.x=-PI/2;
    const rest=new THREE.Vector3(side*2.97,.4,Z-.31);
    const strike=new THREE.Vector3(0,Y-.04,Z).add(new THREE.Vector3(0,-.65,.205).applyAxisAngle(new THREE.Vector3(1,0,0),tilt));
    return (elapsed, scale, compact, hover, close, portrait) => {
      const t=elapsed/scale;
      const progress=t<0?ease((t+.29)/.29):1-ease((t-.048)/.29);
      const arc=Math.sin(progress*PI);
      const height=1.22*arc;
      const homeX=side*(portrait?1.17:2.97-compact*.43);
      rest.x=stand.position.x=homeX;
      stand.scale.x=portrait?.88:1-.24*compact;
      stand.position.y=portrait?-1.04:0;
      stand.position.z=portrait?5.75:Z;
      rest.y=stand.position.y+.4;
      rest.z=stand.position.z-.31;
      stamp.scale.x=1-.24*compact*(1-progress);
      stamp.position.lerpVectors(rest,strike,progress);
      stamp.position.y+=height+hover*.16*(1-progress);
      stamp.position.z+=arc*.4;
      stamp.rotation.set((tilt+PI/2)*progress,side*.11*progress,-side*.32*arc);
      plaque.position.y=.48+.05*hover;
      plaque.visible=!close;
    };
  }
  // Short, angular ink flecks travel out from a stamp's printing plate.
  function splatter(scene) {
    const c=new THREE.Color();
    const flecks=new THREE.InstancedMesh(new THREE.BoxGeometry(),basic(0xffffff),18);
    scene.add(flecks); flecks.frustumCulled=false;
    const drop=new THREE.Object3D();
    return (t,side)=>{
      flecks.visible=t>=0 && t<.255 && side!==0;
      if(!flecks.visible) return;
      const p=t/.255, spread=1-(1-p)**3;
      for(let i=0;i<18;i++) {
        const s=i%2?1:-1, a=(i*3.57)%1.8-.9;
        const len=(.6+.4*Math.sin(i*11))*.75;
        drop.position.set(s*(.88+spread*(.57+len)*Math.cos(a)),
          .87+Math.sin(p*2.9)*.54+a*.6,3.38-spread*a*1.2);
        drop.rotation.set(.3,a*s,-.35*s+i*.11);
        drop.scale.set((.33+len)*(1-p)*.30,.026+.04*(1-p),.045).multiplyScalar(1-p*p);
        drop.updateMatrix(); flecks.setMatrixAt(i,drop.matrix);
        flecks.setColorAt(i,c.setHex(i%3===1?0xffbe44:side<0?0xf13c24:0x04bc73));
      }
      flecks.instanceMatrix.needsUpdate=flecks.instanceColor.needsUpdate=true;
    };
  }
  return {conveyor,phone,stamper,board,splatter,at,mesh,box,basic,clamp,ease};
})();
