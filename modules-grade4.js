/* ===== 四年级 · 数学 五个 3D 互动模块 ===== */
(function () {
  'use strict';
  const T = APP.THREE;

  function std(c, o) {
    return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5, metalness: 0.12 }, o || {}));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clearGroup(grp) {
    while (grp.children.length) {
      const c = grp.children.pop();
      grp.remove(c);
      APP.disposeObj(c);
    }
  }
  function setBar(m, p1, p2) {
    const d = new T.Vector3().subVectors(p2, p1);
    const len = d.length();
    if (len < 1e-4) { m.visible = false; return; }
    m.visible = true;
    m.position.copy(p1).addScaledVector(d, 0.5);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
  }
  function rod(mat) { return new T.Mesh(new T.CylinderGeometry(1, 1, 1, 12), mat); }
  function angleAt(P, Q, R) {
    const a = new T.Vector3().subVectors(Q, P).normalize();
    const b = new T.Vector3().subVectors(R, P).normalize();
    return Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI;
  }

  /* =====================================================
     01 角的度量（量角器）
     ===================================================== */
  APP.add({
    key: 'protractor', no: '01', name: '角的度量', grade: '四年级 · 数学',
    title: '量角器怎么摆、刻度怎么读？', tip: '拖动滑块转动一条边',
    reading: '<p>量角器是把 <em>半圆</em> 平均分成 180 份做成的。</p>' +
      '<ul>' +
      '<li>把量角器<em>中心点</em>对准角的顶点。</li>' +
      '<li><em>0 刻度线</em>对准角的一条边。</li>' +
      '<li>另一条边对着几度的刻度，这个角就是几度。</li>' +
      '</ul>',
    conclusion: '一个角的大小要看两条边张开的程度，<b>与边的画得多长无关</b>。' +
      '<span class="formula">1 度 = 半圆的 1/180　·　直角 = 90°</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.4));

      /* ---- 量角器贴图 ---- */
      const CW = 680, CH = 360, CXp = 340, CYp = 344, R = 316;
      const cv = APP.makeCanvas(CW, CH);
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, CW, CH);
      ctx.beginPath();
      ctx.arc(CXp, CYp, R, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(210,230,255,0.30)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,200,255,0.95)';
      ctx.lineWidth = 4;
      ctx.stroke();

      for (let d = 0; d <= 180; d++) {
        const a = d * Math.PI / 180;
        const big = d % 10 === 0, mid = d % 5 === 0;
        const r1 = R - (big ? 40 : mid ? 26 : 14);
        const x1 = CXp + Math.cos(a) * r1, y1 = CYp - Math.sin(a) * r1;
        const x2 = CXp + Math.cos(a) * (R - 6), y2 = CYp - Math.sin(a) * (R - 6);
        ctx.strokeStyle = big ? 'rgba(230,242,255,0.95)' : 'rgba(170,200,235,0.55)';
        ctx.lineWidth = big ? 3 : mid ? 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        if (big) {
          const tx = CXp + Math.cos(a) * (R - 72), ty = CYp - Math.sin(a) * (R - 72);
          ctx.fillStyle = '#dbe9ff';
          ctx.font = '700 22px "Microsoft YaHei","PingFang SC",sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(d), tx, ty);
        }
      }
      ctx.fillStyle = 'rgba(220,235,255,0.95)';
      ctx.beginPath(); ctx.arc(CXp, CYp, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(CXp - 90, CYp); ctx.lineTo(CXp + 90, CYp);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,215,245,0.7)'; ctx.stroke();

      const tex = new T.CanvasTexture(cv);
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = 4;

      const PW = CW / 100, PH = CH / 100;
      const Y0 = 0.2;
      const plane = new T.Mesh(
        new T.PlaneGeometry(PW, PH),
        new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide })
      );
      plane.position.set(0, Y0 + PH / 2, 0);
      g.add(plane);

      const V = new T.Vector3(0, Y0 + (CH - CYp) / 100, 0.03);

      // 边
      const LEN = 3.05;
      const baseBar = new T.Mesh(new T.BoxGeometry(LEN, 0.075, 0.075), std(0x4f8be8));
      baseBar.position.set(V.x + LEN / 2, V.y, V.z);
      g.add(baseBar);

      const arm = new T.Group();
      arm.position.copy(V);
      const armBar = new T.Mesh(new T.BoxGeometry(LEN, 0.075, 0.075), std(0xffb454));
      armBar.position.set(LEN / 2, 0, 0);
      arm.add(armBar);
      g.add(arm);

      const vertex = new T.Mesh(new T.SphereGeometry(0.09, 18, 14), std(0xffffff, { emissive: 0x223355 }));
      vertex.position.copy(V);
      g.add(vertex);

      const state = { deg: 55 };
      let readLabel = null;

      function apply(deg) {
        state.deg = deg;
        const rad = deg * Math.PI / 180;
        arm.rotation.z = rad;
        if (readLabel) { g.remove(readLabel); APP.disposeObj(readLabel); }
        readLabel = APP.textSprite(deg + '°', {
          height: 0.36, bg: 'rgba(20,40,70,0.9)', border: 'rgba(255,190,110,0.8)'
        });
        const mid = rad / 2;
        readLabel.position.set(V.x + Math.cos(mid) * 2.35, V.y + Math.sin(mid) * 2.35, 0.18);
        g.add(readLabel);
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 8.6, theta: 0.02, phi: 1.42, target: new T.Vector3(0, 1.15, 0) },
        controls: [
          {
            type: 'slider', label: '转动其中一条边', min: 0, max: 180, step: 1, value: 55,
            fmt: function (v) { return v + '°'; },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '90° 直角', onClick: function () { apply(90); syncSlider(90); } },
          { type: 'button', label: '30°', ghost: true, onClick: function () { apply(30); syncSlider(30); } },
          { type: 'button', label: '135°', ghost: true, onClick: function () { apply(135); syncSlider(135); } }
        ]
      };

      function syncSlider(deg) {
        const el = document.querySelector('#controls input[type=range]');
        if (!el) return;
        el.value = deg;
        el.style.setProperty('--p', (deg / 180 * 100) + '%');
        const lab = document.querySelector('#controls .slider b');
        if (lab) lab.textContent = deg + '°';
      }

      function refresh() {
        const d = state.deg;
        let extra = '';
        if (d === 0) extra = '两条边完全重合，这是一个 <b>0 度</b>的角。';
        else if (d === 90) extra = '正好是 <b>直角</b>，一条边对着 0°，另一条边对着 90°。';
        else if (d === 180) extra = '两条边成一条直线，是 <b>平角 180°</b>。';
        else extra = '读另一条边对着的刻度就知道：<b>' + d + '°</b>。';
        APP.setStatus('量角器中心点对准角的<b>顶点</b>，0 刻度线对准一条边。' + extra +
          '<br><span class="k">角的大小 = 两条边张开 的度数，和边的长短无关</span>');
      }

      api.onReady = function () { apply(55); };
      return api;
    }
  });

  /* =====================================================
     02 小数的意义
     ===================================================== */
  APP.add({
    key: 'decimal', no: '02', name: '小数的意义', grade: '四年级 · 数学',
    title: '0.3 和 3/10 是一回事吗？', tip: '拖动滑块取份数 · 拖动旋转',
    reading: '<p>把「1」平均分成 10 份，每份就是 <em>十分之一</em>。</p>' +
      '<ul>' +
      '<li>十分之几，写成小数就是<em>零点几</em>。</li>' +
      '<li>把「1」平均分成 100 份，每份是<em>百分之一</em>，也就是 0.01。</li>' +
      '<li>分母是 10、100 的分数，都可以写成小数。</li>' +
      '</ul>',
    conclusion: '一位小数表示十分之几，两位小数表示百分之几。' +
      '<span class="formula">3/10 = 0.3　·　25/100 = 0.25</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.6));
      const stage = new T.Group();
      g.add(stage);

      const state = { k: 30, mode: 'ten' };
      let cells = [];

      function rebuild() {
        clearGroup(stage);
        cells = [];
        const U = 0.58, GAPX = 0.08;
        // 统一 10×10 共 100 个小格；分成 10 份时按「列」整体着色
        for (let j = 0; j < 10; j++) {
          for (let i = 0; i < 10; i++) {
            const geo = new T.BoxGeometry(U, 0.05, U);
            const m = new T.Mesh(geo, std(0x24405f));
            m.position.set(-(10 * U + 9 * GAPX) / 2 + U / 2 + i * (U + GAPX), 0.04,
              -(10 * U + 9 * GAPX) / 2 + U / 2 + j * (U + GAPX));
            const e = new T.LineSegments(new T.EdgesGeometry(geo),
              new T.LineBasicMaterial({ color: 0x8fb6ff, transparent: true, opacity: 0.38 }));
            m.add(e);
            stage.add(m);
            cells.push({ mesh: m, i: i, j: j });
          }
        }
        const half = (10 * U + 9 * GAPX) / 2;
        const lb = APP.textSprite(state.mode === 'ten' ? '整体 1 平均分成 10 份（每一列 1 份）' : '整体 1 平均分成 100 份（每个小格 1 份）',
          { height: 0.26, bg: 'rgba(10,18,32,0.62)' });
        lb.position.set(0, 0.2, half + 0.75);
        stage.add(lb);
        paint();
      }

      function k10() { return Math.max(1, Math.min(10, Math.round(state.k / 10) || 1)); }

      function paint() {
        const ten = state.mode === 'ten';
        const kk = ten ? k10() : state.k;
        cells.forEach(function (c) {
          const on = ten ? (c.i < kk) : ((c.j * 10 + c.i) < kk);
          c.mesh.material.color.setHex(on ? 0xffb454 : 0x24405f);
          c.mesh.material.emissive.setHex(on ? 0x4a2a00 : 0x000000);
        });
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 9.6, theta: 0.1, phi: 0.72, target: new T.Vector3(0, 0.3, 0) },
        controls: [
          {
            type: 'seg', value: 'ten', options: [
              { label: '分成 10 份', value: 'ten' },
              { label: '分成 100 份', value: 'hundred' }
            ], onChange: function (v) {
              state.mode = v;
              state.k = v === 'ten' ? 30 : 25;
              const el = document.querySelector('#controls input[type=range]');
              if (el) {
                el.value = state.k;
                el.style.setProperty('--p', ((state.k - 1) / 99 * 100) + '%');
                const b = el.parentNode.querySelector('b');
                if (b) b.textContent = state.mode === 'ten' ? (state.k / 10) + ' 份' : state.k + ' 份';
              }
              rebuild();
            }
          },
          {
            type: 'slider', label: '涂色的份数', min: 1, max: 100, step: 1, value: 30,
            fmt: function (v) {
              return state.mode === 'ten'
                ? Math.max(1, Math.min(10, Math.round(v / 10) || 1)) + ' 份'
                : v + ' 份';
            },
            onInput: function (v) {
              state.k = state.mode === 'ten'
                ? Math.max(1, Math.min(10, Math.round(v / 10) || 1)) * 10
                : v;
              paint();
            }
          }
        ]
      };

      function refresh() {
        if (state.mode === 'ten') {
          const k = k10();
          APP.setStatus('把整体 1 平均分成 <b>10</b> 份（每一列是 1 份），涂 <b>' + k + '</b> 份：' +
            '<b>' + k + '/10</b>，写成小数是 <b>' + (k / 10).toFixed(1) + '</b>。<br>' +
            '<span class="k">一位小数表示十分之几</span>');
        } else {
          const k = state.k;
          APP.setStatus('把整体 1 平均分成 <b>100</b> 份（每个小格是 1 份），涂 <b>' + k + '</b> 份：' +
            '<b>' + k + '/100</b>，写成小数是 <b>' + (k / 100).toFixed(2) + '</b>。<br>' +
            '<span class="k">两位小数表示百分之几　·　' + k + '/100 = ' + (k / 100).toFixed(2) + '</span>');
        }
      }

      api.onReady = function () { rebuild(); };
      return api;
    }
  });

  /* =====================================================
     03 平行与垂直
     ===================================================== */
  APP.add({
    key: 'parallel', no: '03', name: '平行与垂直', grade: '四年级 · 数学',
    title: '同一平面内，两条直线有几种位置关系？', tip: '拖动滑块转动红线 · 拖动旋转',
    reading: '<p>在同一平面内，两条直线的位置关系只有两种。</p>' +
      '<ul>' +
      '<li><em>平行</em>：无论怎样延长都不会相交。</li>' +
      '<li><em>相交</em>：有一个交点；相交成直角时叫<em>互相垂直</em>。</li>' +
      '<li>拖动滑块，看红线转到多少度时变成垂直。</li>' +
      '</ul>',
    conclusion: '同一平面内两条直线<b>不是平行就是相交</b>；相交成 90° 就互相垂直。' +
      '<span class="formula">90° → 垂直　·　0°/180° → 平行</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6));

      const L = 7;

      // 固定直线（蓝）
      const a = new T.Mesh(new T.BoxGeometry(L, 0.07, 0.12), std(0x4f8be8));
      a.position.set(0, 0.06, -1.4);
      g.add(a);
      const aLb = APP.textSprite('直线 a', { height: 0.26 });
      aLb.position.set(-L / 2 - 0.55, 0.22, -1.4);
      g.add(aLb);

      // 转动直线（黄）
      const bGrp = new T.Group();
      bGrp.position.set(0, 0.06, 0);
      const b = new T.Mesh(new T.BoxGeometry(L, 0.07, 0.12), std(0xffb454));
      bGrp.add(b);
      g.add(bGrp);

      const bLb = APP.textSprite('直线 b', { height: 0.26, bg: 'rgba(60,40,5,0.8)' });
      bGrp.add(bLb);
      bLb.position.set(L / 2 - 0.3, 0.16, 0);

      // 交点
      const dot = new T.Mesh(new T.SphereGeometry(0.11, 18, 12), std(0xffffff, { emissive: 0x333333 }));
      dot.position.set(0, 0.09, 0);
      g.add(dot);

      // 直角标记
      const sq1 = new T.Mesh(new T.BoxGeometry(0.44, 0.05, 0.05), std(0x3ddc97));
      const sq2 = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.44), std(0x3ddc97));
      sq1.position.set(0.24, 0.1, 0.24);
      sq2.position.set(0.24, 0.1, 0.24);
      g.add(sq1, sq2);

      const state = { deg: 0, z: 0, zTarget: -1.4, rot: 0, rotTarget: 0 };
      const OFF = 1.4;

      function apply(deg) {
        state.deg = deg;
        const isPar = deg <= 2 || deg >= 178;
        state.zTarget = isPar ? OFF : 0;
        state.rotTarget = isPar ? 0 : (deg * Math.PI / 180);
        sq1.visible = sq2.visible = Math.abs(deg - 90) < 1.2;
        dot.visible = !isPar;
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 10.2, theta: 0.3, phi: 0.92, target: new T.Vector3(0, 0.4, 0) },
        controls: [
          {
            type: 'slider', label: '直线 b 转过的角度', min: 0, max: 180, step: 1, value: 0,
            fmt: function (v) { return v + '°'; },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '摆成平行', onClick: function () { apply(0); syncSlider(0); } },
          { type: 'button', label: '摆成垂直', onClick: function () { apply(90); syncSlider(90); } },
          { type: 'button', label: '摆成相交', ghost: true, onClick: function () { apply(55); syncSlider(55); } }
        ],
        update: function (dt) {
          if (Math.abs(state.z - state.zTarget) > 0.002) {
            state.z += (state.zTarget - state.z) * Math.min(1, dt * 4);
            bGrp.position.z = state.z;
          }
          if (Math.abs(state.rot - state.rotTarget) > 0.002) {
            state.rot += (state.rotTarget - state.rot) * Math.min(1, dt * 4);
            bGrp.rotation.y = state.rot;
          }
        }
      };

      function syncSlider(deg) {
        const el = document.querySelector('#controls input[type=range]');
        if (!el) return;
        el.value = deg;
        el.style.setProperty('--p', (deg / 180 * 100) + '%');
        const lab = document.querySelector('#controls .slider b');
        if (lab) lab.textContent = deg + '°';
      }

      function refresh() {
        const d = state.deg;
        if (d <= 2 || d >= 178) {
          APP.setStatus('两条直线<em>方向相同</em>、永远不会相遇 —— 它们 <b>互相平行</b>。' +
            '<br><span class="k">平行线之间的距离处处相等</span>');
        } else if (Math.abs(d - 90) < 1.2) {
          APP.setStatus('两条直线相交，而且交出一个 <b>直角（90°）</b> —— 它们 <b>互相垂直</b>。' +
            '<br><span class="k">垂直是相交的一种特殊情况</span>');
        } else {
          APP.setStatus('两条直线<b>相交</b>，交角是 <b>' + (d > 90 ? 180 - d : d) + '°</b>（另一侧是 ' +
            (d > 90 ? d : 180 - d) + '°）。<br>转到 0° 变平行，转到 90° 变垂直。');
        }
      }

      api.onReady = function () { apply(0); bGrp.position.z = OFF; bGrp.rotation.y = 0; state.z = OFF; };
      return api;
    }
  });

  /* =====================================================
     04 三角形的内角和
     ===================================================== */
  APP.add({
    key: 'tri180', no: '04', name: '三角形的内角和', grade: '四年级 · 数学',
    title: '三个角撕下来拼在一起，正好是平角？', tip: '点「撕下三个角」· 拖动旋转',
    reading: '<p>任意一个三角形，三个内角加起来总是<em>180°</em>。</p>' +
      '<ul>' +
      '<li>点「撕下三个角」，把三个角取下来。</li>' +
      '<li>再点「拼在一起」，让三个角拼在一条直线上。</li>' +
      '<li>三个角正好拼成一个平角（180°）。</li>' +
      '</ul>',
    conclusion: '三角形内角和 = <b>180°</b>，与三角形的大小、形状都无关。' +
      '<span class="formula">∠A + ∠B + ∠C = 180°</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.6));

      const A = new T.Vector3(-2.1, 1.35, 0);
      const B = new T.Vector3(2.1, 1.35, 0);
      const C = new T.Vector3(-0.4, 3.5, 0);

      const triMat = std(0x2f5090, { roughness: 0.7, side: T.DoubleSide, transparent: true, opacity: 0.55 });
      const triGeo = new T.BufferGeometry();
      triGeo.setAttribute('position', new T.Float32BufferAttribute([
        A.x, A.y, 0, B.x, B.y, 0, C.x, C.y, 0
      ], 3));
      triGeo.setIndex([0, 1, 2]);
      triGeo.computeVertexNormals();
      g.add(new T.Mesh(triGeo, triMat));

      const edgeMat = std(0xdbe7fb, { metalness: 0.4, roughness: 0.4 });
      [ [A, B], [B, C], [C, A] ].forEach(function (p) {
        const m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 10), edgeMat);
        setBar(m, p[0], p[1]);
        g.add(m);
      });

      const angA = angleAt(A, B, C), angB = angleAt(B, C, A), angC = angleAt(C, A, B);

      function secInfo(P, Q, R, color, name, cumBase) {
        const a1 = Math.atan2(Q.y - P.y, Q.x - P.x);
        const a2 = Math.atan2(R.y - P.y, R.x - P.x);
        let delta = a2 - a1;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        const start = delta >= 0 ? a1 : a2;
        const len = Math.abs(delta);
        return { P: P, start: start, len: len, color: color, name: name };
      }

      const RS = 0.8;
      const infos = [
        secInfo(A, B, C, 0xff8a4c, '∠A'),
        secInfo(B, C, A, 0x3ddc97, '∠B'),
        secInfo(C, A, B, 0x5fa8ff, '∠C')
      ];

      let cum = 0;
      const secLabels = [];
      const pivots = infos.map(function (it) {
        const grp = new T.Group();
        grp.position.copy(it.P);
        const geo = new T.CircleGeometry(RS, 40, it.start, it.len);
        const m = new T.Mesh(geo, std(it.color, { transparent: true, opacity: 0.9, side: T.DoubleSide }));
        m.position.z = 0.03;
        grp.add(m);
        const lb = APP.textSprite(it.name, { height: 0.22, bg: 'rgba(10,18,32,0.72)' });
        lb.position.set(Math.cos(it.start + it.len / 2) * (RS + 0.34), Math.sin(it.start + it.len / 2) * (RS + 0.34), 0.12);
        grp.add(lb);
        secLabels.push(lb);
        g.add(grp);
        it.cum = cum;
        it.home = it.P.clone();
        it.target = new T.Vector3(0, 0.15, 0);
        it.rotHome = 0;
        it.rotTarget = it.cum - it.start;
        cum += it.len;
        return grp;
      });

      // 基线
      const baseGeo = new T.BufferGeometry().setFromPoints([
        new T.Vector3(-RS - 0.5, 0.15, 0), new T.Vector3(RS + 0.5, 0.15, 0)
      ]);
      const baseline = new T.Line(baseGeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
      baseline.visible = false;
      g.add(baseline);

      const state = { t: 0, target: 0 };

      function apply(pct) {
        state.target = pct / 100;
        baseline.visible = state.target > 0.99;
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 9.6, theta: 0.06, phi: 1.3, target: new T.Vector3(0, 2.0, 0) },
        controls: [
          {
            type: 'slider', label: '撕下再拼起来', min: 0, max: 100, step: 1, value: 0,
            fmt: function (v) { return v + '%'; },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '拼在一起', onClick: function () { apply(100); } },
          { type: 'button', label: '放回去', ghost: true, onClick: function () { apply(0); } }
        ],
        update: function (dt) {
          if (Math.abs(state.t - state.target) < 0.002) return;
          state.t += (state.target - state.t) * Math.min(1, dt * 3.2);
          infos.forEach(function (it, i) {
            const p = pivots[i];
            p.position.lerpVectors(it.home, it.target, state.t);
            p.rotation.z = lerp(0, it.rotTarget, state.t);
          });
          baseline.visible = state.t > 0.9;
          secLabels.forEach(function (lb) { lb.visible = state.t < 0.12; });
        }
      };

      function refresh() {
        const p = Math.round(state.target * 100);
        if (p >= 99) {
          APP.setStatus('三个角拼在同一条直线上，正好铺满一个 <b>平角</b>：<br>' +
            '<b>' + angA.toFixed(1) + '° + ' + angB.toFixed(1) + '° + ' + angC.toFixed(1) + '° = 180°</b><br>' +
            '<span class="k">所以任意三角形的内角和都是 180°</span>');
        } else {
          APP.setStatus('这个三角形的三个内角是 <b>' + angA.toFixed(1) + '°、' + angB.toFixed(1) + '°、' + angC.toFixed(1) +
            '°</b>。拖动滑块把三个角拼到一起，看它们加起来是多少。');
        }
      }

      api.onReady = function () {
        infos.forEach(function (it, i) {
          pivots[i].position.copy(it.home);
          pivots[i].rotation.z = 0;
        });
        secLabels.forEach(function (lb) { lb.visible = true; });
        baseline.visible = false;
        refresh();
      };
      return api;
    }
  });

  /* =====================================================
     05 平行四边形容易变形
     ===================================================== */
  APP.add({
    key: 'parallelogram', no: '05', name: '平行四边形的不稳定性', grade: '四年级 · 数学',
    title: '为什么四边形一推就歪，三角形不会？', tip: '拖动滑块推一推四边形',
    reading: '<p>把四根小棒钉成一个四边形，它会被<em>推歪</em>。</p>' +
      '<ul>' +
      '<li>四条边的长度没变，但形状变了。</li>' +
      '<li>所以平行四边形<em>容易变形</em>，这叫不稳定性。</li>' +
      '<li>右边用三根小棒钉成的三角形，怎么推都不变形。</li>' +
      '</ul>',
    conclusion: '四边形具有<b>不稳定性</b>，三角形具有<b>稳定性</b>。' +
      '<span class="formula">拉伸门、自行车三角架都用到了这个道理</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6));

      const rodMat = std(0x4f8be8, { metalness: 0.35, roughness: 0.4 });
      const hingeMat = std(0xdbe6ff, { metalness: 0.6, roughness: 0.3 });
      const rodQ = [
        rod(rodMat), rod(rodMat), rod(rodMat), rod(rodMat)
      ];
      rodQ.forEach(function (m) { m.geometry = new T.CylinderGeometry(0.07, 0.07, 1, 12); g.add(m); });

      const hinges = [];
      for (let i = 0; i < 4; i++) {
        const s = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), hingeMat);
        g.add(s);
        hinges.push(s);
      }

      // 三角形
      const triMat = std(0x3ddc97, { metalness: 0.35, roughness: 0.4 });
      const triRods = [rod(triMat), rod(triMat), rod(triMat)];
      triRods.forEach(function (m) { m.geometry = new T.CylinderGeometry(0.07, 0.07, 1, 12); g.add(m); });
      const triH = [];
      for (let i = 0; i < 3; i++) {
        const s = new T.Mesh(new T.SphereGeometry(0.1, 16, 14), hingeMat);
        g.add(s);
        triH.push(s);
      }

      const A = 2.55, B = 1.55;
      const state = { phi: 90, target: 90 };

      function layout(phiDeg) {
        const phi = phiDeg * Math.PI / 180;
        const ox = -2.35, oy = 1.0;
        const p0 = new T.Vector3(ox, oy, 0);
        const p1 = new T.Vector3(ox + A, oy, 0);
        const p2 = new T.Vector3(ox + A + B * Math.cos(phi), oy + B * Math.sin(phi), 0);
        const p3 = new T.Vector3(ox + B * Math.cos(phi), oy + B * Math.sin(phi), 0);
        setBar(rodQ[0], p0, p1);
        setBar(rodQ[1], p1, p2);
        setBar(rodQ[2], p2, p3);
        setBar(rodQ[3], p3, p0);
        [p0, p1, p2, p3].forEach(function (p, i) { hinges[i].position.copy(p); });

        // 三角形（固定，不变形）
        const tx = 1.9, ty = 0.95;
        const t0 = new T.Vector3(tx, ty, 0);
        const t1 = new T.Vector3(tx + 2.3, ty, 0);
        const t2 = new T.Vector3(tx + 0.75, ty + 1.85, 0);
        setBar(triRods[0], t0, t1);
        setBar(triRods[1], t1, t2);
        setBar(triRods[2], t2, t0);
        [t0, t1, t2].forEach(function (p, i) { triH[i].position.copy(p); });
      }

      const lbQ = APP.textSprite('四边形（能推歪）', { height: 0.28, bg: 'rgba(20,40,80,0.8)' });
      lbQ.position.set(-1.2, 3.35, 0);
      g.add(lbQ);
      const lbT = APP.textSprite('三角形（推不动）', { height: 0.28, bg: 'rgba(10,60,40,0.85)', border: 'rgba(120,255,200,0.6)' });
      lbT.position.set(3.0, 3.35, 0);
      g.add(lbT);

      function apply(deg) {
        state.target = deg;
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 9.6, theta: 0.06, phi: 1.36, target: new T.Vector3(0.4, 1.8, 0) },
        controls: [
          {
            type: 'slider', label: '推一推（角 A）', min: 40, max: 90, step: 1, value: 90,
            fmt: function (v) { return v + '°'; },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '推成平行四边形', onClick: function () { apply(55); } },
          { type: 'button', label: '扶成长方形', ghost: true, onClick: function () { apply(90); } }
        ],
        update: function (dt) {
          if (Math.abs(state.phi - state.target) < 0.05) return;
          state.phi += (state.target - state.phi) * Math.min(1, dt * 5);
          layout(state.phi);
        }
      };

      function refresh() {
        const d = state.target;
        if (d >= 89) {
          APP.setStatus('把四边形扶正，它变成了 <b>长方形</b>：四个角都是 90°。<br>' +
            '<span class="k">四条边长度始终没变，形状却能一直变 → 四边形不稳定</span>');
        } else {
          APP.setStatus('四边形被推成了 <b>平行四边形</b>，角 A 变成 <b>' + d + '°</b>。<br>' +
            '四条边一根都没短，形状却变了 —— 这就是四边形的<b>不稳定性</b>。<br>' +
            '<span class="k">右边的三角形三条边一固定，形状就唯一确定，所以稳定</span>');
        }
      }

      api.onReady = function () { layout(90); refresh(); };
      return api;
    }
  });
})();
