// Physical cues only. The browser and the WAV writer use the same 48 kHz samples.
const SFX = ((Math) => {
  const rate = 48000, tau = Math.PI * 2;
  const samples = seconds => Math.round(seconds * rate);
  const track = seconds => new Float32Array(samples(seconds));
  const clamp = x => Math.min(1, Math.max(0,x));
  function random(seed) {
    return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
  }

  // Damped wood, plastic and metal resonances. A falling pitch gives the stamp weight.
  function ring(dst, at, hz, decay, level, drop=0) {
    const start = samples(at), end = Math.min(dst.length, start+samples(7*decay));
    const fade = Math.exp(-1/(rate*decay)), fall = Math.exp(-1/(rate*.012));
    let phase=0;
    for(let i=start;i<end;i++) {
      phase += tau*(hz+drop)/rate;
      dst[i] += level*Math.sin(phase);
      level *= fade;
      drop *= fall;
    }
  }

  // Filtered noise for the contact patch, the shaft rubbing and the pass through air.
  function scuff(dst, rand, at, rise, decay, level, low, high) {
    let air=0, base=0;
    const start=samples(at), peak=start+samples(rise);
    const end=Math.min(dst.length,peak+samples(7*decay)), fade=Math.exp(-1/(rate*decay));
    for(let i=start;i<end;i++) {
      air += high*(2*rand()-1-air);
      base += low*(air-base);
      dst[i] += (air-base)*level*(i<peak ? (i-start)/(peak-start) : 1);
      if(i>=peak) level *= fade;
    }
  }

  function build() {
    const rand=random(6597);
    const motor=track(1), press=track(.51), tap=track(.16), switcher=track(.23), swipe=track(.19);
    let slow=0, fast=0;
    for(let i=0;i<rate;i++) {
      const p=tau*i/rate, rotor=73*p+.13*Math.sin(6*p);
      fast += .22*(rand()*2-1-fast);
      slow += .04*(fast-slow);
      const drive=.028*Math.sin(rotor)+.017*Math.sin(2*rotor)+.01*Math.sin(5*rotor+.8);
      motor[i] = drive*(1+.13*Math.sin(7*p))+.006*Math.sin(711*p+.6*Math.sin(3*p))
        +.06*(fast-slow)*Math.min(1,i/128,(rate-i-1)/128);
    }
    for(let j=0;j<6;j++) {
      const t=j/6+.01;
      ring(motor,t,321,.009,.032,42);
      scuff(motor,rand,t,.001,.012,.057,.025,.35);
      ring(motor,t+.018,517,.006,.022);
    }

    // Rubber slap, desk resonance, block and then a smaller, loose rebound.
    ring(press,0,68,.077,.65,176);
    ring(press,0,153,.048,.35,112);
    ring(press,.001,326,.035,.38,27);
    ring(press,.003,583,.016,.29,39);
    ring(press,0,1383,.012,.17);
    scuff(press,rand,0,.0008,.009,.86,.08,.82);
    scuff(press,rand,.001,.002,.049,.38,.008,.13);
    ring(press,.029,257,.023,.16,28);
    ring(press,.104,426,.022,.12,38);
    ring(press,.105,1070,.011,.11);
    scuff(press,rand,.104,.001,.007,.24,.04,.53);
    scuff(press,rand,.154,.018,.025,.16,.03,.24);

    ring(tap,0,297,.022,.36,108);
    ring(tap,.001,735,.014,.33);
    ring(tap,0,2250,.008,.16);
    scuff(tap,rand,0,.0007,.01,.52,.06,.65);
    ring(tap,.033,1179,.01,.13);
    scuff(tap,rand,.032,.001,.008,.18,.09,.61);

    for(const t of [0,.037,.059]) {
      ring(switcher,t,465,.021,.22,101);
      ring(switcher,t,1704,.014,.14);
      scuff(switcher,rand,t,.001,.009,.35,.07,.8);
    }
    scuff(swipe,rand,0,.092,.014,.34,.014,.154);
    return {motor, press, tap, switcher, swipe};
  }

  let bank;
  function render() {
    const {motor,press,tap,switcher,swipe}=bank ??= build();
    const left=track(22), right=track(22), end=samples(18), rand=random(8342);
    function add(clip,t,gain,pan=0,pitch=1) {
      const start=samples(t), length=Math.min(Math.floor((clip.length-1)/pitch),end-start);
      const l=gain*Math.sqrt(1-pan), r=gain*Math.sqrt(1+pan);
      for(let i=0;i<length;i++) {
        const p=i*pitch, j=Math.floor(p);
        const value=clip[j]+(p-j)*(clip[j+1]-clip[j]);
        left[start+i] += value*l;
        right[start+i] += value*r;
      }
    }

    // The belt keeps crawling during the glance up, then races out of control.
    let pos=0;
    for(let i=0;i<end;i++) {
      const t=i/rate, speed=clamp((t-11.8)/6.2), distance=clamp((t-8)/1.5)-clamp((t-11.3)/.7);
      const j=Math.floor(pos);
      const drive=motor[j]+(pos-j)*(motor[(j+1)%rate]-motor[j]);
      const value=drive*(1.11-.39*distance+.91*speed);
      left[i]=value;
      right[i]=value*.94;
      pos += .94+.11*clamp(t/8)+1.48*speed*speed;
      if(pos>=rate) pos-=rate;
    }

    for(const {t,side} of trailerHits) {
      const pitch=(side>0?1.06:.96)+.055*(rand()-.5);
      const weight=t<8 ? 1.12 : .89;
      add(swipe,t-.097,.83,side*.36);
      add(press,t,weight,side*.14,pitch);
      add(press,t+.032,.092,-side*.54,pitch*.96);
      add(press,t+.069,.052,side*.47,pitch*1.02);
    }
    for(const t of [1.73,3.73,5.73,7.73]) {
      add(swipe,t-.11,.65,.34,.72);
      add(tap,t,.39,-.18,.85+.2*rand());
    }
    for(const t of [9.95,10.97]) {
      add(switcher,t,.94,0,t<10 ? 1 : .84);
      add(tap,t+.053,.49,.15,.76);
    }
    for(let t=12.04;t<18;) {
      const rush=(t-12)/6;
      add(tap,t,(.22+.32*rand())*(.67+.69*rush),rand()*1.34-.67,.61+.95*rand());
      t += (.55+rand())/(5+64*rush*rush);
    }

    // Soft-limit overlapping hits and leave headroom for AAC transient overshoot.
    function limit(v) {
      const x = Math.max(-3,Math.min(3,v*1.62));
      return x*(27+x*x)/(27+9*x*x);
    }
    // Short fades retain the abrupt stop without a click. The final four seconds stay zero.
    for(let i=0;i<end;i++) {
      const gain=.63*Math.min(1,i/240,(end-i-1)/240);
      left[i]=gain*limit(left[i]);
      right[i]=gain*limit(right[i]);
    }
    return [left,right];
  }

  let ctx, output, muted=false, motor, film, soundtrack, origin=0, nextTap=0;
  const voices=new Set(), buffers=new Map();
  function unlock() {
    if(!ctx) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if(!Audio) return;
      ctx=new Audio({latencyHint:'interactive'});
      output=ctx.createGain();
      output.gain.value=muted ? 0 : 1;
      output.connect(ctx.destination);
    }
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
  }
  function mute(value) {
    muted=value;
    if(ctx) output.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.006);
  }
  function buffer(channels) {
    const b=ctx.createBuffer(channels.length,channels[0].length,rate);
    channels.forEach((data,i)=>b.copyToChannel(data,i));
    return b;
  }
  function voice(name,volume,pitch,pan) {
    bank ??= build();
    if(!buffers.has(name)) buffers.set(name,buffer([bank[name]]));
    const src=ctx.createBufferSource(), level=ctx.createGain(), stereo=ctx.createStereoPanner();
    src.buffer=buffers.get(name);
    src.loop=name==='motor';
    src.playbackRate.value=pitch;
    stereo.pan.value=pan;
    level.gain.value=volume;
    src.connect(level).connect(stereo).connect(output);
    src.onended=()=>voices.delete(src);
    voices.add(src);
    src.start();
    return {src,level};
  }
  function update(t,speed) {
    if(!ctx) return;
    motor ??= voice('motor',0,1,0);
    motor.src.playbackRate.setTargetAtTime(.94+speed*1.45,ctx.currentTime,.08);
    motor.level.gain.setTargetAtTime(1.42+speed,ctx.currentTime,.07);
    if(t>=nextTap) {
      nextTap=t+(.6+Math.random()*.8)/(1+20*speed*speed);
      voice('tap',.17+.18*speed,.77+Math.random()*.58,Math.random()-.5);
    }
  }
  function hit(side) {
    if(ctx) voice('press',.59,(side>0?1.04:.94)+Math.random()*.045,side*.15);
  }
  function stop() {
    for(const s of voices) s.stop();
    voices.clear();
    film?.stop();
    film=motor=null;
    nextTap=0;
  }
  function trailer(t) {
    if(!ctx) return;
    if(t>=18) {
      if(film) stop();
      return;
    }
    if(film && Math.abs(ctx.currentTime-origin-t)<.12) return;
    if(film || motor) stop();
    const start=ctx.currentTime;
    soundtrack ??= buffer(render());
    film=ctx.createBufferSource();
    film.buffer=soundtrack;
    film.connect(output);
    origin=start-t;
    film.start(0,Math.max(0,ctx.currentTime-origin));
  }
  function verdict(ok, clear) {
    if(!ctx) return;
    if (!ok) voice('switcher',.73,.41,0);
    if (clear) voice('switcher',.75,1.59,0);
  }
  let tooth=0;
  function spin(fraction) {
    if(!ctx) return;
    const position = Math.floor(48*fraction);
    if (position!==tooth) voice('switcher',position===48?.8:.19,position===48?1.6:1.1-fraction*.52,0);
    tooth=position;
  }
  return {unlock,mute,update,hit,stop,trailer,render,verdict,spin};
})(Math);
