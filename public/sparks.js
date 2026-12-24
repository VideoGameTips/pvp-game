// The small bits that fly when something is struck: sparks, chips of wall, drops of paint, the flash in the middle.
// They used to be a mesh each, with a shape, a material and a timer of its own, so a rifle against a wall made two hundred things a
// second and threw them away again. Now they are all drawn in two goes (little bars and little balls), and move by the clock.
//   SPARKS.add(at, velocity, { kind: 'bar' | 'ball' | 'ring', size, long, color, alpha, life, fall, spin, grow })      a ring lies flat on the floor
(() => {
  const MOST = 420, shapes = {}, at = new THREE.Vector3(), turn = new THREE.Quaternion(), tilt = new THREE.Euler(), size = new THREE.Vector3(), place = new THREE.Matrix4(), tint = new THREE.Color();
  let last = 0, running = false;

  const GEOMETRY = { bar: () => new THREE.BoxGeometry(1, 1, 1), ball: () => new THREE.SphereGeometry(1, 10, 8), ring: () => new THREE.RingGeometry(0.80, 1, 40).rotateX(-Math.PI / 2) };
  function shapeOf(name) {
    if (shapes[name]) return shapes[name];
    const geometry = GEOMETRY[name]();
    const clear = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
    geometry.setAttribute('clear', clear);
    const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: name === 'ring' ? THREE.DoubleSide : THREE.FrontSide });
    material.onBeforeCompile = shader => {                       // each bit fades by itself
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float clear;\nvarying float vClear;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClear = clear;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vClear;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vClear;');
    };
    const mesh = new THREE.InstancedMesh(geometry, material, MOST);
    mesh.setColorAt(0, tint.set(0xffffff));
    mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.noOutline = true; mesh.raycast = () => {};
    return shapes[name] = { mesh, clear, bits: [] };
  }

  function add(pos, vel, o = {}) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return;
    const shape = shapeOf(o.kind || 'bar'), bits = shape.bits, still = !o.spin && o.spin !== undefined;
    if (shape.mesh.parent !== scene) scene.add(shape.mesh);
    if (bits.length >= MOST) bits.shift();
    const thick = o.size || 0.02;
    bits.push({ x: pos.x, y: pos.y, z: pos.z, vx: vel ? vel.x : 0, vy: vel ? vel.y : 0, vz: vel ? vel.z : 0, thick, long: o.long || thick, color: o.color ?? 0xffffff, alpha: o.alpha ?? 0.9,
      life: o.life || 0.26, fall: o.fall ?? 5.6, spin: o.spin ?? 12, grow: o.grow || 0, age: 0, rx: still ? 0 : Math.random() * 3, ry: Math.random() * 3, rz: still ? 0 : Math.random() * 3 });
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  function step() {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    let alive = 0;
    for (const name in shapes) {
      const { mesh, clear, bits } = shapes[name];
      let n = 0;
      for (const b of bits) {
        b.age += dt;
        if (b.age >= b.life) continue;
        const t = b.age / b.life, k = 1 + b.grow * t;
        b.x += b.vx * dt; b.y += (b.vy - b.fall * dt / 2) * dt; b.z += b.vz * dt; b.vy -= b.fall * dt;
        b.rx += b.spin * dt; b.rz += b.spin * .75 * dt;
        mesh.setMatrixAt(n, place.compose(at.set(b.x, b.y, b.z), turn.setFromEuler(tilt.set(b.rx, b.ry, b.rz)), size.set(b.thick * k, b.thick * k, b.long * k)));
        mesh.setColorAt(n, tint.set(b.color));
        clear.array[n] = b.alpha * (1 - t);
        bits[n++] = b;
      }
      bits.length = n; mesh.count = n; mesh.visible = n > 0; alive += n;
      if (n) { mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = clear.needsUpdate = true; }
    }
    running = alive > 0;
    if (running) requestAnimationFrame(step);
  }

  window.SPARKS = { add, clear() { for (const name in shapes) { shapes[name].bits.length = 0; shapes[name].mesh.count = 0; } } };
})();
