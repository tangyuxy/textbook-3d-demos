/* =========================================================
   课本3D互动演示 · 公共内核
   用法：
     APP.add({key,name,no,grade,title,reading,conclusion,build});
     APP.start();
   build() 返回 {group, view, controls, update, onReady, onActivate, pickables, onPick}
   ========================================================= */
window.APP = (function () {
  'use strict';

  const canvas = document.getElementById('scene');
  const stageEl = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1526');

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
  const clock = new THREE.Clock();

  const hemi = new THREE.HemisphereLight(0xc6dbff, 0x16203a, 0.95);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
  keyLight.position.set(7, 11, 8);
  const rimLight = new THREE.DirectionalLight(0x8fb4ff, 0.55);
  rimLight.position.set(-9, 4, -7);
  scene.add(hemi, keyLight, rimLight);

  const FONT = '"Microsoft YaHei","PingFang SC",-apple-system,sans-serif';

  /* ---------------- 相机轨道 ---------------- */
  const view = {
    target: new THREE.Vector3(0, 1.4, 0),
    radius: 9, theta: 0.5, phi: 1.16, minR: 2.2, maxR: 32
  };
  function applyCamera() {
    const p = view.phi, t = view.theta, r = view.radius;
    camera.position.set(
      view.target.x + r * Math.sin(p) * Math.sin(t),
      view.target.y + r * Math.cos(p),
      view.target.z + r * Math.sin(p) * Math.cos(t)
    );
    camera.lookAt(view.target);
  }
  function setView(preset) {
    if (!preset) return;
    if (preset.radius) view.radius = preset.radius;
    if (preset.theta !== undefined) view.theta = preset.theta;
    if (preset.phi !== undefined) view.phi = preset.phi;
    if (preset.target) view.target.copy(preset.target);
    applyCamera();
  }

  let dragging = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; lastX = e.clientX; lastY = e.clientY; downX = e.clientX; downY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    view.theta -= dx * 0.0062;
    view.phi = Math.max(0.16, Math.min(Math.PI - 0.16, view.phi - dy * 0.0062));
    applyCamera();
  });
  canvas.addEventListener('pointerup', function (e) {
    const moved = Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY);
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved < 5) doPick(e);
  });
  canvas.addEventListener('pointercancel', function () { dragging = false; });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    view.radius = Math.max(view.minR, Math.min(view.maxR, view.radius * Math.exp(e.deltaY * 0.0011)));
    applyCamera();
  }, { passive: false });

  let currentModule = null;
  const raycaster = new THREE.Raycaster();
  function doPick(e) {
    if (!currentModule) return;
    const targets = currentModule.pickables;
    if (!targets || !targets.length) return;
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length && currentModule.onPick) currentModule.onPick(hits[0]);
  }

  function resize() {
    const w = stageEl.clientWidth || 800;
    const h = stageEl.clientHeight || 520;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stageEl);
  window.addEventListener('resize', resize);

  /* ---------------- 通用工具 ---------------- */
  function disposeObj(obj) {
    obj.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h; return c;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function textSprite(text, opt) {
    opt = opt || {};
    const height = opt.height || 0.32;
    const fs = 64;
    const color = opt.color || '#eaf2ff';
    const bg = opt.bg === null ? null : (opt.bg || 'rgba(10,18,32,0.82)');
    const border = opt.border === null ? null : (opt.border || 'rgba(140,180,255,0.45)');
    const measure = makeCanvas(8, 8).getContext('2d');
    measure.font = '700 ' + fs + 'px ' + FONT;
    const tw = Math.ceil(measure.measureText(text).width);
    const padX = bg ? 30 : 8;
    const w = tw + padX * 2, h = fs + 26;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.font = '700 ' + fs + 'px ' + FONT;
    if (bg) {
      roundRect(ctx, 1.5, 1.5, w - 3, h - 3, 24);
      ctx.fillStyle = bg; ctx.fill();
      if (border) { ctx.strokeStyle = border; ctx.lineWidth = 3; ctx.stroke(); }
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opt.stroke) { ctx.lineWidth = 9; ctx.strokeStyle = opt.stroke; ctx.strokeText(text, w / 2, h / 2 + 2); }
    ctx.fillText(text, w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(height * w / h, height, 1);
    return sp;
  }

  let shadowTex = null;
  function shadowTexture() {
    if (shadowTex) return shadowTex;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const gd = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
    gd.addColorStop(0, 'rgba(0,0,0,0.5)');
    gd.addColorStop(0.55, 'rgba(0,0,0,0.16)');
    gd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gd; ctx.fillRect(0, 0, 256, 256);
    shadowTex = new THREE.CanvasTexture(c);
    return shadowTex;
  }
  function groundShadow(radius, x, z) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x || 0, 0.012, z || 0);
    return m;
  }
  function groundDisc(radius, color) {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 80),
      new THREE.MeshBasicMaterial({ color: color || 0x0d1828 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = -0.004;
    return m;
  }
  function circleLine(radius, y, color, op) {
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const a = i / 120 * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: color || 0x7fb2ff, transparent: true, opacity: op === undefined ? 0.6 : op
    }));
  }

  /* ---------------- 面板 ---------------- */
  const navEl = document.getElementById('nav');
  const controlsEl = document.getElementById('controls');
  const statusEl = document.getElementById('status');
  const gradeEl = document.getElementById('gradeTag');
  const titleEl = document.getElementById('modTitle');
  const readingEl = document.getElementById('reading');
  const conclusionEl = document.getElementById('conclusion');
  const stageTagEl = document.getElementById('stageTag');

  function setStatus(html) { if (statusEl) statusEl.innerHTML = html; }

  const controlRefs = {};
  function renderControls(defs) {
    controlsEl.innerHTML = '';
    controlRefs.slider = null;
    (defs || []).forEach(function (d, idx) {
      if (d.type === 'button') {
        const b = document.createElement('button');
        b.className = 'btn' + (d.ghost ? ' ghost' : '');
        b.textContent = d.label;
        b.addEventListener('click', function () { d.onClick(b); });
        controlsEl.appendChild(b);
        controlRefs['btn' + idx] = b;
      } else if (d.type === 'slider') {
        const wrap = document.createElement('div');
        wrap.className = 'slider';
        const lab = document.createElement('label');
        const span = document.createElement('span');
        span.textContent = d.label;
        const val = document.createElement('b');
        val.textContent = d.fmt ? d.fmt(d.value) : d.value;
        lab.appendChild(span); lab.appendChild(val);
        const input = document.createElement('input');
        input.type = 'range';
        input.min = d.min; input.max = d.max; input.step = d.step; input.value = d.value;
        input.style.setProperty('--p', ((d.value - d.min) / (d.max - d.min) * 100) + '%');
        input.addEventListener('input', function () {
          const v = parseFloat(input.value);
          val.textContent = d.fmt ? d.fmt(v) : v;
          input.style.setProperty('--p', ((v - d.min) / (d.max - d.min) * 100) + '%');
          d.onInput(v);
        });
        wrap.appendChild(lab); wrap.appendChild(input);
        controlsEl.appendChild(wrap);
        controlRefs.slider = input;
        controlRefs.sliderVal = val;
      } else if (d.type === 'seg') {
        const wrap = document.createElement('div');
        wrap.className = 'seg';
        d.options.forEach(function (o) {
          const b = document.createElement('button');
          b.textContent = o.label;
          if (o.value === d.value) b.classList.add('on');
          b.addEventListener('click', function () {
            Array.prototype.forEach.call(wrap.children, function (c) { c.classList.remove('on'); });
            b.classList.add('on');
            d.onChange(o.value);
          });
          wrap.appendChild(b);
        });
        controlsEl.appendChild(wrap);
      }
    });
  }

  /* ---------------- 模块调度 ---------------- */
  const MODULES = [];
  let currentIndex = -1;

  function activate(index) {
    if (index === currentIndex && currentModule) return;
    if (currentModule) {
      scene.remove(currentModule.group);
      disposeObj(currentModule.group);
      currentModule = null;
    }
    currentIndex = index;
    const def = MODULES[index];

    Array.prototype.forEach.call(navEl.children, function (el, i) {
      el.classList.toggle('active', i === index);
    });

    gradeEl.textContent = def.grade || '';
    titleEl.textContent = def.title || def.name;
    readingEl.innerHTML = def.reading || '';
    conclusionEl.innerHTML = def.conclusion || '';
    stageTagEl.textContent = def.tip || '拖动旋转 · 滚轮缩放';

    const mod = def.build();
    mod._def = def;
    controlRefs.hooks = [];

    // 全局补光复位
    hemi.intensity = 0.95;
    keyLight.intensity = 1.5;
    rimLight.intensity = 0.55;

    renderControls(mod.controls);
    scene.add(mod.group);
    setView(mod.view);
    currentModule = mod;
    if (mod.onActivate) mod.onActivate();

    statusEl.innerHTML = '—';
    if (mod.onReady) mod.onReady();
    if (!statusEl.innerHTML || statusEl.innerHTML === '—') setStatus('拖动旋转观察。');

    // 按钮可用状态同步
    (mod.controls || []).forEach(function (d, i) {
      if (d.type === 'button' && d.enabled) {
        const b = controlRefs['btn' + i];
        if (b) controlRefs.hooks.push(function () { b.disabled = !d.enabled(); });
      }
    });

    try { history.replaceState(null, '', '#' + def.key); } catch (e) {}
  }

  function start() {
    MODULES.forEach(function (def, i) {
      const b = document.createElement('button');
      b.className = 'nav-item';
      b.innerHTML = '<span class="no">' + (def.no || ('0' + (i + 1))) + '</span><span><span class="nm">' +
        def.name + '</span><span class="gr">' + (def.grade || '') + '</span></span>';
      b.dataset.grade = def.grade || '';
      b.dataset.key = def.key || '';
      b.addEventListener('click', function () { activate(i); });
      navEl.appendChild(b);
    });

    const fs = document.getElementById('fsBtn');
    if (fs) {
      fs.addEventListener('click', function () {
        if (!document.fullscreenElement) stageEl.requestFullscreen && stageEl.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      });
      document.addEventListener('fullscreenchange', function () { setTimeout(resize, 60); });
    }

    function loop() {
      requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (currentModule && currentModule.update) currentModule.update(dt);
      renderer.render(scene, camera);
    }

    resize();
    applyCamera();

    const startKey = (location.hash || '').replace('#', '');
    let startIndex = 0;
    MODULES.forEach(function (d, i) { if (d.key === startKey) startIndex = i; });
    activate(startIndex);
    loop();
  }

  return {
    THREE: THREE,
    scene: scene,
    camera: camera,
    lights: { hemi: hemi, keyLight: keyLight, rimLight: rimLight },
    add: function (def) { MODULES.push(def); },
    start: start,
    setStatus: setStatus,
    setView: setView,
    textSprite: textSprite,
    groundDisc: groundDisc,
    groundShadow: groundShadow,
    circleLine: circleLine,
    disposeObj: disposeObj,
    makeCanvas: makeCanvas,
    roundRect: roundRect,
    syncHooks: function () { (controlRefs.hooks || []).forEach(function (f) { f(); }); },
    syncSlider: function (pct) {
      const el = controlRefs.slider;
      if (el) {
        el.value = Math.round(pct);
        el.style.setProperty('--p', Math.round(pct) + '%');
      }
      if (controlRefs.sliderVal) controlRefs.sliderVal.textContent = Math.round(pct) + '%';
    }
  };
})();
