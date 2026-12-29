// All the printed surfaces are drawn at their own resolution, before projection.
const Art = (() => {
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c.getContext('2d');
  }
  function round(c, x, y, w, h, r, fill, stroke, line = 1) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke(); }
  }
  function print(c, text, x, y, font, fill, width) {
    c.fillStyle = fill; c.font = font; c.textAlign = 'center';
    c.textBaseline = 'middle'; c.fillText(text, x, y, width);
  }
  const paths = {
    check:'M45 100L83 137L157 58',
    spark:'M87 25Q94 97 159 108Q94 111 87 176Q79 112 22 108Q80 97 87 25 M153 16Q154 47 184 53Q154 57 153 86Q149 57 119 53Q149 47 153 16',
    car:'M41 90L60 54H140L159 90V138H41Z M42 92H158 M60 138V150 M140 138V150 M65 114H71 M129 114H135',
    calc:'M45 69H87 M66 48V90 M117 69H157 M49 116L82 149 M49 149L82 116 M115 122H157 M115 145H157',
    sun:'M98 69a31 31 0 1 0 4 0Z M100 33V43 M100 156V166 M33 100H43 M156 100H166 M52 52L60 60 M140 140L148 148 M52 148L60 140 M140 60L148 52',
    stamp:'M39 147H161 M45 121V104H155V121Z M88 101V77a24 24 0 1 1 24 0V101',
    clock:'M100 42a58 58 0 1 0 .1 0 M100 65V101L124 116',
    date:'M45 57H155V154H45Z M45 87H155 M73 42V65 M127 42V65',
    drop:'M100 33Q46 98 51 120A49 45 0 0 0 149 120Q154 98 100 33Z',
    note:'M55 42H145V123L112 155H55Z M78 76H122 M78 103H109',
    sound:'M45 85H67L100 57V143L67 115H45Z M128 83Q141 100 128 117 M148 63Q178 100 148 137',
    sock:'M92 43H147V119L97 161Q55 175 52 133L92 102Z M92 71H147',
    home:'M40 91L100 41L160 91 M57 79V151H143V79',
    key:'M127 42a34 34 0 1 0 .1 0 M100 100L46 154 M62 138L78 154',
    mail:'M39 59H161V143H39Z M39 60L100 109L161 60',
    folder:'M41 55H88L103 72H159V147H41Z',
    battery:'M39 69H147V131H39Z M161 91V109 M64 91V109',
    leaf:'M66 137Q18 66 154 43Q143 171 66 137L45 158L112 91',
    bread:'M56 149V92Q16 52 85 49H115Q184 52 144 92V149Z',
    dot:'M100 49a51 51 0 1 0 .1 0',
    undo:'M45 83H119A32 32 0 0 1 119 147H96 M76 51L44 83L76 115',
    moon:'M125 42A60 60 0 1 0 158 123A57 57 0 0 1 125 42Z'
  };
  function icon(c, app, x, y, size) {
    const [, , type, col] = app;
    c.save(); c.translate(x-size/2,y-size/2); c.scale(size/200,size/200);
    round(c,0,5,200,200,47,'#0002');
    round(c,0,0,200,200,47,col);
    const grad = c.createLinearGradient(30,5,120,204);
    grad.addColorStop(0,'#ffffff40'); grad.addColorStop(.49,'#ffffff00'); grad.addColorStop(1,'#35130f28');
    round(c,0,0,200,200,47,grad);
    c.lineJoin = c.lineCap = 'round'; c.lineWidth = type==='check'? 26:14;
    c.strokeStyle = c.fillStyle = '#fffef5';
    if (type==='robot') {
      round(c,32,67,136,87,24,'#fffef5');
      c.beginPath(); c.moveTo(100,42); c.lineTo(100,75); c.stroke();
      round(c,86,27,28,28,14,'#fffef5');
      for (const p of [62,115]) round(c,p,94,22,33,10,'#164a53');
    } else if (type==='two') {
      print(c,'2',100,96,'800 165px Barlow','#fffef5',160);
    } else if (type==='spark' || type==='dot') c.fill(new Path2D(paths[type]));
    else c.stroke(new Path2D(paths[type]));
    c.restore();
  }
  function ink(c, side) {
    const inkColor = side<0?'#d82a25':'#008454';
    const plate = canvas(720,226);
    round(plate,10,10,700,206,19,null,inkColor,16);
    round(plate,27,27,666,172,7,null,inkColor,4);
    print(plate,side<0?'REJECTED':'APPROVED',360,103,'800 179px Narrow',inkColor,618);
    // Knock a little paper grain out of the rubber impression.
    let seed = 239;
    function unit() { seed = seed*16807 % 2147483647; return seed / 2147483647; }
    plate.globalCompositeOperation = 'destination-out';
    for(let i=0;i<3900;i++) {
      plate.fillStyle = 'rgba(0,0,0,' + unit() + ')';
      plate.fillRect(unit()*720, unit()*226, unit()*7, unit()*5);
    }
    c.save(); c.translate(400,742); c.rotate(side<0?-.115:.095);
    c.drawImage(plate.canvas,-346,-109,692,218); c.restore();
  }
  function screen(c, index, side, reason, demo) {
    const app = apps[index];
    c.clearRect(0,0,800,1100);
    const grad = c.createLinearGradient(0,0,800,1100);
    grad.addColorStop(0,'#fffdf5'); grad.addColorStop(.55,'#fff9e9'); grad.addColorStop(1,'#f4e9d1');
    round(c,0,0,800,1100,54,grad);
    round(c,303,22,194,23,12,'#19212b');
    round(c,452,28,12,12,6,'#546370');
    // The incoming fifth phone bridges the close-up and the cut to the reviewer.
    // Keep it on the icon view so there is no new pitch to read during the cut.
    if (demo==='rush' || (demo===true && index===4)) {
      icon(c,app,400,336,426);
      if (side) ink(c,side);
      else for (const [y,w] of [[675,480],[769,342]])
        round(c,400-w/2,y,w,44,19,'#abb1b5');
      round(c,290,1057,220,14,7,'#313946');
      return;
    }
    const center = (demo||side)?0:94;
    icon(c,app,400,199+center,232);
    print(c,app[0],400,386+center,'800 143px Barlow','#151e2a',736);
    const pitchFace = app[1].length>19?'Narrow':'Barlow';
    print(c,app[1],400,517+center,'800 83px '+pitchFace,'#394559',744);
    if (side) {
      ink(c,side);
      if (side<0) {
        const note = reasons[reason];
        if(note.length>21) {
          let split=0;
          for(let i=1;i<note.length;i++)
            if(note[i]===' ' && Math.abs(i-note.length/2)<Math.abs(split-note.length/2)) split=i;
          print(c,note.slice(0,split),400,915,'800 78px Narrow','#9b2925',735);
          print(c,note.slice(split+1),400,993,'800 78px Narrow','#9b2925',735);
        } else print(c,note,400,951,'800 86px Narrow','#a52321',735);
      }
    } else if (!demo) {
      for (let i=-1; i<=1; i+=2) {
        c.save(); c.translate(400+230*i,849); c.scale(i,1);
        c.lineCap='round'; c.lineJoin='round'; c.lineWidth=21;
        c.strokeStyle=i<0?'#d64a3b':'#0c966a';
        c.stroke(new Path2D('M-55 0H55 M13 -42L55 0L13 42')); c.restore();
      }
      round(c,351,840,98,18,9,'#c7c1af');
    }
    round(c,290,1057,220,14,7,'#313946');
  }
  // The portrait desk has a wider screen. Keep the icon square and the type
  // proportional in both layouts, including the perspective of the glass.
  function application(c, index, side, width) {
    const app = submissions[index];
    c.clearRect(0,0,800,1100);
    round(c,0,0,800,1100,47,'#fff9ec');
    c.save();
    c.scale(1/width,1);
    const mid=400*width;
    const iconSize=width>1.25?268:236;
    icon(c,[app.name,app.pitch,app.icon,app.color],mid,166,iconSize);
    const text = (s,y,size,max,color='#1a2939',face='Barlow')=>{
      print(c,s,mid,y,'800 '+size+'px '+face,color,Math.min(max,748*width));
    };
    text(app.name,398,140,1240);
    text(app.pitch,544,width>1.25?111:94,1450,'#344153','Narrow');
    if (!side) {
      round(c,mid*.15,648,mid*1.7,6,3,'#dfd7c5');
      text(weeklyPrice(app),751,113,820);
      if (app.permission) {
        round(c,.09*mid,851,mid*1.82,163,34,'#e0e7ec');
        text('Access · '+app.permission,922,93,1030,'#233445','Narrow');
      } else {
        text('No permissions',918,92,910,'#56616c','Narrow');
      }
    }
    c.restore();
    if (side) {
      c.save();
      c.translate(0,64);
      ink(c,side);
      c.restore();
    }
  }
  function counter(c, value, warning) {
    const w = 1280;
    c.fillStyle='#141e27'; c.fillRect(0,0,w,386);
    print(c,'WAITING FOR REVIEW',640,54,'800 95px Narrow','#f7f2df',1110);
    const color = value===0?'#4ae599':warning?'#ff6046':'#ffbf43';
    const digits = value.toLocaleString('en-US');
    const count = digits.replace(',','').length;
    const gap = count>3?58:0;
    let x = 640-(185*count+gap)/2;
    for(const digit of digits) {
      if(digit===',') {
        print(c,',',x+20,210,'800 255px Narrow',color,71); x+=gap;
      } else {
        round(c,x+5,122,175,250,13,'#050b10');
        round(c,x+9,126,167,240,9,'#293039','#373e44',3);
        c.shadowColor=warning?'#ff40098f':'#ffa10b6b'; c.shadowBlur=21;
        print(c,digit,x+92,230,'800 293px Narrow',color,159);
        c.shadowBlur=0;
        c.fillStyle='#02050a55'; c.fillRect(x+7,244,171,4);
        x+=185;
      }
    }
    for(const x of [48,1232]) {
      round(c,x-10,49,20,20,10,color);
      round(c,x-10,311,20,20,10,'#475967');
    }
  }
  return {canvas,round,print,icon,screen,application,counter};
})();
