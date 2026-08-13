import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================================================
   1. ESCENA, CÁMARA, RENDERER
   ========================================================================= */

const container = document.getElementById('scene-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0414);
scene.fog = new THREE.FogExp2(0x1a0b2e, 0.012);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);

// ESTADO INICIAL DE LA CÁMARA: Muy lejos y desde arriba
camera.position.set(0, 100, 120); 

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

/* =========================================================================
   2. LUCES
   ========================================================================= */
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const pinkLight = new THREE.PointLight(0xff5fa2, 2.2, 120, 2);
pinkLight.position.set(0, 15, 15);
scene.add(pinkLight);

/* =========================================================================
   3. CONTROLES Y ANIMACIONES DE ESTADO (GSAP)
   ========================================================================= */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 10;
controls.maxDistance = 80;

// PAUSA INICIAL
controls.enabled = false; 
controls.autoRotate = false;
controls.autoRotateSpeed = 0.6;
controls.target.set(0, 10, 0);

controls.addEventListener('start', () => container.classList.add('is-dragging'));
controls.addEventListener('end', () => container.classList.remove('is-dragging'));

const HEART_BASE_SCALE = 0.55; 

// Variables globales de animación
const introState = {
  galaxyScale: 0,
  heartScale: HEART_BASE_SCALE 
};

let hasStarted = false; 
const introScreen = document.getElementById('intro-screen');
const startBtn = document.getElementById('start-btn');

startBtn.addEventListener('click', () => {
  // 1. Ocultar interfaz inicial
  introScreen.classList.add('fade-out');
  
  // 2. VUELO DE LA CÁMARA
  gsap.to(camera.position, {
    x: 0, y: 20, z: 30, 
    duration: 3.5, 
    ease: "power3.inOut",
    onUpdate: () => controls.update(),
    onComplete: () => {
      hasStarted = true;
      controls.autoRotate = true; 
      controls.enabled = true; 
    }
  });

  // 3. APARICIÓN DE LA GALAXIA
  gsap.to(introState, {
    galaxyScale: 1,
    duration: 3,
    ease: "power2.out"
  });

  // 4. ENJAMBRE DE POLVO ESTELAR: Dibuja el corazón volumétricamente
  const swarmObj = { progress: 0 };
  gsap.to(swarmObj, {
    progress: 1,
    duration: 4.5,
    delay: 0.8, 
    ease: "power2.inOut",
    onUpdate: () => {
      const pos = heartParticles.geometry.attributes.position.array;
      const initPos = heartParticles.geometry.attributes.initialPosition.array;
      const targetPos = heartParticles.geometry.attributes.targetPosition.array;
      const delays = heartParticles.geometry.attributes.delay.array;

      for (let i = 0; i < 4000; i++) {
        let localP = (swarmObj.progress - delays[i] * 0.4) / 0.6;
        localP = Math.max(0, Math.min(1, localP));

        const easeP = localP * localP * (3 - 2 * localP);

        pos[i*3]   = THREE.MathUtils.lerp(initPos[i*3],   targetPos[i*3],   easeP);
        pos[i*3+1] = THREE.MathUtils.lerp(initPos[i*3+1], targetPos[i*3+1], easeP);
        pos[i*3+2] = THREE.MathUtils.lerp(initPos[i*3+2], targetPos[i*3+2], easeP);
      }
      heartParticles.geometry.attributes.position.needsUpdate = true;
    }
  });

  // 4.5 ILUMINACIÓN DEL CORAZÓN 
  gsap.to(heartParticles.material, {
    opacity: 0.95,
    duration: 4.5,
    delay: 0.8,
    ease: "power2.inOut"
  });

  // 5. EXPLOSIÓN DE LOS TEXTOS DESDE EL CENTRO
  orbitSprites.forEach((sprite, index) => {
    gsap.to(sprite.position, {
      x: sprite.userData.targetX,
      y: sprite.userData.targetY,
      z: sprite.userData.targetZ,
      duration: 2,
      delay: 1.5 + (index * 0.1), 
      ease: "back.out(1.2)" 
    });
    gsap.to(sprite.scale, {
      x: sprite.userData.baseScaleX,
      y: sprite.userData.baseScaleY,
      duration: 2,
      delay: 1.5 + (index * 0.1),
      ease: "back.out(1.2)"
    });
  });

  // 6. EXPLOSIÓN DE LAS HELLO KITTYS ORBITANTES
  orbitingKittys.forEach((kitty, index) => {
    gsap.to(kitty.position, {
      x: kitty.userData.targetX,
      y: kitty.userData.targetY,
      z: kitty.userData.targetZ,
      duration: 2.2,
      delay: 1.8 + (index * 0.15), 
      ease: "back.out(1.2)",
      onComplete: () => { kitty.userData.bobbingReady = true; } // Habilita el flote
    });
    gsap.to(kitty.scale, {
      x: kitty.userData.baseScale,
      y: kitty.userData.baseScale,
      duration: 2.2,
      delay: 1.8 + (index * 0.15),
      ease: "back.out(1.2)"
    });
  });
});

/* =========================================================================
   4. CAMPO DE ESTRELLAS
   ========================================================================= */
function createStarTexture(){
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(
    size / 2, size / 2, 0,
    size / 2, size / 2, size / 2
  );
  
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');     
  gradient.addColorStop(0.15, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(0.4, 'rgba(255, 158, 203, 0.5)'); 
  gradient.addColorStop(1, 'rgba(255, 158, 203, 0)');     

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

const starTexture = createStarTexture();

function createStarField({ count, radius, size, color, opacity }){
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const r = radius * Math.cbrt(Math.random());
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    size,
    map: starTexture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending, 
    sizeAttenuation: true,
  });

  return new THREE.Points(geometry, material);
}

const starsFar = createStarField({ count: 6000, radius: 400, size: 2.0, color: 0xffffff, opacity: 1.0 });
scene.add(starsFar);

const starsMid = createStarField({ count: 2000, radius: 220, size: 3.5, color: 0xc9a6ff, opacity: 0.95 });
scene.add(starsMid);

const starsNear = createStarField({ count: 400, radius: 90, size: 6.5, color: 0xff9ecb, opacity: 1.0 });
scene.add(starsNear);

const starLayers = [
  { mesh: starsFar, speed: 0.0025 },
  { mesh: starsMid, speed: 0.004 },
  { mesh: starsNear, speed: 0.006 },
];

/* =========================================================================
   5. CORAZÓN GIGANTE DE PARTÍCULAS
   ========================================================================= */
function createParticleHeart() {
  const count = 4000;
  const positions = new Float32Array(count * 3);
  const initialPositions = new Float32Array(count * 3);
  const targetPositions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const delays = new Float32Array(count); 
  
  const coreColor = new THREE.Color(0xffa1cc); 
  const edgeColor = new THREE.Color(0xd6006b); 

  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    let targetX = 16 * Math.pow(Math.sin(t), 3);
    let targetY = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
    
    const r = Math.pow(Math.random(), 0.3); 
    targetX *= r;
    targetY *= r;

    const targetZ = (Math.random() - 0.5) * 1.5 * (1 - r);
    targetX += (Math.random() - 0.5) * 0.15;
    targetY += (Math.random() - 0.5) * 0.15;

    targetPositions[i*3] = targetX;
    targetPositions[i*3+1] = targetY;
    targetPositions[i*3+2] = targetZ;

    const startX = (Math.random() - 0.5) * 1.5;
    const startY = -11.6 + (Math.random() - 0.5) * 1.5;
    const startZ = (Math.random() - 0.5) * 1.5;

    positions[i*3] = startX;
    positions[i*3+1] = startY;
    positions[i*3+2] = startZ;

    initialPositions[i*3] = startX;
    initialPositions[i*3+1] = startY;
    initialPositions[i*3+2] = startZ;

    delays[i] = Math.random(); 

    const mixedColor = coreColor.clone().lerp(edgeColor, r);
    colors[i*3] = mixedColor.r;
    colors[i*3+1] = mixedColor.g;
    colors[i*3+2] = mixedColor.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('initialPosition', new THREE.BufferAttribute(initialPositions, 3));
  geometry.setAttribute('targetPosition', new THREE.BufferAttribute(targetPositions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('delay', new THREE.BufferAttribute(delays, 1));

  const material = new THREE.PointsMaterial({
    size: 0.45, 
    map: starTexture, 
    transparent: true,
    opacity: 0, 
    vertexColors: true,
    depthWrite: false,
    blending: THREE.NormalBlending, 
  });

  return new THREE.Points(geometry, material);
}

const heartParticles = createParticleHeart();
heartParticles.position.set(0, 11, 0); 
heartParticles.scale.set(HEART_BASE_SCALE, HEART_BASE_SCALE, HEART_BASE_SCALE);
scene.add(heartParticles);

/* =========================================================================
   5.5 GALAXIA ESPIRAL Y AGUJERO NEGRO (SHADERMATERIAL)
   ========================================================================= */
const GALAXY_PARAMS = {
  count: 20000,
  radius: 26,             
  branches: 5,             
  spin: 1.3,                
  randomness: 0.4,          
  randomnessPower: 3,       
  insideColor: 0xfff2fb,    
  midColor: 0xff2fb0,       
  outsideColor: 0xffffff,   // Exterior blanco puro
};

function createGalaxySpiral(params){
  const { count, radius, branches, spin, randomness, randomnessPower,
          insideColor, midColor, outsideColor } = params;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const scales = new Float32Array(count); 

  const colorInside = new THREE.Color(insideColor);
  const colorMid = new THREE.Color(midColor);
  const colorOutside = new THREE.Color(outsideColor);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const r = Math.random() * radius;
    const branchAngle = ((i % branches) / branches) * Math.PI * 2;
    const spinAngle = r * spin;

    const randomSign = () => (Math.random() < 0.5 ? 1 : -1);
    const randomX = Math.pow(Math.random(), randomnessPower) * randomSign() * randomness * r;
    const randomY = Math.pow(Math.random(), randomnessPower) * randomSign() * randomness * r * 0.15;
    const randomZ = Math.pow(Math.random(), randomnessPower) * randomSign() * randomness * r;

    const angle = branchAngle + spinAngle;

    positions[i3] = Math.cos(angle) * r + randomX;
    positions[i3 + 1] = randomY;                       
    positions[i3 + 2] = Math.sin(angle) * r + randomZ;

    const t = r / radius; 

    const mixedColor = t < 0.5
      ? colorInside.clone().lerp(colorMid, t / 0.5)
      : colorMid.clone().lerp(colorOutside, (t - 0.5) / 0.5);

    colors[i3] = mixedColor.r;
    colors[i3 + 1] = mixedColor.g;
    colors[i3 + 2] = mixedColor.b;

    scales[i] = Math.random() * (1.0 - t * 0.8) + 0.2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    transparent: true,
    vertexColors: true,
    uniforms: {
      uSize: { value: 300.0 }, 
      uTexture: { value: starTexture } 
    },
    vertexShader: `
      uniform float uSize;
      attribute float aScale;
      varying vec3 vColor;

      void main() {
        vec4 modelPosition = modelMatrix * vec4(position, 1.0);
        vec4 viewPosition = viewMatrix * modelPosition;
        vec4 projectionPosition = projectionMatrix * viewPosition;

        gl_Position = projectionPosition;
        gl_PointSize = uSize * aScale * (1.0 / -viewPosition.z);
        
        vColor = color;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      varying vec3 vColor;

      void main() {
        vec4 textureColor = texture2D(uTexture, gl_PointCoord);
        gl_FragColor = vec4(vColor, 1.0) * textureColor;
      }
    `
  });

  return new THREE.Points(geometry, material);
}

const galaxyDisk = createGalaxySpiral(GALAXY_PARAMS);

// El Horizonte de Sucesos (Vacío Absoluto en 3D)
const blackHoleCore = new THREE.Mesh(
  new THREE.SphereGeometry(1.8, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0x000000 }) 
);
blackHoleCore.position.y = 0; 

// El Disco de Acreción (Anillo de luz interior)
const accretionDisk = new THREE.Mesh(
  new THREE.RingGeometry(2.0, 5.0, 64),
  new THREE.MeshBasicMaterial({
    color: 0xff5fa2,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, 
    depthWrite: false
  })
);
accretionDisk.rotation.x = -Math.PI / 2; 
accretionDisk.position.y = 0; 

// El Halo/Corona (Resplandor difuso detrás del agujero negro)
const coreGlow = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 16),
  new THREE.MeshBasicMaterial({
    map: starTexture,
    color: 0xff2fb0,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true 
  })
);
coreGlow.rotation.x = -Math.PI / 2;
coreGlow.position.y = -0.1; 

const galaxyGroup = new THREE.Group();
galaxyGroup.add(galaxyDisk, coreGlow, accretionDisk, blackHoleCore);
galaxyGroup.position.y = -0.6; 

galaxyGroup.scale.set(0, 0, 0);
scene.add(galaxyGroup);

const GALAXY_ROTATION_SPEED = 0.035; 

/* =========================================================================
   6. ELEMENTOS ORBITANTES (TEXTOS Y HELLO KITTYS)
   ========================================================================= */
const orbitData = [
  { label:'Feliz Cumple Mes', icon:'💗', special:false, title:'Feliz Cumple Mes', dedication:'Este es el primer 13 de muchos juntos mi amor, otra razón para celebrar y darnos mucho amor. Cada mes que pasa te quiero más.', img: 'https://i.postimg.cc/fLbhxzVL/Una-flor-pa-otra-flor.jpg' },
  { label:'Día 13', icon:'🌙', special:true, title:'Nuestro día 13', dedication:'El día en que el universo decidió alinear nuestras vidas.', img: 'https://i.postimg.cc/bw8YZj99/image.jpg' },
  { label:'Mi Amor', icon:'💖', special:false, title:'Mi amor', dedication:'Así te digo, así te siento: mi amor, mi persona favorita del cosmos entero.', img: 'https://i.postimg.cc/150shj13/homem-aranha-fofo.jpg' },
  { label:'Eres mi todo', icon:'✨', special:false, title:'Eres mi todo', dedication:'Entre tantas estrellas, tú sigues siendo la única que no quiero dejar mirar para siempre. Destacas como ninguna otra persona.', img: 'https://i.postimg.cc/3JhQBF4c/descarga-(3).jpg' },
  { label:'Juntos por siempre', icon:'🎀', special:false, title:'Juntos por siempre', dedication:'Nuestra propia constelación: dulce, brillante y única en el universo. cada dia que pasa creo que fuimos hechos para el otro', img: 'https://i.postimg.cc/T3PS77dT/uju-hateu-kong-jian-Space.jpg' },
  { label:'Te quiero infinito', icon:'💫', special:false, title:'Te quiero infinito', dedication:'Como el espacio, lo nuestro no tiene límites ni orillas.', img: 'https://i.postimg.cc/90W1400k/descarga-(4).jpg' },
  { label:'Mi lugar favorito', icon:'🪐', special:false, title:'Mi lugar favorito', dedication:'No importa en donde esté, Estar a tu lado es estar en casa.', img: 'https://i.postimg.cc/tCJt8LxL/ɑ-𝖽𝖽-ɑ𝗆-ɑe-lang.jpg' },
  // Nuevos elementos para hacer el cinturón más denso e inmersivo:
  { label:'Mi universo', icon:'🌌', special:false, title:'Mi universo entero', dedication:'A tu lado descubrí que el universo no está allá afuera, sino en tus ojos que no puedo dejar de mirar.', img: 'https://i.postimg.cc/D0Ms2wX6/image.jpg' },
  { label:'Dulce casualidad', icon:'🍀', special:false, title:'La mejor casualidad', dedication:'De entre millones de personas, tuve la suerte de chocar contigo y nunca me arrepentire de lo nuestro.', img: 'https://i.postimg.cc/85krM6d9/descarga-(5).jpg' },
  { label:'Primer beso', icon:'💋', special:false, title:'Aquel primer beso', dedication:'Ese dia tu no sabes como iba de vuelta a mi casita, como niño saltando de felicdad por ti.', img: 'https://i.postimg.cc/QMmF8MLW/image.jpg' },
  { label:'Tu sonrisa', icon:'😊', special:false, title:'Magia pura', dedication:'Es lo único que necesito para iluminar mis días más oscuros.', img: 'https://i.postimg.cc/NG9R41vq/Iguro-Obanai-Mitsuri-Kanroji.jpg' },
  { label:'Mi promesa', icon:'🤞', special:false, title:'Mi promesa', dedication:'Cuidarte, respetarte y llenarte de besos hasta que se apaguen las estrellas.', img: 'https://i.postimg.cc/C5kBVswx/funny-cat-pic-for-uuu-(1º-º-1).jpg' },
  { label:'Futuro brillante', icon:'🚀', special:false, title:'Lo que nos espera', dedication:'Un viaje hermoso lleno de sueños por cumplir y nuevas galaxias por conquistar juntos.', img: 'https://i.postimg.cc/63GTdf2T/tien.jpg' }
];

function createOrbitLabelTexture(icon, label){
  const paddingX = 20; 
  const fontSize = 40;
  const iconFontSize = 46;

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  measureCtx.font = `800 ${fontSize}px 'Quicksand', sans-serif`;
  const textWidth = measureCtx.measureText(label).width;
  const iconWidth = iconFontSize * 1.15;

  const width = Math.ceil(iconWidth + textWidth + paddingX * 2);
  const height = 128; 

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.shadowColor = '#ff5fa2'; 
  ctx.shadowBlur = 24;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  ctx.font = `${iconFontSize}px sans-serif`;
  ctx.fillText(icon, paddingX, height / 2);

  ctx.fillStyle = '#ffffff'; 
  ctx.font = `800 ${fontSize}px 'Quicksand', sans-serif`;
  ctx.fillText(label, paddingX + iconWidth, height / 2);

  ctx.fillText(icon, paddingX, height / 2);
  ctx.fillText(label, paddingX + iconWidth, height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return { texture, aspect: width / height };
}

const ORBIT_SPRITE_HEIGHT = 2.1; 
const orbitGroup = new THREE.Group();
scene.add(orbitGroup);
const orbitSprites = [];

// CREACIÓN DE LOS TEXTOS DEL CINTURÓN (16 elementos)
orbitData.forEach((item, i) => {
  const angle = (Math.PI * 2 / orbitData.length) * i;
  
  // RADIOS desde 20 hasta 45 para crear un disco ancho
  const radius = 20 + Math.random() * 25; 
  // ALTURAS variables desde -8 hasta +10
  const randomY = -8 + Math.random() * 18; 

  const { texture, aspect } = createOrbitLabelTexture(item.icon, item.label);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  
  sprite.userData = {
    index: i,
    targetX: Math.sin(angle) * radius,
    targetY: randomY,
    targetZ: Math.cos(angle) * radius,
    baseScaleX: ORBIT_SPRITE_HEIGHT * aspect,
    baseScaleY: ORBIT_SPRITE_HEIGHT
  };

  sprite.position.set(0, 0, 0);
  sprite.scale.set(0, 0, 1);

  orbitGroup.add(sprite);
  orbitSprites.push(sprite);
});

// CREACIÓN DE LAS HELLO KITTYS ORBITANTES (8 Elementos)
const textureLoader = new THREE.TextureLoader();
const kittyOrbTex = textureLoader.load('https://i.postimg.cc/g0S7bv0R/hello-removebg-preview.png'); // Reemplaza esto con tu URL de la kitty orbitante
kittyOrbTex.colorSpace = THREE.SRGBColorSpace;

const kittyOrbitGroup = new THREE.Group();
scene.add(kittyOrbitGroup);
const orbitingKittys = [];

for (let i = 0; i < 8; i++) {
  const angle = (Math.PI * 2 / 8) * i;
  // Radios entre 25 y 40 para mezclarse con el texto
  const radius = 25 + Math.random() * 15; 
  // Alturas intercaladas
  const y = -6 + Math.random() * 14; 

  const mat = new THREE.SpriteMaterial({ map: kittyOrbTex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);

  sprite.userData = {
    targetX: Math.sin(angle) * radius,
    targetY: y,
    targetZ: Math.cos(angle) * radius,
    baseScale: 3.5, // Tamaño de las Kittys
    phase: Math.random() * Math.PI * 2, // Desfase para que no reboten al mismo tiempo
    bobSpeed: 1.2 + Math.random() * 0.8, // Velocidad del rebote arriba-abajo
    bobbingReady: false // Bandera para saber cuándo empezar a rebotar
  };

  // Empiezan ocultas en el centro
  sprite.position.set(0, 0, 0);
  sprite.scale.set(0, 0, 1);

  kittyOrbitGroup.add(sprite);
  orbitingKittys.push(sprite);
}

const ORBIT_ANGULAR_SPEED = 0.14; 

/* =========================================================================
   7. RAYCASTER
   ========================================================================= */
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();     
const pointerDownPos = new THREE.Vector2(); 
const CLICK_DRAG_THRESHOLD = 6; 

function updatePointerNDC(event, target){
  const rect = renderer.domElement.getBoundingClientRect();
  target.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  target.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerDownPos.set(event.clientX, event.clientY);
});

renderer.domElement.addEventListener('pointerup', (event) => {
  const movedDistance = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
  if (movedDistance > CLICK_DRAG_THRESHOLD) return;

  updatePointerNDC(event, pointerNDC);
  raycaster.setFromCamera(pointerNDC, camera);

  // Solo detecta clics sobre los textos (orbitSprites), no en las Kittys
  const intersections = raycaster.intersectObjects(orbitSprites, false);
  if (intersections.length > 0) {
    const clickedSprite = intersections[0].object;
    openModal(clickedSprite.userData.index);
  }
});

/* =========================================================================
   8. MODAL
   ========================================================================= */
const modalOverlay = document.getElementById('modalOverlay');
const modalCard = document.querySelector('.modal-card');
const modalTitle = document.getElementById('modalTitle');
const modalImg = document.getElementById('modalImg');
const modalText = document.getElementById('modalText');
const closeBtn = document.getElementById('closeBtn');

let isOrbitPaused = false;
let wasAutoRotating = controls.autoRotate; 

function openModal(index){
  const data = orbitData[index];
  modalTitle.textContent = data.title;
  
  // ¡AQUÍ ESTÁ LA MAGIA! Ahora usa la imagen asociada a la frase que tocaste
  modalImg.src = data.img; 
  
  modalImg.alt = data.title;
  modalText.textContent = data.dedication;
  modalCard.classList.toggle('is-highlight', !!data.special);

  isOrbitPaused = true;
  wasAutoRotating = controls.autoRotate;
  controls.autoRotate = false;
  modalOverlay.classList.add('active');
}

function closeModal(){
  modalOverlay.classList.remove('active');
  isOrbitPaused = false;
  controls.autoRotate = wasAutoRotating;
}

closeBtn.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (event) => {
  if (event.target === modalOverlay) closeModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalOverlay.classList.contains('active')) closeModal();
});

/* =========================================================================
   9. BUCLE DE ANIMACIÓN
   ========================================================================= */
const clock = new THREE.Clock();

function animate(){
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  const delta = clock.getDelta();

  galaxyGroup.scale.setScalar(introState.galaxyScale);

  const pulse = (Math.sin(elapsed * 2.4) + 1) / 2;       
  const currentHeartScale = introState.heartScale * (0.94 + pulse * 0.14);
  heartParticles.scale.set(currentHeartScale, currentHeartScale, currentHeartScale);
  heartParticles.rotation.y += delta * 0.2; 

  const glowPulse = (Math.sin(elapsed * 1.5) + 1) / 2;
  coreGlow.scale.setScalar(0.9 + glowPulse * 0.25);
  coreGlow.material.opacity = 0.6 + glowPulse * 0.3;

  // El disco de acreción gira a gran velocidad 
  accretionDisk.rotation.z -= delta * 2.5; 

  if (hasStarted) {
    starLayers.forEach(({ mesh, speed }) => { mesh.rotation.y += speed * delta; });
    galaxyGroup.rotation.y += GALAXY_ROTATION_SPEED * delta;
    
    if (!isOrbitPaused) {
      // Rotación opuesta y velocidades distintas para efecto Parallax
      orbitGroup.rotation.y += ORBIT_ANGULAR_SPEED * delta;
      kittyOrbitGroup.rotation.y -= (ORBIT_ANGULAR_SPEED * 0.75) * delta;
    }
  }

  // Animación de rebote (Bobbing) para las Hello Kittys orbitantes
  orbitingKittys.forEach(k => {
    if (k.userData.bobbingReady) {
      // Suma una onda sinusoidal a su altura objetivo (targetY)
      k.position.y = k.userData.targetY + Math.sin(elapsed * k.userData.bobSpeed + k.userData.phase) * 1.2;
    }
  });

  controls.update(); 
  renderer.render(scene, camera);
}

animate();

/* =========================================================================
   10. RESPONSIVE
   ========================================================================= */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
