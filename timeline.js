// Fixed impact times drive both the animation and the synthesizer.
const trailerHits = [0.2, 2.2, 4.2, 6.2].map((t,i) =>
  ({t,side:-1,index:i,reason:[8,1,17,0][i]}));
for (let frame=741, i=0; frame<1061; i++) {
  const step = Math.max(10, Math.round(39 - (frame-741)*.112));
  trailerHits.push({t:frame/60, side:i%3===1?1:-1, index:i+4,
    reason:(3+i*7)%20});
  frame+=step;
}
