// Visualizador 3D (three.js): mesa de impressão, luz suave e peça girando.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

function texturaMesa() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--grade').trim() || 'rgba(235,225,255,0.2)';
  g.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke();
  }
  const grad = g.createRadialGradient(512, 512, 60, 512, 512, 512);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.75)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export class Viewer {
  constructor(el, { interativo = true, girar = true, tamanho = null, mesa = true } = {}) {
    this.el = el;
    this.tamanhoFixo = tamanho;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !interativo });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    el.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 1, 5000);
    this.camera.position.set(60, 70, 120);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a6e8, 1.3));
    this.luz = new THREE.DirectionalLight(0xffffff, 2.4);
    this.luz.castShadow = true;
    this.luz.shadow.mapSize.set(1024, 1024);
    this.luz.shadow.bias = -0.0005;
    this.luz.shadow.radius = 6;
    this.scene.add(this.luz, this.luz.target);
    const contra = new THREE.DirectionalLight(0xd9c8ff, 0.9);
    contra.position.set(-80, 40, -60);
    this.scene.add(contra);

    this.mesa = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshBasicMaterial({ map: texturaMesa(), transparent: true, depthWrite: false })
    );
    this.mesa.rotation.x = -Math.PI / 2;
    this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.ShadowMaterial({ opacity: 0.38 }));
    this.sombra.rotation.x = -Math.PI / 2;
    this.sombra.position.y = 0.02;
    this.sombra.receiveShadow = true;
    this.mesa.visible = mesa;
    this.scene.add(this.mesa, this.sombra);

    this.grupo = new THREE.Group();
    this.scene.add(this.grupo);
    this.raio = 0;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.enabled = interativo;
    this.controls.autoRotate = girar;
    this.controls.autoRotateSpeed = 1.6;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    if (interativo) {
      let volta;
      this.controls.addEventListener('start', () => { clearTimeout(volta); this.controls.autoRotate = false; });
      this.controls.addEventListener('end', () => { if (girar) volta = setTimeout(() => (this.controls.autoRotate = true), 5000); });
    }

    // ao trocar o tema, redesenha a grade da mesa na cor certa
    this.aoMudarTema = () => {
      this.mesa.material.map.dispose();
      this.mesa.material.map = texturaMesa();
      if (!this.controls.enabled) this.renderer.render(this.scene, this.camera);
    };
    window.addEventListener('temamudou', this.aoMudarTema);

    this.vivo = true;
    this.ro = new ResizeObserver(() => this.redimensionar());
    this.ro.observe(el);
    this.redimensionar();
    if (interativo) {
      const loop = () => {
        if (!this.vivo) return;
        requestAnimationFrame(loop);
        if (document.hidden) return;
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
      };
      loop();
    }
  }

  redimensionar() {
    const w = this.tamanhoFixo?.w || this.el.clientWidth || 300;
    const h = this.tamanhoFixo?.h || this.el.clientHeight || 300;
    this.renderer.setSize(w, h, !this.tamanhoFixo);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.raio) this.enquadrar(false);
  }

  /** partes: [{ cor, posicoes }] em mm, eixo Z para cima. Devolve o tamanho {x,y,z}. */
  mostrar(partes, { reenquadrar = 'auto' } = {}) {
    for (const m of this.grupo.children) { m.geometry.dispose(); m.material.dispose(); }
    this.grupo.clear();
    const caixa = new THREE.Box3();
    for (const p of partes) {
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p.posicoes, 3));
      geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(38));
      geo.computeBoundingBox();
      caixa.union(geo.boundingBox);
      const mat = new THREE.MeshStandardMaterial({ color: p.cor, roughness: 0.52, metalness: 0.02 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      this.grupo.add(mesh);
    }
    // marca do que está na tela (cores + forma), para conferir que a prévia acompanha as opções
    this.el.dataset.peca = partes.map((p) => {
      let soma = 0;
      for (let i = 0; i < p.posicoes.length; i += 7) soma = (soma * 31 + Math.round(p.posicoes[i] * 100)) | 0;
      return `${p.cor}:${p.posicoes.length}:${soma}`;
    }).join('|');
    const tam = caixa.getSize(new THREE.Vector3());
    const centro = caixa.getCenter(new THREE.Vector3());
    // Z-up (impressão) -> Y-up (tela), centralizado e apoiado na mesa
    this.grupo.rotation.x = -Math.PI / 2;
    this.grupo.position.set(-centro.x, -caixa.min.z, centro.y);
    this.altura = tam.z;
    const raio = Math.max(8, 0.5 * Math.hypot(tam.x, tam.y, tam.z));
    const mudou = !this.raio || Math.abs(raio - this.raioEnquadrado) / this.raioEnquadrado > 0.12;
    this.raio = raio;

    const escala = Math.max(1, raio / 55);
    this.mesa.scale.setScalar(escala);
    this.sombra.scale.setScalar(escala);
    this.luz.position.set(raio * 1.2, raio * 3, raio * 1.6);
    this.luz.target.position.set(0, 0, 0);
    const s = this.luz.shadow.camera;
    s.left = s.bottom = -raio * 1.6; s.right = s.top = raio * 1.6;
    s.near = 1; s.far = raio * 8;
    s.updateProjectionMatrix();

    if (reenquadrar === true || (reenquadrar === 'auto' && mudou)) this.enquadrar(!this.raioEnquadrado);
    if (!this.controls.enabled) this.renderer.render(this.scene, this.camera);
    return { x: tam.x, y: tam.y, z: tam.z };
  }

  colorir(indice, cor) {
    this.grupo.children[indice]?.material.color.set(cor);
    const m = (this.el.dataset.peca || '').split('|');
    if (m[indice]) { m[indice] = cor + m[indice].slice(m[indice].indexOf(':')); this.el.dataset.peca = m.join('|'); }
    if (!this.controls.enabled) this.renderer.render(this.scene, this.camera);
  }

  enquadrar(primeira) {
    const alvo = new THREE.Vector3(0, this.altura * 0.45, 0);
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const fovH = 2 * Math.atan(Math.tan(fov / 2) * this.camera.aspect);
    const dist = (this.raio * 1.18) / Math.sin(Math.min(fov, fovH) / 2);
    const dir = primeira || !this.raioEnquadrado
      ? new THREE.Vector3(0.38, 0.62, 1).normalize()
      : this.camera.position.clone().sub(this.controls.target).normalize();
    this.controls.target.copy(alvo);
    this.camera.position.copy(alvo).addScaledVector(dir, dist);
    this.camera.near = dist / 50;
    this.camera.far = dist * 20;
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = dist * 0.45;
    this.controls.maxDistance = dist * 2.2;
    this.controls.update();
    this.raioEnquadrado = this.raio;
  }

  foto() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/webp', 0.9);
  }

  destruir() {
    this.vivo = false;
    window.removeEventListener('temamudou', this.aoMudarTema);
    this.ro.disconnect();
    this.controls.dispose();
    for (const m of this.grupo.children) { m.geometry.dispose(); m.material.dispose(); }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
