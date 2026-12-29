const makeReviewer = (() => {

const skin = 0xeea074, blush = 0xd26f54, hair = 0x33222a, ink = 0x191522;
const shirt = 0xeeeef1, cuff = 0xfffbf4, shade = 0xb8bfce, tie = 0xf06524;
const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true });

// Each rigid part is one draw call, including details like the frames and stubble.
function part(parent, draw) {
  const positions = [], colors = [], color = new THREE.Color();
  function add(geometry, paint, x, y, z, angle = 0) {
    geometry.rotateZ(angle).translate(x, y, z);
    const { position } = geometry.attributes;
    color.setHex(paint);
    for (let i = 0; i < (geometry.index?.count ?? position.count); i++) {
      const j = geometry.index ? geometry.index.getX(i) : i;
      positions.push(position.getX(j), position.getY(j), position.getZ(j));
      colors.push(color.r, color.g, color.b);
    }
  }
  function box(paint, x, y, z, w, h, d, angle) {
    add(new THREE.BoxGeometry(w, h, d), paint, x, y, z, angle);
  }
  function oval(paint, x, y, z, w, h, d, angle) {
    const shape = new THREE.SphereGeometry(1, 10, 6).scale(w / 2, h / 2, d / 2);
    add(shape, paint, x, y, z, angle);
  }
  function plate(paint, points, z, depth, cutout) {
    const path = list => list.map(([x, y]) => new THREE.Vector2(x, y));
    const shape = new THREE.Shape(path(points));
    if (cutout) shape.holes.push(new THREE.Path(path(cutout)));
    add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), paint, 0, 0, z);
  }
  // Horizontal cross sections of an octagonal solid. Width and depth are radii.
  function loft(paint, rows, flat = .68) {
    const points = [], indices = [];
    for (const [y, w, d, x = 0, z = 0] of rows) {
      const n = points.length / 3;
      for (const [u, v] of [[-flat,1],[flat,1],[1,flat],[1,-flat],
        [flat,-1],[-flat,-1],[-1,-flat],[-1,flat]]) {
        points.push(x + w*u, y, z + d*v);
      }
      if (n) for (let i = 0; i < 8; i++) {
        const a = n + i, b = n + (i + 1) % 8;
        indices.push(a-8, b-8, a, b-8, b, a);
      }
    }
    const top = points.length/3 - 8;
    for (let i = 1; i < 7; i++) indices.push(0,i+1,i, top,top+i,top+i+1);
    const geometry = new THREE.BufferGeometry().setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    add(geometry, paint, 0, 0, 0);
  }
  draw({ box, oval, plate, loft });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, cloth);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function frame(x, y, w, h, r) {
  return [[x-w+r,y-h],[x+w-r,y-h],[x+w,y-h+r],[x+w,y+h-r],
    [x+w-r,y+h],[x-w+r,y+h],[x-w,y+h-r],[x-w,y-h+r]];
}

function makeHead(group) {
  const head = part(group, ({ loft, plate, box, oval }) => {
    loft(skin, [[-.98,.46,.43,0,.09],[-.87,.72,.63,0,.08],[-.65,.91,.73,0,.045],
      [-.27,1.01,.78],[.709,1,.78],[.928,.764,.666],[1.03,.5,.44]], .74);
    for (const s of [-1, 1]) {
      oval(skin, s*1.015,-.24,.05, .47,.61,.38, -s*.2);
      oval(blush, s*1.08,-.25,.191, .245,.36,.115, -s*.2);
      oval(skin, s*1.028,-.31,.23, .16,.16,.1);
      // Mauve circles under the eyes, crinkles and cheeks.
      const eye = s*.459;
      plate(0xbf6553, [[eye-.316,-.055],[eye-.23,-.251],[eye-.116,-.314],
        [eye+.115,-.314],[eye+.25,-.225],[eye+.318,-.055]], .764,.039);
      plate(0x925052, [[eye-.286,-.058],[eye-.212,-.198],[eye-.114,-.251],
        [eye+.118,-.251],[eye+.191,-.213],[eye+.285,-.058]], .787,.033);
      box(blush, s*.598,-.382,.782, .173,.033,.018, s*.16);
      for (let i = 0; i < 3; i++) {
        box(0xb56b53, s*(.285+i*.104),-.788+.045*i,.782-.017*(2-i),
          .029,.072,.032, -s*.4);
      }
      // Lenses are open so the pupils stay clear at thumbnail size.
      const x = s*.485, y = .06 - s*.011;
      plate(0x1b1b2a, frame(x,y,.454,.342,.095), .873,.099, frame(x,y,.378,.27,.063));
      box(0x49404a, x,y+.336,.963, .724,.022,.026);
      box(ink, s*.939,.176,.565, .135,.123,.764);
      box(0x9b9083, s*.894,.191,.975, .043,.048,.016);
      plate(0xcfe7ef, [[x-.338,y+.14],[x-.338,y+.201],[x-.298,y+.244],
        [x-.221,y+.244]], .912,.012);
    }
    // Nose and bridge.
    loft(0xe5895e, [[-.428,.113,.1,0,.896],[-.334,.168,.17,0,.929],
      [-.24,.15,.158,0,.913],[.088,.078,.08,0,.79]], .53);
    box(ink, 0,.117,.918, .203,.096,.105);
    // Hair wraps around the skull. Layered locks break up the front silhouette.
    loft(hair, [[-.39,.96,.48,0,-.31],[.756,1.082,.853,0,-.034],
      [.88,1.019,.79,0,-.069],[1.087,.7,.57,0,-.08],[1.16,.3,.39,0,-.1]], .72);
    for (const s of [-1,1]) {
      box(hair, s*.996,.266,.19, .126,.611,.594, -s*.068);
    }
    plate(hair, [[-1.033,.275],[-1.168,.599],[-.984,.638],[-1.123,.901],
      [-.706,.89],[-.34,1.05],[.282,1.071],[.641,.953],[.885,.955],
      [1.072,.745],[1.021,.308],[.878,.601],[.542,.81],[-.138,.756],
      [-.411,.781],[-.868,.643],[-.918,.318]], .356,.461);
    plate(0x3e2930, [[-.984,.632],[-.72,.939],[-.12,1.148],[.291,1.122],
      [.576,.916],[.36,.837],[-.345,.71],[-.257,.824],[-.629,.702]], .742,.133);
    plate(0x58363a, [[-.798,.804],[-.224,1.075],[.23,1.086],[-.17,.978]], .874,.012);
    plate(0x452a32, [[.542,.859],[.789,1.01],[1.148,.95],[1.017,.837],
      [1.172,.594],[.929,.615],[.746,.787]], .36,.435);
    plate(hair, [[-.383,1.015],[-.731,1.305],[-.349,1.273],[.051,1.041]], -.134,.47);
    plate(0x442b32, [[-.331,1.068],[-.521,1.389],[-.182,1.29],[.061,1.064]], .06,.32);
  });
  const mouth = part(head, ({ plate }) => {
    plate(0x55232a, [[-.207,-.123],[-.23,.008],[-.138,.138],[.098,.152],
      [.218,.037],[.208,-.12],[.093,-.154],[-.104,-.124]], 0,.046);
    plate(0xe97360, [[-.14,-.109],[-.082,-.045],[.056,-.039],[.139,-.124],
      [.081,-.141]], .046,.004);
  });
  const eyes = [-1, 1].map(s => {
    const brow = part(head, ({ box }) => box(hair, 0,0,0, .423,.094,.083));
    const white = part(head, ({ plate }) => {
      plate(0xfffcf2, [[-.257,.12],[-.183,.192],[-.083,.22],[.122,.211],
        [.24,.156],[.259,-.039],[.208,-.151],[.124,-.2],[-.128,-.2],
        [-.212,-.139],[-.264,-.04]], 0,.021);
    });
    const lid = part(head, ({ box }) => box(0x4e282a, 0,0,0, .521,.044,.021));
    const pupil = part(head, ({ oval }) => {
      oval(ink, 0,0,0, .172,.238,.052);
      oval(0xffffff, -.029,.051,.026, .057,.066,.01);
    });
    const sweat = part(head, ({ plate }) => {
      plate(0x7cc6de, [[0,.182],[-.106,-.058],[-.067,-.146],
        [.031,-.164],[.1,-.079]], 0,.085);
      plate(0xe1ffff, [[-.028,.036],[-.079,-.049],[-.041,-.089]], .085,.006);
    });
    return {s, brow, white, lid, pupil, sweat};
  });
  return {head, mouth, eyes};
}

function makeShirt(group) {
  return part(group, ({ loft, box, plate }) => {
    loft(shirt, [[-.4,.81,.47],[.79,.904,.538],[1.14,.934,.514],[1.35,.777,.475],
      [1.472,.49,.334]], .64);
    loft(skin, [[1.24,.372,.36],[1.85,.358,.36]]);
    loft(cuff, [[1.195,.5,.462],[1.505,.448,.377]]);
    for (const s of [-1, 1]) {
      plate(shade, [[0,1.281],[.427*s,1.434],[.538*s,1.241],[.216*s,.923]], .389,.147);
      plate(cuff, [[0,1.286],[.427*s,1.475],[.532*s,1.275],[.218*s,.964]], .421,.124);
    }
    plate(tie, [[-.081,1.138],[.076,1.126],[.229,.166],[.075,-.051],[-.109,.162]],
      .48,.122);
    plate(0xc74018, [[-.119,1.241],[.136,1.198],[.071,.987],[-.074,1.114]], .59,.028);
    loft(tie, [[1.073,.089,.073,0,.585],[1.224,.166,.086,0,.568],[1.296,.12,.078,0,.55]]);
    box(shade,.422,.643,.529,.29,.271,.038);
    box(0x294462,.465,.844,.547,.042,.233,.04,-.057);
    box(0xffb856,.47,.951,.553,.047,.039,.037);
    box(cuff,.422,.673,.552,.29,.263,.045);
    box(0xd9dbe4,.422,.793,.578,.299,.036,.018);
  });
}

function makeArm(group, s) {
  const arm = part(group, ({ loft }) => {
    loft(shirt, [[.397,.266,.302,1.32*s,-1.315],[.659,.307,.354,1.27*s,-1.403],
      [1.186,.329,.34,.961*s,-1.574],[1.365,.161,.228,.817*s,-1.603]], .5);
    loft(shade, [[.601,.316,.363,1.308*s,-1.315],[.769,.316,.361,1.242*s,-1.364]], .5);
    loft(cuff, [[.326,.273,.332,1.337*s,-1.245],[.43,.363,.388,1.353*s,-1.258],
      [.636,.341,.388,1.283*s,-1.33]], .5);
  });
  // Built along local Y and aimed along the length of the forearm.
  const forearm = part(arm, ({ loft, box }) => {
    loft(skin, [[-.245,.229,.235],[.006,.274,.246],[.914,.189,.175],[1.102,.21,.183]], .53);
    if (s > 0) {
      loft(ink, [[.69,.238,.22],[.86,.219,.209]], .53);
      box(0xe09b50,.016,.771,-.201,.243,.249,.068);
      box(0x26334a,.016,.771,-.231,.205,.206,.037);
      box(0x72ccdc,.01,.764,-.251,.107,.032,.008);
    }
  });
  forearm.position.set(1.359*s,.319,-1.158);
  forearm.rotation.set(1.66,0,-.227*s);
  const hand = part(arm, ({ loft, oval }) => {
    loft(skin, [[.032,.209,.235],[.195,.259,.258],[.322,.21,.176]], .77);
    for (let i = 0; i < 4; i++) {
      const x = s * (i-1.5) * .127, z = .231 - .025*Math.abs(i-1);
      loft(skin, [[.017,.044,.099,x,z],[.054,.059,.121,x,z],
        [.189,.061,.118,x,z],[.267,.051,.098,x,z-.056]], .79);
    }
    oval(skin,-s*.23,.135,.065,.261,.247,.422,.17*s);
  });
  return {s, arm, hand};
}

return function makeReviewer() {
  const group = new THREE.Group();
  const {head, eyes, mouth} = makeHead(group);
  const shirt = makeShirt(group);
  const arms = [-1, 1].map(s => makeArm(group, s));

  function pose(time, look = 0, panic = 0, hit = 0, side = 1, sink = 0) {
    const { sin, cos } = Math;
    const breath = .027*sin(2.8*time) + panic*.046*sin(17*time);
    const jolt = hit*side;
    const shock = Math.max(look, panic);
    const sway = panic*.093*sin(13*time) + jolt*.068;
    const blink = Math.pow(Math.max(0, cos(2.113*time - 3.27)), 86)*(1-shock);
    const open = (.514 + shock*.486)*(1 - blink)*(1 - hit*.41);
    group.position.y = -4.4*sink;
    group.visible = sink < .99;
    shirt.position.set(sway*.55, breath*.55 - .042*hit, -1.617);
    shirt.rotation.z = -.043 - .05*jolt + .031*sin(time*1.78);
    head.position.set(sway, 2.45 + breath + .21*look - .122*hit, -1.2 - .182*look);
    head.rotation.set(-.152 - .669*look + .037*hit + .015*sin(time*2.61),
      .068*jolt + panic*.095*sin(10*time), -.051 + .063*look - .055*jolt + .024*sin(time*1.52));
    mouth.position.set(-.068*(1-shock), -.587 - .035*shock,.767);
    mouth.scale.set(.783 + panic*.296, .265 + look*.68 + panic*(.495+.14*sin(17*time)),1);
    mouth.rotation.z = -.062*(1-shock);
    for (const {s,brow,white,lid,pupil,sweat} of eyes) {
      const x = s*.459;
      const center = -.144 + .195*open;
      brow.position.set(x,.48 - s*.023 + .112*shock - .031*hit,.834);
      brow.rotation.z = s*(-.16 - .124*shock + .32*hit);
      white.position.set(x,center,.827);
      white.scale.y = Math.max(.005,open);
      lid.position.set(x,center + .169*open,.867);
      lid.scale.y = 1-shock;
      lid.visible = shock < .98;
      pupil.position.set(x - s*.032 + .041*jolt + .077*panic*sin(time*13),
        center - .013 + .126*look + panic*.06*sin(time*18), .861);
      pupil.scale.set(1 - .245*shock, Math.pow(open,.7)*(1.025 - .262*shock), 1);
      white.visible = pupil.visible = open > .043;
      const phase = (time*2.15 + (s+1)*.25) % 1;
      sweat.position.set(s*(1.169+.273*phase),.516 - .853*phase,.625);
      sweat.scale.setScalar(panic*sin(phase*Math.PI));
      sweat.rotation.z = .382*s;
      sweat.visible = panic > .01;
    }
    for (const {s,arm,hand} of arms) {
      const recoil = s === side ? hit : 0;
      arm.position.set(.019*s*recoil,.084*recoil + panic*.092*(1 + s*sin(time*20)),0);
      hand.position.set(1.624*s,.009,.064);
      hand.rotation.set(-.108*recoil, .187*s, .081*jolt);
    }
  }
  pose(0);
  return { group, pose };
}
})();
