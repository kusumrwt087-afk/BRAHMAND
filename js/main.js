import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------
// Config — exact versions pinned in importmap
// ---------------------------------------------------------------
const THREE_VER = '0.158.0';
const GSAP_VER  = '3.12.5';

// ---------------------------------------------------------------
// Load GSAP + ScrollTrigger dynamically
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
  scene.fog = new THREE.FogExp2(0x020205, 0.015);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 2000);
  camera.position.set(0, 0, 12);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ReinhardToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;

  // Ambient + point lights
  const ambLight = new THREE.AmbientLight(0xffffff, 0.25);
  scene.add(ambLight);

  const pointLight = new THREE.PointLight(0x00f3ff, 2, 100);
  pointLight.position.set(10, 5, 10);
  scene.add(pointLight);

  const goldLight = new THREE.PointLight(0xffd700, 1.5, 80);
  goldLight.position.set(-10, -5, 10);
  scene.add(goldLight);

  // Starfield background
  function createStars(count = 4000) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i]     = (Math.random() - 0.5) * 400;
      pos[i + 1] = (Math.random() - 0.5) * 400;
      pos[i + 2] = (Math.random() - 0.5) * 400;
      const c = Math.random();
      col[i]     = c; col[i + 1] = c * 0.6; col[i + 2] = 1;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.15, vertexColors: true, transparent: true, opacity: 0.8 });
    const stars = new THREE.Points(geo, mat);
    scene.add(stars);
    return stars;
  }
  const stars = createStars();

  // ---------------------------------------------------------------
  // Level scenes (procedural, no external models)
  // ---------------------------------------------------------------
  const levels = [];
  const levelGroups = [];

  function addLevel(group) {
    scene.add(group);
    levelGroups.push(group);
    group.visible = false;
    return group;
  }

  // 0. ATOM — 1e-10 m
  {
    const g = new THREE.Group();
    // Nucleus
    const nucGeo = new THREE.IcosahedronGeometry(0.8, 2);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffaa00, emissiveIntensity: 1.5 });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    g.add(nucleus);
    // Electron cloud ring
    const ringGeo = new THREE.RingGeometry(2.2, 2.4, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, side: THREE.DoubleSide, transparent: true, opacity: 0.35 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    // Electrons
    for (let i = 0; i < 6; i++) {
      const eGeo = new THREE.SphereGeometry(0.12, 12, 12);
      const eMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });
      const e = new THREE.Mesh(eGeo, eMat);
      const angle = (i / 6) * Math.PI * 2;
      e.position.set(Math.cos(angle) * 2.3, 0, Math.sin(angle) * 2.3);
      g.add(e);
      g.userData.electrons = g.userData.electrons || [];
      g.userData.electrons.push({ mesh: e, angle, speed: 0.02 + i * 0.005, radius: 2.3 });
    }
    addLevel(g);
  }

  // 1. DNA — 1e-9 m
  {
    const g = new THREE.Group();
    const helixCount = 2;
    for (let h = 0; h < helixCount; h++) {
      const curve = new THREE.CatmullRomCurve3([]);
      const points = [];
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const x = Math.sin(t * Math.PI * 6 + h * Math.PI) * 1.2;
        const y = (t - 0.5) * 10;
        const z = Math.cos(t * Math.PI * 6 + h * Math.PI) * 1.2;
        points.push(new THREE.Vector3(x, y, z));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 60, 0.12, 8, false);
      const mat = new THREE.MeshStandardMaterial({ color: h === 0 ? 0x00f3ff : 0x8b5cf6, emissiveIntensity: 0.5 });
      const tube = new THREE.Mesh(geo, mat);
      g.add(tube);
    }
    // Base pairs (rungs)
    for (let i = 0; i <= 80; i += 4) {
      const t = i / 80;
      const y = (t - 0.5) * 10;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.05, 2.6),
        new THREE.MeshBasicMaterial({ color: 0xffd700 })
      );
      bar.position.set(0, y, 0);
      bar.rotation.z = (t * Math.PI * 6);
      g.add(bar);
    }
    addLevel(g);
  }

  // 2. CELL — 1e-5 m
  {
    const g = new THREE.Group();
    // Membrane
    const memGeo = new THREE.SphereGeometry(3, 64, 64);
    const memMat = new THREE.MeshStandardMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
    const membrane = new THREE.Mesh(memGeo, memMat);
    g.add(membrane);
    // Nucleus inside
    const nucGeo = new THREE.SphereGeometry(1.1, 32, 32);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x440088, emissiveIntensity: 0.8 });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    nucleus.position.set(0, 0.2, 0);
    g.add(nucleus);
    // Organelles (mitochondria)
    for (let i = 0; i < 12; i++) {
      const phi = Math.acos(-1 + (2 * i) / 12);
      const theta = Math.sqrt(12 * Math.PI) * phi;
      const r = 1.8;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      const mito = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.5, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd700 })
      );
      mito.position.set(x, y, z);
      mito.lookAt(0, 0, 0);
      g.add(mito);
    }
    addLevel(g);
  }

  // 3. HUMAN — 1e0 m (particles)
  {
    const g = new THREE.Group();
    const count = 5000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    // Rough human shape using parametric distribution
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 1.2 + Math.random() * 0.6;
      // bias toward upright shape
      const x = r * Math.sin(phi) * Math.cos(theta) * (1 - Math.abs(Math.cos(phi)) * 0.4);
      const y = (Math.random() - 0.5) * 3.4;
      const z = r * Math.sin(phi) * Math.sin(theta) * 0.7;
      pos[i * 3]     = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const c = 0.3 + Math.random() * 0.7;
      col[i * 3]     = c; col[i * 3 + 1] = c * 0.9; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.015, vertexColors: true, transparent: true, opacity: 0.9 });
    const particles = new THREE.Points(geo, mat);
    g.add(particles);
    g.userData.particles = particles;
    addLevel(g);
  }

  // 4. CITY — 1e4 m (neon blocks)
  {
    const g = new THREE.Group();
    for (let i = 0; i < 60; i++) {
      const h = 2 + Math.random() * 12;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, h, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x00f3ff, emissiveIntensity: 0.5 })
      );
      b.position.set((Math.random() - 0.5) * 30, h / 2, (Math.random() - 0.5) * 30);
      g.add(b);
      // Window glow
      const w = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.6),
        new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.9 })
      );
      w.position.set(b.position.x + 0.61, b.position.y + h * 0.6, b.position.z + 0.61);
      g.add(w);
    }
    addLevel(g);
  }

  // 5. EARTH — 1e7 m
  {
    const g = new THREE.Group();
    const earthGeo = new THREE.SphereGeometry(2.5, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0x1a4a8c,
      emissive: 0x002244,
      emissiveIntensity: 0.7,
      roughness: 0.4,
      metalness: 0.3
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    g.add(earth);
    // Atmosphere glow
    const attGeo = new THREE.SphereGeometry(2.7, 64, 64);
    const attMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.25, side: THREE.BackSide });
    const atmosphere = new THREE.Mesh(attGeo, attMat);
    g.add(atmosphere);
    // Clouds
    const cloudGeo = new THREE.SphereGeometry(2.6, 64, 64);
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, alphaTest: 0.1 });
    const clouds = new THREE.Mesh(cloudGeo, cloudMat);
    g.add(clouds);
    g.userData.earth = earth;
    g.userData.clouds = clouds;
    g.userData.atmosphere = atmosphere;
    addLevel(g);
  }

  // 6. SOLAR SYSTEM — 1e13 m
  {
    const g = new THREE.Group();
    // Sun
    const sunGeo = new THREE.SphereGeometry(1.5, 64, 64);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd700 });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    const sunGlow = new THREE.PointLight(0xffd700, 3, 100);
    g.add(sun);
    g.add(sunGlow);
    // Planets
    const planetData = [
      { color: 0x8b4513, dist: 3, size: 0.25, speed: 0.01 },
      { color: 0xe3b054, dist: 4.2, size: 0.35, speed: 0.008 },
      { color: 0x228b22, dist: 5.6, size: 0.4, speed: 0.006 },
      { color: 0x4682b4, dist: 7.2, size: 0.7, speed: 0.004 },
      { color: 0xdaa520, dist: 9.2, size: 0.6, speed: 0.003 },
    ];
    planetData.forEach((p, i) => {
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 32, 32),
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

  // 7. MILKY WAY — 1e21 m (particle spiral)
  {
    const g = new THREE.Group();
    const count = 15000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = Math.random() * 12;
      const theta = Math.sqrt(i) * 4.0; // spiral
      const x = r * Math.cos(theta);
      const z = r * Math.sin(theta);
      const y = (Math.random() - 0.5) * 1.2;
      pos[i * 3]     = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const c = 0.4 + Math.random() * 0.6;
      col[i * 3]     = c; col[i * 3 + 1] = c * 0.7; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.85 });
    const galaxy = new THREE.Points(geo, mat);
    g.add(galaxy);
    g.userData.galaxy = galaxy;
    addLevel(g);
  }

  // 8. OBSERVABLE UNIVERSE — 1e27 m (cosmic web)
  {
    const g = new THREE.Group();
    const count = 25000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Filament-like distribution
      const t = Math.random() * Math.PI * 4;
      const r = 20 + Math.random() * 60;
      const x = Math.sin(t) * r * (0.5 + Math.random() * 0.5);
      const z = Math.cos(t) * r * (0.5 + Math.random() * 0.5);
      const y = (Math.random() - 0.5) * 20;
      pos[i * 3]     = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const hue = Math.random();
      col[i * 3]     = hue; col[i * 3 + 1] = 0.4 + hue * 0.4; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.7 });
    const web = new THREE.Points(geo, mat);
    g.add(web);
    addLevel(g);
  }

  // ---------------------------------------------------------------
  // Crossfade helper
  // ---------------------------------------------------------------
  let activeIndex = -1;
  function setLevel(index) {
    if (index === activeIndex) return;
    if (activeIndex >= 0) {
      gsap.to(levelGroups[activeIndex].children, {
        duration: 1.2,
        opacity: 0,
        ease: 'power2.inOut',
        onComplete: () => { levelGroups[activeIndex].visible = false; }
      });
    }
    activeIndex = index;
    levelGroups[index].visible = true;
    gsap.to(levelGroups[index].children, {
      duration: 1.2,
      opacity: 1,
      ease: 'power2.inOut',
      delay: 0.3
    });
    // Update UI
    document.getElementById('scale-label').textContent = `10⁻¹⁰ m`;
    document.getElementById('scale-value').textContent = levelNames[index];
    document.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('active', i === index);
    });
  }

  const levelNames = [
    'Atom', 'DNA', 'Cell', 'Human', 'City', 'Earth', 'Solar System', 'Milky Way', 'Observable Universe'
  ];

  // ---------------------------------------------------------------
  // ScrollTrigger — pin each level
  // ---------------------------------------------------------------
  const sections = document.querySelectorAll('.level-section');
  sections.forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 10%',
      end: 'bottom 10%',
      onToggle: (self) => {
        if (self.isActive) setLevel(i);
      }
    });
  });

  // ---------------------------------------------------------------
  // Per-level animations
  // ---------------------------------------------------------------
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    controls.update();

    // Rotate stars slowly
    stars.rotation.y = t * 0.02;

    // Level-specific motion
    if (activeIndex === 0 && levelGroups[0].userData.electrons) {
      levelGroups[0].userData.electrons.forEach(el => {
        el.angle += el.speed;
        el.mesh.position.x = Math.cos(el.angle) * el.radius;
        el.mesh.position.z = Math.sin(el.angle) * el.radius;
      });
      levelGroups[0].rotation.y = t * 0.05;
    }
    if (activeIndex === 1) {
      levelGroups[1].rotation.y = t * 0.08;
      levelGroups[1].rotation.x = Math.sin(t * 0.5) * 0.2;
    }
    if (activeIndex === 2) {
      levelGroups[2].rotation.y = t * 0.04;
      levelGroups[2].rotation.x = Math.sin(t * 0.3) * 0.15;
    }
    if (activeIndex === 3 && levelGroups[3].userData.particles) {
      levelGroups[3].rotation.y = t * 0.03;
      levelGroups[3].rotation.x = Math.sin(t * 0.4) * 0.1;
    }
    if (activeIndex === 4) {
      levelGroups[4].rotation.y = t * 0.02;
    }
    if (activeIndex === 5) {
      levelGroups[5].rotation.y = t * 0.02;
      if (levelGroups[5].userData.clouds) levelGroups[5].userData.clouds.rotation.y = t * 0.01;
      if (levelGroups[5].userData.atmosphere) levelGroups[5].userData.atmosphere.rotation.y = t * 0.015;
    }
    if (activeIndex === 6 && levelGroups[6].userData.planets) {
      levelGroups[6].userData.planets.forEach(p => {
        p.angle += p.speed;
        p.orbit.rotation.y = p.angle;
      });
    }
    if (activeIndex === 7 && levelGroups[7].userData.galaxy) {
      levelGroups[7].rotation.y = t * 0.015;
    }
    if (activeIndex === 8) {
      levelGroups[8].rotation.y = t * 0.008;
      levelGroups[8].rotation.x = Math.sin(t * 0.3) * 0.05;
    }

    renderer.render(scene, camera);
  }

  // ---------------------------------------------------------------
  // Intro / sound / finale interactions
  // ---------------------------------------------------------------
  let audioCtx = null;
  let osc = null;
  let gainNode = null;
  let soundOn = false;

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
    // Start at first level
    gsap.to(camera.position, { z: 6, duration: 1.5, ease: 'power2.inOut' });
  });

  // Dot navigation
  const dotsContainer = document.getElementById('nav-dots');
  levelNames.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot';
    if (i === 0) d.classList.add('active');
    d.addEventListener('click', () => setLevel(i));
    dotsContainer.appendChild(d);
  });

  // Finale: dive from universe back to human
  const finaleBtn = document.getElementById('finale-btn');
  finaleBtn.addEventListener('click', () => {
    setLevel(3); // human
    gsap.to(camera.position, { z: 4, duration: 2, ease: 'power2.inOut' });
    controls.autoRotate = true;
  });

  // Show finale button at last level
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
