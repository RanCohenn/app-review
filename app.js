(async () => {
  const query = new URLSearchParams(location.search);
  const trailer = query.get('trailer')==='1', capture = trailer && query.get('capture')==='1';
  document.body.classList.toggle('trailer', trailer);
  await Promise.all(['800 50px Narrow','800 50px Barlow','700 50px Barlow','700 20px Mono'].map(font=>document.fonts.load(font)));
  const {ease,clamp}=Desk;
  const mix=(a,b,p)=>a+(b-a)*p;
  const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('scene'),antialias:true,preserveDrawingBuffer:capture});
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x354759);
  scene.fog=new THREE.Fog(0x354759,19,46);
  const camera=new THREE.PerspectiveCamera(32,1,.12,80);
  let viewW=innerWidth, viewH=innerHeight;
  function resize() {
    const w=viewW=innerWidth, h=viewH=innerHeight;
    const density=Math.min(devicePixelRatio,2,1700/Math.max(w,h));
    renderer.setSize(trailer?1080:w*density,trailer?1080:h*density,false);
    camera.aspect=trailer?1:w/h;
    camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener('resize',resize);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.BasicShadowMap;
  const key=Desk.at(scene,new THREE.DirectionalLight(0xffedd0,2),-4,9,6);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.2,far:21});
  key.shadow.normalBias=.018; key.shadow.bias=-.00022;
  Desk.at(scene,new THREE.HemisphereLight(0xdae8ff,0xcaa189,1.3));
  Desk.at(scene,new THREE.DirectionalLight(0xb1e9ff,1.35),3,5,-5);
  Desk.at(scene,new THREE.PointLight(0xffab50,14,6),-2.3,2.6,.3);
  const office=makeOffice(), reviewer=makeReviewer(), sign=makeSign();
  scene.add(office,reviewer.group,sign.group);
  const belt=Desk.conveyor(scene), board=Desk.board(scene), swarm=makeBacklog(scene);
  const left=Desk.stamper(scene,-1),right=Desk.stamper(scene,1);
  const primary=Desk.phone(scene), next=Desk.phone(scene), splatter=Desk.splatter(scene);
  // Keep the eye on the lit desk. This pass is also in the captured frames.
  const vignette=new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
    vertexShader:'varying vec2 p; void main(){p=position.xy; gl_Position=vec4(p,0.,1.);}',
    fragmentShader:'varying vec2 p; void main(){gl_FragColor=vec4(.012,.025,.053,.235*smoothstep(.46,2.1,dot(p,p)));}',
    transparent:true, depthTest:false, depthWrite:false
  }));
  vignette.frustumCulled=false; vignette.renderOrder=100;
  scene.add(vignette);
  const aim=new THREE.Vector3();
  function shot(x,y,z,tx,ty,tz,fov,shake=0,roll=0) {
    camera.position.set(x,y,z);
    aim.set(tx,ty,tz);
    camera.lookAt(aim);
    camera.translateX(shake*.49);
    camera.translateY(shake);
    camera.rotateZ(roll+shake*.06);
    camera.fov=fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const distance=camera.position.distanceTo(aim);
    scene.fog.near=distance+2; scene.fog.far=distance+23;
  }
  let lastState;
  function draw(state) {
    lastState=state;
    const {t,elapsed,side,index,reason,move,waiting}=state;
    const portrait=!trailer && camera.aspect<=1.2;
    const compact=trailer?0:clamp((1-camera.aspect)*4);
    const brief=state.phase==='card'||state.phase==='won'||state.phase==='lost';
    const losing=state.phase==='buried'||state.phase==='lost';
    const relaxed=state.phase==='won'?1:ease(((state.spin||0)-.72)/.28);
    const cascade=trailer?t:losing?Math.min(17.97,12+3.3*(brief?2:state.age)):0;
    const panic=trailer?ease((t-11)/4):losing?1:state.playing?.18*state.strikes+.2*t/state.duration:0;
    const sink=ease((cascade-16.62)/1.25);
    const scaled=elapsed/(state.scale||1);
    const impact=side && scaled>=0?Math.exp(-scaled*13):0;
    const shake=impact*Math.cos(scaled*62)*.115;
    const close=trailer&&t<8, final=trailer&&t>=18;
    const distance=trailer?Math.min(18,t)*1.75+Math.pow(clamp((t-12)/6),2)*72:
      (t+.5*t*t/state.duration)*(1.3+1.1*state.stageIndex)+(losing?cascade*3:state.spin*5);
    const look=trailer?ease((t-8.19)/.59)*(1-ease((t-11.78)/.52)):losing?ease(state.age/.4):.24*relaxed;
    const phase=trailer?Math.min(18,t):brief?performance.now()*.001:t+state.age;

    reviewer.pose(phase,look,panic,impact,side,sink);
    if (!trailer) reviewer.group.rotation.x=-.30*relaxed;
    const stepTime=t<10.97?t-9.95:t-10.97;
    const pulse=trailer&&stepTime>=0?Math.sin(20*stepTime)*Math.exp(-stepTime*8):0;
    const bounce=state.phase==='clear'?Math.sin(14*state.age)*Math.exp(-3.5*state.age)*4:
      !trailer && elapsed>=0 && elapsed<.26 ? 1.13*Math.sin(Math.PI*elapsed/.26):0;
    board(waiting,pulse+bounce,ease((cascade-17.12)/.74),trailer?1.21*(1-ease((t-8.65)/1.0)):0);
    belt(distance);
    swarm(distance,cascade);
    left(side===-1?elapsed:10,state.scale||.59,compact,state.hover===-1?1:0,close,portrait);
    right(side===1?elapsed:10,state.scale||.59,compact,state.hover===1?1:0,close,portrait);
    splatter(scaled,side);
    const mode=trailer&&t>=8?'rush':close;
    const shift=move*4.76;
    const gameWidth=trailer?0:portrait?1.63:1.06;
    primary(brief&&portrait?4.76:-shift,index,elapsed>=0?side:0,reason,mode,impact,(state.drag||0)*.22,gameWidth);
    next(4.76-shift,state.next,0,0,mode,0,0,gameWidth);
    sign.group.visible=final;
    if(final) {
      sign.group.position.set(0,4.54,1.67);
      sign.pose(t);
    }
    if(close) {
      const drift=t/8, zoom=Math.cos(t*Math.PI);
      shot(-.31+.62*drift,9.09+.09*zoom,7.58,0,1.11,2.79,29.8,shake,-.028+.059*drift);
    } else if (trailer && t<12) {
      const pull=ease((t-8.61)/1.07);
      shot(mix(-.66,0,pull),mix(4.14,7.85,pull),mix(5.47,10.87,pull),
        0,mix(2.47,4.04,pull),mix(-.9,-1.45,pull),mix(32,33,pull)-.38*(t-8),pulse*.075);
    } else if(final) {
      const pull=ease((t-18)/2.5);
      shot(.2*(1-pull),8.47,12.3,0,6.36,1.66,37.6-2*pull);
    } else if(trailer) {
      const pull=ease((t-12)/6);
      shot(-.62+1.18*pull,10.22+pull*1.5,15.7+pull*1.2,0,2.06+.32*pull,.32,33,shake*.68);
    } else {
      const reserved=viewH<746||viewW<366?209:256;
      const span=portrait?Math.max(brief?15.7:13.35*viewH/Math.max(280,viewH-reserved),7.4/camera.aspect):
        Math.max(camera.aspect<1.4?12.1:11.25,9.14/camera.aspect);
      const fov=2*Math.atan(span/34.9)*180/Math.PI;
      const offsetY=portrait?(brief?.024:.049):0;
      camera.setViewOffset(viewW,viewH,brief&&!portrait?-viewW*.155:0,-viewH*offsetY,viewW,viewH);
      shot(0,10.1,15.15,0,portrait?.55:camera.aspect<1.4?2.19:1.90,.27,fov,shake*.62);
    }
    renderer.render(scene,camera);
    if (!trailer) {
      const area=s=>{
        const pos=(portrait?new THREE.Vector3(s*1.17,-.21,5.99):new THREE.Vector3(s*(2.97-compact*.43),.83,2.85)).project(camera);
        const width=portrait?viewH*3.1/(2*Math.tan(camera.fov*Math.PI/360)*17):viewH*.31*(1-.16*compact)*31/camera.fov;
        return {x:(pos.x+1)*viewW*.5-width/2,y:(1-pos.y)*viewH*.5-width*.57,w:width,h:width*1.14};
      };
      return {left:area(-1),right:area(1)};
    }
  }
  function renderFrame(frame) {
    const t=frame/60;
    const i=Math.max(0,trailerHits.findLastIndex((h,i)=>t>=h.t-(i<5?.27:.34*(h.t-trailerHits[i-1].t))));
    const hit=trailerHits[i], following=trailerHits[i+1];
    const elapsed=t-hit.t;
    let move=0;
    if(following) {
      const span=following.t-hit.t;
      move=hit.index<4?ease((elapsed-1.29)/.44):ease((elapsed/span-.35)/.31);
    }
    const scale=i<5?1:(hit.t-trailerHits[i-1].t)*1.15;
    draw({...hit,scale,t,elapsed,move,next:following?.index??0,
      waiting:t<9.95?12:t<10.97?480:48000+Math.round(Math.max(0,Math.min(t,18)-12)**2*973)});
  }
  window.renderFrame=renderFrame;
  // Redraw the current moment at a fixed size, copy it, then put the view back.
  window.captureScene=(w,h)=>{
    const copy=document.createElement('canvas');
    copy.width=w; copy.height=h;
    viewW=w; viewH=h;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    draw(lastState);
    copy.getContext('2d').drawImage(renderer.domElement,0,0,w,h);
    resize(); draw(lastState);
    return copy;
  };
  if(trailer) {
    renderFrame(0);
    if(!capture) {
      let start=performance.now();
      SFX.unlock();
      function play(now) {
        const frame=Math.max(0,Math.min(1319,Math.floor((now-start)*.06)));
        renderFrame(frame); SFX.trailer(frame/60);
        if(frame<1319) requestAnimationFrame(play);
      }
      document.addEventListener('pointerdown',()=>{
        SFX.unlock();
        if(performance.now()-start>=22000) { start=performance.now(); requestAnimationFrame(play); }
      });
      requestAnimationFrame(play);
    }
  } else {
    document.getElementById('hud').hidden=false;
    startGame(draw);
  }
  window.ready=true;
})();
