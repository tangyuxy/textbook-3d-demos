/* ===== 五年级 · 数学 五个 3D 互动模块 ===== */
(function () {
  'use strict';
  const T = APP.THREE;

  function std(c, o) {
    return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.48, metalness: 0.1 }, o || {}));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  /* 把平面图形（shape 坐标 xy，y 朝观察者）摊平到地面：有厚度、带亮边 */
  function flatPiece(pts, color, opt) {
    opt = opt || {};
    const s = new T.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const mat = std(color, opt.mat || {});
    const m = new T.Mesh(geo, mat);
    m.position.y = 0.006;
    const eg = new T.EdgesGeometry(geo);
    const ln = new T.LineSegments(eg, new T.LineBasicMaterial({
      color: opt.edge || 0xa8c9ff, transparent: true, opacity: 0.9
    }));
    m.add(ln);
    return m;
  }

  /* 地面上的线段 */
  function seg(a, b, color, op) {
    const geo = new T.BufferGeometry().setFromPoints([
      new T.Vector3(a[0], a[1], a[2]), new T.Vector3(b[0], b[1], b[2])
    ]);
    return new T.Line(geo, new T.LineBasicMaterial({
      color: color || 0x9fc4ff, transparent: true, opacity: op === undefined ? 0.75 : op
    }));
  }

  function polyLabel(text, color, height) {
    return APP.textSprite(text, { height: height || 0.26, bg: 'rgba(10,18,32,0.7)', color: color || '#eaf2ff' });
  }

  /* =====================================================
     01 平行四边形的面积（剪拼成长方形）
     ===================================================== */
  APP.add({
    key: 'para', no: '01', name: '平行四边形的面积', grade: '五年级 · 数学',
    title: '平行四边形怎样变成能算的长方形？',
    tip: '点「剪一剪」· 拖动旋转',
    reading: '<p>沿着一条<em>高</em>把平行四边形剪开，左边那个三角形搬到右边去。</p>' +
      '<ul>' +
      '<li>剪拼以后，形状变成了<em>长方形</em>，面积一点没变。</li>' +
      '<li>长方形的长就是平行四边形的<em>底</em>，宽就是它的<em>高</em>。</li>' +
      '</ul>',
    conclusion: '平行四边形面积 = <b>底 × 高</b>' +
      '<span class="formula">S = a × h ＝ 4 × 2.6 ＝ 10.4</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6.4));

      const B = 4, H = 2.6, S = 1.3;
      const offX = -(B + S) / 2, offZ = H / 2;

      const rest = flatPiece([[S, 0], [B, 0], [B + S, H], [S, H]], 0x4f8be8);
      rest.position.set(offX, 0.008, offZ);
      g.add(rest);

      const triGeoPts = [[0, 0], [S, 0], [S, H]];
      const tri = flatPiece(triGeoPts, 0xe0a83a);
      tri.position.set(offX, 0.03, offZ);
      g.add(tri);

      // 高（虚线位置用细长方块表示）
      const hLine = seg([S + offX, 0.13, offZ], [S + offX, 0.13, offZ - H], 0xffd479, 0.95);
      g.add(hLine);

      // 底 与 高 标注
      const lbA = polyLabel('底 4', '#ffe6a8', 0.24);
      lbA.position.set(offX + B / 2, 0.16, offZ + 0.6);
      g.add(lbA);
      const lbH = polyLabel('高 2.6', '#ffd479', 0.24);
      lbH.position.set(offX + S - 0.5, 0.5, offZ - H / 2);
      g.add(lbH);

      const state = { t: 0, target: 0 };

      const api = {
        group: g,
        view: { radius: 9.8, theta: 0.05, phi: 0.78, target: new T.Vector3(0, 0.3, 0) },
        controls: [
          { type: 'button', label: '剪一剪，搬到右边', onClick: function () { state.target = 1; say(); } },
          { type: 'button', label: '还原', ghost: true, onClick: function () { state.target = 0; say(); } }
        ],
        update: function (dt) {
          if (Math.abs(state.t - state.target) > 0.001) {
            state.t += (state.target - state.t) * Math.min(1, dt * 3.2);
            apply();
          }
        }
      };

      function apply() {
        const t = state.t;
        // 三角形：先抬起，再平移 +B
        const lift = Math.sin(clamp01(t) * Math.PI) * 1.0;
        tri.position.set(offX + B * t, 0.03 + lift, offZ);
        tri.visible = true;
        hLine.visible = t < 0.35;
      }

      function say() {
        if (state.target > 0.5) {
          APP.setStatus('剪下的三角形搬到右边，正好补成一个<b>长方形</b>：长 4、宽 2.6，' +
            '面积 <b>4 × 2.6 = 10.4</b>。形状变了，面积没变。');
        } else {
          APP.setStatus('这是一个平行四边形，底 4、高 2.6。点「剪一剪」看看它能变成什么。');
        }
      }

      api.onReady = function () { apply(); say(); };
      api.onActivate = function () { apply(); say(); };
      return api;
    }
  });

  /* =====================================================
     02 三角形的面积（两个一样的三角形拼成平行四边形）
     ===================================================== */
  APP.add({
    key: 'tri', no: '02', name: '三角形的面积', grade: '五年级 · 数学',
    title: '两个一样的三角形，能拼成什么图形？',
    tip: '点「再放一个」· 拖动旋转',
    reading: '<p>先看一个三角形，底 4、高 2.6。</p>' +
      '<ul>' +
      '<li>再拿一个<em>和它一样大</em>的三角形，倒过来拼上去。</li>' +
      '<li>两个三角形正好拼成一个<em>平行四边形</em>，它的底是 4、高还是 2.6。</li>' +
      '</ul>',
    conclusion: '三角形面积是等底等高平行四边形的一半：<b>底 × 高 ÷ 2</b>' +
      '<span class="formula">S = a × h ÷ 2 ＝ 4 × 2.6 ÷ 2 ＝ 5.2</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6.4));

      const B = 4, H = 2.6, SK = 1.0;   // 三角形的第三个顶点偏右 SK
      const offX = -(B + SK) / 2 + 0.1, offZ = H / 2;

      // 三角形 A(0,0) B(4,0) C(1,2.6)
      const tri1 = flatPiece([[0, 0], [B, 0], [SK, H]], 0x4f8be8);
      tri1.position.set(offX, 0.008, offZ);
      g.add(tri1);

      // 翻转用的枢轴：绕 AC 边中点 M(SK/2, H/2) 转 180°
      const Mx = SK / 2, Mz = H / 2;
      const pivot = new T.Group();
      pivot.position.set(offX + Mx, 0, offZ - Mz);
      const tri2 = flatPiece([[0, 0], [B, 0], [SK, H]], 0xe0a83a);
      tri2.position.set(-Mx, 0.028, Mz);
      pivot.add(tri2);
      g.add(pivot);

      const lbA = polyLabel('底 4', '#ffe6a8', 0.24);
      lbA.position.set(offX + B / 2, 0.16, offZ + 0.6);
      g.add(lbA);
      const lbH = polyLabel('高 2.6', '#ffd479', 0.24);
      lbH.position.set(offX + SK + 0.7, 0.5, offZ - H / 2);
      g.add(lbH);

      const state = { t: 0, target: 0 };

      const api = {
        group: g,
        view: { radius: 10.2, theta: 0.05, phi: 0.76, target: new T.Vector3(0, 0.35, 0) },
        controls: [
          { type: 'button', label: '再放一个倒过来', onClick: function () { state.target = 1; say(); } },
          { type: 'button', label: '拿走', ghost: true, onClick: function () { state.target = 0; say(); } }
        ],
        update: function (dt) {
          if (Math.abs(state.t - state.target) > 0.001) {
            state.t += (state.target - state.t) * Math.min(1, dt * 2.8);
            apply();
          }
        }
      };

      function apply() {
        const t = state.t;
        pivot.rotation.y = t * Math.PI;
        pivot.position.y = Math.sin(clamp01(t) * Math.PI) * 1.4;
      }

      function say() {
        if (state.target > 0.5) {
          APP.setStatus('两个一样的三角形拼成了一个<b>平行四边形</b>：底 4、高 2.6，面积 10.4。' +
            '所以一个三角形是它的一半：<b>4 × 2.6 ÷ 2 = 5.2</b>。');
        } else {
          APP.setStatus('这是一个三角形，底 4、高 2.6。点按钮，给它配一个一样的伙伴。');
        }
      }

      api.onReady = function () { apply(); say(); };
      api.onActivate = function () { apply(); say(); };
      return api;
    }
  });

  /* =====================================================
     03 梯形的面积（倍拼成平行四边形）
     ===================================================== */
  APP.add({
    key: 'trap', no: '03', name: '梯形的面积', grade: '五年级 · 数学',
    title: '梯形转一圈拼上去，得到什么图形？',
    tip: '点「再放一个」· 拖动旋转',
    reading: '<p>梯形的上底 2、下底 4、高 2.2。</p>' +
      '<ul>' +
      '<li>用<em>两个一样</em>的梯形，一个正着、一个倒过来拼。</li>' +
      '<li>拼成的平行四边形的底 = <em>上底 + 下底</em> = 6，高还是 2.2。</li>' +
      '</ul>',
    conclusion: '梯形面积 = <b>(上底 + 下底) × 高 ÷ 2</b>' +
      '<span class="formula">S ＝ (2 + 4) × 2.2 ÷ 2 ＝ 6.6</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6.8));

      const A = 2, B = 4, H = 2.2, L = 0.8;  // 上底 A 从 x=L..L+A；下底 B 从 0..B
      const offX = -B / 2 + 0.4, offZ = H / 2;

      const t1 = flatPiece([[0, 0], [B, 0], [L + A, H], [L, H]], 0x4f8be8);
      t1.position.set(offX, 0.008, offZ);
      g.add(t1);

      // 绕 (0,0)-(L,H) 这条边的中点翻转
      const Mx = L / 2, Mz = H / 2;
      const pivot = new T.Group();
      pivot.position.set(offX + Mx, 0, offZ - Mz);
      const t2 = flatPiece([[0, 0], [B, 0], [L + A, H], [L, H]], 0xe0a83a);
      t2.position.set(-Mx, 0.028, Mz);
      pivot.add(t2);
      g.add(pivot);

      const lb1 = polyLabel('上底 2', '#ffe6a8', 0.23);
      lb1.position.set(offX + L + A / 2, 0.16, offZ - H - 0.55);
      g.add(lb1);
      const lb2 = polyLabel('下底 4', '#ffe6a8', 0.23);
      lb2.position.set(offX + B / 2, 0.16, offZ + 0.6);
      g.add(lb2);
      const lb3 = polyLabel('高 2.2', '#ffd479', 0.23);
      lb3.position.set(offX - 0.9, 0.35, offZ - H / 2);
      g.add(lb3);

      const state = { t: 0, target: 0 };

      const api = {
        group: g,
        view: { radius: 10.6, theta: 0.05, phi: 0.76, target: new T.Vector3(0, 0.4, 0) },
        controls: [
          { type: 'button', label: '转一圈拼上去', onClick: function () { state.target = 1; say(); } },
          { type: 'button', label: '拿走', ghost: true, onClick: function () { state.target = 0; say(); } }
        ],
        update: function (dt) {
          if (Math.abs(state.t - state.target) > 0.001) {
            state.t += (state.target - state.t) * Math.min(1, dt * 2.6);
            apply();
          }
        }
      };

      function apply() {
        pivot.rotation.y = state.t * Math.PI;
        pivot.position.y = Math.sin(clamp01(state.t) * Math.PI) * 1.5;
      }

      function say() {
        if (state.target > 0.5) {
          APP.setStatus('两个梯形拼成一个大<b>平行四边形</b>：底 = 2 + 4 = <b>6</b>，高 2.2，' +
            '面积 13.2。一个梯形是它的一半：<b>(2 + 4) × 2.2 ÷ 2 = 6.6</b>。');
        } else {
          APP.setStatus('这是一个梯形：上底 2、下底 4、高 2.2。点按钮看看两个一样的梯形能拼出什么。');
        }
      }

      api.onReady = function () { apply(); say(); };
      api.onActivate = function () { apply(); say(); };
      return api;
    }
  });

  /* =====================================================
     04 长方体和正方体的体积（单位体积铺满）
     ===================================================== */
  APP.add({
    key: 'volume', no: '04', name: '长方体的体积', grade: '五年级 · 数学',
    title: '为什么是「长 × 宽 × 高」？',
    tip: '点「铺满」· 拖动旋转',
    reading: '<p>用棱长 1 厘米的小正方体去摆长方体，看一共能摆多少个。</p>' +
      '<ul>' +
      '<li>每行摆 <em>6</em> 个，摆 <em>4</em> 行，就铺满一层：6 × 4 = 24 个。</li>' +
      '<li>一共摆了 <em>3</em> 层：24 × 3 = 72 个。</li>' +
      '</ul>',
    conclusion: '小正方体有几个，体积就是几立方厘米：<b>V = 长 × 宽 × 高</b>' +
      '<span class="formula">V ＝ 6 × 4 × 3 ＝ 72（立方厘米）</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(7));

      const A = 6, Bc = 4, C = 3, U = 0.42;   // 长 6、宽 4、高 3，每格 0.42
      const W = A * U, D = Bc * U, H2 = C * U;
      const ox = -W / 2, oz = -D / 2;

      // 外框（透明）
      const boxGeo = new T.BoxGeometry(W, H2, D);
      boxGeo.translate(0, H2 / 2, 0);
      const wire = new T.LineSegments(new T.EdgesGeometry(boxGeo), new T.LineBasicMaterial({
        color: 0x9fc4ff, transparent: true, opacity: 0.5
      }));
      g.add(wire);

      const cubes = [];
      for (let y = 0; y < C; y++) {
        for (let z = 0; z < Bc; z++) {
          for (let x = 0; x < A; x++) {
            const mat = std(y % 2 === 0 ? 0x4f8be8 : 0x5fa8d8, { roughness: 0.45, metalness: 0.15 });
            const m = new T.Mesh(new T.BoxGeometry(U * 0.94, U * 0.94, U * 0.94), mat);
            m.position.set(ox + (x + 0.5) * U, (y + 0.5) * U, oz + (z + 0.5) * U);
            m.scale.setScalar(0.001);
            m.userData.order = y * 100 + z * 10 + x;
            g.add(m);
            cubes.push(m);
          }
        }
      }
      cubes.sort(function (p, q) { return p.userData.order - q.userData.order; });
      const N = cubes.length;
      cubes.forEach(function (m, i) { m.userData.idx = i; });

      const lbA = polyLabel('长 6', '#ffe6a8', 0.24);
      lbA.position.set(0, 0.16, oz + D + 0.75);
      g.add(lbA);
      const lbB = polyLabel('宽 4', '#ffe6a8', 0.24);
      lbB.position.set(ox - 0.75, 0.16, oz + D / 2);
      g.add(lbB);
      const lbC = polyLabel('高 3', '#ffd479', 0.24);
      lbC.position.set(W / 2 + 0.62, H2 / 2, oz + D / 2);
      g.add(lbC);

      const state = { p: 0, target: 0 };

      const api = {
        group: g,
        view: { radius: 10.6, theta: 0.62, phi: 1.02, target: new T.Vector3(0, 0.55, 0) },
        controls: [
          { type: 'button', label: '铺满它', onClick: function () { state.target = 1; say(); } },
          { type: 'button', label: '清空', ghost: true, onClick: function () { state.target = 0; say(); } }
        ],
        update: function (dt) {
          if (Math.abs(state.p - state.target) > 0.001) {
            state.p += (state.target - state.p) * Math.min(1, dt * 2.4);
            apply();
          }
        }
      };

      function apply() {
        const p = state.p;
        cubes.forEach(function (m) {
          const local = clamp01((p * (N + 12) - m.userData.idx) / 12);
          m.scale.setScalar(Math.max(0.001, local));
        });
      }

      function say() {
        if (state.target > 0.5) {
          APP.setStatus('每层摆 6 × 4 = <b>24</b> 个小正方体，一共 3 层：' +
            '<b>24 × 3 = 72</b> 个。棱长 1 厘米的小正方体体积是 1 立方厘米，所以这个长方体是 <b>72 立方厘米</b>。');
        } else {
          APP.setStatus('一个长 6、宽 4、高 3 厘米的长方体。点「铺满它」，用单位小正方体数一数。');
        }
      }

      api.onReady = function () { apply(); say(); };
      api.onActivate = function () { apply(); say(); };
      return api;
    }
  });

  /* =====================================================
     05 从不同方向观察物体
     ===================================================== */
  APP.add({
    key: 'view', no: '05', name: '从不同方向看', grade: '五年级 · 数学',
    title: '同样的积木，从不同方向看，看到的形状一样吗？',
    tip: '点方向按钮 · 拖动旋转',
    reading: '<p>5 个同样的小正方体搭在一起。站在不同的位置看它：</p>' +
      '<ul>' +
      '<li>从<em>正面</em>看，看到的是几个小正方形？</li>' +
      '<li>从<em>上面</em>、从<em>右面</em>看，数量又变了。</li>' +
      '</ul>',
    conclusion: '同一个物体，<b>从不同方向看到的形状可能不同</b>；把三个方向的图形合起来，就能确定它怎么搭。',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6));
      g.add(APP.groundShadow(2.2, 0.35, 0.35));

      const U = 0.9;
      const cells = [
        { x: 0, y: 0, z: 0, c: 0x4f8be8 },
        { x: 1, y: 0, z: 0, c: 0x39b0a6 },
        { x: 0, y: 0, z: 1, c: 0xe0a83a },
        { x: 0, y: 1, z: 0, c: 0xd8607a },
        { x: 1, y: 0, z: 1, c: 0x8f7be8 }
      ];
      const ox = -(1 * U) / 2, oz = -(1 * U) / 2;
      cells.forEach(function (d) {
        const m = new T.Mesh(new T.BoxGeometry(U * 0.96, U * 0.96, U * 0.96), std(d.c));
        m.position.set(ox + d.x * U, U / 2 + d.y * U, oz + d.z * U);
        const ln = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({
          color: 0xffffff, transparent: true, opacity: 0.25
        }));
        m.add(ln);
        g.add(m);
      });

      // 投影格图
      let gridSprite = null;
      function drawGrid(view) {
        if (gridSprite) {
          if (gridSprite.parent) gridSprite.parent.remove(gridSprite);
          APP.disposeObj(gridSprite); gridSprite = null;
        }
        const cellSet = {};
        let uMax = 0, vMax = 0;
        cells.forEach(function (d) {
          let u, v;
          if (view === 'front') { u = d.x; v = d.y; }
          else if (view === 'top') { u = d.x; v = d.z; }
          else { u = d.z; v = d.y; }
          cellSet[u + ',' + v] = true;
          uMax = Math.max(uMax, u);
          vMax = Math.max(vMax, v);
        });
        const cols = uMax + 1, rows = vMax + 1;
        const cs = 70, pad = 26, titleH = 66;
        const w = Math.max(pad * 2 + cols * cs, 320), h = titleH + pad * 2 + rows * cs + 52;
        const cv = APP.makeCanvas(w, h);
        const ctx = cv.getContext('2d');
        APP.roundRect(ctx, 2, 2, w - 4, h - 4, 20);
        ctx.fillStyle = 'rgba(9,17,30,0.92)'; ctx.fill();
        ctx.strokeStyle = 'rgba(120,165,255,0.6)'; ctx.lineWidth = 3; ctx.stroke();

        const names = { front: '从正面看', top: '从上面看', side: '从右面看' };
        ctx.font = '700 34px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#bcd4ff';
        ctx.textAlign = 'center';
        ctx.fillText(names[view], w / 2, 44);

        let count = 0;
        Object.keys(cellSet).forEach(function (k) {
          const p = k.split(',');
          const u = +p[0], v = +p[1];
          const x0 = pad + u * cs;
          const y0 = titleH + pad + (vMax - v) * cs;
          ctx.fillStyle = '#4f8be8';
          APP.roundRect(ctx, x0 + 3, y0 + 3, cs - 6, cs - 6, 8);
          ctx.fill();
          ctx.strokeStyle = '#9fc4ff'; ctx.lineWidth = 2.5; ctx.stroke();
          count++;
        });

        ctx.font = '700 28px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#ffe6a8';
        ctx.textAlign = 'center';
        ctx.fillText('看到 ' + count + ' 个小正方形', w / 2, h - 30);

        const tex = new T.CanvasTexture(cv);
        tex.encoding = T.sRGBEncoding;
        tex.anisotropy = 4;
        const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
        const hh = 1.0;
        sp.scale.set(hh * w / h, hh, 1);
        // 挂在相机上：无论从哪个方向看，投影板都固定出现在画面右侧
        sp.position.set(1.45, 0.42, -5);
        APP.scene.add(APP.camera);
        APP.camera.add(sp);
        gridSprite = sp;
        return count;
      }

      function goTo(view) {
        if (view === 'iso') {
          if (gridSprite) {
            if (gridSprite.parent) gridSprite.parent.remove(gridSprite);
            APP.disposeObj(gridSprite); gridSprite = null;
          }
          APP.setView({ radius: 9.6, theta: 0.7, phi: 1.02, target: new T.Vector3(0.1, 0.75, 0.45) });
          APP.setStatus('5 个一样的小正方体搭成这个图形。点上面的方向按钮，从不同方向看它。');
          return;
        }
        const n = drawGrid(view);
        if (view === 'front') {
          APP.setView({ radius: 9.6, theta: 0, phi: Math.PI / 2, target: new T.Vector3(-0.6, 1.0, 0.45) });
          APP.setStatus('从正面看到 <b>' + n + '</b> 个小正方形：下面一横排 2 个，左上再叠 1 个。');
        } else if (view === 'top') {
          APP.setView({ radius: 9.6, theta: 0, phi: 0.06, target: new T.Vector3(-0.6, 0.5, 0.45) });
          APP.setStatus('从上面看到 <b>4</b> 个小正方形，拼成一个「田」字 —— 上面那块的影子盖住了下面那块。');
        } else if (view === 'side') {
          APP.setView({ radius: 9.6, theta: Math.PI / 2, phi: Math.PI / 2, target: new T.Vector3(-0.6, 1.0, 0.45) });
          APP.setStatus('从右面看到 <b>' + n + '</b> 个小正方形。和正面比一比，一样吗？');
        }
      }

      const api = {
        group: g,
        view: { radius: 9.6, theta: 0.7, phi: 1.02, target: new T.Vector3(0.1, 0.75, 0.45) },
        controls: [
          { type: 'button', label: '从正面看', onClick: function () { goTo('front'); } },
          { type: 'button', label: '从上面看', onClick: function () { goTo('top'); } },
          { type: 'button', label: '从右面看', onClick: function () { goTo('side'); } },
          { type: 'button', label: '斜着看（立体图）', ghost: true, onClick: function () { goTo('iso'); } }
        ]
      };

      api.onReady = function () { goTo('iso'); };
      api.onActivate = function () { goTo('iso'); };
      return api;
    }
  });
})();
