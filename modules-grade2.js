/* ===== 二年级 · 数学 五个 3D 互动模块 ===== */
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

  /* =====================================================
     01 乘法的意义（几个几）
     ===================================================== */
  APP.add({
    key: 'mul', no: '01', name: '乘法的意义', grade: '二年级 · 数学',
    title: '每一行都一样多，就能用乘法算', tip: '点按钮数一数 · 拖动旋转',
    reading: '<p>几行点子，每行一样多。</p>' +
      '<ul>' +
      '<li>横着一行一行数：<em>几个几</em>相加。</li>' +
      '<li>竖着一列一列数：也是几个几。</li>' +
      '<li>求几个相同加数的和，写成<em>乘法</em>最简便。</li>' +
      '</ul>',
    conclusion: '相同加数的加法可以写成乘法：<b>3 个 4 相加 = 3 × 4</b>。' +
      '<span class="formula">3 × 4 = 12　·　4 × 3 = 12</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.4));
      const stage = new T.Group();
      g.add(stage);

      const state = { r: 3, c: 4, mode: 'none', hl: 0, target: 0 };
      let dots = [];

      function pos(i, j) {
        return new T.Vector3(
          (i - (state.c - 1) / 2) * 0.66,
          2.05 - j * 0.66,
          0
        );
      }

      function rebuild() {
        clearGroup(stage);
        dots = [];
        for (let j = 0; j < state.r; j++) {
          for (let i = 0; i < state.c; i++) {
            const m = new T.Mesh(new T.SphereGeometry(0.2, 26, 18), std(0x4f8be8));
            m.position.copy(pos(i, j));
            stage.add(m);
            dots.push({ mesh: m, i: i, j: j });
          }
        }
        const lbR = APP.textSprite(state.r + ' 行', { height: 0.28 });
        lbR.position.set(-(state.c - 1) / 2 * 0.66 - 0.95, 2.05 - (state.r - 1) * 0.66 / 2, 0);
        stage.add(lbR);
        const lbC = APP.textSprite('每行 ' + state.c + ' 个', { height: 0.28, bg: 'rgba(10,18,32,0.6)' });
        lbC.position.set(0, 2.05 - (state.r - 1) * 0.66 - 0.62, 0);
        stage.add(lbC);
        state.hl = 0;
        state.target = 0;
        state.mode = 'none';
        paint();
      }

      function paint() {
        dots.forEach(function (d) {
          let on = false;
          if (state.mode === 'row') on = d.j < state.hl;
          else if (state.mode === 'col') on = d.i < state.hl;
          d.mesh.material.color.setHex(on ? 0xffb454 : 0x4f8be8);
          d.mesh.material.emissive.setHex(on ? 0x553300 : 0x000000);
        });
      }

      const api = {
        group: g,
        view: { radius: 8.6, theta: 0.04, phi: 1.36, target: new T.Vector3(0, 1.5, 0) },
        controls: [
          {
            type: 'seg', value: '34', options: [
              { label: '3 行 4 个', value: '34' },
              { label: '4 行 5 个', value: '45' },
              { label: '2 行 6 个', value: '26' }
            ], onChange: function (v) {
              state.r = parseInt(v[0], 10);
              state.c = parseInt(v[1], 10);
              rebuild();
              refresh();
            }
          },
          {
            type: 'button', label: '一行一行数', onClick: function () {
              state.mode = 'row'; state.hl = 0; state.target = state.r; paint(); refresh();
            }
          },
          {
            type: 'button', label: '一列一列数', ghost: true, onClick: function () {
              state.mode = 'col'; state.hl = 0; state.target = state.c; paint(); refresh();
            }
          }
        ],
        update: function (dt) {
          if (state.mode === 'none' || state.hl >= state.target) return;
          state.hl = Math.min(state.target, state.hl + dt * 1.6);
          paint();
        }
      };

      function refresh() {
        const r = state.r, c = state.c, n = r * c;
        if (state.mode === 'row') {
          const s = [];
          for (let k = 0; k < r; k++) s.push(String(c));
          APP.setStatus('每行 <b>' + c + '</b> 个，一共 <b>' + r + '</b> 行，就是 <b>' + r + ' 个 ' + c + '</b>：<br>' +
            '<span class="k">' + s.join(' + ') + ' = ' + n + ' → ' + r + ' × ' + c + ' = ' + n + '</span>');
        } else if (state.mode === 'col') {
          const s = [];
          for (let k = 0; k < c; k++) s.push(String(r));
          APP.setStatus('每列 <b>' + r + '</b> 个，一共 <b>' + c + '</b> 列，就是 <b>' + c + ' 个 ' + r + '</b>：<br>' +
            '<span class="k">' + s.join(' + ') + ' = ' + n + ' → ' + c + ' × ' + r + ' = ' + n + '</span>');
        } else {
          APP.setStatus('按「一行一行数」或「一列一列数」，看看这两种数法有什么一样的地方。');
        }
      }

      api.onReady = function () { rebuild(); refresh(); };
      return api;
    }
  });

  /* =====================================================
     02 乘法口诀表
     ===================================================== */
  APP.add({
    key: 'ktable', no: '02', name: '乘法口诀表', grade: '二年级 · 数学',
    title: '口诀表里，一句口诀管着多少个小方格？', tip: '点方格或选口诀 · 拖动旋转',
    reading: '<p>把 1~9 的乘法排成一张表，格子里的数就是<em>积</em>。</p>' +
      '<ul>' +
      '<li>选一句口诀，看它是表里的哪个格子。</li>' +
      '<li>也可以直接用手指点表格里的方格。</li>' +
      '<li>3 × 7 和 7 × 3 落在对称的位置，积一样。</li>' +
      '</ul>',
    conclusion: '一句口诀对应两个乘法算式：<b>3×7 与 7×3 都是二十一</b>。' +
      '<span class="formula">交换两个乘数的位置，积不变</span>',
    build: function () {
      const g = new T.Group();
      const N = 10, PAD = 20, CS = 90;
      const S = PAD * 2 + N * CS;

      const cv = APP.makeCanvas(S, S);
      const ctx = cv.getContext('2d');
      const tex = new T.CanvasTexture(cv);
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = 4;

      function draw(hi, hj) {
        ctx.clearRect(0, 0, S, S);
        ctx.fillStyle = '#0e1c31';
        APP.roundRect(ctx, 2, 2, S - 4, S - 4, 26);
        ctx.fill();
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = PAD + c * CS, y = PAD + r * CS;
            const head = (r === 0 || c === 0);
            const i = c, j = r;
            let fill = head ? '#16263e' : (i * j % 2 ? '#1b2f4c' : '#182a43');
            if (hi && j === hi && i === hj) fill = '#ffb454';
            ctx.fillStyle = fill;
            ctx.fillRect(x + 2, y + 2, CS - 4, CS - 4);
            ctx.fillStyle = (hi && j === hi && i === hj) ? '#231000' : (head ? '#8fb6ff' : '#eaf2ff');
            ctx.font = '700 ' + (head ? 40 : 36) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const txt = (r === 0 && c === 0) ? '×' : (r === 0 ? String(c) : (c === 0 ? String(r) : String(i * j)));
            ctx.fillText(txt, x + CS / 2, y + CS / 2 + 2);
          }
        }
        // 高亮行列的十字虚线
        if (hi) {
          ctx.strokeStyle = 'rgba(255,190,90,0.75)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(PAD + hj * CS + CS / 2, PAD); ctx.lineTo(PAD + hj * CS + CS / 2, S - PAD); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(PAD, PAD + hi * CS + CS / 2); ctx.lineTo(S - PAD, PAD + hi * CS + CS / 2); ctx.stroke();
        }
        tex.needsUpdate = true;
      }

      const PLANE = 6.3;
      const table = new T.Mesh(
        new T.PlaneGeometry(PLANE, PLANE),
        new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide })
      );
      table.position.set(0, PLANE / 2 + 0.35, 0);
      g.add(table);

      const box = new T.Mesh(new T.BoxGeometry(PLANE + 0.16, PLANE + 0.16, 0.12),
        std(0x1b2f4c, { roughness: 0.8 }));
      box.position.set(0, PLANE / 2 + 0.35, -0.1);
      g.add(box);

      g.add(APP.groundDisc(5.6));

      let cur = { i: 0, j: 0 };

      function show(i, j) {
        cur = { i: i, j: j };
        draw(j, i);
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 10.0, theta: 0.1, phi: 1.38, target: new T.Vector3(0, 3.4, 0) },
        pickables: [table],
        onPick: function (hit) {
          if (!hit.uv) return;
          const c = Math.floor(hit.uv.x * N), r = Math.floor((1 - hit.uv.y) * N);
          if (c < 1 || r < 1) {
            APP.setStatus('这一行、这一列是乘数，点击里面的格子看积。');
            return;
          }
          show(c, r);
        },
        controls: [
          {
            type: 'seg', value: '37', options: [
              { label: '三七二十一', value: '37' },
              { label: '六八四十八', value: '68' },
              { label: '四九三十六', value: '49' },
              { label: '七八五十六', value: '78' }
            ], onChange: function (v) {
              show(parseInt(v[0], 10), parseInt(v[1], 10));
            }
          },
          { type: 'button', label: '看 7×3 是什么', onClick: function () { show(7, 3); } },
          { type: 'button', label: '清掉高亮', ghost: true, onClick: function () { cur = null; draw(0, 0); APP.setStatus('点表格里的方格，找到它的积。'); } }
        ]
      };

      function refresh() {
        if (!cur) return;
        const a = cur.i, b = cur.j;
        APP.setStatus('第 <b>' + b + '</b> 行第 <b>' + a + '</b> 列 → <b>' + a + ' × ' + b + ' = ' + (a * b) + '</b><br>' +
          '<span class="k">' + b + ' × ' + a + ' = ' + (a * b) + '　积一样</span>');
      }

      api.onReady = function () { show(3, 7); };
      return api;
    }
  });

  /* =====================================================
     03 角的初步认识（锐角 / 直角 / 钝角）
     ===================================================== */
  APP.add({
    key: 'angle2', no: '03', name: '角的初步认识', grade: '二年级 · 数学',
    title: '比直角小的角、比直角大的角，各叫什么？', tip: '拖动滑块转动一条边 · 拖动旋转',
    reading: '<p>一个角有一个<em>顶点</em>和两条<em>边</em>。</p>' +
      '<ul>' +
      '<li>两条边张开得越大，角就越大。</li>' +
      '<li>正好张成「一个墙角的形状」就是<em>直角</em>。</li>' +
      '<li>比直角小的是<em>锐角</em>，比直角大的是<em>钝角</em>。</li>' +
      '</ul>',
    conclusion: '用三角尺上的直角去比一比：<b>小的叫锐角，一样大叫直角，大的叫钝角</b>。' +
      '<span class="formula">锐角 &lt; 直角 &lt; 钝角</span>',
    build: function () {
      const g = new T.Group();
      const V = new T.Vector3(-1.55, 1.15, 0);
      g.add(APP.groundDisc(5));

      // 固定边
      const baseLen = 3.4;
      const base = new T.Mesh(new T.BoxGeometry(baseLen, 0.085, 0.085), std(0x4f8be8));
      base.position.set(V.x + baseLen / 2, V.y, 0);
      g.add(base);

      // 转动边
      const arm = new T.Group();
      arm.position.copy(V);
      const armMesh = new T.Mesh(new T.BoxGeometry(baseLen, 0.085, 0.085), std(0xffb454));
      armMesh.position.set(baseLen / 2, 0, 0);
      arm.add(armMesh);
      g.add(arm);

      // 顶点
      const vertex = new T.Mesh(new T.SphereGeometry(0.1, 20, 14), std(0xffffff, { emissive: 0x223355 }));
      vertex.position.copy(V);
      g.add(vertex);

      // 直角小方框
      const sq1 = new T.Mesh(new T.BoxGeometry(0.42, 0.06, 0.06), std(0x3ddc97));
      const sq2 = new T.Mesh(new T.BoxGeometry(0.06, 0.42, 0.06), std(0x3ddc97));
      sq1.position.set(V.x + 0.21, V.y + 0.42, 0.02);
      sq2.position.set(V.x + 0.42, V.y + 0.21, 0.02);
      g.add(sq1, sq2);

      // 角度弧线
      const arcGeo = new T.BufferGeometry();
      const arcPos = new Float32Array(121 * 3);
      arcGeo.setAttribute('position', new T.BufferAttribute(arcPos, 3));
      const arc = new T.Line(arcGeo, new T.LineBasicMaterial({ color: 0x8fb6ff }));
      g.add(arc);

      const vLabel = APP.textSprite('顶点', { height: 0.24, bg: 'rgba(10,18,32,0.6)' });
      vLabel.position.set(V.x - 0.72, V.y - 0.3, 0);
      g.add(vLabel);
      const eLabel = APP.textSprite('边', { height: 0.24, bg: 'rgba(10,18,32,0.6)' });
      eLabel.position.set(V.x + baseLen + 0.45, V.y, 0);
      g.add(eLabel);

      let angLabel = null;
      const state = { deg: 60 };

      function nameOf(d) {
        if (d > 89.4 && d < 90.6) return '直角';
        return d < 90 ? '锐角' : '钝角';
      }

      function apply(deg) {
        state.deg = deg;
        const rad = deg * Math.PI / 180;
        arm.rotation.z = rad;

        // 弧线
        const R = 1.05;
        for (let k = 0; k <= 120; k++) {
          const a = rad * k / 120;
          arcPos[k * 3] = V.x + Math.cos(a) * R;
          arcPos[k * 3 + 1] = V.y + Math.sin(a) * R;
          arcPos[k * 3 + 2] = 0.05;
        }
        arcGeo.attributes.position.needsUpdate = true;
        arcGeo.computeBoundingSphere();

        const isRight = Math.abs(deg - 90) < 0.6;
        sq1.visible = isRight; sq2.visible = isRight;

        if (angLabel) { g.remove(angLabel); APP.disposeObj(angLabel); }
        angLabel = APP.textSprite(deg + '°', { height: 0.34, bg: 'rgba(10,18,32,0.78)' });
        const mid = rad / 2;
        angLabel.position.set(V.x + Math.cos(mid) * (R + 0.62), V.y + Math.sin(mid) * (R + 0.62), 0.1);
        g.add(angLabel);
        refresh();
        syncSlider(deg);
      }

      function syncSlider(deg) {
        const el = document.querySelector('#controls input[type=range]');
        if (!el) return;
        el.value = deg;
        el.style.setProperty('--p', (deg / 180 * 100) + '%');
        const lab = document.querySelector('#controls .slider b');
        if (lab) lab.textContent = deg + '°';
      }

      const api = {
        group: g,
        view: { radius: 8.6, theta: 0.06, phi: 1.42, target: new T.Vector3(0, 1.25, 0) },
        controls: [
          {
            type: 'slider', label: '张开的角度', min: 5, max: 175, step: 1, value: 60,
            fmt: function (v) { return v + '°'; },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '摆一个直角', onClick: function () { apply(90); } },
          { type: 'button', label: '摆一个锐角', onClick: function () { apply(45); } },
          { type: 'button', label: '摆一个钝角', ghost: true, onClick: function () { apply(135); } }
        ]
      };

      function refresh() {
        const d = state.deg, n = nameOf(d);
        let msg = '这个角是 <b>' + d + '°</b>，它是 <b>' + n + '</b>。';
        if (n === '直角') msg += '两条边正好「横平竖直」，和三角尺上的直角一样大。';
        else if (n === '锐角') msg += '它比直角小，一直拉到 90° 就变成直角。';
        else msg += '它比直角大，缩回 90° 以内就是锐角。';
        APP.setStatus(msg + '<br><span class="k">锐角 &lt; 90° ＝ 直角 &lt; 钝角</span>');
      }

      api.onReady = function () { apply(60); };
      return api;
    }
  });

  /* =====================================================
     04 10 个一是一个十
     ===================================================== */
  APP.add({
    key: 'bundle', no: '04', name: '10 个一是一个十', grade: '二年级 · 数学',
    title: '十根小棒捆成一捆，为什么叫「一个十」？', tip: '点「捆起来」· 拖动旋转',
    reading: '<p>数小棒时，一根一根数太慢。</p>' +
      '<ul>' +
      '<li>先数到 <em>10 根</em>，捆成一捆。</li>' +
      '<li>这一捆就是<em>一个十</em>，表示 10。</li>' +
      '<li>以后数数就可以「几个十、几个一」地说。</li>' +
      '</ul>',
    conclusion: '10 个一 = 1 个十，这是十进制的「打包」。' +
      '<span class="formula">10 个一 = 1 个十 = 10</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5));
      const state = { bundled: false, t: 0, target: 0 };

      const sticks = [];
      for (let i = 0; i < 10; i++) {
        const m = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 1.7, 16), std(0xd8a55c, { roughness: 0.75 }));
        m.position.set((i - 4.5) * 0.38, 0.85, 0);
        g.add(m);
        sticks.push({ mesh: m, i: i });
      }

      function bandMat() { return std(0xc8402f, { roughness: 0.6 }); }
      const band1 = new T.Mesh(new T.TorusGeometry(0.74, 0.065, 10, 44), bandMat());
      band1.rotation.x = Math.PI / 2;
      band1.position.set(0, 1.28, 0);
      const band2 = band1.clone();
      band2.material = bandMat();
      band2.position.set(0, 0.55, 0);
      band1.visible = band2.visible = false;
      g.add(band1, band2);

      const lb = APP.textSprite('10 根小棒', { height: 0.3 });
      lb.position.set(0, 0.42, 1.3);
      g.add(lb);
      const lb2 = APP.textSprite('1 个十', { height: 0.34, bg: 'rgba(20,90,60,0.85)', border: 'rgba(120,255,200,0.7)' });
      lb2.position.set(0, 2.35, 0);
      lb2.visible = false;
      g.add(lb2);

      function apply(s) {
        state.bundled = s;
        state.target = s ? 1 : 0;
        band1.visible = band2.visible = s;
        lb2.visible = s;
        lb.visible = !s;
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 8.4, theta: 0.3, phi: 1.16, target: new T.Vector3(0, 1.05, 0) },
        controls: [
          { type: 'button', label: '捆起来', onClick: function () { apply(true); } },
          { type: 'button', label: '散开', ghost: true, onClick: function () { apply(false); } }
        ],
        update: function (dt) {
          if (Math.abs(state.t - state.target) < 0.002) return;
          state.t += (state.target - state.t) * Math.min(1, dt * 4);
          sticks.forEach(function (s) {
            s.mesh.position.x = lerp((s.i - 4.5) * 0.38, (s.i - 4.5) * 0.125, state.t);
            s.mesh.rotation.z = Math.sin(state.t * Math.PI) * 0.09 * (s.i % 2 ? 1 : -1);
          });
          band1.scale.setScalar(lerp(0.85, 1, state.t) || 1);
        }
      };

      function refresh() {
        if (state.bundled) {
          APP.setStatus('10 根小棒捆成一捆 —— 这一捆叫 <b>1 个十</b>。<br>' +
            '<span class="k">10 个一 = 1 个十 = 10</span>');
        } else {
          APP.setStatus('先一根一根数：1、2、3 …… 一共 <b>10 根</b>。点「捆起来」试试。');
        }
      }

      api.onReady = function () { apply(false); };
      return api;
    }
  });

  /* =====================================================
     05 轴对称图形
     ===================================================== */
  APP.add({
    key: 'axis', no: '05', name: '轴对称图形', grade: '二年级 · 数学',
    title: '沿一条线对折，两半能完全重合吗？', tip: '拖动滑块对折 · 拖动旋转',
    reading: '<p>有些图形，沿着一条直线对折，两边正好<em>完全重合</em>。</p>' +
      '<ul>' +
      '<li>这条折痕所在直线，叫<em>对称轴</em>。</li>' +
      '<li>拖动滑块，把右半边折过去看看。</li>' +
      '<li>折过去以后，和左半边严丝合缝，就说明它是轴对称图形。</li>' +
      '</ul>',
    conclusion: '对折后两边<b>完全重合</b>的图形，就是轴对称图形。' +
      '<span class="formula">对称轴两边一一对应、一模一样</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(4.6));

      // 半颗心：sign=+1 取右半边（x>0），sign=-1 取左半边（x<0）
      function halfShape(sign) {
        const s = sign;
        const sh = new T.Shape();
        sh.moveTo(0, 1.62 * 1);
        sh.quadraticCurveTo(0.7 * s, 1.78, 1.25 * s, 1.08);
        sh.quadraticCurveTo(1.78 * s, 0.5, 1.42 * s, 0.02);
        sh.quadraticCurveTo(1.12 * s, -0.42, 0.72 * s, -0.62);
        sh.quadraticCurveTo(0.34 * s, -0.82, 0.18 * s, -1.32);
        sh.quadraticCurveTo(0.1 * s, -1.56, 0, -1.6);
        sh.lineTo(0, 1.62);
        return new T.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 24 });
      }

      const geoR = halfShape(1);
      const geoL = halfShape(-1);

      const pivot = new T.Group();
      pivot.position.set(0, 1.95, 0);
      g.add(pivot);

      // 可折的右半边（浅色），折 180° 后落在左半边上面
      const right = new T.Mesh(geoR, std(0x5fa8ff, { roughness: 0.42, metalness: 0.25, side: T.DoubleSide }));
      pivot.add(right);

      // 静止的左半边（深色）
      const left = new T.Mesh(geoL, std(0x2f6fd0, { roughness: 0.8, metalness: 0.12, side: T.DoubleSide }));
      left.position.set(0, 1.95, -0.075);
      g.add(left);

      // 对称轴
      const axisGeo = new T.BufferGeometry().setFromPoints([
        new T.Vector3(0, 0.15, 0), new T.Vector3(0, 3.85, 0)
      ]);
      const axis = new T.Line(axisGeo, new T.LineDashedMaterial({
        color: 0xffb454, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.9
      }));
      axis.computeLineDistances();
      g.add(axis);

      const axLabel = APP.textSprite('对称轴', { height: 0.26, bg: 'rgba(60,40,5,0.8)', border: 'rgba(255,200,120,0.7)' });
      axLabel.position.set(0, 4.05, 0);
      g.add(axLabel);

      const state = { fold: 0, target: 0 };

      function apply(pct) {
        state.target = pct / 100;
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 8.8, theta: 0.14, phi: 1.38, target: new T.Vector3(0, 2.0, 0) },
        controls: [
          {
            type: 'slider', label: '对折进度', min: 0, max: 100, step: 1, value: 0,
            fmt: function (v) { return v + '%'; },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '自动对折', onClick: function () { apply(100); } },
          { type: 'button', label: '摊开', ghost: true, onClick: function () { apply(0); } }
        ],
        update: function (dt) {
          if (Math.abs(state.fold - state.target) < 0.002) return;
          state.fold += (state.target - state.fold) * Math.min(1, dt * 4);
          pivot.rotation.y = -Math.PI * state.fold;
          right.position.z = 0.12 * state.fold;
        }
      };

      function refresh() {
        const p = Math.round(state.target * 100);
        if (p >= 99) {
          APP.setStatus('折过去了 —— 浅色的右半边正好压在深色左半边上面，<b>完全重合</b>。<br>' +
            '<span class="k">有对称轴、对折能重合 → 轴对称图形</span>');
        } else if (p > 0) {
          APP.setStatus('对折了 <b>' + p + '%</b>，继续拖到 100% 看看能不能重合。');
        } else {
          APP.setStatus('这条黄虚线就是<b>对称轴</b>。拖动滑块把右边折过去，看看两半能不能重合。');
        }
      }

      api.onReady = function () { pivot.rotation.y = 0; right.position.z = 0; state.fold = 0; state.target = 0; refresh(); };
      return api;
    }
  });
})();
