/* ===== 一年级 · 数学 五个 3D 互动模块 ===== */
(function () {
  'use strict';
  const T = APP.THREE;

  function std(c, o) {
    return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.12 }, o || {}));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* =====================================================
     01 认识立体图形
     ===================================================== */
  APP.add({
    key: 'solids', no: '01', name: '认识立体图形', grade: '一年级 · 数学',
    title: '正方体、长方体、圆柱、球，有什么不一样？',
    tip: '点一点物体 · 拖动旋转',
    reading: '<p>桌上放着四个立体图形，用手指点一点它们。</p>' +
      '<ul>' +
      '<li>看它们有几个平平面：正方体、长方体都是 <em>6 个面</em>。</li>' +
      '<li>再看它们会不会滚：按一下「滚一滚」比较一下。</li>' +
      '</ul>',
    conclusion: '有平平面的（正方体、长方体）<b>不会滚</b>，能稳稳地堆起来；有曲面的（球、圆柱）<b>会滚</b>。' +
      '<span class="formula">正方体 6 个面、12 条棱、8 个顶点</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5.2));
      g.add(APP.groundShadow(1.1, -3.3, 0));
      g.add(APP.groundShadow(1.1, -1.0, 0));
      g.add(APP.groundShadow(0.9, 1.2, 0));
      g.add(APP.groundShadow(0.8, 3.3, 0));

      const list = [
        {
          name: '正方体', color: 0x4f8be8, x: -3.3,
          info: '6 个面都是<b>正方形</b>，12 条棱一样长，8 个顶点。放在桌上稳稳的，<b>不会滚</b>。',
          make: function () { return new T.Mesh(new T.BoxGeometry(1.3, 1.3, 1.3), std(0x4f8be8)); },
          y: 0.65, kind: 'box'
        },
        {
          name: '长方体', color: 0x39b0a6, x: -1.0,
          info: '6 个面，<b>相对的面一样大</b>，有的面是长方形。也不会滚，能堆起来。',
          make: function () { return new T.Mesh(new T.BoxGeometry(1.75, 1.1, 1.1), std(0x39b0a6)); },
          y: 0.55, kind: 'box'
        },
        {
          name: '圆柱', color: 0xe0a83a, x: 1.2,
          info: '上下两个面是<b>圆</b>，侧面是弯弯的曲面。立着不滚，<b>一躺下就滚</b>。',
          make: function () { return new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 1.35, 40), std(0xe0a83a)); },
          y: 0.675, kind: 'cylinder'
        },
        {
          name: '球', color: 0xd8607a, x: 3.3,
          info: '圆溜溜的，没有平平的面，<b>往哪边推都能滚</b>，所以堆不起来。',
          make: function () { return new T.Mesh(new T.SphereGeometry(0.7, 36, 26), std(0xd8607a)); },
          y: 0.7, kind: 'sphere'
        }
      ];

      const meshes = [];
      list.forEach(function (d) {
        const holder = new T.Group();
        holder.position.set(d.x, 0, 0);
        const m = d.make();
        m.position.y = d.y;
        m.userData.info = d.info;
        m.userData.name = d.name;
        holder.add(m);
        g.add(holder);
        const lb = APP.textSprite(d.name, { height: 0.3 });
        lb.position.set(0, 0.12, 1.35);
        holder.add(lb);
        meshes.push({ def: d, holder: holder, mesh: m });
      });

      const state = { roll: 0, rollTarget: 0 };
      let selected = null;

      const api = {
        group: g,
        view: { radius: 9.2, theta: 0.24, phi: 1.2, target: new T.Vector3(0, 0.9, 0) },
        pickables: meshes.map(function (o) { return o.mesh; }),
        onPick: function (hit) {
          let o = hit.object;
          while (o && !o.userData.info) o = o.parent;
          if (!o) return;
          selected = o;
          APP.setStatus('<b>' + o.userData.name + '</b>：' + o.userData.info);
        },
        controls: [
          { type: 'button', label: '滚一滚', onClick: function () { state.rollTarget = 1; refresh(); } },
          { type: 'button', label: '放回原处', ghost: true, onClick: function () { state.rollTarget = 0; refresh(); } }
        ],
        update: function (dt) {
          if (Math.abs(state.roll - state.rollTarget) > 0.002) {
            state.roll += (state.rollTarget - state.roll) * Math.min(1, dt * 2.6);
            applyRoll();
          }
        }
      };

      function applyRoll() {
        const t = state.roll;
        const dist = 2.1 * t;
        meshes.forEach(function (o) {
          const k = o.def.kind;
          if (k === 'sphere') {
            o.holder.position.z = dist;
            o.mesh.rotation.x = -dist / 0.7;
          } else if (k === 'cylinder') {
            o.holder.position.z = dist * 0.85;
            o.mesh.rotation.z = -Math.PI / 2 * Math.min(1, t * 3);
            o.mesh.position.y = lerp(0.675, 0.66, Math.min(1, t * 3));
            o.mesh.rotation.x = -dist / 0.66;
          } else {
            o.mesh.rotation.z = Math.sin(t * Math.PI * 6) * 0.05 * (1 - t);
            o.mesh.position.x = Math.sin(t * Math.PI * 4) * 0.08 * (1 - t);
          }
        });
      }

      function refresh() {
        if (state.rollTarget > 0.5) {
          APP.setStatus('推一推：<b>球</b>一路滚走，<b>圆柱</b>躺下也滚走了；' +
            '<b>正方体、长方体</b>只是晃了晃，还在原地 —— 因为它们有平平面。');
        } else {
          APP.setStatus('点一点四个图形，看看它们各有几个面、会不会滚。');
        }
      }

      api.onReady = refresh;
      api.refresh = refresh;
      return api;
    }
  });

  /* =====================================================
     02 认识钟表
     ===================================================== */
  function clockFaceTexture() {
    const S = 640;
    const c = APP.makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f7fbff';
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dfe9f7'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 12, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2 - Math.PI / 2;
      const big = i % 5 === 0;
      const r1 = S / 2 - (big ? 46 : 30);
      const r2 = S / 2 - 16;
      ctx.strokeStyle = big ? '#1b3358' : '#9db2cd';
      ctx.lineWidth = big ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(S / 2 + Math.cos(a) * r1, S / 2 + Math.sin(a) * r1);
      ctx.lineTo(S / 2 + Math.cos(a) * r2, S / 2 + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.fillStyle = '#12294a';
    ctx.font = '700 62px ' + '"Microsoft YaHei","PingFang SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let n = 1; n <= 12; n++) {
      const a = n / 12 * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(n), S / 2 + Math.cos(a) * (S / 2 - 96), S / 2 + Math.sin(a) * (S / 2 - 96));
    }
    ctx.fillStyle = '#8fb6ff';
    ctx.beginPath(); ctx.arc(S / 2, S / 2, 8, 0, Math.PI * 2); ctx.fill();
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return tex;
  }

  APP.add({
    key: 'clock', no: '02', name: '认识钟表', grade: '一年级 · 数学',
    title: '时针和分针指到哪里，就是几时？',
    tip: '拖动滑块拨钟 · 拖动旋转',
    reading: '<p>钟面上有两根针：<em>短而粗</em>的是时针，<em>长而细</em>的是分针。</p>' +
      '<ul>' +
      '<li>分针指着 12，时针指着几，就是<em>几时</em>。</li>' +
      '<li>分针指着 6，时针走过几，就是<em>几时半</em>。</li>' +
      '<li>拖动滑块，看两根针怎么一起走。</li>' +
      '</ul>',
    conclusion: '分针走一圈，时针走一大格 = <b>1 小时</b>。' +
      '<span class="formula">1 时 = 60 分　·　半小时 = 30 分</span>',
    build: function () {
      const g = new T.Group();
      const R = 1.75;

      const face = new T.Mesh(
        new T.CircleGeometry(R, 72),
        new T.MeshStandardMaterial({ map: clockFaceTexture(), roughness: 0.8, metalness: 0 })
      );
      face.position.set(0, 1.9, 0);
      g.add(face);

      const rim = new T.Mesh(
        new T.TorusGeometry(R, 0.07, 12, 80),
        std(0x9aa8c4, { metalness: 0.6, roughness: 0.35 })
      );
      rim.position.copy(face.position);
      g.add(rim);

      function hand(length, width, color, z) {
        const pivot = new T.Group();
        pivot.position.set(0, 1.9, z);
        const m = new T.Mesh(new T.BoxGeometry(width, length, 0.045), std(color, { roughness: 0.4 }));
        m.position.y = length / 2 - 0.1;
        pivot.add(m);
        g.add(pivot);
        return pivot;
      }
      const hourHand = hand(0.95, 0.13, 0x18283f, 0.05);
      const minHand = hand(1.35, 0.075, 0x2f6fd0, 0.09);

      const totalMin = { v: 8 * 60 };

      function apply(hours) {
        totalMin.v = hours;
        const h = (hours / 60) % 12;
        const m = hours % 60;
        hourHand.rotation.z = -((h * 30 + m * 0.5) * Math.PI / 180);
        minHand.rotation.z = -(m * 6 * Math.PI / 180);
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 8.2, theta: 0.02, phi: 1.40, target: new T.Vector3(0, 1.9, 0) },
        controls: [
          {
            type: 'slider', label: '拨钟', min: 0, max: 24 * 60, step: 30, value: 8 * 60,
            fmt: function (v) {
              const h = Math.floor(v / 60), m = v % 60;
              return h + ' 时' + (m ? ' 30 分' : ' 整');
            },
            onInput: function (v) { apply(v); }
          },
          { type: 'button', label: '看看 3 时整', onClick: function () { apply(3 * 60); syncSlider(3 * 60); } },
          { type: 'button', label: '看看 8 时半', ghost: true, onClick: function () { apply(8 * 60 + 30); syncSlider(8 * 60 + 30); } }
        ]
      };

      function syncSlider(v) {
        const el = document.querySelector('#controls input[type=range]');
        if (!el) return;
        el.value = v;
        el.style.setProperty('--p', (v / (24 * 60) * 100) + '%');
        const lab = document.querySelector('#controls .slider b');
        if (lab) lab.textContent = Math.floor(v / 60) + ' 时' + (v % 60 ? ' 30 分' : ' 整');
      }

      function refresh() {
        const h24 = Math.floor(totalMin.v / 60), m = totalMin.v % 60;
        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
        let say;
        if (m === 0) {
          say = '分针指着 <b>12</b>，时针正好指着 <b>' + h12 + '</b>，就是 <b>' + h12 + ' 时</b>。';
        } else {
          say = '分针指着 <b>6</b>，时针走过 <b>' + h12 + '</b>、还没到 ' + (h12 + 1) + '，就是 <b>' + h12 + ' 时半</b>。';
        }
        APP.setStatus(say + '<br><span class="k">短针看“时”，长针看“分”。</span>');
      }

      api.onReady = function () { apply(8 * 60); };
      api.refresh = refresh;
      return api;
    }
  });

  /* =====================================================
     03 凑十法（20 以内进位加法）
     ===================================================== */
  APP.add({
    key: 'ten', no: '03', name: '凑十法', grade: '一年级 · 数学',
    title: '8 + 5，为什么可以先凑成 10？',
    tip: '点按钮搬方块 · 拖动旋转',
    reading: '<p>左边是<em>十格阵</em>，一格放一个，满十就装满。</p>' +
      '<ul>' +
      '<li>先摆好第一个数，右边摆第二个数。</li>' +
      '<li>从右边搬几个过去，把十格阵补满 —— 这就是<em>凑十</em>。</li>' +
      '<li>补满十以后，剩下的数直接加上去。</li>' +
      '</ul>',
    conclusion: '拆小数、补大数，先凑成 10 再加剩下的，算得又快又准。' +
      '<span class="formula">8 + 5 = 8 + 2 + 3 = 13</span>',
    build: function () {
      const g = new T.Group();
      const CELL = 0.62, BLOCK = 0.46;
      const FX = -2.6;

      const state = { a: 8, b: 5, moved: 0 };
      let blocks = [];
      let group0;

      function cellPos(i) {
        const col = i % 5, row = Math.floor(i / 5);
        return new T.Vector3(FX + col * CELL, BLOCK / 2, (row - 0.5) * CELL);
      }
      function clusterPos(i) {
        const col = i % 3, row = Math.floor(i / 3);
        return new T.Vector3(1.5 + col * 0.56, BLOCK / 2, (row - 0.8) * 0.56);
      }

      function rebuild() {
        if (group0) { g.remove(group0); APP.disposeObj(group0); }
        group0 = new T.Group();
        g.add(group0);

        // 十格阵
        const frameMat = std(0x2b4a76, { roughness: 0.8 });
        for (let i = 0; i < 10; i++) {
          const p = cellPos(i);
          const slot = new T.Mesh(new T.PlaneGeometry(CELL * 0.92, CELL * 0.92), new T.MeshBasicMaterial({ color: 0x1b2f4c }));
          slot.rotation.x = -Math.PI / 2;
          slot.position.set(p.x, 0.008, p.z);
          group0.add(slot);
          const edge = new T.Mesh(new T.BoxGeometry(CELL, 0.04, 0.045), frameMat);
          edge.position.set(p.x, 0.02, p.z - CELL / 2);
          group0.add(edge);
          const edge2 = new T.Mesh(new T.BoxGeometry(0.045, 0.04, CELL), frameMat);
          edge2.position.set(p.x - CELL / 2, 0.02, p.z);
          group0.add(edge2);
        }
        const lb = APP.textSprite('十格阵', { height: 0.26 });
        lb.position.set(FX + CELL * 2, 0.16, 1.6);
        group0.add(lb);
        const lb2 = APP.textSprite('第二个数', { height: 0.24, bg: 'rgba(10,18,32,0.55)' });
        lb2.position.set(2.05, 0.15, 1.1);
        group0.add(lb2);

        blocks = [];
        for (let i = 0; i < state.a; i++) addBlock(cellPos(i), cellPos(i), 0x4f8be8, true);
        for (let i = 0; i < state.b; i++) addBlock(clusterPos(i), clusterPos(i), 0xe0a83a, false);

        group0.add(APP.groundDisc(5.2));
      }

      function addBlock(home, target, color, inFrame) {
        const m = new T.Mesh(new T.BoxGeometry(BLOCK, BLOCK, BLOCK), std(color, { roughness: 0.5 }));
        m.position.copy(home);
        group0.add(m);
        blocks.push({ mesh: m, home: home.clone(), target: home.clone(), cur: home.clone(), inFrame: inFrame });
      }

      function pour() {
        const need = 10 - state.a;
        if (state.moved >= need) return;
        let n = 0;
        blocks.forEach(function (b) {
          if (b.inFrame || n >= need) return;
          b.inFrame = true;
          b.target = cellPos(state.a + n);
          n++;
        });
        state.moved = need;
        refresh();
      }

      function reset() {
        state.moved = 0;
        rebuild();
        refresh();
      }

      const api = {
        group: g,
        view: { radius: 7.6, theta: 0.24, phi: 1.28, target: new T.Vector3(-0.6, 0.5, 0) },
        controls: [
          {
            type: 'seg', value: '85', options: [
              { label: '8 + 5', value: '85' },
              { label: '9 + 4', value: '94' },
              { label: '7 + 6', value: '76' },
              { label: '8 + 7', value: '87' }
            ], onChange: function (v) {
              state.a = parseInt(v[0], 10);
              state.b = parseInt(v[1], 10);
              state.moved = 0;
              rebuild();
              refresh();
            }
          },
          {
            type: 'button', id: 'pourBtn', label: '搬方块，凑成十',
            enabled: function () { return state.moved < (10 - state.a); },
            onClick: function () { pour(); APP.syncHooks(); }
          },
          { type: 'button', label: '重新摆一遍', ghost: true, onClick: function () { reset(); } }
        ],
        update: function (dt) {
          blocks.forEach(function (b) {
            if (b.cur.distanceTo(b.target) > 0.002) {
              b.cur.lerp(b.target, Math.min(1, dt * 6));
              b.mesh.position.copy(b.cur);
            }
          });
        }
      };

      function refresh() {
        const a = state.a, b = state.b, need = 10 - a, left = b - need;
        if (state.moved === 0) {
          APP.setStatus('十格阵里有 <b>' + a + '</b> 个，右边有 <b>' + b + '</b> 个。' +
            '还差 <b>' + need + '</b> 个就把十格阵补满了。');
        } else {
          APP.setStatus(
            '从右边的 ' + b + ' 个里搬走 <b>' + need + '</b> 个，把十格阵补满：<br>' +
            '<b>' + a + ' + ' + need + ' = 10</b>，右边还剩 <b>' + left + '</b> 个，所以<br>' +
            '<span class="k">' + a + ' + ' + b + ' = ' + a + ' + ' + need + ' + ' + left + ' = ' + (a + b) + '</span>'
          );
        }
      }

      api.onReady = function () { rebuild(); refresh(); };
      api.refresh = refresh;
      return api;
    }
  });

  /* =====================================================
     04 立体图形的脚印（立体 → 平面）
     ===================================================== */
  APP.add({
    key: 'print', no: '04', name: '立体图形的脚印', grade: '一年级 · 数学',
    title: '用立体图形盖个章，会留下什么平面图形？',
    tip: '点「盖个印」· 拖动旋转',
    reading: '<p>把一个立体图形按在纸上，描出它的边，就得到一个<em>平面图形</em>。</p>' +
      '<ul>' +
      '<li>正方体的每个面都是正方形 → 印出<em>正方形</em>。</li>' +
      '<li>圆柱上下是圆 → 立着印出<em>圆</em>。</li>' +
      '<li>长方体的面是长方形 → 印出<em>长方形</em>。</li>' +
      '</ul>',
    conclusion: '立体图形的<b>一个面</b>，就是它印出来的平面图形。' +
      '<span class="formula">正方形 · 长方形 · 圆 · 三角形</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(5));

      const paper = new T.Mesh(
        new T.PlaneGeometry(4.4, 4.4),
        std(0xf0f6ff, { roughness: 0.95, metalness: 0 })
      );
      paper.rotation.x = -Math.PI / 2;
      paper.position.y = 0.004;
      g.add(paper);

      const state = { mode: 'cube', t: 0, stamping: false };
      let obj = null, imprint = null;

      const shapes = {
        cube: {
          name: '正方体', color: 0x4f8be8,
          make: function () { return new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), std(0x4f8be8)); },
          print: function () {
            const m = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ color: 0x2a6ad6 }));
            return { mesh: m, text: '正方形', side: 1.5 };
          },
          desc: '这个正方体的每个面都是<b>正方形</b>，边长一样。'
        },
        cylinder: {
          name: '圆柱', color: 0xe0a83a,
          make: function () { return new T.Mesh(new T.CylinderGeometry(0.78, 0.78, 1.5, 44), std(0xe0a83a)); },
          print: function () {
            const m = new T.Mesh(new T.CircleGeometry(0.78, 60), new T.MeshBasicMaterial({ color: 0xef9f18 }));
            return { mesh: m, text: '圆', side: 1.56 };
          },
          desc: '圆柱<b>上面（下面）是个圆</b>，所以立着按下去印出一个圆。'
        },
        cuboid: {
          name: '长方体', color: 0x39b0a6,
          make: function () { return new T.Mesh(new T.BoxGeometry(2.1, 1.2, 1.2), std(0x39b0a6)); },
          print: function () {
            const m = new T.Mesh(new T.PlaneGeometry(2.1, 1.2), new T.MeshBasicMaterial({ color: 0x14958b }));
            return { mesh: m, text: '长方形', side: 2.1 };
          },
          desc: '长方体对着我们的这个面是<b>长方形</b>，印出来就是长方形。'
        }
      };

      function buildObj(key) {
        if (obj) { g.remove(obj); APP.disposeObj(obj); }
        if (imprint) { g.remove(imprint.group); APP.disposeObj(imprint.group); imprint = null; }
        const d = shapes[key];
        obj = new T.Group();
        const m = d.make();
        obj.add(m);
        obj.position.set(0, 2.3, 0);
        g.add(obj);
        state.mode = key;
        state.t = 0;
        state.stamping = false;
        APP.setStatus(d.desc + '　点「盖个印」看看。');
      }

      function stamp() {
        if (state.stamping) return;
        state.stamping = true;
        state.t = 0;
        if (imprint) { g.remove(imprint.group); APP.disposeObj(imprint.group); imprint = null; }
      }

      const api = {
        group: g,
        view: { radius: 7.6, theta: 0.3, phi: 1.16, target: new T.Vector3(0, 1.1, 0) },
        controls: [
          {
            type: 'seg', value: 'cube', options: [
              { label: '正方体', value: 'cube' },
              { label: '圆柱', value: 'cylinder' },
              { label: '长方体', value: 'cuboid' }
            ], onChange: function (v) { buildObj(v); }
          },
          { type: 'button', label: '盖个印', onClick: function () { stamp(); } }
        ],
        update: function (dt) {
          if (!state.stamping) return;
          state.t += dt * 1.1;
          const t = state.t;
          if (t < 0.5) {
            obj.position.y = lerp(2.3, 0.78, Math.min(1, t / 0.5));
          } else if (t < 1.4) {
            if (!imprint) {
              const d = shapes[state.mode];
              const pr = d.print();
              const gp = new T.Group();
              pr.mesh.rotation.x = -Math.PI / 2;
              pr.mesh.position.y = 0.009;
              gp.add(pr.mesh);
              const lb = APP.textSprite(pr.text, { height: 0.3 });
              lb.position.set(0, 0.25, pr.side / 2 + 0.55);
              gp.add(lb);
              g.add(gp);
              imprint = { group: gp, text: pr.text };
              APP.setStatus('印出来的是一个 <b>' + pr.text + '</b>！' +
                '把立体图形按在纸上，描下来的边就是平面图形。');
            }
            obj.position.y = lerp(0.78, 2.3, (t - 0.5) / 0.9);
          } else {
            obj.position.y = 2.3;
            state.stamping = false;
          }
        }
      };

      api.onReady = function () { buildObj('cube'); };
      return api;
    }
  });

  /* =====================================================
     05 分一分（按形状 / 按颜色）
     ===================================================== */
  APP.add({
    key: 'sort', no: '05', name: '分一分', grade: '一年级 · 数学',
    title: '同样一些图形，可以怎样分类？',
    tip: '点「分一分」· 拖动旋转',
    reading: '<p>分类要有<em>标准</em>：按什么分，就先看什么。</p>' +
      '<ul>' +
      '<li>按<em>形状</em>分：正方体归一类、球归一类、圆柱归一类。</li>' +
      '<li>按<em>颜色</em>分：蓝色的归一类，黄色的归一类。</li>' +
      '<li>标准不同，分出来的结果也不同。</li>' +
      '</ul>',
    conclusion: '同一个整体，<b>分类标准不同，分的结果就不同</b>；但每一份都同样清楚、不重复、不遗漏。' +
      '<span class="formula">按形状分 · 按颜色分</span>',
    build: function () {
      const g = new T.Group();
      g.add(APP.groundDisc(6.4));

      const BLUE = 0x4f8be8, YELLOW = 0xe0a83a;
      const items = [
        { shape: 'cube', color: BLUE, name: '蓝色正方体' },
        { shape: 'cube', color: YELLOW, name: '黄色正方体' },
        { shape: 'sphere', color: BLUE, name: '蓝色球' },
        { shape: 'sphere', color: YELLOW, name: '黄色球' },
        { shape: 'cylinder', color: BLUE, name: '蓝色圆柱' },
        { shape: 'cylinder', color: YELLOW, name: '黄色圆柱' }
      ];

      function makeMesh(it) {
        if (it.shape === 'cube') return new T.Mesh(new T.BoxGeometry(0.85, 0.85, 0.85), std(it.color));
        if (it.shape === 'sphere') return new T.Mesh(new T.SphereGeometry(0.5, 32, 22), std(it.color));
        return new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.95, 32), std(it.color));
      }
      function restY(it) {
        if (it.shape === 'cube') return 0.425;
        if (it.shape === 'sphere') return 0.5;
        return 0.475;
      }

      const objs = items.map(function (it, i) {
        const m = makeMesh(it);
        m.position.set(-1.6 + Math.cos(i * 1.9) * 1.9, restY(it), Math.sin(i * 1.7) * 1.1 + 1.6);
        m.userData.name = it.name;
        g.add(m);
        return { it: it, mesh: m, target: m.position.clone() };
      });

      let zones = null, mode = 'none';

      function clearZones() {
        if (zones) { g.remove(zones); APP.disposeObj(zones); zones = null; }
      }

      function drawZones(defs) {
        clearZones();
        zones = new T.Group();
        g.add(zones);
        defs.forEach(function (z) {
          const disc = new T.Mesh(
            new T.CircleGeometry(1.25, 56),
            new T.MeshBasicMaterial({ color: z.color || 0x16233a, transparent: true, opacity: 0.55 })
          );
          disc.rotation.x = -Math.PI / 2;
          disc.position.set(z.x, 0.006, z.z);
          zones.add(disc);
          const ring = APP.circleLine(1.25, 0.01, z.ring || 0x4c8dff, 0.55);
          ring.position.set(z.x, 0, z.z);
          zones.add(ring);
          const lb = APP.textSprite(z.label, { height: 0.28 });
          lb.position.set(z.x, 0.2, z.z + 1.5);
          zones.add(lb);
        });
      }

      function sortBy(m) {
        mode = m;
        const byShape = m === 'shape';
        if (byShape) {
          drawZones([
            { x: -2.7, z: -1.2, label: '正方体', color: 0x1b3a5f },
            { x: 0, z: -1.2, label: '球', color: 0x1b3a5f },
            { x: 2.7, z: -1.2, label: '圆柱', color: 0x1b3a5f }
          ]);
        } else {
          drawZones([
            { x: -1.7, z: -1.2, label: '蓝色的', color: 0x1b3a5f },
            { x: 1.7, z: -1.2, label: '黄色的', color: 0x1b3a5f }
          ]);
        }

        const counters = {};
        objs.forEach(function (o) {
          let key, x;
          if (byShape) {
            key = o.it.shape;
            x = key === 'cube' ? -2.7 : (key === 'sphere' ? 0 : 2.7);
          } else {
            key = 'c' + o.it.color;
            x = o.it.color === BLUE ? -1.7 : 1.7;
          }
          counters[key] = (counters[key] || 0);
          const idx = counters[key]++;
          o.target = new T.Vector3(x + (idx % 2 === 0 ? -0.45 : 0.45), restY(o.it), -1.2 + Math.floor(idx / 2) * 0.9);
        });

        APP.setStatus(byShape
          ? '按<b>形状</b>分成了三堆：正方体一堆、球一堆、圆柱一堆。'
          : '按<b>颜色</b>分成了两堆：蓝色的、黄色的。');
      }

      function shuffle() {
        mode = 'none';
        clearZones();
        objs.forEach(function (o, i) {
          o.target = new T.Vector3(
            (Math.random() - 0.5) * 4.4,
            restY(o.it),
            -0.6 + (Math.random() - 0.5) * 2.6
          );
        });
        APP.setStatus('图形打乱了。想一想：可以按什么标准把它们分开？');
      }

      const api = {
        group: g,
        view: { radius: 9.6, theta: 0.22, phi: 1.28, target: new T.Vector3(0, 0.6, -0.4) },
        pickables: objs.map(function (o) { return o.mesh; }),
        onPick: function (hit) {
          APP.setStatus('这是一个 <b>' + (hit.object.userData.name || '图形') + '</b>。' +
            (mode === 'shape' ? '它应该和形状一样的放在一起。' : mode === 'color' ? '它应该和颜色一样的放在一起。' : ''));
        },
        controls: [
          { type: 'button', label: '按形状分一分', onClick: function () { sortBy('shape'); } },
          { type: 'button', label: '按颜色分一分', onClick: function () { sortBy('color'); } },
          { type: 'button', label: '打乱重来', ghost: true, onClick: function () { shuffle(); } }
        ],
        update: function (dt) {
          objs.forEach(function (o) {
            if (o.mesh.position.distanceTo(o.target) > 0.003) {
              o.mesh.position.lerp(o.target, Math.min(1, dt * 3.4));
            }
          });
        }
      };

      api.onReady = function () {
        APP.setStatus('六个图形放乱了。先按<b>形状</b>分一分，再按<b>颜色</b>分一分，看看有什么不一样。');
      };
      return api;
    }
  });
})();
