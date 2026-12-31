import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const THREE_VER = '0.158.0';
const GSAP_VER  = '3.12.5';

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

  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x020205, 0.003);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 10000);
  camera.position.set(0, 0, 15);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // OrbitControls with full touch rotation & zoom enabled
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enableZoom = true;
  controls.zoomSpeed = 1.2;
  controls.minDistance = 1;
  controls.maxDistance = 500;
  controls.enableRotate = true;
  controls.rotateSpeed = 1.0;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;

  // Bright ambient & directional lights so objects are clearly visible
  const ambLight = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambLight);

  const dirLight = new THREE.DirectionalLight(0x00f3ff, 2.5);
  dirLight.position.set(20, 30, 20);
  scene.add(dirLight);

  const pointLight = new THREE.PointLight(0xffd700, 3, 300);
  pointLight.position.set(-20, -10, 20);
  scene.add(pointLight);

  // Starfield
  function createStars(count = 5000) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i]     = (Math.random() - 0.5) * 1200;
      pos[i + 1] = (Math.random() - 0.5) * 1200;
      pos[i + 2] = (Math.random() - 0.5) * 1200;
      const c = 0.6 + Math.random() * 0.4;
      col[i]     = c; col[i + 1] = c * 0.8; col[i + 2] = 1;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.9 });
    const stars = new THREE.Points(geo, mat);
    scene.add(stars);
    return stars;
  }
  const stars = createStars();

  // ---------------------------------------------------------------
  // Distinct Levels spaced out on Z-axis to prevent any overlap
  // ---------------------------------------------------------------
  const levelGroups = [];
  const levelNames = [
    'Atom', 'DNA', 'Cell', 'Human', 'City', 'Earth', 'Solar System', 'Milky Way', 'Observable Universe'
  ];

  function addLevel(group, zPos) {
    group.position.z = zPos;
    scene.add(group);
    levelGroups.push(group);
    group.visible = false;
    group.traverse((obj) => { if (obj.isMesh || obj.isPoints) obj.visible = false; });
    return group;
  }

  // Z-spacing intervals for each of the 9 levels
  const zSpaces = [0, -100, -200, -300, -400, -500, -600, -700, -800];

  // 0. ATOM
  {
    const g = new THREE.Group();
    const nucGeo = new THREE.SphereGeometry(1.2, 32, 32);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xff6600, emissiveIntensity: 0.8, roughness: 0.2 });
    g.add(new THREE.Mesh(nucGeo, nucMat));

    for (let i = 0; i < 3; i++) {
      const ringGeo = new THREE.TorusGeometry(3.5 + i * 0.8, 0.06, 16, 100);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x00f3ff, emissive: 0x00f3ff, emissiveIntensity: 0.8 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      g.add(ring);
    }
    addLevel(g, zSpaces[0]);
  }

  // 1. DNA
  {
    const g = new THREE.Group();
    for (let h = 0; h < 2; h++) {
      const points = [];
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        points.push(new THREE.Vector3(Math.sin(t * Math.PI * 8 + h * Math.PI) * 2, (t - 0.5) * 12, Math.cos(t * Math.PI * 8 + h * Math.PI) * 2));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, 0.2, 12, false);
      const mat = new THREE.MeshStandardMaterial({ color: h === 0 ? 0x00f3ff : 0x8b5cf6, emissive: h === 0 ? 0x00f3ff : 0x8b5cf6, emissiveIntensity: 0.6 });
      g.add(new THREE.Mesh(geo, mat));
    }
    addLevel(g, zSpaces[1]);
  }

  // 2. CELL
  {
    const g = new THREE.Group();
    const memGeo = new THREE.SphereGeometry(4, 48, 48);
    const memMat = new THREE.MeshStandardMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.35, roughness: 0.1, wireframe: false });
    g.add(new THREE.Mesh(memGeo, memMat));

    const nucGeo = new THREE.SphereGeometry(1.6, 32, 32);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x4400aa, emissiveIntensity: 0.8 });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    nucleus.position.set(0.5, 0.5, 0);
    g.add(nucleus);
    addLevel(g, zSpaces[2]);
  }

  // 3. HUMAN
  {
    const g = new THREE.Group();
    const count = 6000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 1.8 + Math.random() * 0.8;
      pos[i * 3]     = r * Math.sin(phi) * Math.cos(theta) * 0.8;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 5;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * 0.8;
      col[i * 3] = 0; col[i * 3 + 1] = 0.9; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.95 });
    g.add(new THREE.Points(geo, mat));
    addLevel(g, zSpaces[3]);
  }

  // 4. CITY
  {
    const g = new THREE.Group();
    for (let i = 0; i < 70; i++) {
      const h = 4 + Math.random() * 16;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, h, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x151525, roughness: 0.3, metalness: 0.8 })
      );
      b.position.set((Math.random() - 0.5) * 35, h / 2 - 3, (Math.random() - 0.5) * 35);
      g.add(b);
    }
    addLevel(g, zSpaces[4]);
  }

  // 5. EARTH
  {
    const g = new THREE.Group();
    const earthGeo = new THREE.SphereGeometry(3.5, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({ color: 0x2266cc, roughness: 0.4, metalness: 0.2, emissive: 0x051133, emissiveIntensity: 0.5 });
    g.add(new THREE.Mesh(earthGeo, earthMat));

    const atmGeo = new THREE.SphereGeometry(3.8, 64, 64);
    const atmMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.25, side: THREE.BackSide });
    g.add(new THREE.Mesh(atmGeo, atmMat));
    addLevel(g, zSpaces[5]);
  }

  // 6. SOLAR SYSTEM
  {
    const g = new THREE.Group();
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 48, 48),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 })
    );
    g.add(sun);
    g.add(new THREE.PointLight(0xffaa00, 5, 400));

    const planetColors = [0x888888, 0xddaa55, 0x3366ff, 0xcc4422, 0xffcc99];
    planetColors.forEach((col, idx) => {
      const dist = 5 + idx * 3.5;
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.4 + idx * 0.1, 32, 32),
        new THREE.MeshStandardMaterial({ color: col })
      );
      p.position.set(dist, 0, 0);
      g.add(p);
    });
    addLevel(g, zSpaces[6]);
  }

  // 7. MILKY WAY
  {
    const g = new THREE.Group();
    const count = 15000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = Math.random() * 18;
      const theta = Math.sqrt(i) * 3.5;
      pos[i * 3]     = r * Math.cos(theta);
      pos[i * 3 + 1] = (Math.random() - 0.5) * 2;
      pos[i * 3 + 2] = r * Math.sin(theta);
      col[i * 3] = 0.5; col[i * 3 + 1] = 0.7; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.1, vertexColors: true, transparent: true, opacity: 0.9 });
    g.add(new THREE.Points(geo, mat));
    addLevel(g, zSpaces[7]);
  }

  // 8. OBSERVABLE UNIVERSE
  {
    const g = new THREE.Group();
    const count = 20000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(Math.random() * 2 - 1);
      const r = 15 + Math.random() * 45;
      pos[i * 3]     = r * Math.sin(v) * Math.cos(u);
      pos[i * 3 + 1] = r * Math.sin(v) * Math.sin(u);
      pos[i * 3 + 2] = r * Math.cos(v);
      col[i * 3] = 0.8; col[i * 3 + 1] = 0.3; col[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.85 });
    g.add(new THREE.Points(geo, mat));
    addLevel(g, zSpaces[8]);
  }

  // ---------------------------------------------------------------
  // Level Switching & Camera Transition
  // ---------------------------------------------------------------
  let activeIndex = -1;

  function setLevel(index) {
    if (index === activeIndex) return;

    if (activeIndex >= 0) {
      levelGroups[activeIndex].visible = false;
      levelGroups[activeIndex].traverse(o => { if (o.isMesh || o.isPoints) o.visible = false; });
    }

    activeIndex = index;
    levelGroups[index].visible = true;
    levelGroups[index].traverse(o => { if (o.isMesh || o.isPoints) o.visible = true; });

    document.getElementById('scale-label').textContent = `Level 0${index + 1}`;
    document.getElementById('scale-value').textContent = levelNames[index];
    document.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('active', i === index);
    });

    // Move camera smoothly to target level Z position
    gsap.to(camera.position, {
      z: zSpaces[index] + 12,
      x: 0,
      y: 0,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: () => {
        controls.target.set(0, 0, zSpaces[index]);
      }
    });
  }

  const sections = document.querySelectorAll('.level-section');
  sections.forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 20%',
      end: 'bottom 20%',
      onEnter: () => setLevel(i),
      onEnterBack: () => setLevel(i),
    });
  });

  // Animation Loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    controls.update();

    stars.rotation.y = t * 0.01;

    if (activeIndex >= 0 && levelGroups[activeIndex]) {
      levelGroups[activeIndex].rotation.y = t * 0.05;
    }

    renderer.render(scene, camera);
  }

  // Zoom Buttons
  document.getElementById('zoom-in').addEventListener('click', () => {
    controls.dollyIn(0.8);
    controls.update();
  });
  document.getElementById('zoom-out').addEventListener('click', () => {
    controls.dollyOut(1.25);
    controls.update();
  });

  // Intro & Audio
  document.getElementById('begin-btn').addEventListener('click', () => {
    document.getElementById('intro').classList.add('hidden');
    document.getElementById('ui').classList.remove('hidden');
    setLevel(0);
  });

  const dotsContainer = document.getElementById('nav-dots');
  levelNames.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot';
    if (i === 0) d.classList.add('active');
    d.addEventListener('click', () => setLevel(i));
    dotsContainer.appendChild(d);
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  animate();
}

init().catch(console.error);
