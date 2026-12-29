// The shift is the source of truth. The desk animates the last call while the
// next submission is already dealt, with a single time gate for all controls.
function startGame(draw) {
  const get = id => document.getElementById(id);
  const hud = get('hud'), card = get('card'), canvas = get('scene');
  const sound = get('sound'), feedback = get('feedback'), primary = get('primary');
  const stageKey = 'app-review-stage', lock = .48, windup = .098;
  const sec = () => performance.now()/1000;
  const clamp = v => Math.min(1,Math.max(0,v));
  const smooth = v => (v=clamp(v), v*v*(3-2*v));
  const two = n => String(n).padStart(2,'0');
  function readProgress() {
    try {
      const value = Number(localStorage.getItem(stageKey));
      if (Number.isInteger(value) && stages[value]) return value;
    } catch { /* Progress still works in memory. */ }
    return 0;
  }
  let furthest = readProgress();
  let shift, stage, number, phase, began, ended, paused, score, zones, pointer;
  let result, action, impactAt, sounded, clearAt, hover = 0, drag = 0, audible = true;

  let pictureDue = false;

  function setPhase(name) {
    phase = hud.dataset.phase = name;
    card.hidden = !['won','lost','card'].includes(name);
    get('celebrate').hidden = name !== 'clear';
    if (!card.hidden) {
      get('copyStatus').textContent = '';
      get('scoreText').hidden = true;
    }
  }

  function selectStage(n, resume=false) {
    number = n;
    stage = stages[n];
    shift = createShift(n);
    began = sec();
    action = null;
    clearPointer();
    hud.dataset.stage = n;
    setPhase('card');
    get('day').textContent = get('bookDay').textContent = stage.name;
    get('chapter').textContent = 'Shift ' + two(n+1) + ' / 05';
    get('heading').textContent = stage.name;
    get('duration').textContent = stage.duration+' sec';
    get('brief').hidden = false;
    get('report').hidden = get('copy').hidden = get('share').hidden = true;
    get('restart').hidden = !resume;
    primary.textContent = resume ? 'Continue' : 'Start shift';
    const policy = n===3 ? 'Management loves todo apps now.' :
      rules[stage.active.at(-1)].label.replace(/^./,s=>s.toUpperCase())+'.';
    get('policy').textContent = policy;
    get('instructions').textContent = [
      stage.initial+' apps are waiting. Reject rule breakers and approve the rest before time runs out. Three strikes end your shift.',
      stage.initial+' apps are waiting. Keep Monday’s rule. $4.99 is fine.',
      'The first two rules still apply. A location request needs a map in the pitch.',
      'The todo ban is gone. Price and location rules still apply, even to todos.',
      'Survive to the last app. Count AI across the name and pitch. You have 3 seconds per call.'
    ][n];
    get('goal').textContent = n===4 ? 'Survive to the end · 3s per app' : 'Clear the queue · 3 strikes';
    const items = n>=3 ? ['todo', ...stage.active] : stage.active;
    get('rules').replaceChildren(...items.map(id=>{
      const li = document.createElement('li');
      li.dataset.id = id;
      const text = document.createElement(id==='todo' && n>=3 ? 's' : 'span');
      text.textContent = rules[id].label;
      li.append(text);
      return li;
    }));
    get('deadline').hidden = n!==4;
    clearAt = Infinity;
    feedback.dataset.tone = '';
    feedback.classList.remove('long');
    feedback.textContent = '';
    primary.focus({preventScroll:true});
  }

  function begin() {
    if (phase==='won') {
      selectStage(0);
      return;
    }
    if (phase==='lost') selectStage(number);
    if (phase!=='card') return;
    SFX.unlock();
    began = sec();
    setPhase('playing');
    primary.blur();
    feedback.textContent = number===4 ? 'Count AI in the name and pitch.' :
      'Reject rule breakers. Approve the rest.';
    get('announcement').textContent = describe(shift.index);
    refresh();
  }

  function report() {
    const won = shift.status==='won';
    setPhase(won?'won':'lost');
    const accuracy = Math.round(100*shift.correct/Math.max(1,shift.total));
    const label = won?'cleared':'reached';
    score = 'App Review: '+label+' '+stage.name+', '+accuracy+'% accuracy, streak of '+shift.best;
    get('chapter').textContent = 'Shift '+two(number+1)+' · '+stage.name;
    get('duration').textContent = won?'Cleared':'Failed';
    get('heading').textContent = won?'you approved your replacement. happy holidays.':
      shift.cause==='time'?'Time’s up.':'Desk buried.';
    get('outcome').textContent = won ? 'All five shifts cleared.' :
      shift.cause==='time' ? shift.waiting.toLocaleString('en-US')+' still waiting.' :
      shift.last?.final ? 'Your appeal was reviewed. By the app.' :
      'Three strikes. '+submissions[shift.last.index].name+' · '+explain(shift.last);
    get('accuracy').textContent = accuracy+'%';
    get('best').textContent = shift.best;
    get('scoreText').textContent = score;
    get('report').hidden = get('copy').hidden = get('share').hidden = false;
    result = {score, won, accuracy, best: shift.best, day: stage.name, waiting: shift.waiting.toLocaleString('en-US')};
    get('copyStatus').textContent = Share.hint();
    pictureDue = true;
    get('brief').hidden = get('restart').hidden = true;
    primary.textContent = won?'Play again':'Try again';
    primary.focus({preventScroll:true});
  }

  function describe(index) {
    const a = submissions[index];
    return [a.name, a.pitch, weeklyPrice(a), a.permission || 'No permissions'].join('. ');
  }
  function explain(event) {
    if (!event.side) return 'Missed the 3-second deadline.';
    if (event.retry) return 'It reviewed your rejection. Denied.';
    if (event.final) return 'It passed every rule.';
    if (event.broken.length) return 'Reject — '+event.broken.map(id=>rules[id].label).join(' · ');
    const a = submissions[event.index];
    if (number>=3 && rules.todo.breaks(a)) return 'Approve — todos are allowed now.';
    if (a.name==='Not a Todo App') return 'Approve — it’s a weather app.';
    if (a.permission==='Location' && number>=2) return 'Approve — maps may use location.';
    return 'Approve — no rule was broken.';
  }
  function showCall(event, now) {
    clearPointer();
    action = event;
    impactAt = now+(event.side ? windup : 0);
    sounded = false;
    const id = event.broken[0];
    let text;
    if (!event.ok) {
      text = explain(event);
    } else if (event.final) {
      text = 'App Reviewer is processing the queue…';
    } else {
      const jokes = id && rules[id].jokes;
      text = jokes ? jokes[Math.floor(Math.random()*jokes.length)] : 'Approved';
    }
    const lastApp = shift.index===submissions.length-1;
    clearAt = lastApp && !event.final ? now+lock : now+(event.ok?1.15:2.4);
    feedback.dataset.tone = event.ok?'good':'bad';
    const badge = document.createElement('b');
    badge.textContent = event.final && event.ok ? 'Approved' :
      event.ok ? shift.waiting.toLocaleString('en-US')+' left' :
      event.retry ? 'Appeal' : 'Strike '+shift.strikes;
    const note = document.createElement('span');
    if (!event.final) {
      const name = document.createElement('strong');
      name.textContent = submissions[event.index].name+' · ';
      note.append(name);
    }
    note.append(text);
    feedback.classList.toggle('long',note.textContent.length>50);
    feedback.replaceChildren(badge,note);
    get('rules').querySelectorAll('li').forEach(li=>{
      li.classList.toggle('miss', !event.ok && event.broken.includes(li.dataset.id));
    });
    if (shift.status==='playing') {
      get('announcement').textContent = describe(shift.index);
      if (lastApp) get('goal').textContent = event.retry ? 'Last chance · Reject again and lose' : 'Last app · Make the call';
    }
  }

  function finish(now) {
    ended = now;
    SFX.stop();
    clearPointer();
    if (shift.status==='lost') {
      if (shift.cause==='time') {
        action = null;
        feedback.dataset.tone = 'bad';
        feedback.textContent = 'Time’s up.';
      }
      return setPhase('buried');
    }
    if (number===4) {
      get('goal').textContent = 'Processing the queue…';
      return setPhase('spin');
    }
    furthest = Math.max(furthest,readProgress());
    if (number+1>furthest) {
      furthest = number+1;
      try { localStorage.setItem(stageKey, String(furthest)); } catch {}
    }
    setPhase('clear');
  }
  function advance(now) {
    if (phase==='playing') {
      const prev = shift.last;
      shift.tick(now-began);
      if (shift.last && shift.last!==prev) showCall(shift.last, now);
      if (shift.status!=='playing') finish(now);
    }
    if (action && now>=impactAt && !sounded) {
      sounded = true;
      if (action.side) SFX.hit(action.side);
      SFX.verdict(action.ok, shift.status==='won' && phase==='clear');
    }
    if (phase==='playing' && now>=clearAt) {
      clearAt = Infinity;
      feedback.dataset.tone = '';
      feedback.classList.remove('long');
      get('rules').querySelectorAll('.miss').forEach(li=>li.classList.remove('miss'));
      feedback.textContent = shift.index===submissions.length-1
        ? 'Last review. Check every rule.'
        : shift.waiting===1 ? 'Last one.'
        : 'Reject rule breakers. Approve the rest.';
    }
    if (phase==='clear' && now-ended>=1.35) selectStage(number+1);
    if (phase==='buried' && now-ended>=2.05) report();
    if (phase==='spin' && now-ended>=3.35) { SFX.stop(); report(); }
  }

  // Only the short deadline bar moves every frame. Keep the rest of the HUD
  // still between decisions and whole seconds.
  let shownShift, shownCall, shownSeconds;
  function refresh() {
    const deadline = get('deadline');
    if (shownShift!==shift || shownCall!==shift.last) {
      shownShift = shift;
      shownCall = shift.last;
      hud.dataset.index = shift.index;
      get('streak').textContent = shift.streak;
      const strikes = get('strikes');
      strikes.setAttribute('aria-label', shift.strikes+' of 3 strikes');
      [...strikes.children].forEach((x,i)=>x.classList.toggle('used',i<shift.strikes));
      deadline.hidden = number!==4 || shift.index===submissions.length-1;
    }
    const left = Math.max(0,Math.ceil(shift.endsAt-shift.t));
    if (left!==shownSeconds) {
      shownSeconds = left;
      get('time').textContent = Math.floor(left/60)+':'+two(left%60);
      get('time').classList.toggle('urgent',left<=8);
    }
    if (phase==='playing' && !deadline.hidden) {
      const fraction = clamp((shift.deadline-shift.t)/stage.limit);
      deadline.firstElementChild.style.transform = 'scaleX('+fraction+')';
      deadline.classList.toggle('urgent',fraction<.33);
    }
  }

  function decide(side) {
    if (document.hidden || phase!=='playing') return;
    const now = sec();
    advance(now);
    if (phase!=='playing' || (action && now-impactAt < lock-windup-1e-6)) return;
    const event = shift.call(side);
    if (!event) return;
    showCall(event,now);
    if (shift.status!=='playing') finish(now);
    refresh();
  }

  window.addEventListener('keydown', event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const key=event.key.toLowerCase();
    if (!card.hidden) {
      if (key==='arrowright' || ((key==='enter' || key===' ') && !event.target.closest('button'))) {
        event.preventDefault();
        begin();
      }
      return;
    }
    const side=key==='a'||key==='arrowleft'?-1:key==='d'||key==='arrowright'?1:0;
    if (side) { event.preventDefault(); decide(side); }
  });
  function target(event) {
    const over=({x,y,w,h})=>event.clientX>=x && event.clientX<=x+w && event.clientY>=y && event.clientY<=y+h;
    return zones && over(zones.left)?-1:zones && over(zones.right)?1:0;
  }
  function setHover(side) {
    hover=side;
    canvas.style.cursor=side?'pointer':'';
  }
  function clearPointer() {
    pointer=null;
    drag=0;
    setHover(0);
  }
  canvas.addEventListener('pointerdown',e=>{
    if (e.isPrimary && e.button===0 && phase==='playing') {
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,side:target(e)};
      canvas.setPointerCapture(e.pointerId);
      setHover(pointer.side);
    }
  });
  const threshold=()=>Math.max(26,Math.min(68,innerWidth*.09));
  canvas.addEventListener('pointermove',e=>{
    if (!e.isPrimary || phase!=='playing') return;
    if (!pointer) return setHover(target(e));
    if (pointer.id!==e.pointerId) return;
    const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
    drag=Math.abs(dx)>Math.abs(dy)?Math.max(-1,Math.min(1,dx/threshold())):0;
    setHover(Math.abs(drag)>=1?Math.sign(dx):target(e));
  });
  canvas.addEventListener('pointerup',e=>{
    if (pointer?.id!==e.pointerId) return;
    const {x,y,side}=pointer;
    clearPointer();
    const dx=e.clientX-x,dy=e.clientY-y;
    if (Math.abs(dx)>=threshold() && Math.abs(dx)>Math.abs(dy)) decide(Math.sign(dx));
    else if (side && side===target(e) && Math.abs(dy)<threshold()) decide(side);
  });
  for (const type of ['pointercancel','lostpointercapture','pointerleave']) {
    canvas.addEventListener(type,()=>clearPointer());
  }
  let cardTouch;
  card.addEventListener('pointerdown',e=>{
    cardTouch=e.isPrimary && !e.target.closest('#scoreText,#copy,#share,#restart') ? {x:e.clientX,y:e.clientY}:null;
  });
  card.addEventListener('pointerup',e=>{
    if (!cardTouch) return;
    const dx=e.clientX-cardTouch.x,dy=e.clientY-cardTouch.y;
    cardTouch=null;
    if (dx>threshold() && dx>Math.abs(dy)) begin();
  });
  primary.addEventListener('click',begin);
  get('restart').addEventListener('click',()=>selectStage(0));
  sound.addEventListener('click',()=>{
    audible = !audible;
    sound.setAttribute('aria-pressed',String(audible));
    SFX.mute(!audible);
    if (audible) SFX.unlock();
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      paused=sec();
      advance(paused);
      clearPointer();
      SFX.stop();
    } else if (paused!=null) {
      const gap=sec()-paused;
      began+=gap;
      clearAt+=gap;
      if (action) impactAt+=gap;
      if (ended!=null) ended+=gap;
      paused=null;
    }
  });
  const copy=get('copy'), status=get('copyStatus'), ending=get('report');
  get('share').addEventListener('click', async () => {
    const shared = result, message = await Share.open(shared);
    if (message && result===shared && !card.hidden) status.textContent = message;
  });
  copy.addEventListener('click', async () => {
    if (await Share.copy()) {
      status.textContent = 'Picture copied. Paste it under any post.';
      return;
    }
    try {
      await navigator.clipboard.writeText(score);
    } catch {
      // Some local file contexts disallow the asynchronous clipboard API.
      const field = document.createElement('textarea');
      field.value = score;
      field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      ending.append(field);
      field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      field.remove();
      copy.focus({preventScroll: true});
      if (!copied) {
        get('scoreText').hidden = false;
        status.textContent = 'Select the score above to copy it.';
        return;
      }
    }
    status.textContent = 'Score copied!';
  });

  function frame() {
    if (!document.hidden) {
      const now=sec();
      advance(now);
      refresh();
      const age=now-ended;
      const elapsed=action?now-impactAt:10;
      const swap=phase==='playing' && action && elapsed<lock-windup;
      const move=swap?smooth((elapsed-.17)/(lock-windup-.17)):0;
      const hold=phase==='buried'||phase==='clear'||phase==='spin';
      const spin=phase==='spin'?smooth((age-.16)/2.10):0;
      const pending=action?.final && phase==='spin'?Math.ceil(action.cleared*(1-spin)):shift.waiting;
      if (phase==='playing') SFX.update(shift.t, Math.min(1,number*.16+shift.t/stage.duration*.36));
      if (phase==='spin') SFX.spin(spin);
      const index=(swap||hold) && action?action.index:shift.index;
      zones=draw({
        phase, stageIndex:number, t:shift.t, duration:stage.duration, age:hold?age:0,
        waiting:pending, playing:phase==='playing', index, next:shift.index, move,
        side:(swap||hold) && action?action.side:0, elapsed,
        drag,hover,spin, scale:.34, reason:0, strikes:shift.strikes
      });
      // Wait for the result to be on the desk before taking its picture.
      if (pictureDue && !card.hidden) { pictureDue=false; Share.prepare(result); }
    }
    requestAnimationFrame(frame);
  }
  selectStage(furthest,furthest>0);
  frame();
}

function weeklyPrice(app) {
  return app.cents ? '$'+(app.cents/100).toFixed(2)+'/week' : 'Free';
}
