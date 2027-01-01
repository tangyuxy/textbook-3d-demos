/* ===== 三年级 · 数学 五个 3D 互动模块 ===== */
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
  /* 把一根细杆摆到 p1→p2 之间 */
  function setBar(m, p1, p2) {
    const d = new T.Vector3().subVectors(p2, p1);
    const len = d.length();
    if (len < 1e-4) { m.visible = false; return; }
    m.visible = true;
    m.position.copy(p1).addScaledVector(d, 0.5);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
  }
  function bar(len, r, mat) {
    return new T.Mesh(new T.CylinderGeometry(r, r, len, 12), mat);
  }
  /* 地面上的平铺小方片 */
  function tile(w, d, color, x, z, y) {
    const geo = new T.BoxGeometry(w, 0.05, d);
    const m = new T.Mesh(geo, std(color, { roughness: 0.55 }));
    m.position.set(x, y === undefined ? 0.03 : y, z);
    const edges = new T.LineSegments(new T.EdgesGeometry(geo),
      new T.LineBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.5 }));
    m.add(edges);
    return m;
  }

  /* =====================================================
     01 长方形的周长
     ===================================================== */
  APP.add({
    key: 'peri', no: '01', name: '长方形的周长', grade: '三年级 · 数学',
    title: '周长 = 四条边的长度加起来', tip: '点「走一周」· 拖动旋转',
    reading: '<p>围成长方形一周的长度，就是它的<em>周长</em>。</p>' +
      '<ul>' +
      '<li>沿着四条边走一圈：长 → 宽 → 长 → 宽。</li>' +
      '<li>两条长一样，两条宽也一样。</li>' +
      '<li>所以可以先用（长 + 宽），再乘 2。</li>' +
      '</ul>',
    conclusion: '长方形周长 = <b>（长 + 宽）× 2</b>，也可以四条边直接相加。' +
      '<span class="formula">（4 + 2.6）× 2 = 13.2（厘米）</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.4));
      const W = 4, H = 2.6;

      const face = tile(W, H, 0x24405f, 0, 0, 0.02);
      g.add(face);

      // 四条边（各自独立材质，方便点亮）
      const edgePts = [
        [new T.Vector3(-W / 2, 0.05, -H / 2), new T.Vector3(W / 2, 0.05, -H / 2), W, '长 4'],
        [new T.Vector3(W / 2, 0.05, -H / 2), new T.Vector3(W / 2, 0.05, H / 2), H, '宽 2.6'],
        [new T.Vector3(W / 2, 0.05, H / 2), new T.Vector3(-W / 2, 0.05, H / 2), W, '长 4'],
        [new T.Vector3(-W / 2, 0.05, H / 2), new T.Vector3(-W / 2, 0.05, -H / 2), H, '宽 2.6']
      ];
      const edges = edgePts.map(function (e) {
        const mat = std(0x4f8be8, { roughness: 0.4 });
        const m = new T.Mesh(new T.BoxGeometry(0.09, 1, 0.09), mat);
        setBar(m, e[0], e[1]);
        g.add(m);
        return { mesh: m, mat: mat, len: e[2], name: e[3] };
      });

      // 长宽标注
      const lbW = APP.textSprite('长 4 厘米', { height: 0.3 });
      lbW.position.set(0, 0.16, H / 2 + 0.75);
      g.add(lbW);
      const lbH = APP.textSprite('宽 2.6 厘米', { height: 0.3 });
      lbH.position.set(W / 2 + 1.1, 0.16, 0);
      g.add(lbH);

      // 行走的小球
      const dot = new T.Mesh(new T.SphereGeometry(0.16, 22, 16), std(0xffb454, { emissive: 0x552200 }));
      g.add(dot);

      const corners = [
        new T.Vector3(-W / 2, 0.2, -H / 2),
        new T.Vector3(W / 2, 0.2, -H / 2),
        new T.Vector3(W / 2, 0.2, H / 2),
        new T.Vector3(-W / 2, 0.2, H / 2),
        new T.Vector3(-W / 2, 0.2, -H / 2)
      ];

      const state = { t: 0, target: 0, run: false };

      function paint(segIdx) {
        edges.forEach(function (e, i) {
          const on = i < segIdx;
          e.mat.color.setHex(on ? 0x3ddc97 : 0x4f8be8);
          e.mat.emissive.setHex(on ? 0x0f4530 : 0x000000);
        });
      }

      function run() {
        state.target = 4;
        state.run = true;
        refresh();
      }

      function reset() {
        state.target = 0;
        state.t = 0;
        state.run = false;
        dot.position.copy(corners[0]);
        paint(0);
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 9.2, theta: 0.26, phi: 0.92, target: new T.Vector3(0, 0.4, 0) },
        controls: [
          { type: 'button', label: '走一周', onClick: function () { run(); } },
          { type: 'button', label: '重来', ghost: true, onClick: function () { reset(); } }
        ],
        update: function (dt) {
          if (Math.abs(state.t - state.target) < 0.002) return;
          state.t += (state.target - state.t) * Math.min(1, dt * 2.2);
          const k = state.t;
          const i = Math.min(3, Math.floor(k));
          const f = k - i;
          dot.position.lerpVectors(corners[i], corners[i + 1], f);
          dot.position.y = 0.2;
          paint(Math.floor(k) + (f > 0 ? 1 : 0));
        }
      };

      function refresh() {
        if (state.target === 0) {
          APP.setStatus('点「走一周」，跟着小球把四条边走一遍：长 → 宽 → 长 → 宽。');
          return;
        }
        const segText = '4 + 2.6 + 4 + 2.6 = <b>13.2</b>';
        APP.setStatus('沿着四条边走一圈：' + segText + '（厘米）<br>' +
          '因为两条长一样、两条宽也一样，可以这样算：<br>' +
          '<span class="k">(4 + 2.6) × 2 = 13.2（厘米）</span>');
      }

      api.onReady = function () { reset(); };
      return api;
    }
  });

  /* =====================================================
     02 长方形的面积
     ===================================================== */
  APP.add({
    key: 'area3', no: '02', name: '长方形的面积', grade: '三年级 · 数学',
    title: '为什么面积可以用「长 × 宽」算？', tip: '点「铺满」· 拖动旋转',
    reading: '<p>面积是「铺满这个面要用多少个单位小正方形」。</p>' +
      '<ul>' +
      '<li>每行能摆几个，就是<em>长</em>是几厘米。</li>' +
      '<li>一共摆几行，就是<em>宽</em>是几厘米。</li>' +
      '<li>把每行的个数乘上行数，就得到小正方形的总个数。</li>' +
      '</ul>',
    conclusion: '长方形的面积 = <b>长 × 宽</b>，单位是平方厘米。' +
      '<span class="formula">4 × 3 = 12（平方厘米）</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.6));
      const stage = new T.Group();
      g.add(stage);

      const state = { w: 4, h: 3, shown: 0, target: 0 };
      let cells = [];

      function rebuild() {
        clearGroup(stage);
        cells = [];
        const U = 0.7;
        const W = state.w * U, H = state.h * U;
        for (let j = 0; j < state.h; j++) {
          for (let i = 0; i < state.w; i++) {
            const m = tile(U * 0.95, U * 0.95, 0x2f6fd0,
              -W / 2 + U * (i + 0.5), -H / 2 + U * (j + 0.5), 0.04);
            m.scale.y = 0.001;
            m.visible = false;
            stage.add(m);
            cells.push(m);
          }
        }
        const lblW = APP.textSprite('长 ' + state.w + ' 厘米', { height: 0.28 });
        lblW.position.set(0, 0.16, H / 2 + 0.62);
        stage.add(lblW);
        const lblH = APP.textSprite('宽 ' + state.h + ' 厘米', { height: 0.28 });
        lblH.position.set(W / 2 + 1.0, 0.16, 0);
        stage.add(lblH);
        state.shown = 0;
        state.target = 0;
        refresh();
      }

      function fill() {
        state.target = cells.length;
        refresh();
      }
      function clear() {
        state.target = 0;
        state.shown = 0;
        cells.forEach(function (m) { m.visible = false; m.scale.y = 0.001; });
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 9.4, theta: 0.28, phi: 0.86, target: new T.Vector3(0, 0.35, 0) },
        controls: [
          {
            type: 'seg', value: '43', options: [
              { label: '4 × 3', value: '43' },
              { label: '5 × 2', value: '52' },
              { label: '6 × 4', value: '64' }
            ], onChange: function (v) {
              state.w = parseInt(v[0], 10);
              state.h = parseInt(v[1], 10);
              rebuild();
            }
          },
          { type: 'button', label: '一个一个铺满', onClick: function () { fill(); } },
          { type: 'button', label: '收起来', ghost: true, onClick: function () { clear(); } }
        ],
        update: function (dt) {
          if (state.shown >= state.target) return;
          state.shown = Math.min(state.target, state.shown + dt * 6);
          for (let i = 0; i < cells.length; i++) {
            const m = cells[i];
            const on = i < state.shown;
            m.visible = on;
            if (on) m.scale.y = Math.max(0.02, Math.min(1, (state.shown - i) * 1.6));
          }
        }
      };

      function refresh() {
        const w = state.w, h = state.h;
        if (state.target === 0) {
          APP.setStatus('长 <b>' + w + '</b> 厘米、宽 <b>' + h + '</b> 厘米。点「一个一个铺满」看看要摆多少个小正方形。');
        } else {
          APP.setStatus('每行摆 <b>' + w + '</b> 个，一共摆了 <b>' + h + '</b> 行：<br>' +
            '<b>' + w + ' × ' + h + ' = ' + (w * h) + '</b> 个小正方形<br>' +
            '<span class="k">面积 = ' + w + ' × ' + h + ' = ' + (w * h) + ' 平方厘米</span>');
        }
      }

      api.onReady = function () { rebuild(); };
      return api;
    }
  });

  /* =====================================================
     03 分数的初步认识
     ===================================================== */
  APP.add({
    key: 'frac3', no: '03', name: '分数的初步认识', grade: '三年级 · 数学',
    title: '把 1 个整体平均分成几份，取其中几份', tip: '拖动滑块，或用按钮换份数',
    reading: '<p>把一个饼<em>平均分</em>成几份，每份就是它的几分之一。</p>' +
      '<ul>' +
      '<li>平均分成 4 份，1 份就是 <em>1/4</em>，读作四分之一。</li>' +
      '<li>取 3 份就是 <em>3/4</em>。</li>' +
      '<li>一定要「平均分」，每份一样大才算。</li>' +
      '</ul>',
    conclusion: '分母是平均分成的份数，分子是取走的份数。' +
      '<span class="formula">分成 4 份取 3 份 = 3/4 ＝ 四分之三</span>',
    build: function () {
      const g = new T.Group();
      const R = 1.85;
      g.add(APP.groundDisc(5));

      const stage = new T.Group();
      stage.position.set(0, 1.9, 0);
      g.add(stage);

      const state = { n: 4, k: 1 };
      let parts = [];

      function rebuild() {
        clearGroup(stage);
        parts = [];
        const n = state.n;
        for (let i = 0; i < n; i++) {
          const geo = new T.CircleGeometry(R, 64, i * Math.PI * 2 / n, Math.PI * 2 / n);
          const m = new T.Mesh(geo, std(0x2f6fd0, { roughness: 0.5, side: T.DoubleSide }));
          m.position.z = 0.02 * i;
          stage.add(m);
          parts.push(m);
        }
        // 分界线
        for (let i = 0; i < n; i++) {
          const a = i * Math.PI * 2 / n;
          const line = new T.Mesh(new T.BoxGeometry(R, 0.035, 0.035),
            std(0xe8f2ff, { roughness: 0.6 }));
          line.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0.12);
          line.rotation.z = a;
          stage.add(line);
        }
        // 外圈
        const ring = new T.Mesh(new T.TorusGeometry(R, 0.05, 10, 90), std(0xdbe7fb, { metalness: 0.5, roughness: 0.35 }));
        ring.position.z = 0.14;
        stage.add(ring);
      }

      function paint() {
        const k = Math.max(1, Math.min(state.k, state.n - 1));
        parts.forEach(function (m, i) {
          m.material.color.setHex(i < k ? 0xffb454 : 0x2f6fd0);
          m.material.emissive.setHex(i < k ? 0x4a2a00 : 0x000000);
          m.position.z = i < k ? 0.16 + 0.02 * i : 0.02 * i;
        });
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 8.6, theta: 0.04, phi: 1.38, target: new T.Vector3(0, 1.9, 0) },
        controls: [
          {
            type: 'seg', value: '4', options: [
              { label: '分 2 份', value: '2' },
              { label: '分 3 份', value: '3' },
              { label: '分 4 份', value: '4' },
              { label: '分 6 份', value: '6' }
            ], onChange: function (v) {
              state.n = parseInt(v, 10);
              state.k = 1;
              rebuild();
              paint();
            }
          },
          {
            type: 'slider', label: '取几份', min: 1, max: 5, step: 1, value: 1,
            fmt: function (v) { return v + ' 份'; },
            onInput: function (v) {
              state.k = Math.min(v, state.n - 1);
              paint();
            }
          },
          { type: 'button', label: '换个份数', ghost: true, onClick: function () { state.k = 1; rebuild(); paint(); } }
        ]
      };

      function refresh() {
        const n = state.n, k = Math.max(1, Math.min(state.k, n - 1));
        const CN = { 2: '二', 3: '三', 4: '四', 6: '六' };
        APP.setStatus('把 1 个整体<b>平均分成 ' + n + ' 份</b>，取其中 <b>' + k + '</b> 份：<br>' +
          '每一份是 1/' + n + '，' + k + ' 份就是 <b>' + k + '/' + n + '</b>，读作「' +
          CN[n] + '分之' + (k === 1 ? '一' : k) + '」。<br>' +
          '<span class="k">分母 ' + n + ' ＝ 平均分成的份数，分子 ' + k + ' ＝ 取的份数</span>');
      }

      api.onReady = function () { rebuild(); paint(); };
      return api;
    }
  });

  /* =====================================================
     04 倍的认识
     ===================================================== */
  APP.add({
    key: 'times', no: '04', name: '倍的认识', grade: '三年级 · 数学',
    title: '「3 个 2」就是 2 的 3 倍', tip: '点「比一比」· 拖动旋转',
    reading: '<p>把第一行看作 <em>1 份</em>，第二行里有几个这样的 1 份，就是几倍。</p>' +
      '<ul>' +
      '<li>第一行 2 个，算 1 份。</li>' +
      '<li>第二行每 2 个圈起来，能圈几组就是几倍。</li>' +
      '<li>求一个数的几倍是多少，用乘法。</li>' +
      '</ul>',
    conclusion: '2 的 3 倍就是 3 个 2：<b>2 × 3 = 6</b>。' +
      '<span class="formula">几倍 → 几个 1 份 → 乘法</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6));
      const stage = new T.Group();
      g.add(stage);

      const state = { base: 2, times: 3, hl: 0, target: 0 };
      let row1 = [], row2 = [], brackets = [];

      function rebuild() {
        clearGroup(stage);
        row1 = []; row2 = []; brackets = [];
        const B = state.base, N = state.base * state.times;
        const U = 0.52;

        for (let i = 0; i < B; i++) {
          const m = new T.Mesh(new T.BoxGeometry(U, U, U), std(0x4f8be8));
          m.position.set(-1.9 + i * (U + 0.18), U / 2 + 0.02, -1.15);
          stage.add(m);
          row1.push(m);
        }
        for (let i = 0; i < N; i++) {
          const m = new T.Mesh(new T.BoxGeometry(U, U, U), std(0xe0a83a));
          m.position.set(-1.9 + i * (U + 0.18), U / 2 + 0.02, 1.15);
          stage.add(m);
          row2.push(m);
        }
        // 每一组的括号
        for (let t = 0; t < state.times; t++) {
          const x0 = -1.9 + t * B * (U + 0.18) - 0.12;
          const w = B * (U + 0.18) - 0.1;
          const br = new T.Mesh(new T.BoxGeometry(w, 0.06, 0.06), std(0x3ddc97, { emissive: 0x0a3a26 }));
          br.position.set(x0 + w / 2, 0.1, 1.15 + 0.9);
          br.visible = false;
          stage.add(br);
          brackets.push(br);
        }
        const lb1 = APP.textSprite('1 份 = ' + B + ' 个', { height: 0.3 });
        lb1.position.set(-1.9 - 1.15, 0.35, -1.15);
        stage.add(lb1);
        const lb2 = APP.textSprite('有几份？', { height: 0.3, bg: 'rgba(10,18,32,0.6)' });
        lb2.position.set(-1.9 + N * (U + 0.18) + 0.7, 0.35, 1.15);
        stage.add(lb2);

        state.hl = 0;
        state.target = 0;
        refresh();
      }

      function compare() {
        state.target = state.times;
        refresh();
      }
      function reset() {
        state.target = 0;
        state.hl = 0;
        brackets.forEach(function (b) { b.visible = false; });
        row1.forEach(function (m) { m.material.emissive.setHex(0x000000); });
        row2.forEach(function (m) { m.material.emissive.setHex(0x000000); });
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 9.6, theta: 0.24, phi: 0.94, target: new T.Vector3(0, 0.4, 0) },
        controls: [
          {
            type: 'seg', value: '23', options: [
              { label: '2 的 3 倍', value: '23' },
              { label: '3 的 2 倍', value: '32' },
              { label: '2 的 4 倍', value: '24' }
            ], onChange: function (v) {
              state.base = parseInt(v[0], 10);
              state.times = parseInt(v[1], 10);
              rebuild();
            }
          },
          { type: 'button', label: '比一比', onClick: function () { compare(); } },
          { type: 'button', label: '重来', ghost: true, onClick: function () { reset(); } }
        ],
        update: function (dt) {
          if (state.hl >= state.target) return;
          state.hl = Math.min(state.target, state.hl + dt * 1.6);
          row1.forEach(function (m) { m.material.emissive.setHex(0x113355); });
          const k = Math.floor(state.hl + 0.999);
          brackets.forEach(function (b, i) { b.visible = i < k; });
          const B = state.base;
          row2.forEach(function (m, i) {
            m.material.emissive.setHex(i < k * B ? 0x3a2200 : 0x000000);
          });
        }
      };

      function refresh() {
        const B = state.base, t = state.times, total = B * t;
        if (state.target === 0) {
          APP.setStatus('上面 <b>' + B + '</b> 个是 1 份，下面有 <b>' + total + '</b> 个。下面有几个这样的 1 份？点「比一比」。');
        } else {
          APP.setStatus('下面每 <b>' + B + '</b> 个圈起来，一共圈了 <b>' + t + '</b> 组：<br>' +
            '所以 <b>' + total + '</b> 是 <b>' + B + '</b> 的 <b>' + t + '</b> 倍。<br>' +
            '<span class="k">' + B + ' × ' + t + ' = ' + total + '</span>');
        }
      }

      api.onReady = function () { rebuild(); };
      return api;
    }
  });

  /* =====================================================
     05 千克与克（天平）
     ===================================================== */
  APP.add({
    key: 'kg', no: '05', name: '千克与克', grade: '三年级 · 数学',
    title: '1 千克 = 1000 克，天平怎么才算平？', tip: '点「加 500 克砝码」· 拖动旋转',
    reading: '<p>比较轻重可以用天平。</p>' +
      '<ul>' +
      '<li>左边放一袋米，重 <em>1 千克</em>。</li>' +
      '<li>右边一个一个加 <em>500 克</em>的砝码。</li>' +
      '<li>天平两边一样高，就是两边一样重。</li>' +
      '</ul>',
    conclusion: '1 千克 = 1000 克，两个 500 克加起来正好 1 千克。' +
      '<span class="formula">1000 克 = 1 千克</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(4.4));

      const PIVOT_Y = 3.0, ARM = 2.2;

      // 立柱 + 底座
      const post = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, PIVOT_Y, 16), std(0x8290aa, { metalness: 0.6, roughness: 0.35 }));
      post.position.y = PIVOT_Y / 2;
      g.add(post);
      const base = new T.Mesh(new T.CylinderGeometry(1.1, 1.2, 0.18, 26), std(0x27354e, { roughness: 0.8 }));
      base.position.y = 0.09;
      g.add(base);
      const knob = new T.Mesh(new T.SphereGeometry(0.16, 20, 14), std(0xdbe6ff, { metalness: 0.7, roughness: 0.25 }));
      knob.position.y = PIVOT_Y;
      g.add(knob);

      const beam = new T.Group();
      beam.position.set(0, PIVOT_Y, 0);
      g.add(beam);
      const beamMesh = new T.Mesh(new T.BoxGeometry(ARM * 2, 0.1, 0.12), std(0xc9d6ea, { metalness: 0.5, roughness: 0.3 }));
      beam.add(beamMesh);
      [-1, 1].forEach(function (s) {
        const end = new T.Mesh(new T.SphereGeometry(0.08, 16, 12), std(0x9aa8c4, { metalness: 0.7 }));
        end.position.x = s * ARM;
        beam.add(end);
      });

      const ropeMat = std(0xe8d6a8, { roughness: 0.85 });
      const rodL = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 1, 8), ropeMat);
      const rodR = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 1, 8), ropeMat);
      g.add(rodL, rodR);

      function pan() {
        const grp = new T.Group();
        const plate = new T.Mesh(new T.CylinderGeometry(0.62, 0.5, 0.07, 26), std(0xdbe6ff, { metalness: 0.55, roughness: 0.3 }));
        grp.add(plate);
        return grp;
      }
      const panL = pan(), panR = pan();
      g.add(panL, panR);

      // 左边的米袋
      const bag = new T.Mesh(new T.BoxGeometry(0.6, 0.72, 0.5), std(0xd8c8a8, { roughness: 0.9 }));
      panL.add(bag);
      bag.position.y = 0.4;
      const bagLb = APP.textSprite('米 1 千克', { height: 0.24, bg: 'rgba(60,50,20,0.8)', border: 'rgba(255,220,150,0.6)' });
      bagLb.position.set(0, 0.95, 0);
      panL.add(bagLb);

      // 右边的砝码
      const weights = [];
      for (let i = 0; i < 3; i++) {
        const w = new T.Mesh(new T.BoxGeometry(0.34, 0.16, 0.34), std(0x8fa0bd, { metalness: 0.65, roughness: 0.3 }));
        w.position.y = 0.13 + i * 0.17;
        w.visible = false;
        panR.add(w);
        const lb = APP.textSprite('500 克', { height: 0.18, bg: 'rgba(10,18,32,0.7)' });
        lb.position.set(0.55, 0.13 + i * 0.17, 0);
        lb.visible = false;
        panR.add(lb);
        weights.push({ mesh: w, lb: lb });
      }

      const state = { n: 0, tilt: 0, tiltTarget: 0, leftG: 1000 };

      function layout() {
        beam.rotation.z = state.tilt;
        const lx = -Math.cos(state.tilt) * ARM, ly = PIVOT_Y - Math.sin(state.tilt) * ARM;
        const rx = Math.cos(state.tilt) * ARM, ry = PIVOT_Y + Math.sin(state.tilt) * ARM;
        panL.position.set(lx, ly - 1.0, 0);
        panR.position.set(rx, ry - 1.0, 0);
        setBar(rodL, new T.Vector3(lx, ly, 0), new T.Vector3(lx, ly - 0.95, 0));
        setBar(rodR, new T.Vector3(rx, ry, 0), new T.Vector3(rx, ry - 0.95, 0));
      }

      function apply(n) {
        state.n = Math.max(0, Math.min(3, n));
        weights.forEach(function (w, i) {
          w.mesh.visible = i < state.n;
          w.lb.visible = i < state.n;
        });
        const right = state.n * 500;
        state.tiltTarget = Math.max(-0.16, Math.min(0.16, (right - state.leftG) / 1000 * 0.115));
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 8.6, theta: 0.16, phi: 1.3, target: new T.Vector3(0, 1.7, 0) },
        controls: [
          { type: 'button', label: '加 500 克砝码', onClick: function () { apply(state.n + 1); } },
          { type: 'button', label: '拿掉一个', ghost: true, onClick: function () { apply(state.n - 1); } },
          { type: 'button', label: '全部清空', ghost: true, onClick: function () { apply(0); } }
        ],
        update: function (dt) {
          if (Math.abs(state.tilt - state.tiltTarget) < 0.0008) return;
          state.tilt += (state.tiltTarget - state.tilt) * Math.min(1, dt * 3.2);
          layout();
        }
      };

      function refresh() {
        const right = state.n * 500;
        if (right < state.leftG) {
          APP.setStatus('左边 <b>1 千克（1000 克）</b>，右边 <b>' + right + ' 克</b> —— 左边重，天平的左端沉下去。<br>' +
            '还要再加 <b>' + ((state.leftG - right) / 500) + '</b> 个 500 克砝码。');
        } else if (right === state.leftG) {
          APP.setStatus('两个 500 克砝码加到右边，天平终于<b>一样高</b>了：<br>' +
            '<b>500 克 + 500 克 = 1000 克 = 1 千克</b><br>' +
            '<span class="k">1 千克 = 1000 克</span>');
        } else {
          APP.setStatus('右边 <b>' + right + ' 克</b>比左边重了，天平向右沉 —— 砝码放多了。');
        }
      }

      api.onReady = function () {
        state.tilt = 0;
        layout();
        apply(0);
      };
      return api;
    }
  });
})();
