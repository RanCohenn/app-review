const makeOffice = (() => {

// Arrange parts in local coordinates, then draw each repeated shape in one call.
function setBuilder() {
  const stage = new THREE.Group();
  const batches = new Map();
  const paint = new THREE.MeshLambertMaterial();
  const light = new THREE.MeshBasicMaterial();
  const square = new THREE.BoxGeometry();
  const round = new THREE.CylinderGeometry(1, 1, 1, 16);
  const flat = new THREE.PlaneGeometry();

  const pixels = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 32 * 32; i++) {
    const r = Math.hypot(i % 32 - 15.5, (i >> 5) - 15.5) / 15.5;
    pixels[i * 4 + 1] = 255 * Math.max(0, 1 - r * r) ** 2;
  }
  const fade = new THREE.DataTexture(pixels, 32, 32, THREE.RGBAFormat);
  fade.magFilter = THREE.LinearFilter;
  fade.needsUpdate = true;
  const shade = new THREE.MeshBasicMaterial({
    alphaMap: fade, opacity: .34, transparent: true, depthWrite: false,
  });
  const halo = new THREE.MeshBasicMaterial({
    alphaMap: fade, opacity: .21, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  function group(parent, x, y, z, angle = 0) {
    const part = new THREE.Object3D();
    part.position.set(x, y, z);
    part.rotation.y = angle;
    parent.add(part);
    return part;
  }
  function place(parent, shape, color, x, y, z, w = 1, h = 1, d = 1, mat = paint) {
    const part = group(parent, x, y, z);
    part.scale.set(w, h, d);
    const key = shape.id + '/' + mat.id;
    if (!batches.has(key)) batches.set(key, { shape, mat, instances: [] });
    batches.get(key).instances.push([part, color]);
    return part;
  }
  function box(parent, color, x, y, z, w, h, d, mat) {
    return place(parent, square, color, x, y, z, w, h, d, mat);
  }
  function disk(parent, color, x, y, z, r, h, mat) {
    return place(parent, round, color, x, y, z, r, h, r, mat);
  }
  function shadow(parent, x, y, z, w, d, color = 0x351c11) {
    place(parent, flat, color, x, y, z, w, d, 1, shade).rotation.x = -Math.PI / 2;
  }
  function glow(parent, x, y, z, size) {
    place(parent, flat, 0xffab43, x, y, z, size, size, 1, halo).rotation.x = -.35;
  }
  function build() {
    stage.updateMatrixWorld(true);
    const result = new THREE.Group();
    const tint = new THREE.Color();
    for (const { shape, mat, instances } of batches.values()) {
      const mesh = new THREE.InstancedMesh(shape, mat, instances.length);
      mesh.receiveShadow = mat === paint;
      instances.forEach(([part, color], i) => {
        mesh.setMatrixAt(i, part.matrixWorld);
        mesh.setColorAt(i, tint.set(color));
      });
      result.add(mesh);
    }
    return result;
  }
  return { stage, group, place, box, disk, shadow, glow, light, build };
}

function reviewerDesk({ stage, place, box, shadow }) {
  shadow(stage, 0, -2.482, -.3, 16, 6.3, 0x12202d);
  box(stage, 0x593a2a, 0, -1, -.96, 8.9, 1.72, .18);
  for (const x of [-3.72, 3.72]) {
    box(stage, 0x302624, x, -2.33, -.35, 2.05, .34, 1.95);
    box(stage, 0x60402f, x, -1.25, -.35, 2.22, 2.02, 2.12);
    for (let i = 0; i < 3; i++) {
      const y = -.61 - i * .64;
      box(stage, 0x935739, x, y, .72, 2.08, .58, .08);
      box(stage, 0x603821, x, y + .045, .79, .72, .15, .08);
      box(stage, 0xc0955a, x, y + .08, .83, .64, .1, .11);
    }
  }
  box(stage, 0x7c462c, 0, -.27, -.355, 10.06, .16, 2.23);
  place(stage, new THREE.RoundedBoxGeometry(10.3, .25, 2.39, 1, .085), 0xbe7d49, 0, -.125, -.355);
  shadow(stage, 0, .003, -.76, 4.8, 1.65);
  for (const x of [-1.54, 1.54]) shadow(stage, x, .004, -.26, 1.6, 2.11);
  // Staggered streaks in the oak, kept subtle around the hands.
  for (let i = 1; i <= 32; i++) {
    const x = ((i * 53) % 83 - 41) / 10;
    const z = ((i * 29) % 67) / 32 - 1.36;
    box(stage, i % 3 ? 0xb57745 : 0xca8951, x, 0, z, .4 + .2 * (i % 7), .003, .013 + .007 * (i % 3));
  }
}

function taskLamp({ stage, group, box, disk, place, light, shadow, glow }) {
  const yellow = 0xf4a420, shade = 0xffb522, dark = 0x463637;
  shadow(stage, -3.38, .004, -.25, 2.42, 1.84);
  disk(stage, dark, -3.4, .045, -.29, .65, .09);
  place(stage, new THREE.CylinderGeometry(.49, .65, .15, 20), yellow, -3.4, .16, -.29);
  disk(stage, shade, -3.4, .238, -.29, .49, .035);
  disk(stage, dark, -3.18, .264, -.065, .095, .055);
  disk(stage, 0xffdf88, -3.18, .301, -.065, .067, .032);
  box(stage, 0xb06018, -3.4, .36, -.29, .26, .31, .28);

  const base = new THREE.Vector3(-3.4, .48, -.29);
  const elbow = new THREE.Vector3(-4.07, 2.26, -.29);
  const top = new THREE.Vector3(-2.94, 3.51, -.29);
  for (const [a, b] of [[base, elbow], [elbow, top]]) {
    const arm = group(stage, a.x, a.y, a.z);
    const length = a.distanceTo(b);
    arm.rotation.z = Math.atan2(a.x - b.x, b.y - a.y);
    for (const x of [-.09, .09]) box(arm, yellow, x, length / 2, 0, .092, length, .14);
    box(arm, dark, 0, length * .23, -.03, .07, length * .4, .08);
    for (let i = 0; i < 7; i++) {
      box(arm, 0x937668, 0, length * .21 + i * .045, -.03, .11, .022, .1);
    }
  }
  for (const joint of [base, elbow, top]) {
    const hub = group(stage, joint.x, joint.y, joint.z);
    hub.rotation.x = Math.PI / 2;
    disk(hub, dark, 0, 0, 0, .2, .23);
    disk(hub, shade, 0, .135, 0, .161, .055);
    disk(hub, dark, 0, .179, 0, .083, .046);
    disk(hub, 0xdec4a4, 0, .207, 0, .043, .012);
  }
  // The local Y axis points from the lit lip back to the hinge.
  const rim = new THREE.Vector3(-2.3, 2.66, .2);
  const head = group(stage, rim.x, rim.y, rim.z);
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(rim).normalize());
  disk(head, dark, 0, 1.04, 0, .185, .28);
  disk(head, yellow, 0, .852, 0, .305, .33);
  disk(head, 0xba6417, 0, .77, 0, .333, .075);
  place(head, new THREE.CylinderGeometry(.35, .73, .72, 16, 1, true), shade, 0, .38, 0);
  disk(head, yellow, 0, .033, 0, .749, .09);
  disk(head, 0xffda7a, 0, -.017, 0, .668, .026, light);
  place(head, new THREE.SphereGeometry(.329, 12, 8), 0xfffee5, 0, .06, 0, 1, 1, 1, light);
  glow(stage, -2.2, 2.89, .89, 2.88);
}

function paperwork({ stage, group, place, box, disk, shadow }) {
  const files = group(stage, 3.95, 0, -.51, -.13);
  files.scale.y = 1.4;
  shadow(files, .035, .003, .04, 3.15, 2.74);
  const covers = [0x678c98, 0xefaf60, 0xb57a4c, 0x739494, 0xefb966];
  for (let i = 0; i < 5; i++) {
    const stack = group(files, Math.sin(i * 2) * .09, i * .19, Math.sin(i * 3.7) * .08, Math.cos(i * 4) * .13);
    box(stack, covers[i], 0, .023, 0, 1.62, .046, 1.19);
    box(stack, covers[i], .28 * (i - 2), .026, .65, .37, .046, .16);
    box(stack, 0xddd2bd, 0, .106, 0, 1.53, .124, 1.13);
    box(stack, 0xf2e7cc, .025, .15, .02, 1.55, .045, 1.13);
    box(stack, 0xfff2d7, 0, .181, 0, 1.57, .019, 1.15);
    if (i === 4) {
      for (let j = 0; j < 6; j++) {
        const width = j % 3 === 0 ? .64 : 1.1;
        box(stack, j === 0 ? 0x596c73 : 0xbbac99, -.56 + width / 2, .193, -.38 + j * .128, width, .006, .048);
      }
      box(stack, 0xfbc55d, .53, .206, .26, .45, .015, .43).rotation.y = -.24;
      box(stack, 0x4e5151, -.59, .15, .58, .21, .12, .14);
    }
  }

  const mug = group(stage, 2.37, 0, -.85, -.05);
  const ivory = 0xffedcc;
  shadow(mug, .08, .005, .035, 1.58, 1.27);
  disk(mug, 0xc5ad92, 0, .048, 0, .317, .093);
  disk(mug, ivory, 0, .389, 0, .37, .68);
  disk(mug, 0x38646a, 0, .23, 0, .374, .13);
  disk(mug, 0x38646a, 0, .356, 0, .374, .044);
  disk(mug, ivory, 0, .729, 0, .38, .057);
  disk(mug, 0x7b462b, 0, .759, 0, .324, .008);
  disk(mug, 0x3a201b, 0, .764, 0, .292, .008);
  place(mug, new THREE.TorusGeometry(.219, .067, 6, 16), ivory, .362, .43, 0, 1, 1.05, 1);
}

function openOffice({ stage, group, box, light, shadow }) {
  const floor = -2.5;
  box(stage, 0x405366, 0, floor - .1, -18, 64, .2, 54);
  box(stage, 0x43566a, 0, floor, -24, 4.2, .013, 40);
  box(stage, 0x3c5366, 0, 4, -39, 64, 14, .2);
  box(stage, 0x50657a, 0, 10, -23, 64, .2, 42);

  for (const side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      const z = -6.7 - row * 5.65;
      for (let col = 0; col < 4; col++) {
        const x = side * (4.42 + col * 5.15);
        const slot = group(stage, x, 0, z);
        // A low divider, return, steel desk, keyboard and powered-off monitor.
        shadow(slot, 0, floor + .01, .4, 7.4, 5.5, 0x0c192a);
        box(slot, 0x41576c, 0, -.76, -1.31, 4.67, 3.48, .15);
        box(slot, 0x627689, 0, 1.005, -1.31, 4.75, .12, .21);
        box(slot, 0x475e70, side * 2.26, -.96, .26, .16, 3.06, 3.1);
        box(slot, 0x5d7285, side * 2.26, .6, .26, .23, .12, 3.1);
        box(slot, 0x384c5f, 0, -.58, 0, 4.48, .18, 2.17);
        box(slot, 0x65798c, 0, -.45, 0, 4.49, .12, 2.19);
        shadow(slot, 0, -.387, -.38, 4.72, 1.94, 0x172c40);
        box(slot, 0x3d5163, -side * 1.67, -1.5, .06, 1, 2, 1.9);
        box(slot, 0x526579, side * 1.98, -1.5, 0, .15, 2, 1.9);
        box(slot, 0x243546, 0, -.338, -.21, .76, .106, .5);
        box(slot, 0x223445, 0, -.18, -.32, .24, .44, .2);
        box(slot, 0x202f3e, 0, .515, -.34, 1.91, 1.13, .21);
        box(slot, 0x142536, 0, .538, -.228, 1.71, .923, .028);
        box(slot, 0x354a5c, 0, -.354, .616, 1.3, .087, .4);
        const angle = .59 * Math.cos(row * 3 + side + col);
        const chair = group(slot, side * (.45 + .57 * Math.sin(row * 4 + col + side)), 0, 1.75, angle);
        box(chair, 0x223446, 0, -1.91, 0, .25, 1.13, .25);
        for (const angle of [-.7, .7]) box(chair, 0x233448, 0, -2.4, 0, 1.56, .16, .19).rotation.y = angle;
        box(chair, 0x2a4055, 0, -1.29, 0, 1.55, .247, 1.36);
        box(chair, 0x203449, 0, -.83, .63, .45, .98, .19);
        box(chair, 0x2b4258, 0, -.164, .753, 1.58, 1.18, .265).rotation.x = .155;
        if (row < 3 && col < 3) {
          shadow(chair, 0, floor + .013, 0, 3.4, 2.98, 0x122234);
          box(chair, 0x374d61, 0, .412, .85, 1.52, .099, .234);
          for (const arm of [-.79, .79]) {
            box(chair, 0x263949, arm, -.955, .15, .116, .59, .18);
            box(chair, 0x354d61, arm, -.66, .09, .15, .12, .905);
          }
        }

        const lamp = group(slot, 0, 4.24, 0);
        for (const mount of [-1.22, 1.22]) box(lamp, 0x203043, mount, 2.94, 0, .044, 5.74, .044);
        box(lamp, 0x36495a, 0, .11, 0, 3.56, .28, .81);
        box(lamp, 0x94aebb, 0, -.037, 0, 3.62, .119, .87);
        box(lamp, 0xbad9e5, 0, -.115, .03, 3.42, .078, .72, light);
      }
    }
    for (let row = 0; row < 3; row++) {
      for (const column of [7.01, 17.31]) {
        const x = side * column;
        const z = -9.4 - 11.3 * row;
        box(stage, 0x475e71, x, 3.75, z, 1.14, 12.5, 1.13);
        box(stage, 0x354b5f, x, -1.64, z, 1.21, 1.72, 1.2);
        box(stage, 0x6b8395, x, -.72, z, 1.22, .135, 1.21);
      }
    }
  }
}

return function makeOffice() {
  const set = setBuilder();
  openOffice(set);
  reviewerDesk(set);
  taskLamp(set);
  paperwork(set);
  return set.build();
}
})();
