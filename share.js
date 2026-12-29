// Shares a picture of the result. A web page can't attach a picture to an X
// post, so phones get the share sheet with the picture attached, and computers
// get it copied while X opens with the text filled in. Nothing is ever posted
// for the player. Add ?reply=<post id> to open the post as a reply (computers).
const Share = (() => {
  const W = 1200, H = 675;
  const phone = () => matchMedia('(pointer: coarse)').matches;
  const keys = /Mac/.test(navigator.platform) ? '⌘V' : 'Ctrl+V';
  const reply = new URLSearchParams(location.search).get('reply');
  let picture = null;

  const text = ({score, won}) => score + '\n\n' + (won ? 'beat that' : 'the queue won');

  function address(result) {
    const query = new URLSearchParams({text: text(result)});
    if (/^\d{5,25}$/.test(reply || '')) query.set('in_reply_to', reply);
    return 'https://x.com/intent/post?' + query;
  }

  function paint(result, scene) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d');
    const box = (color, x, y, w, h, r) => {
      c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
    };
    const write = (words, x, y, font, color, align = 'left') => {
      c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(words, x, y);
    };
    // Slide the desk a little further right to leave room for the result.
    c.fillStyle = '#1b2733'; c.fillRect(0, 0, W, H);
    c.drawImage(scene, 90, 0);
    const fade = c.createLinearGradient(90, 0, 520, 0);
    fade.addColorStop(0, '#1b2733'); fade.addColorStop(1, 'rgba(27,39,51,0)');
    c.fillStyle = fade; c.fillRect(90, 0, 430, H);

    box('#a45d32', 40, 62, 500, 551, 20);
    box('#fff6e3', 52, 74, 476, 527, 12);
    write('APP REVIEW', 84, 136, '800 34px Narrow', '#9b4d28');
    write(result.won ? 'CLEARED' : 'BURIED', 496, 136, '800 34px Narrow', result.won ? '#08834f' : '#bb2529', 'right');
    let size = 90;
    do c.font = `800 ${size -= 2}px Barlow`; while (c.measureText(result.day).width > 412);
    write(result.day, 84, 238, c.font, '#17212c');
    write(result.won ? 'All five shifts done.' : result.waiting + ' apps still waiting.', 84, 292, '700 30px Barlow', '#4b5561');
    [[result.accuracy + '%', 'Accuracy', 84], [String(result.best), 'Best streak', 300]].forEach(([value, label, x]) => {
      box('#eee0c6', x, 330, 196, 146, 12);
      write(value, x + 98, 406, '700 56px Mono', '#17212c', 'center');
      write(label, x + 98, 450, '700 25px Barlow', '#4b5561', 'center');
    });
    write('Can you clear the queue?', 84, 554, '700 28px Barlow', '#9b4d28');
    return new Promise((done, fail) => canvas.toBlob(b => b ? done(b) : fail(), 'image/png'));
  }

  // Browsers only allow copying and sharing right after a click, so make the
  // picture as soon as the result shows.
  function prepare(result) {
    picture = Promise.resolve().then(() => paint(result, captureScene(W, H))).catch(() => null);
    return picture;
  }

  // Picture only. X drops the text when a paste holds both, and the score is
  // written on the picture anyway.
  async function copy() {
    const blob = await picture;
    if (!blob) return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);
      return true;
    } catch {
      return false;
    }
  }

  async function open(result) {
    const blob = await picture;
    if (blob && phone() && navigator.canShare) {
      const data = {files: [new File([blob], 'app-review.png', {type: 'image/png'})], text: text(result)};
      if (navigator.canShare(data)) {
        try {
          await navigator.share(data);
          return '';
        } catch (error) {
          if (error.name === 'AbortError') return '';
        }
      }
    }
    const copied = await copy();
    const page = window.open(address(result), '_blank');
    if (!page) return 'Allow pop-ups to open X, then try again.';
    page.opener = null;
    if (!copied) return 'X is open with your score.';
    return phone() ? 'Picture copied. Paste it on X.' : `Picture copied. Press ${keys} on X.`;
  }

  const hint = () => phone() ? '' : `Picture gets copied. Press ${keys} on X.`;
  return {prepare, open, copy, hint, address};
})();
