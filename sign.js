// The reviewer's last word, drawn once after the Barlow fonts load.
function makeSign() {
  const group = new THREE.Group();
  const arm = new THREE.Group();
  group.add(arm);

  function block(color, x, y, z, w, h, d, radius = 0, angle = 0) {
    const geo = radius
      ? new THREE.RoundedBoxGeometry(w, h, d, 1, radius)
      : new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({ color, flatShading: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.z = angle;
    mesh.castShadow = mesh.receiveShadow = true;
    arm.add(mesh);
    return mesh;
  }

  // Card, stick and two strips of packing tape on the blank side.
  block(0xbb8755, 0,3.2,.128, 5.13,2.38,.091,.037);
  block(0xe2b477, 0,3.2,.072, 5.088,2.342,.027,.01);
  block(0xac6737, 0,2.23,0, .221,3.466,.162,.021);
  block(0xd58c4a, -.068,2.874,-.081, .029,1.96,.006);
  for (const [y, angle] of [[2.47,-.061],[3.728,.09]]) {
    block(0xf9dea0, 0,y,-.104, .347,.225,.031,.008,angle);
    for (const s of [-1, 1]) {
      const x = s*.331;
      const fold = block(0xf5dca7, x,y + x*angle,-.026, .379,.223,.023,.006,angle);
      fold.rotation.order = 'ZYX';
      fold.rotation.y = -s*.434;
      block(0xf5dca7, s*.597,y + s*.597*angle,.053, .192,.222,.023,.006,angle);
    }
  }

  const c = Art.canvas(1280, 590);
  const paper = c.createLinearGradient(120, 0, 380, 590);
  paper.addColorStop(0, '#fff9e8');
  paper.addColorStop(1, '#f5e4bf');
  c.fillStyle = paper;
  c.fillRect(0, 0, 1280, 590);
  c.fillStyle = '#182737';
  c.textAlign = 'center';
  c.font = '800 202px Barlow';
  c.fillText('back after', 640, 212, 1140);
  c.fillText('the holidays', 640, 410, 1180);
  c.fillStyle = '#db3e29';
  c.fill(new Path2D('M325 500 Q659 448 1148 488 L1165 501 L1146 499 L1153 508 Q733 480 326 529 L334 520 L308 522 Z'));
  c.fill(new Path2D('M469 541 Q601 508 959 512 Q645 526 462 552 Z'));
  for (const [x,y,a] of [[51,53,-.66],[1223,539,-.79]]) {
    c.save();
    c.translate(x,y);
    c.rotate(a);
    c.fillStyle = '#d7b371aa';
    c.fillRect(-71, -21, 142, 42);
    c.restore();
  }
  const map = new THREE.CanvasTexture(c.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const paperFace = new THREE.Mesh(new THREE.PlaneGeometry(5.072,2.328),
    new THREE.MeshBasicMaterial({map}));
  paperFace.position.set(0,3.2,.194);
  arm.add(paperFace);

  // The cuff, palm and curled fingers all turn with the placard.
  const skin = 0xeea074;
  block(0xeeeef1, 0,-.363,-.043, .651,1.4,.605,.121);
  block(0xb8bfce, 0,.209,-.042, .694,.143,.647,.049);
  block(0xfffbf4, 0,.36,-.038, .736,.258,.701,.064,-.053);
  block(skin, .044,.678,-.067, .46,.643,.454,.103,-.105);
  block(skin, .13,1.047,-.104, .589,.618,.4,.124,-.061);
  block(skin, -.193,1.094,-.077, .349,.608,.346,.083);
  for (let i = 0; i < 4; i++) {
    block(skin, -.116, .856+i*.16,.154, .48+(i ? .05 : 0),.161,.294,.054,-.031);
  }
  block(skin, .247,1.097,.117, .302,.401,.353,.108,-.401);
  block(skin, .136,1.262,.255, .457,.238,.246,.087,-.382);
  block(0xf7b792, .009,1.307,.372, .114,.127,.036,.018,-.362);

  function ease(t, from, to) {
    const v = Math.min(1, Math.max(0, (t-from)/(to-from)));
    return v*v*(3-2*v);
  }
  function pose(t) {
    // Absolute trailer time. Animate only the child so the pile sets the origin.
    const rise = ease(t,18.08,18.84);
    const windup = ease(t,18.83,19.13);
    const turn = ease(t,19.13,19.93);
    const settle = ease(t,19.93,20.48);
    const wobble = Math.sin(Math.PI * turn);
    arm.rotation.order = 'ZXY';
    arm.rotation.set(-.161 + .066*wobble,
      Math.PI + .174*windup - (Math.PI+.319)*turn + .145*settle,
      -.133 + .126*rise + .085*windup - .155*turn + .112*settle);
    arm.position.set(.032 + .079*turn, -.421 + .421*rise - .084*windup + .181*turn - .097*settle,
      .208 + .081*wobble);
  }
  pose(18);
  return {group, pose};
}
