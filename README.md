# 课本 3D 互动演示（小学 → 初中）

把课本里的重点难点做成**可以拖动旋转、点选、拆开再拼合**的 3D 演示页面。
面向课堂投屏、白板讲解，也可以让孩子自己在电脑上动手试。

- 纯前端：three.js r0.149（UMD）内联或本地引用，不需要服务器、不需要联网（本地版）
- 单页离线可用：双击 `index.html` 或 `grade1.html` / `grade5.html` 直接打开
- 深色界面，右侧固定讲解栏（标题 / 按钮 / 状态 / 看图说明 / 结论公式），适合大屏

## 目录结构

```
index.html                 年级导航首页（卡片式）
grade1.html                一年级页（5 个模块）
modules-grade1.js          一年级模块实现
grade5.html                五年级页（5 个模块）
modules-grade5.js          五年级模块实现
课本3D互动演示.html        六~九年级页（旧版单文件，5 个模块）
assets/app.css             公共样式
assets/core.js             公共内核：渲染器 / 轨道相机 / 文字精灵 / 地面 / 面板 / 模块注册
assets/three.min.js        three.js r0.149（体积大，未纳入本仓库；缺它会自动走 CDN 兜底）
tools/build-standalone.js  把多文件页面打包成单文件，便于在线发布
```

> `assets/three.min.js` 体积约 600KB，未随仓库提交。页面里已经写了 CDN 兜底：
> 本地有该文件就离线可用，没有就自动从 jsDelivr 加载
> `https://fastly.jsdelivr.net/npm/three@0.149.0/build/three.min.js`。
> 想完全离线使用，把该文件放进 `assets/` 即可。

## 已完成的模块

### 一年级（数学）
| 编号 | 模块 | 交互重点 |
|---|---|---|
| 01 | 认识立体图形 | 四个几何体并排，点一点讲特征；「滚一滚」比较会滚/不会滚 |
| 02 | 认识钟表 | 3D 钟面 + 时针分针，滑块拨钟，3 时整 / 8 时半一键切换 |
| 03 | 凑十法 | 十格阵 + 方块搬运动画，8+5 / 9+4 / 7+6 / 8+7 切换 |
| 04 | 立体图形的脚印 | 正方体/圆柱/长方体「盖章」，纸上留下正方形/圆/长方形 |
| 05 | 分一分 | 按形状 3 组 / 按颜色 2 组，分组圆盘与标签 |

### 五年级（数学）
| 编号 | 模块 | 交互重点 |
|---|---|---|
| 01 | 平行四边形的面积 | 沿高剪开，三角形搬过去拼成长方形（面积不变） |
| 02 | 三角形的面积 | 两个全等三角形翻转拼接成平行四边形 → 底×高÷2 |
| 03 | 梯形的面积 | 倍拼成平行四边形，底 = 上底+下底 → (a+b)×h÷2 |
| 04 | 长方体的体积 | 单位小正方体逐层铺满 6×4×3 = 72，得出 V = abh |
| 05 | 从不同方向看 | 5 个积木，正面/上面/右面视角切换，右侧同步出投影格图 |

### 六 ~ 九年级（`课本3D互动演示.html`）
圆柱圆锥体积、正方体展开折叠、地球自转与昼夜、滑轮与滑轮组、分子三维结构。

## 使用

- 打开 `index.html` → 选年级 → 选模块
- 拖动旋转、滚轮缩放、点一点物体；右下角 ⛶ 全屏（投屏/白板用全屏）
- 地址栏 `#key` 可直接定位模块，例如 `grade5.html#volume`

## 新增一个模块

```js
APP.add({
  key: 'xxx', no: '06', name: '模块名', grade: '五年级 · 数学',
  title: '面板大标题', tip: '操作提示', reading: '<p>怎么看</p>', conclusion: '结论 <b>公式</b>',
  build: function () {
    const g = new THREE.Group();     // 放到场景里的所有物体
    // ... 建模
    return {
      group: g,
      view: { radius: 9, theta: 0.3, phi: 1.1, target: new THREE.Vector3(0, 0.5, 0) },
      controls: [{ type: 'button', label: '按钮', onClick: function () { /* ... */ } }],
      update: function (dt) { /* 每帧 */ },
      onReady: function () { APP.setStatus('初始提示'); }
    };
  }
});
```

内核能力：`APP.textSprite`（文字精灵）、`APP.groundDisc` / `APP.groundShadow`（地面与投影）、
`APP.circleLine`、`APP.setStatus`、`APP.setView`、`APP.disposeObj`、`APP.makeCanvas`、`APP.roundRect`。

打包单文件：`node tools/build-standalone.js grade5.html` → `grade5_单文件版.html`

## 后续计划

- 二年级 ~ 四年级：乘法口诀、长方形周长面积、角的度量、小数的意义、分数初步认识
- 初中理化：力的合成、电学电路、透镜成像、原子与分子、化学反应过程
