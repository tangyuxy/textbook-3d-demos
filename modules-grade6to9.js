/* ===== 六~九年级 · 跨学科 五个 3D 互动模块（移植自早期单文件版） ===== */
(function () {
  'use strict';
  const THREE = APP.THREE;
  const FONT = '"Microsoft YaHei","PingFang SC",-apple-system,sans-serif';
  const textSprite = APP.textSprite;
  const makeCanvas = APP.makeCanvas;
  const setStatus = APP.setStatus;
  const groundDisc = APP.groundDisc;
  const groundShadow = APP.groundShadow;
  const circleLine = APP.circleLine;
  const disposeObj = APP.disposeObj;
  const roundRect = APP.roundRect;
  const setView = APP.setView;
  const hemi = APP.lights.hemi;
  const keyLight = APP.lights.keyLight;
  const rimLight = APP.lights.rimLight;
  function syncControls() { APP.syncHooks(); }
/* =========================================================
   2. 模块一：圆柱与圆锥
   ========================================================= */
function buildCylinderCone(){
  const g = new THREE.Group();
  const R = 1.15, H = 2.5;
  const CX = -2.0, KX = 2.0;
  const state = {pours: 0, level: 0, coneFill: 1};

  g.add(groundDisc(3.5));
  const sh1 = groundShadow(1.7, CX, 0); g.add(sh1);
  const sh2 = groundShadow(1.7, KX, 0); g.add(sh2);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfe6ff, transparent: true, opacity: 0.11,
    roughness: 0.06, metalness: 0, side: THREE.DoubleSide, depthWrite: false
  });

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 72, 1, true), glassMat);
  cyl.position.set(CX, H / 2, 0);
  g.add(cyl);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(R, H, 72, 1, true), glassMat.clone());
  cone.position.set(KX, H / 2, 0);
  g.add(cone);

  const rim1 = circleLine(R, H, 0x8cc4ff, 0.85); rim1.position.x = CX; g.add(rim1);
  const rim2 = circleLine(R, 0, 0x8cc4ff, 0.85); rim2.position.x = CX; g.add(rim2);
  const rim3 = circleLine(R, 0, 0x8cc4ff, 0.85); rim3.position.x = KX; g.add(rim3);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3ea0f0, roughness: 0.22, metalness: 0.15,
    transparent: true, opacity: 0.9
  });
  const cylWater = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.962, R * 0.962, 1, 64), waterMat);
  cylWater.position.set(CX, 0, 0);
  cylWater.scale.y = 0.001;
  g.add(cylWater);

  const coneWater = new THREE.Mesh(new THREE.ConeGeometry(R * 0.962, H * 0.97, 64, 1), waterMat.clone());
  coneWater.position.set(KX, H * 0.97 / 2, 0);
  g.add(coneWater);

  const lb1 = textSprite('圆柱', {height: 0.34}); lb1.position.set(CX, H + 0.55, 0); g.add(lb1);
  const lb2 = textSprite('圆锥', {height: 0.34}); lb2.position.set(KX, H + 0.55, 0); g.add(lb2);

  const hLabel1 = textSprite('高 h', {height: 0.22, bg:'rgba(10,18,32,0.6)'});
  hLabel1.position.set(CX - R - 0.62, H / 2, 0); g.add(hLabel1);
  const rLabel1 = textSprite('底面半径 r', {height: 0.22, bg:'rgba(10,18,32,0.6)'});
  rLabel1.position.set(CX, 0.12, R + 0.7); g.add(rLabel1);

  const api = {
    group: g,
    view: {radius: 10.2, theta: 0.16, phi: 1.18, target: new THREE.Vector3(0, 1.35, 0)},
    controls: [
      {type:'button', id:'pourBtn', label:'倒一次（圆锥 → 圆柱）',
       enabled: function(){ return state.pours < 3; },
       onClick: function(){
        if (state.pours < 3){ state.pours++; refresh(); }
      }},
      {type:'button', label:'重新开始', ghost:true, onClick: function(){
        state.pours = 0; refresh();
      }}
    ],
    update: function(dt){
      const targetLevel = H * state.pours / 3;
      state.level += (targetLevel - state.level) * Math.min(1, dt * 4.2);
      cylWater.scale.y = Math.max(0.001, state.level);
      cylWater.position.y = state.level / 2;

      const targetCone = state.pours < 3 ? 1 : 0;
      state.coneFill += (targetCone - state.coneFill) * Math.min(1, dt * 3.2);
      coneWater.visible = state.coneFill > 0.02;
      coneWater.scale.set(1, Math.max(0.02, state.coneFill), 1);
      coneWater.position.y = (H * 0.97 / 2) * Math.max(0.02, state.coneFill);
    }
  };

  function refresh(){
    const pct = Math.round(state.pours / 3 * 100);
    let msg;
    if (state.pours === 0) msg = '圆锥装满水，圆柱是空的。点击按钮，把圆锥里的水倒进圆柱。';
    else if (state.pours < 3) msg = '已倒 <b>' + state.pours + '</b> 次，圆柱装到 <b>' + pct + '%</b>，水面还没到顶 —— 再看还需要几次？';
    else msg = '倒到第 <b>3</b> 次，圆柱正好装满！<span class="k">3 个圆锥 = 1 个圆柱</span>';
    setStatus(msg);
    syncControls();
  }

  api.onReady = refresh;
  api.refresh = refresh;
  api.isFull = function(){ return state.pours >= 3; };
  return api;
}

/* =========================================================
   3. 模块二：正方体的展开与折叠
   ========================================================= */
function faceTexture(num, base){
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 132px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 128, 136);
  // 四个角点，方便辨认“哪个面对哪个面”
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  [[24,24],[232,24],[24,232],[232,232]].forEach(function(p){
    ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function buildCubeNet(){
  const g = new THREE.Group();
  const a = 1.5;
  const state = {t: 0, cur: 0};
  const colors = ['#2f6fd0', '#3a86e0', '#2c9e8f', '#4f7ec9', '#2f8fbf', '#3f74c8'];
  const faceMats = [];

  function face(num){
    const mat = new THREE.MeshStandardMaterial({
      map: faceTexture(num, colors[num - 1]),
      roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide
    });
    faceMats.push(mat);
    return new THREE.Mesh(new THREE.PlaneGeometry(a, a), mat);
  }

  // 净板放在 XY 平面上，中心作为“前面”，其余五个面依次向外折
  const netGroup = new THREE.Group();
  netGroup.position.set(0, 1.25, 0);
  g.add(netGroup);

  netGroup.add(face(1));                       // 前面（不折）

  const pTop = new THREE.Group();              // 上边 → 顶面
  pTop.position.set(0, a / 2, 0);
  netGroup.add(pTop);
  const f2 = face(2); f2.position.set(0, a / 2, 0); pTop.add(f2);

  const p2 = new THREE.Group();                // 顶面的上边 → 背面
  p2.position.set(0, a, 0);
  pTop.add(p2);
  const f3 = face(3); f3.position.set(0, a / 2, 0); p2.add(f3);

  const pBottom = new THREE.Group();           // 下边 → 底面
  pBottom.position.set(0, -a / 2, 0);
  netGroup.add(pBottom);
  const f4 = face(4); f4.position.set(0, -a / 2, 0); pBottom.add(f4);

  const pRight = new THREE.Group();            // 右边 → 右面
  pRight.position.set(a / 2, 0, 0);
  netGroup.add(pRight);
  const f5 = face(5); f5.position.set(a / 2, 0, 0); pRight.add(f5);

  const pLeft = new THREE.Group();             // 左边 → 左面
  pLeft.position.set(-a / 2, 0, 0);
  netGroup.add(pLeft);
  const f6 = face(6); f6.position.set(-a / 2, 0, 0); pLeft.add(f6);

  // 目标立方体虚线框（提示折完的形状）
  const boxGeo = new THREE.BoxGeometry(a, a, a);
  const boxEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(boxGeo),
    new THREE.LineBasicMaterial({color: 0x7fb2ff, transparent: true, opacity: 0.22})
  );
  boxEdges.position.set(0, 0, -a / 2);
  netGroup.add(boxEdges);

  const tip = textSprite('拖动滑块折叠', {height: 0.26, bg:'rgba(10,18,32,0.55)'});
  tip.position.set(0, -a * 1.9, 0);
  netGroup.add(tip);

  function fold(k){
    const ang = k * Math.PI / 2;
    pTop.rotation.x = -ang;
    p2.rotation.x = -ang;
    pBottom.rotation.x = ang;
    pRight.rotation.y = ang;
    pLeft.rotation.y = -ang;
  }
  fold(0);

  const api = {
    group: g,
    view: {radius: 9.2, theta: 0.42, phi: 1.22, target: new THREE.Vector3(0, 1.4, 0)},
    controls: [
      {type:'slider', label:'折叠进度', min:0, max:100, step:1, value:0, fmt:function(v){return v + '%';},
        onInput: function(v){ state.t = v / 100; refresh(); }},
      {type:'button', label:'自动折叠', onClick: function(){ animateTo(1); }},
      {type:'button', label:'摊平', ghost:true, onClick: function(){ animateTo(0); }}
    ],
    update: function(dt){
      if (state.cur !== state.t){
        const d = state.t - state.cur;
        state.cur += d * Math.min(1, dt * 5.5);
        if (Math.abs(state.t - state.cur) < 0.002) state.cur = state.t;
        fold(state.cur);
        updateSlider(state.cur * 100);
      }
      tip.visible = state.cur < 0.08;
    }
  };

  let autoTarget = null;
  function animateTo(v){ autoTarget = v; state.t = v; refresh(); }

  function updateSlider(pct){
    const el = document.querySelector('#controls input[type=range]');
    if (el){ el.value = Math.round(pct); el.style.setProperty('--p', Math.round(pct) + '%'); }
    const lab = document.querySelector('#controls .slider b');
    if (lab) lab.textContent = Math.round(pct) + '%';
  }

  function refresh(){
    const pct = Math.round(state.cur * 100);
    let msg = '展开图共 <b>6</b> 个正方形：想一想，哪两个面折起来后会变成对面？';
    if (state.t >= 0.99) msg = '折好了 —— 6 个面围成 1 个正方体，<span class="k">1-3、2-4、5-6 分别是三组对面</span>。';
    else if (state.t > 0.05) msg = '折叠中：' + pct + '% 。注意每条折线都是正方体的<b>一条棱</b>。';
    setStatus(msg);
  }

  api.onReady = refresh;
  return api;
}

/* =========================================================
   4. 模块三：地球自转与昼夜
   ========================================================= */
function earthTexture(){
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  const gd = ctx.createLinearGradient(0, 0, 0, 512);
  gd.addColorStop(0, '#0f3358');
  gd.addColorStop(0.5, '#1a5c92');
  gd.addColorStop(1, '#0f3358');
  ctx.fillStyle = gd;
  ctx.fillRect(0, 0, 1024, 512);

  let seed = 9301;
  function rnd(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  ctx.fillStyle = '#2e7a4d';
  for (let i = 0; i < 26; i++){
    const cx = rnd() * 1024, cy = 70 + rnd() * 372;
    const rx = 34 + rnd() * 105, ry = 22 + rnd() * 66;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(126,186,116,0.5)';
  for (let i = 0; i < 18; i++){
    const cx = rnd() * 1024, cy = 90 + rnd() * 330;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22 + rnd() * 60, 14 + rnd() * 40, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#eaf4ff';
  ctx.fillRect(0, 0, 1024, 24);
  ctx.fillRect(0, 488, 1024, 24);

  ctx.strokeStyle = 'rgba(150,200,255,0.14)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 12; i++){
    ctx.beginPath(); ctx.moveTo(0, i * 512 / 12); ctx.lineTo(1024, i * 512 / 12); ctx.stroke();
  }
  for (let i = 1; i < 24; i++){
    ctx.beginPath(); ctx.moveTo(i * 1024 / 24, 0); ctx.lineTo(i * 1024 / 24, 512); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function sunGlowTexture(){
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const gd = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  gd.addColorStop(0, 'rgba(255,238,170,0.95)');
  gd.addColorStop(0.25, 'rgba(255,200,90,0.45)');
  gd.addColorStop(0.6, 'rgba(255,180,70,0.12)');
  gd.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = gd;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function buildEarth(){
  const g = new THREE.Group();
  const R = 1.55;
  const state = {speed: 0.5, playing: true, lon: 0, showAxis: true};

  // 星空
  const starGeo = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 1600; i++){
    const r = 45 + Math.random() * 140;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pts.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.8, r * Math.sin(ph) * Math.sin(th));
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xbcd2ff, size: 1.1, sizeAttenuation: true, transparent: true, opacity: 0.85
  }));
  g.add(stars);

  // 太阳
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 40, 28),
    new THREE.MeshBasicMaterial({color: 0xffd061})
  );
  sun.position.set(6.4, 0.5, 0);
  g.add(sun);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunGlowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  glow.scale.set(5.4, 5.4, 1);
  glow.position.copy(sun.position);
  g.add(glow);
  const sunLabel = textSprite('太阳', {height: 0.52, bg:null, color:'#ffe9a8', stroke:'rgba(60,30,0,0.85)'});
  sunLabel.position.set(6.4, 2.0, 0);
  g.add(sunLabel);

  // 光照
  const sunLight = new THREE.DirectionalLight(0xfff2cf, 3.1);
  sunLight.position.copy(sun.position);
  g.add(sunLight);
  const amb = new THREE.AmbientLight(0x4a6795, 0.06);
  g.add(amb);

  // 地球
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(R, 96, 64),
    new THREE.MeshStandardMaterial({
      map: earthTexture(), roughness: 0.85, metalness: 0.05,
      emissive: 0x0a1c33, emissiveIntensity: 0.12
    })
  );
  g.add(earth);

  // 大气光晕
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.045, 64, 48),
    new THREE.MeshBasicMaterial({color: 0x5fa8ff, transparent: true, opacity: 0.10, side: THREE.BackSide, depthWrite: false})
  );
  g.add(atmo);

  // 地轴
  const axisGroup = new THREE.Group();
  const axisMat = new THREE.LineDashedMaterial({color: 0x9fd0ff, dashSize: 0.16, gapSize: 0.12, transparent:true, opacity:0.8});
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -R * 1.45, 0), new THREE.Vector3(0, R * 1.45, 0)
  ]);
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  axisGroup.add(axisLine);
  const npLabel = textSprite('北极', {height: 0.26, bg:'rgba(10,18,32,0.65)'});
  npLabel.position.set(0, R * 1.62, 0);
  axisGroup.add(npLabel);
  g.add(axisGroup);

  // 自转方向箭头弧（套在北极上方）
  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(R * 0.62, 0.02, 6, 60, Math.PI * 1.25),
    new THREE.MeshBasicMaterial({color: 0x5ddcff, transparent: true, opacity: 0.8})
  );
  arc.rotation.x = Math.PI / 2;
  arc.position.y = R * 1.38;
  g.add(arc);
  const arcTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.24, 12),
    new THREE.MeshBasicMaterial({color: 0x5ddcff})
  );
  arcTip.position.set(R * 0.62, R * 1.38, 0);
  arcTip.rotation.x = Math.PI / 2;
  g.add(arcTip);

  // 观察点（恩施附近，约北纬 30°）
  const lat = 30 * Math.PI / 180, lon = 106 * Math.PI / 180;
  const observer = new THREE.Group();
  const dir = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
  observer.position.copy(dir.clone().multiplyScalar(R * 1.005));
  observer.lookAt(observer.position.clone().multiplyScalar(2));
  const pin = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.42, 12),
    new THREE.MeshStandardMaterial({color: 0xff5d5d, emissive: 0x661111})
  );
  pin.rotation.x = Math.PI;
  pin.position.z = 0.2;
  observer.add(pin);
  earth.add(observer);

  const obsLabel = textSprite('观察点', {height: 0.24, bg:'rgba(180,30,30,0.8)', border:'rgba(255,160,160,0.8)'});
  obsLabel.position.copy(dir.clone().multiplyScalar(R * 1.5));
  earth.add(obsLabel);

  const api = {
    group: g,
    view: {radius: 11.2, theta: 0.78, phi: 1.2, target: new THREE.Vector3(3.0, 0, 0)},
    controls: [
      {type:'slider', label:'自转速度', min:0, max:100, step:1, value:50, fmt:function(v){
        return (v / 100 * 2).toFixed(1) + ' 倍';
      }, onInput: function(v){ state.speed = v / 100 * 2; refresh(); }},
      {type:'button', label:'暂停自转', onClick: function(btn){
        state.playing = !state.playing;
        btn.textContent = state.playing ? '暂停自转' : '继续自转';
        refresh();
      }},
      {type:'button', label:'隐藏地轴', ghost:true, onClick: function(btn){
        state.showAxis = !state.showAxis;
        axisGroup.visible = state.showAxis;
        axisMat.visible = state.showAxis;
        btn.textContent = state.showAxis ? '隐藏地轴' : '显示地轴';
      }}
    ],
    update: function(dt){
      // 自西向东自转（从北极上方看是逆时针）
      if (state.playing) earth.rotation.y -= dt * 0.62 * state.speed;

      // 观察点当地时间 + 昼夜
      const wp = new THREE.Vector3();
      observer.getWorldPosition(wp);
      const nrm = wp.clone().normalize();
      const sunDir = sun.position.clone().sub(wp).normalize();
      const dayLit = nrm.dot(sunDir) > 0;

      let ang = Math.atan2(wp.z, wp.x) * 180 / Math.PI;   // 太阳在 +X 方向，ang=0 即正午
      let hours = 12 + ang / 15;
      while (hours < 0) hours += 24;
      while (hours >= 24) hours -= 24;
      const hh = Math.floor(hours);
      const mm = Math.floor((hours - hh) * 60);
      const timeStr = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;

      const lit = dayLit
        ? '<b style="color:#ffd479">☀ 白天</b>（正对着太阳）'
        : '<b style="color:#8fb6ff">🌙 黑夜</b>（背对太阳）';
      setStatus(
        '观察点当地时刻：<b>' + timeStr + '</b><br>' +
        '此刻处于：' + lit + '<br>' +
        '<span class="k">地球自转一圈 = 一天 24 小时</span>，明暗交界处就是晨昏线。'
      );
    }
  };

  function refresh(){
    setStatus('拖动旋转，从北极上方看：地球<b>自西向东</b>转动，被太阳照亮的一半是白天。');
  }
  api.onReady = refresh;
  api.refresh = refresh;
  api.onActivate = function(){
    // 关掉全局补光，让夜半球真正暗下来
    hemi.intensity = 0.06;
    keyLight.intensity = 0;
    rimLight.intensity = 0.05;
  };
  return api;
}

/* =========================================================
   5. 模块四：滑轮与滑轮组
   ========================================================= */
function makePulley(r){
  const grp = new THREE.Group();
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.16, 44),
    new THREE.MeshStandardMaterial({color: 0x9aa8c4, metalness: 0.65, roughness: 0.3})
  );
  wheel.rotation.x = Math.PI / 2;
  grp.add(wheel);
  const groove = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.99, 0.045, 8, 48),
    new THREE.MeshStandardMaterial({color: 0x5b6b85, metalness: 0.5, roughness: 0.5})
  );
  grp.add(groove);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.22, 20),
    new THREE.MeshStandardMaterial({color: 0xdbe6ff, metalness: 0.7, roughness: 0.25})
  );
  hub.rotation.x = Math.PI / 2;
  grp.add(hub);
  return grp;
}

function ropeArc(r, bottom){
  const t = new THREE.Mesh(
    new THREE.TorusGeometry(r, 0.028, 8, 40, Math.PI),
    new THREE.MeshStandardMaterial({color: 0xe6d3a3, roughness: 0.8})
  );
  if (bottom) t.rotation.z = Math.PI;
  return t;
}

function buildPulleys(){
  const g = new THREE.Group();
  const ROPE_MAT = new THREE.MeshStandardMaterial({color: 0xe8d6a8, roughness: 0.85});
  const state = {mode: 'fixed', L: 0.35, targetL: 0.35};
  let parts = null;

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.2, 1.4),
    new THREE.MeshStandardMaterial({color: 0x27354e, roughness: 0.9})
  );
  ceiling.position.set(0, 3.5, 0);
  g.add(ceiling);
  const ceilLabel = textSprite('天花板', {height: 0.24, bg:'rgba(10,18,32,0.6)'});
  ceilLabel.position.set(-2.05, 3.5, 0);
  g.add(ceilLabel);

  const floor = groundDisc(3.2);
  g.add(floor);

  const CEIL_BOTTOM = 3.4;
  function rod(x, y1, y2){
    const h = Math.max(0.02, y2 - y1);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, h, 0.08),
      new THREE.MeshStandardMaterial({color: 0x8290aa, metalness: 0.6, roughness: 0.4})
    );
    m.position.set(x, (y1 + y2) / 2, 0);
    return m;
  }
  function anchorRing(x, y){
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.022, 8, 22),
      new THREE.MeshStandardMaterial({color: 0x9aa8c4, metalness: 0.7, roughness: 0.35})
    );
    m.position.set(x, y, 0);
    return m;
  }

  function seg(){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10), ROPE_MAT);
    g.add(m);
    return m;
  }
  function setSeg(m, p1, p2){
    const d = new THREE.Vector3().subVectors(p2, p1);
    const len = d.length();
    if (len < 0.0001){ m.visible = false; return; }
    m.visible = true;
    m.position.copy(p1).addScaledVector(d, 0.5);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  }

  function buildScene(){
    if (parts){
      parts.objects.forEach(function(o){ g.remove(o); disposeObj(o); });
    }
    parts = {objects: []};
    const push = function(o){ g.add(o); parts.objects.push(o); return o; };

    const mode = state.mode;

    // 货物
    const loadMat = new THREE.MeshStandardMaterial({color: 0xffa63d, roughness: 0.5, metalness: 0.15});
    const load = push(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), loadMat));
    const loadEdges = push(new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.62, 0.62, 0.62)),
      new THREE.LineBasicMaterial({color: 0xffe0a8, transparent:true, opacity:0.8})
    ));

    const G_arrow = push(new THREE.ArrowHelper(new THREE.Vector3(0,-1,0), new THREE.Vector3(0,0,0), 0.9, 0xff6b6b, 0.2, 0.12));
    const F_arrow = push(new THREE.ArrowHelper(new THREE.Vector3(0,-1,0), new THREE.Vector3(0,0,0), 0.75, 0x3ddc97, 0.2, 0.12));

    const gLabel = push(textSprite('G', {height: 0.26, bg:'rgba(120,20,20,0.85)', border:'rgba(255,140,140,0.8)'}));
    const fLabel = push(textSprite('F', {height: 0.26, bg:'rgba(12,90,60,0.85)', border:'rgba(120,255,200,0.7)'}));

    parts.ropeSegs = [];
    if (mode === 'fixed'){
      const pr = 0.4, cx = 0, cy = 2.3;
      const pulley = push(makePulley(pr)); pulley.position.set(cx, cy, 0);
      push(rod(cx, cy + pr, CEIL_BOTTOM));

      const arc = push(ropeArc(pr, false)); arc.position.set(cx, cy, 0);

      const sA = push(seg());
      const sB = push(seg());
      parts.ropeSegs.push({m: sA, kind: 'left'}, {m: sB, kind: 'right'});
      parts.fixed = {pr: pr, cx: cx, cy: cy};
      parts.load = load; parts.loadEdges = loadEdges;
      parts.G = G_arrow; parts.F = F_arrow;
      parts.gLabel = gLabel; parts.fLabel = fLabel;
      parts.labelText = 'F = G';
    } else {
      const rm = 0.4, yM = 1.75;
      push(anchorRing(rm, CEIL_BOTTOM - 0.02));

      const movable = push(makePulley(rm));
      const movableArc = push(ropeArc(rm, true));
      const sA = push(seg());
      const sB = push(seg());
      const sC = push(seg());
      const sD = push(seg());
      parts.ropeSegs.push({m: sA, kind:'a'}, {m: sB, kind:'b'}, {m: sC, kind:'hand'});
      parts.loadRope = sD;
      parts.movable = movable; parts.movableArc = movableArc; parts.rm = rm;

      let fixedPulley = null, fixedArc = null;
      if (mode === 'block'){
        fixedPulley = push(makePulley(rm));
        fixedArc = push(ropeArc(rm, false));
        const fx = -0.62, fy = 2.72;
        const br = push(rod(fx, fy + rm, CEIL_BOTTOM));
        fixedPulley.position.set(fx, fy, 0);
        fixedArc.position.set(fx, fy, 0);
        parts.fixedPulley = fixedPulley; parts.fixedArc = fixedArc; parts.bracket = br;
        parts.fx = fx; parts.fy = fy;
      }
      parts.load = load; parts.loadEdges = loadEdges;
      parts.G = G_arrow; parts.F = F_arrow;
      parts.gLabel = gLabel; parts.fLabel = fLabel;
      parts.labelText = 'F = G/2';
      parts.mode = mode;
    }
  }

  function layout(){
    const L = state.L;
    if (!parts) return;
    const load = parts.load;

    if (state.mode === 'fixed'){
      const pr = parts.fixed.pr, cx = parts.fixed.cx, cy = parts.fixed.cy;
      const leftBottom = 1.5 - L;
      const loadY = 0.75 + L;
      setSeg(parts.ropeSegs[0].m, new THREE.Vector3(cx - pr, cy, 0), new THREE.Vector3(cx - pr, leftBottom, 0));
      setSeg(parts.ropeSegs[1].m, new THREE.Vector3(cx + pr, cy, 0), new THREE.Vector3(cx + pr, loadY + 0.31, 0));
      load.position.set(cx + pr, loadY, 0);
      parts.loadEdges.position.copy(load.position);

      parts.G.position.set(cx + pr, loadY - 0.32, 0);
      parts.G.setDirection(new THREE.Vector3(0, -1, 0));
      parts.G.setLength(0.5, 0.16, 0.1);
      parts.F.position.set(cx - pr, leftBottom, 0);
      parts.F.setDirection(new THREE.Vector3(0, -1, 0));
      parts.F.setLength(0.75, 0.2, 0.12);

      parts.gLabel.position.set(cx + pr + 0.62, loadY - 0.55, 0);
      parts.fLabel.position.set(cx - pr - 0.55, leftBottom - 0.4, 0);
      setStatus(
        '定滑轮只<b>改变用力方向</b>，不省力。<br>' +
        '重物上升 <b>' + L.toFixed(2) + ' m</b>，绳端也就移动 <b>' + L.toFixed(2) + ' m</b>。<br>' +
        '<span class="k">F = G</span>　（定滑轮 = 等臂杠杆）'
      );
    } else {
      const rm = parts.rm;
      const yM = 1.75 + L;
      const handY = 1.9 + 2 * L;
      parts.movable.position.set(0, yM, 0);
      parts.movableArc.position.set(0, yM, 0);

      // 固定端在左上挂钩 → 绕过动滑轮 → 绳端向上拉
      setSeg(parts.ropeSegs[0].m, new THREE.Vector3(rm, 3.36, 0), new THREE.Vector3(rm, yM, 0));
      setSeg(parts.ropeSegs[1].m, new THREE.Vector3(-rm, yM, 0), new THREE.Vector3(-rm, handY, 0));

      if (state.mode === 'block'){
        const fx = parts.fx, fy = parts.fy, fr = rm;
        // 绳从动滑轮左侧斜上到定滑轮右下切线，再绕过定滑轮垂下
        setSeg(parts.ropeSegs[1].m, new THREE.Vector3(-rm, yM, 0), new THREE.Vector3(fx + fr, fy - 0.02, 0));
        setSeg(parts.ropeSegs[2].m, new THREE.Vector3(fx - fr, fy, 0), new THREE.Vector3(fx - fr, 0.95 + 2 * L, 0));
        parts.F.position.set(fx - fr, 0.95 + 2 * L, 0);
        parts.F.setDirection(new THREE.Vector3(0, -1, 0));
        parts.F.setLength(0.75, 0.2, 0.12);
        parts.fLabel.position.set(fx - fr - 0.62, 0.95 + 2 * L - 0.45, 0);
      } else {
        parts.F.position.set(-rm, handY, 0);
        parts.F.setDirection(new THREE.Vector3(0, 1, 0));
        parts.F.setLength(0.7, 0.2, 0.12);
        parts.fLabel.position.set(-rm - 0.6, handY + 0.5, 0);
      }

      const loadY = yM - rm - 0.32 - 0.31;
      load.position.set(0, loadY, 0);
      parts.loadEdges.position.copy(load.position);
      setSeg(parts.loadRope, new THREE.Vector3(0, yM - rm, 0), new THREE.Vector3(0, loadY + 0.31, 0));
      parts.G.position.set(0, loadY - 0.32, 0);
      parts.G.setDirection(new THREE.Vector3(0, -1, 0));
      parts.G.setLength(0.5, 0.16, 0.1);
      parts.gLabel.position.set(0.66, loadY - 0.5, 0);

      const nameMap = {movable:'动滑轮', block:'滑轮组（2 段绳）'};
      setStatus(
        '<b>' + nameMap[state.mode] + '</b>：重物上升 <b>' + L.toFixed(2) + ' m</b>，绳端要移动 <b>' +
        (2 * L).toFixed(2) + ' m</b>（费距离换省力）。<br>' +
        '<span class="k">F = G / 2</span>　≈ 省一半力，但多走一倍距离。'
      );
    }
  }

  const api = {
    group: g,
    view: {radius: 8.4, theta: 0.18, phi: 1.34, target: new THREE.Vector3(-0.35, 1.85, 0)},
    controls: [
      {type:'seg', value: 'fixed', options: [
        {label:'定滑轮', value:'fixed'},
        {label:'动滑轮', value:'movable'},
        {label:'滑轮组', value:'block'}
      ], onChange: function(v){
        state.mode = v;
        buildScene();
        layout();
        refresh();
      }},
      {type:'slider', label:'提升高度 h', min:0, max:100, step:1, value:35, fmt:function(v){
        return (v / 100 * 0.7).toFixed(2) + ' m';
      }, onInput: function(v){ state.targetL = v / 100 * 0.7; refresh(); }},
      {type:'button', label:'自动提升', onClick: function(){ state.targetL = 0.7; refresh(); }},
      {type:'button', label:'放回原处', ghost:true, onClick: function(){ state.targetL = 0; refresh(); }}
    ],
    update: function(dt){
      const d = state.targetL - state.L;
      if (Math.abs(d) > 0.0008){
        state.L += d * Math.min(1, dt * 3.4);
        layout();
      }
    }
  };

  function refresh(){
    syncControls();
    layout();
  }

  api.onReady = function(){
    buildScene();
    layout();
  };
  return api;
}

/* =========================================================
   6. 模块五：分子三维结构
   ========================================================= */
function atomMesh(radius, color, emissive){
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 40, 28),
    new THREE.MeshStandardMaterial({
      color: color, roughness: 0.28, metalness: 0.15,
      emissive: emissive || 0x000000, emissiveIntensity: 0.35
    })
  );
  return m;
}

function bondMesh(p1, p2, radius, color){
  const d = new THREE.Vector3().subVectors(p2, p1);
  const len = d.length();
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, len, 14),
    new THREE.MeshStandardMaterial({color: color || 0xb9c6dd, roughness: 0.45, metalness: 0.1})
  );
  m.position.copy(p1).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return m;
}

function buildMolecules(){
  const g = new THREE.Group();
  const state = {name: 'water'};

  const palette = {
    H: {color: 0xf2f6ff, emissive: 0x28324a, r: 0.24},
    O: {color: 0xff5b5b, emissive: 0x4a0e0e, r: 0.42},
    C: {color: 0x333c4b, emissive: 0x0a0f16, r: 0.40}
  };

  const holder = new THREE.Group();
  holder.position.set(0, 1.35, 0);
  g.add(holder);

  const info = {
    water: {formula:'H₂O（水）', angle:'104.5°', note:'两对孤对电子把两个 H–O 键“压”在一起，所以水分子是<b>V 形</b>，不是直线。'},
    methane: {formula:'CH₄（甲烷）', angle:'109.5°', note:'四个氢均匀分布在正四面体的四个顶点上，键角都相等。'},
    carbon: {formula:'CO₂（二氧化碳）', angle:'180°', note:'碳氧双键之间没有孤对电子挤压，三个原子排在一条直线上。'}
  };

  let spin = true;

  function clear(){
    while (holder.children.length){
      const c = holder.children.pop();
      holder.remove(c);
      disposeObj(c);
    }
  }

  function labelFor(sym, pos, height){
    const sp = textSprite(sym, {height: height, bg: 'rgba(8,14,26,0.7)', border:'rgba(120,160,230,0.4)'});
    sp.position.copy(pos);
    return sp;
  }

  function buildWater(){
    const O = palette.O, H = palette.H;
    const angle = 104.5 * Math.PI / 180;
    const bondLen = 0.95;
    const o = new THREE.Vector3(0, 0, 0);
    const h1 = new THREE.Vector3(Math.sin(angle / 2) * bondLen, Math.cos(angle / 2) * bondLen, 0);
    const h2 = new THREE.Vector3(-Math.sin(angle / 2) * bondLen, Math.cos(angle / 2) * bondLen, 0);

    holder.add(atomMesh(O.r, O.color, O.emissive));
    [h1, h2].forEach(function(p){
      const m = atomMesh(H.r, H.color, H.emissive);
      m.position.copy(p);
      holder.add(m);
      holder.add(bondMesh(o, p, 0.075));
    });
    holder.add(labelFor('O', new THREE.Vector3(0, -0.62, 0), 0.24));
    holder.add(labelFor('H', h1.clone().multiplyScalar(1.52), 0.22));
    holder.add(labelFor('H', h2.clone().multiplyScalar(1.52), 0.22));

    // 键角示意弧
    const arcPts = [];
    for (let i = 0; i <= 24; i++){
      const t = -angle / 2 + angle * i / 24;
      arcPts.push(new THREE.Vector3(Math.sin(t) * 0.72, Math.cos(t) * 0.72, 0));
    }
    holder.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(arcPts),
      new THREE.LineBasicMaterial({color: 0x6fe0c0, transparent:true, opacity:0.9})
    ));
    const angLabel = textSprite('104.5°', {height: 0.2, bg:'rgba(6,60,50,0.85)', border:'rgba(110,224,192,0.7)'});
    angLabel.position.set(0, 1.02, 0);
    holder.add(angLabel);
  }

  function buildMethane(){
    const C = palette.C, H = palette.H;
    const bondLen = 1.02;
    holder.add(atomMesh(C.r, C.color, C.emissive));
    const dirs = [
      new THREE.Vector3(1, 1, 1),
      new THREE.Vector3(1, -1, -1),
      new THREE.Vector3(-1, 1, -1),
      new THREE.Vector3(-1, -1, 1)
    ].map(function(v){ return v.normalize().multiplyScalar(bondLen); });

    dirs.forEach(function(p){
      const m = atomMesh(H.r, H.color, H.emissive);
      m.position.copy(p);
      holder.add(m);
      holder.add(bondMesh(new THREE.Vector3(0,0,0), p, 0.075));
      holder.add(labelFor('H', p.clone().multiplyScalar(1.42), 0.2));
    });
    holder.add(labelFor('C', new THREE.Vector3(0, 0, 0.52), 0.22));
    const angLabel = textSprite('109.5°', {height: 0.2, bg:'rgba(6,60,50,0.85)', border:'rgba(110,224,192,0.7)'});
    angLabel.position.set(1.5, 1.35, 0);
    holder.add(angLabel);
  }

  function buildCarbonDioxide(){
    const C = palette.C, O = palette.O;
    const bondLen = 1.15;
    holder.add(atomMesh(C.r, C.color, C.emissive));
    [new THREE.Vector3(bondLen,0,0), new THREE.Vector3(-bondLen,0,0)].forEach(function(p, i){
      const m = atomMesh(O.r, O.color, O.emissive);
      m.position.copy(p);
      holder.add(m);
      holder.add(bondMesh(new THREE.Vector3(0,0,0), p, 0.075, 0xc9d6ea));
      holder.add(bondMesh(new THREE.Vector3(0,0,0), p, 0.075, 0xc9d6ea));
      holder.add(labelFor('O', p.clone().multiplyScalar(1.35), 0.22));
    });
    holder.add(labelFor('C', new THREE.Vector3(0, 0, 0.52), 0.22));
    const angLabel = textSprite('180° 直线', {height: 0.2, bg:'rgba(6,60,50,0.85)', border:'rgba(110,224,192,0.7)'});
    angLabel.position.set(0, -1.5, 0);
    holder.add(angLabel);
  }

  function build(name){
    clear();
    state.name = name;
    if (name === 'water') buildWater();
    else if (name === 'methane') buildMethane();
    else buildCarbonDioxide();
    refresh();
  }

  const i = info[state.name];

  const api = {
    group: g,
    view: {radius: 5.4, theta: 0.62, phi: 1.16, target: new THREE.Vector3(0, 1.35, 0)},
    controls: [
      {type:'seg', value:'water', options:[
        {label:'水 H₂O', value:'water'},
        {label:'甲烷 CH₄', value:'methane'},
        {label:'二氧化碳 CO₂', value:'carbon'}
      ], onChange: function(v){ build(v); }},
      {type:'button', label:'暂停旋转', onClick: function(btn){
        spin = !spin;
        btn.textContent = spin ? '暂停旋转' : '继续旋转';
      }},
      {type:'button', label:'正视图', ghost:true, onClick: function(){ setView({theta:0.62, phi:1.2}); }}
    ],
    update: function(dt){
      if (spin) holder.rotation.y += dt * 0.45;
    }
  };

  function refresh(){
    const d = info[state.name];
    setStatus(
      '化学式：<b>' + d.formula + '</b>　键角：<b>' + d.angle + '</b><br>' + d.note
    );
  }

  api.onReady = function(){ build('water'); };
  return api;
}
/* ---------------- 注册五个模块 ---------------- */
APP.add({
  key: 'cubenet', no: '06', name: '正方体展开图', grade: '五年级 · 数学',
  title: '平面展开图怎样折成一个正方体？', tip: '拖动滑块折叠',
  build: buildCubeNet,
  reading: '<p>正方体有 6 个正方形面、12 条棱。把它剪开摊平，就成了<em>展开图</em>。</p>' +
    '<ul>' +
    '<li>拖动滑块，看 6 个面沿着折线慢慢立起来。</li>' +
    '<li>留意编号：折好后 1 和 3、2 和 4、5 和 6 分别成为三组<em>对面</em>。</li>' +
    '<li>蓝色虚线框是折好后的正方体位置。</li>' +
    '</ul>',
  conclusion: '折线就是棱，相邻两个面靠一条棱相连；正方体展开图共有 <b>11 种</b>基本形状。' +
    '<span class="formula">面 6　棱 12　顶点 8</span>'
});

APP.add({
  key: 'cyl', no: '01', name: '圆柱与圆锥', grade: '六年级 · 数学',
  title: '等底等高时，圆锥体积是圆柱的几分之几？', tip: '点「倒一次」· 拖动旋转',
  build: buildCylinderCone,
  reading: '<p>先用眼睛猜：一个圆柱能装下几个这样的圆锥？</p>' +
    '<ul>' +
    '<li>两个容器<em>等底等高</em>：底面半径一样，高也一样。</li>' +
    '<li>每次把圆锥里的水倒进圆柱，看水面升高了多少。</li>' +
    '<li>数一数：倒几次才能把圆柱装满。</li>' +
    '</ul>',
  conclusion: '等底等高时，圆锥的体积是圆柱的 <b>1/3</b>。' +
    '<span class="formula">V圆锥 = ⅓πr²h　·　V圆柱 = πr²h</span>'
});

APP.add({
  key: 'earth', no: '03', name: '地球自转与昼夜', grade: '七年级 · 地理',
  title: '为什么会有白天和黑夜？', tip: '拖动旋转 · 从北极上方看自转',
  build: buildEarth,
  reading: '<p>地球是一个不透明的球体，太阳只能照亮它的一半。</p>' +
    '<ul>' +
    '<li>地球不停地<em>自西向东</em>自转，转一圈大约 24 小时。</li>' +
    '<li>红色观察点转到亮面就是白天，转到暗面就是黑夜。</li>' +
    '<li>明暗的分界线叫<em>晨昏线</em>。</li>' +
    '<li>把视角拖到北极上空，能看清自转方向。</li>' +
    '</ul>',
  conclusion: '地球自转 → 昼夜交替，<b>一圈 = 一天 = 24 小时</b>；自西向东转，所以太阳东升西落。' +
    '<span class="formula">15° 经度 ≈ 1 小时</span>'
});

APP.add({
  key: 'pulley', no: '04', name: '滑轮与滑轮组', grade: '八年级 · 物理',
  title: '滑轮到底省不省力？', tip: '拖动「提升高度」滑块',
  build: buildPulleys,
  reading: '<p>用同一个重物，换三种方式提起来，比一比拉力和绳子的移动距离。</p>' +
    '<ul>' +
    '<li><em>定滑轮</em>：轴固定，只改变用力方向，<b>不省力</b>。</li>' +
    '<li><em>动滑轮</em>：轴跟着货物走，两段绳承担重量，<b>省一半力</b>，但绳要多拉一倍。</li>' +
    '<li><em>滑轮组</em>：定滑轮 + 动滑轮组合，兼顾省力和改变方向。</li>' +
    '</ul>',
  conclusion: '省力必费距离，功不变：<b>F·s = G·h</b>。' +
    '<span class="formula">定滑轮 F = G　·　动滑轮 / 两段绳 F = G/2</span>'
});

APP.add({
  key: 'molecule', no: '05', name: '分子三维结构', grade: '九年级 · 化学',
  title: '分子在三维空间里长什么样？', tip: '切换分子 · 拖动旋转',
  build: buildMolecules,
  reading: '<p>化学式只写了原子个数，分子的<em>真实形状</em>要用三维模型看。</p>' +
    '<ul>' +
    '<li>球代表原子，棍代表化学键；红色是氧、白色是氢、深灰是碳。</li>' +
    '<li>切换到甲烷，会看到四个氢构成<em>正四面体</em>。</li>' +
    '<li>拖动旋转，从不同角度看键角是不是真的相等。</li>' +
    '</ul>',
  conclusion: '分子有确定的三维形状：水是 <b>V 形</b>（104.5°），甲烷是 <b>正四面体</b>（109.5°），二氧化碳是 <b>直线</b>（180°）。' +
    '<span class="formula">结构决定性质</span>'
});
})();
