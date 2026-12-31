import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------
// Config
// ---------------------------------------------------------------
const THREE_VER = '0.158.0';
const GSAP_VER  = '3.12.5';

// ---------------------------------------------------------------
// Load GSAP + ScrollTrigger
// ---------------------------------------------------------------
function loadScript(url) {
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = resolve;
    document.head.appendChild(s);
  });
}

async function init() {
  await loadScript(`https://cdnjs.cloudflare.com/ajax/libs/gsap/${GSAP_VER}/gsap.min.js`);
  await loadScript(`https://cdnjs.cloudflare.com/ajax/libs/gsap/${GSAP_VER}/ScrollTrigger.min.js`);
  const { gsap } = window;
  const { ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // ---------------------------------------------------------------
  // Scene setup
  // ---------------------------------------------------------------
  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x020205, 0.008);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 5000);
  camera.position.set(0, 0, 12);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ReinhardToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // ---------------------------------------------------------------
  // OrbitControls — ZOOM ENABLED + pinch support
  // ---------------------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = true;                 // zoom on
  controls.zoomSpeed = 0.8;
  controls.minDistance = 0.5;
  controls.maxDistance = 400;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.4;
  controls.enableRotate = true;

  // Touch pinch zoom — OrbitControls handles 2-finger natively when enableZoom=true
  // Extra: two-finger rotate guard (prevent accidental orbit while pinching)
  let lastTouchDistance = 0;
  renderer.domElement.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      lastTouchDistance = touchDistance(e);
    }
  }, { passive: false });
  renderer.domElement.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && lastTouchDistance > 0) {
      const d = touchDistance(e);
      const delta = (d - lastTouchDistance) * 0.005;
      controls.dollyIn(delta > 0 ? 1 - delta : 1 + delta);
      lastTouchDistance = d;
    }
  }, { passive: false });

  function touchDistance(e) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // Lights
  const ambLight = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambLight);

  const pointLight = new THREE.PointLight(0x00f3ff, 3, 200);
  pointLight.position.set(15, 8, 15);
  scene.add(pointLight);

  const goldLight = new THREE.PointLight(0xffd700, 2, 150);
  goldLight.position.set(-15, -8, 15);
  scene.add(goldLight);

  // Starfield
  function createStars(count = 6000) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i]     = (Math.random() - 0.5) * 900;
      pos[i + 1] = (Math.random() - 0.5) * 900;
      pos[i + 2] = (Math.random() - 0.5) * 900;
      const c = 0.5 + Math.random() * 0.5;
      col[i]     = c; col[i + 1] = c * 0.7; col[i + 2] = 1;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, opacity: 0.8 });
    const stars = new THREE.Points(geo, mat);
    scene.add(stars);
    return stars;
  }
  const stars = createStars();

  // ---------------------------------------------------------------
  // Level groups — each built at origin, only one visible at a time
  // ---------------------------------------------------------------
  const levelGroups = [];
  const levelNames = [
    'Atom', 'DNA', 'Cell', 'Human', 'City', 'Earth', 'Solar System', 'Milky Way', 'Observable Universe'
  ];

  function addLevel(group) {
    scene.add(group);
    levelGroups.push(group);
    group.visible = false;
    group.traverse((obj) => { if (obj.isMesh || obj.isPoints) obj.visible = false; });
    return group;
  }

  // ---- 0. ATOM (1e-10 m) ----
  {
    const g = new THREE.Group();
    const nucGeo = new THREE.IcosahedronGeometry(0.7, 3);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xff8800, emissiveIntensity: 2 });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    g.add(nucleus);

    const ringGeo = new THREE.RingGeometry(2.0, 2.2, 80);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, side: THREE.DoubleSide, transparent: true, opacity: 0.4 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);

    for (let i = 0; i < 8; i++) {
      const eGeo = new THREE.SphereGeometry(0.14, 16, 16);
      const eMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });
      const e = new THREE.Mesh(eGeo, eMat);
      const angle = (i / 8) * Math.PI * 2;
      e.position.set(Math.cos(angle) * 2.1, 0, Math.sin(angle) * 2.1);
      g.add(e);
      g.userData.electrons = g.userData.electrons || [];
      g.userData.electrons.push({ mesh: e, angle, speed: 0.03 + i * 0.004, radius: 2.1 });
    }
    addLevel(g);
  }

  // ---- 1. DNA (1e-9 m) ----
  {
    const g = new THREE.Group();
    for (let h = 0; h < 2; h++) {
      const points = [];
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        const x = Math.sin(t * Math.PI * 8 + h * Math.PI) * 1.0;
        const y = (t - 0.5) * 12;
        const z = Math.cos(t * Math.PI * 8 + h * Math.PI) * 1.0;
        points.push(new THREE.Vector3(x, y, z));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, 0.14, 10, false);
      const mat = new THREE.MeshStandardMaterial({ color: h === 0 ? 0x00f3ff : 0x8b5cf6, emissiveIntensity: 0.6 });
      g.add(new THREE.Mesh(geo, mat));
    }
    for (let i = 0; i <= 100; i += 5) {
      const t = i / 100;
      const y = (t - 0.5) * 12;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.04, 2.2),
        new THREE.MeshBasicMaterial({ color: 0xffd700 })
      );
      bar.position.set(0, y, 0);
      bar.rotation.z = t * Math.PI * 8;
      g.add(bar);
    }
    addLevel(g);
  }

  // ---- 2. CELL (1e-5 m) ----
  {
    const g = new THREE.Group();
    const memGeo = new THREE.SphereGeometry(3.2, 64, 64);
    const memMat = new THREE.MeshStandardMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(memGeo, memMat));

    const nucGeo = new THREE.SphereGeometry(1.2, 40, 40);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x330066, emissiveIntensity: 0.9 });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    nucleus.position.set(0, 0.3, 0);
    g.add(nucleus);

    for (let i = 0; i < 16; i++) {
      const phi = Math.acos(-1 + (2 * i) / 16);
      const theta = Math.sqrt(16 * Math.PI) * phi;
      const r = 2.0;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      const mito = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.6, 14),
        new THREE.MeshStandardMaterial({ color: 0xffd700 })
      );
      mito.position.set(x, y, z);
      mito.lookAt(0, 0, 0);
      g.add(mito);
    }
    addLevel(g);
  }

  // ---- 3. HUMAN (1e0 m) ----
  {
    const g = new THREE.Group();
    const count = 7000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 1.4 + Math.random() * 0.9;
      const x = r * Math.sin(phi) * Math.cos(theta) * (1 - Math.abs(Math.cos(phi)) * 0.5);
      const y = (Math.random() - 0.5) * 4.0;
      const z = r * Math.sin(phi) * Math.sin(theta) * 0.8;
      pos[i * 3]     = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const c = 0.4 + Math.random() * 0.6;
      col[i * 3]     = c; col[i * 3 + 1] = c * 0.95; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.018, vertexColors: true, transparent: true, opacity: 0.9 });
    const particles = new THREE.Points(geo, mat);
    g.add(particles);
    g.userData.particles = particles;
    addLevel(g);
  }

  // ---- 4. CITY (1e4 m) ----
  {
    const g = new THREE.Group();
    for (let i = 0; i < 80; i++) {
      const h = 3 + Math.random() * 18;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, h, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x00f3ff, emissiveIntensity: 0.7 })
      );
      b.position.set((Math.random() - 0.5) * 40, h / 2, (Math.random() - 0.5) * 40);
      g.add(b);
      const w = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.8),
        new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.95 })
      );
      w.position.set(b.position.x + 0.71, b.position.y + h * 0.55, b.position.z + 0.71);
      g.add(w);
    }
    addLevel(g);
  }

  // ---- 5. EARTH (1e7 m) ----
  {
    const g = new THREE.Group();
    const earthGeo = new THREE.SphereGeometry(2.8, 80, 80);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0x1a4a8c, emissive: 0x001a33, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    g.add(earth);

    const attGeo = new THREE.SphereGeometry(3.0, 80, 80);
    const attMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.3, side: THREE.BackSide });
    g.add(new THREE.Mesh(attGeo, attMat));

    const cloudGeo = new THREE.SphereGeometry(2.9, 80, 80);
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
    const clouds = new THREE.Mesh(cloudGeo, cloudMat);
    g.add(clouds);

    g.userData.earth = earth;
    g.userData.clouds = clouds;
    addLevel(g);
  }

  // ---- 6. SOLAR SYSTEM (1e13 m) ----
  {
    const g = new THREE.Group();
    const sunGeo = new THREE.SphereGeometry(1.8, 80, 80);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd700 });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    g.add(sun);
    g.add(new THREE.PointLight(0xffd700, 4, 200));

    const planetData = [
      { color: 0x8b4513, dist: 3.5, size: 0.28, speed: 0.012 },
      { color: 0xe3b054, dist: 5.0, size: 0.4, speed: 0.009 },
      { color: 0x228b22, dist: 6.8, size: 0.45, speed: 0.007 },
      { color: 0x4682b4, dist: 8.8, size: 0.8, speed: 0.005 },
      { color: 0xdaa520, dist: 11.2, size: 0.7, speed: 0.004 },
    ];
    planetData.forEach((p) => {
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 40, 40),
        new THREE.MeshStandardMaterial({ color: p.color })
      );
      const orbit = new THREE.Group();
      orbit.add(planet);
      planet.position.x = p.dist;
      g.add(orbit);
      g.userData.planets = g.userData.planets || [];
      g.userData.planets.push({ orbit, speed: p.speed, angle: Math.random() * Math.PI * 2 });
    });
    addLevel(g);
  }

  // ---- 7. MILKY WAY (1e21 m) ----
  {
    const g = new THREE.Group();
    const count = 20000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = Math.random() * 14;
      const theta = Math.sqrt(i) * 4.2;
      pos[i * 3]     = r * Math.cos(theta);
      pos[i * 3 + 1] = (Math.random() - 0.5) * 1.6;
      pos[i * 3 + 2] = r * Math.sin(theta);
      const c = 0.4 + Math.random() * 0.6;
      col[i * 3]     = c; col[i * 3 + 1] = c * 0.75; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 0.9 });
    const galaxy = new THREE.Points(geo, mat);
    g.add(galaxy);
    g.userData.galaxy = galaxy;
    addLevel(g);
  }

  // ---- 8. OBSERVABLE UNIVERSE (1e27 m) ----
  {
    const g = new THREE.Group();
    const count = 30000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = Math.random() * Math.PI * 6;
      const r = 25 + Math.random() * 80;
      pos[i * 3]     = Math.sin(t) * r * (0.4 + Math.random() * 0.6);
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = Math.cos(t) * r * (0.4 + Math.random() * 0.6);
      const hue = Math.random();
      col[i * 3]     = hue; col[i * 3 + 1] = 0.5 + hue * 0.4; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.8 });
    const web = new THREE.Points(geo, mat);
    g.add(web);
    addLevel(g);
  }

  // ---------------------------------------------------------------
  // Crossfade — strictly one level visible at a time (fixes overlap)
  // ---------------------------------------------------------------
  let activeIndex = -1;
  function setLevel(index) {
    if (index === activeIndex) return;

    // Fade out previous
    if (activeIndex >= 0) {
      levelGroups[activeIndex].traverse((obj) => {
        if (obj.isMesh || obj.isPoints) {
          gsap.to(obj.material, { duration: 0.8, opacity: 0, ease: 'power2.inOut' });
        }
      });
      gsap.delayedCall(0.8, () => { levelGroups[activeIndex].visible = false; });
    }

    // Fade in new
    activeIndex = index;
    levelGroups[index].visible = true;
    levelGroups[index].traverse((obj) => {
      if (obj.isMesh || obj.isPoints) {
        obj.material.opacity = 0;
        gsap.to(obj.material, { duration: 1.0, opacity: 1, ease: 'power2.inOut', delay: 0.2 });
      }
    });

    // UI scale text
    document.getElementById('scale-label').textContent = `10⁻¹⁰ m`;
    document.getElementById('scale-value').textContent = levelNames[index];
    document.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('active', i === index);
    });

    // Camera reset per level so zoom starts sensible
    const targetZ = index <= 2 ? 6 : index <= 4 ? 10 : index <= 6 ? 18 : 26;
    gsap.to(camera.position, { z: targetZ, duration: 1.2, ease: 'power2.inOut' });
    gsap.to(camera.position, { x: 0, y: 0, duration: 1.2, ease: 'power2.inOut' });
    controls.target.set(0, 0, 0);
  }

  // ---------------------------------------------------------------
  // ScrollTrigger — pin each level, activate on enter
  // ---------------------------------------------------------------
  const sections = document.querySelectorAll('.level-section');
  sections.forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 15%',
      end: 'bottom 15%',
      onEnter: () => setLevel(i),
      onEnterBack: () => setLevel(i),
    });
  });

  // ---------------------------------------------------------------
  // Per-level animation loop
  // ---------------------------------------------------------------
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    controls.update();

    stars.rotation.y = t * 0.015;

    if (activeIndex === 0 && levelGroups[0].userData.electrons) {
      levelGroups[0].userData.electrons.forEach(el => {
        el.angle += el.speed;
        el.mesh.position.x = Math.cos(el.angle) * el.radius;
        el.mesh.position.z = Math.sin(el.angle) * el.radius;
      });
      levelGroups[0].rotation.y = t * 0.04;
    }
    if (activeIndex === 1) {
      levelGroups[1].rotation.y = t * 0.07;
      levelGroups[1].rotation.x = Math.sin(t * 0.5) * 0.15;
    }
    if (activeIndex === 2) {
      levelGroups[2].rotation.y = t * 0.035;
      levelGroups[2].rotation.x = Math.sin(t * 0.3) * 0.12;
    }
    if (activeIndex === 3 && levelGroups[3].userData.particles) {
      levelGroups[3].rotation.y = t * 0.025;
      levelGroups[3].rotation.x = Math.sin(t * 0.4) * 0.08;
    }
    if (activeIndex === 4) {
      levelGroups[4].rotation.y = t * 0.015;
    }
    if (activeIndex === 5) {
      levelGroups[5].rotation.y = t * 0.018;
      if (levelGroups[5].userData.clouds) levelGroups[5].userData.clouds.rotation.y = t * 0.01;
    }
    if (activeIndex === 6 && levelGroups[6].userData.planets) {
      levelGroups[6].userData.planets.forEach(p => {
        p.angle += p.speed;
        p.orbit.rotation.y = p.angle;
      });
    }
    if (activeIndex === 7 && levelGroups[7].userData.galaxy) {
      levelGroups[7].rotation.y = t * 0.012;
    }
    if (activeIndex === 8) {
      levelGroups[8].rotation.y = t * 0.006;
      levelGroups[8].rotation.x = Math.sin(t * 0.25) * 0.04;
    }

    renderer.render(scene, camera);
  }

  // ---------------------------------------------------------------
  // Zoom buttons UI
  // ---------------------------------------------------------------
  const zoomInBtn = document.getElementById('zoom-in');
  const zoomOutBtn = document.getElementById('zoom-out');

  zoomInBtn.addEventListener('click', () => {
    controls.dollyIn(0.85);
    controls.update();
  });
  zoomOutBtn.addEventListener('click', () => {
    controls.dollyOut(1 / 0.85);
    controls.update();
  });

  // ---------------------------------------------------------------
  // Intro / sound / finale
  // ---------------------------------------------------------------
  let audioCtx = null, osc = null, gainNode = null, soundOn = false;

  function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, audioCtx.currentTime);
    gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    osc.start();
  }

  function toggleSound() {
    initAudio();
    soundOn = !soundOn;
    if (soundOn) {
      gainNode.gain.exponentialRampToValueAtTime(0.15, audioCtx.currentTime + 1);
      document.getElementById('sound-btn').classList.remove('muted');
      document.getElementById('sound-toggle').classList.remove('muted');
    } else {
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1);
      document.getElementById('sound-btn').classList.add('muted');
      document.getElementById('sound-toggle').classList.add('muted');
    }
  }

  document.getElementById('sound-btn').addEventListener('click', (e) => { e.stopPropagation(); toggleSound(); });
  document.getElementById('sound-toggle').addEventListener('click', (e) => { e.stopPropagation(); toggleSound(); });

  document.getElementById('begin-btn').addEventListener('click', () => {
    document.getElementById('intro').classList.add('hidden');
    document.getElementById('ui').classList.remove('hidden');
    setLevel(0);
    gsap.to(camera.position, { z: 6, duration: 1.5, ease: 'power2.inOut' });
  });

  const dotsContainer = document.getElementById('nav-dots');
  levelNames.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot';
    if (i === 0) d.classList.add('active');
    d.addEventListener('click', () => setLevel(i));
    dotsContainer.appendChild(d);
  });

  const finaleBtn = document.getElementById('finale-btn');
  finaleBtn.addEventListener('click', () => {
    setLevel(3);
    gsap.to(camera.position, { z: 4, duration: 2, ease: 'power2.inOut' });
    controls.autoRotate = true;
  });

  ScrollTrigger.create({
    trigger: '.level-section:last-child',
    start: 'top 20%',
    end: 'bottom 20%',
    onEnter: () => finaleBtn.classList.remove('hidden'),
    onLeaveBack: () => finaleBtn.classList.add('hidden')
  });

  // ---------------------------------------------------------------
  // Resize
  // ---------------------------------------------------------------
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  animate();
}

init().catch(console.error);
