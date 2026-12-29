// Only the pitch says what the app actually does. Titles can lie.
const rules = {
  todo: {
    label: 'no todo apps',
    breaks: app => /\bto-?dos?\b/i.test(app.pitch),
    jokes: ['cross this off your list', 'one less thing to do', 'we have a list already']
  },
  price: {
    label: 'nothing over $4.99 a week',
    breaks: app => app.cents > 499,
    jokes: ['that’s our whole budget', 'per week? for this?', 'we checked the decimal']
  },
  location: {
    label: 'only maps can ask for your location',
    breaks: app => app.permission === 'Location' && !/\bmaps?\b/i.test(app.pitch),
    jokes: ['we’re at work. why?', 'you’re no map', 'our desk hasn’t moved']
  },
  ai: {
    label: 'no app may say AI twice',
    breaks: app => (`${app.name} ${app.pitch}`.match(/\bAI\b/gi) || []).length >= 2,
    jokes: ['you lost us at the second AI', 'one AI was plenty', 'please delete one AI']
  }
};

const stages = [
  {
    name: 'Monday', active: ['todo'], duration: 40, initial: 16,
    examples: ['Todo', "Todon't", 'Not a Todo App']
  },
  {
    name: 'Tuesday', active: ['todo', 'price'], duration: 43, initial: 18,
    examples: ['Flashlight', 'Flashlight Pro', 'Desk Drawer', 'Clock Deluxe']
  },
  {
    name: 'Wednesday', active: ['todo', 'price', 'location'], duration: 46, initial: 20,
    examples: ['Local Addition', 'Scenic Detour', 'Loud Library']
  },
  {
    name: 'Thursday', active: ['price', 'location'], duration: 48, initial: 22,
    examples: ['Todo', 'Todo 2', 'Home Duties']
  },
  {
    name: 'December 24', active: ['price', 'location', 'ai'], duration: 40, initial: 48000,
    examples: ['AI Butler', 'Green Thumb AI', 'AI Reminder'], limit: 3
  }
];

function judge(app, stageIndex) {
  return stages[stageIndex].active.filter(id => rules[id].breaks(app));
}

// Put each day's examples in the first seven. Deal without replacement,
// sampling both verdicts equally even when the catalog skews heavily legal.
function shiftDeck(stageIndex, random) {
  const {examples} = stages[stageIndex];
  const opening = [], accept = [], reject = [];
  for (let i = 0; i < submissions.length - 1; i++) {
    const app = submissions[i];
    if (examples.includes(app.name)) opening.push(i);
    else if (judge(app, stageIndex).length) reject.push(i);
    else accept.push(i);
  }
  function take(pile) {
    return pile.splice(Math.floor(random() * pile.length), 1)[0];
  }
  function draw() {
    if (!accept.length) return take(reject);
    if (!reject.length) return take(accept);
    return take(random() < .5 ? accept : reject);
  }
  while (opening.length < 7) opening.push(draw());
  // The same first app gets opposite verdicts on Monday and Thursday.
  const deck = examples[0] === 'Todo' ? [opening.shift()] : [];
  while (opening.length) deck.push(take(opening));
  while (accept.length || reject.length) deck.push(draw());
  return deck;
}

function createShift(stageIndex, random = Math.random) {
  const stage = stages[stageIndex], reviewer = submissions.length - 1;
  const deck = shiftDeck(stageIndex, random);
  const shift = {
    stageIndex, waiting: stage.initial, t: 0, index: deck.shift(), next: deck.shift(),
    streak: 0, best: 0, strikes: 0, correct: 0, total: 0, status: 'playing', cause: '',
    deadline: stage.limit || stage.duration, endsAt: stage.duration, last: null,
    tick, call
  };
  function lose(cause) {
    shift.status = 'lost';
    shift.cause = cause;
  }
  function advance(t) {
    if (stage.limit && shift.index !== reviewer && t >= stage.duration - 6) shift.next = reviewer;
    shift.t = t;
  }
  // A slow frame can cross more than one deadline. Process each in order.
  function tick(t) {
    if (shift.status !== 'playing' || t <= shift.t) return;
    while (t >= shift.deadline) {
      advance(shift.deadline);
      if (shift.deadline === shift.endsAt) return lose('time');
      decide(0);
      if (shift.status !== 'playing') return;
    }
    advance(t);
  }
  function call(side) {
    if (shift.status !== 'playing' || (side !== -1 && side !== 1)) return null;
    return decide(side);
  }
  function decide(side) {
    const {index} = shift, final = !!stage.limit && index === reviewer;
    const broken = judge(submissions[index], stageIndex);
    const ok = side === (broken.length ? -1 : 1);
    const retry = final && !ok && !shift.last?.retry;
    // One app leaves the queue per decision, right or wrong. Only the last app
    // clears the rest, and a rejected appeal puts it straight back.
    const cleared = !final ? 1 : ok ? shift.waiting : 0;
    shift.waiting -= cleared;
    shift.total++;
    if (ok) {
      shift.correct++;
      shift.streak++;
      shift.best = Math.max(shift.best, shift.streak);
    } else {
      shift.streak = 0;
      if (retry) {
        // A first rejection gets one appeal, even on the last strike or second.
        shift.strikes = Math.min(2, shift.strikes + 1);
        shift.endsAt = Math.max(shift.endsAt, shift.t + stage.limit);
      } else {
        shift.strikes = final ? 3 : shift.strikes + 1;
      }
    }
    shift.last = {side, index, broken, ok, cleared, final, retry};
    if (shift.strikes >= 3) lose('strikes');
    else if (!shift.waiting) shift.status = 'won';
    else {
      shift.index = shift.next;
      if (shift.index === reviewer) {
        shift.deadline = shift.endsAt;
      } else {
        if (!deck.length) deck.push(...shiftDeck(stageIndex, random));
        shift.next = deck.shift();
        if (stage.limit) shift.deadline = shift.t + stage.limit;
      }
    }
    return shift.last;
  }
  return shift;
}
