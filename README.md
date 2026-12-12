# Best Xmas Tree 🎄

一棵用代码写出来的 3D 粒子圣诞树。可以隔空手势控树、把专属合照挂到树上，还有漫天飘雪特效。纯前端、零构建，适合直接上传到 GitHub 并用 GitHub Pages 分享给朋友。

![预览](./preview.png)

## ✨ 功能

- **开场汇聚动画**：彩色粒子从树底下方沿螺旋轨迹旋转上升，自下而上汇聚成型，三条螺旋光带同步从底部向上生长。
- **成型旋转**：粒子聚拢完成后先加速转一圈左右，再回落到匀速慢转；另有 CSS `@keyframes` 驱动的星轨光环同步旋转，可在「功能 → 自动旋转」里一起开关。
- **3D 粒子圣诞树**：14000 个彩色粒子自下而上按绿/冰蓝/金/红/粉/紫分带（红金位于树身中段，避开底部文字），按黄金螺旋排布，配三条螺旋光带和雪花顶饰。
- **隔空手势控制**（MediaPipe，点击「手势」后按需加载）：
  - ✊ 握拳：粒子聚成圣诞树
  - 🖐 张开手掌：粒子散开成漫天星河，左右移动手掌旋转树体
  - 🤏 捏合：随机放大一张树上的照片
- **专属照片墙**：点击「添加照片」本地选图，自动生成带白边的 3D 拍立得挂到树上；点击照片可放大查看。
- **漫天飘雪**：雪花粒子持续下落，可在「功能」菜单里开关。
- **其他**：拖拽旋转、滚轮缩放、自动旋转开关、高清截图、全屏观看、重置视角。

## 📁 文件结构

```text
.
├── index.html   # 页面结构 + importmap（CDN 依赖）
├── styles.css   # 界面样式
├── app.js       # Three.js 场景、手势识别、上传交互
├── preview.png              # 预览图（可选，可删除）
├── .github/workflows/
│   └── guard.yml            # 自动备份与故障回滚守护
├── LICENSE                  # MIT
└── README.md
```

## 🚀 本地运行

直接双击 `index.html` 即可看到圣诞树（需要联网加载 CDN 资源）。

如果要用摄像头手势，建议用本地服务器打开：

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

> 摄像头 API 要求安全上下文：`localhost` 或 `https://` 才能使用。直接双击本地文件时，部分浏览器可能拒绝摄像头权限。

## 🌐 部署到 GitHub Pages

1. 新建一个 GitHub 仓库，把本目录里的文件上传上去。
2. 进入仓库 **Settings → Pages**。
3. Source 选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存。
4. 等待几十秒后，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可。

部署后是 HTTPS，摄像头手势可以直接使用。把链接发给朋友，就能一起过圣诞了。

## 🛡️ 自动备份与故障回滚

仓库自带一套 GitHub Actions 守护（`.github/workflows/guard.yml`），无需额外配置：

- **自动备份**：每小时检查一次线上页面；只要页面正常，就把 `stable` 备份分支同步到当前 `main` 的最新健康版本。
- **自动回滚**：如果连续 3 次（间隔 30 秒）检测到页面异常（打不开、缺 `app.js` / `styles.css`、关键内容丢失），会自动把 `main` 回滚到 `stable`，触发 Pages 重新构建，并自动开一个 Issue 记录本次回滚。
- **手动检查**：在仓库 **Actions** 页面选择「圣诞树守护 · 自动备份与回滚」，点 **Run workflow** 可随时触发一次检查。

回滚只会在「页面异常且 `main` 与 `stable` 不一致」时执行；备份点本身始终指向上次确认健康的版本，因此可安全回退。想临时关掉守护，在 Actions 页面禁用该 workflow 即可。

### 手动回滚

在仓库里执行（需要把 `stable` 的提交推回 `main`）：

```bash
git fetch origin
git reset --hard origin/stable
git push --force origin main
```

## 🔒 隐私说明

- 上传的照片只通过 `URL.createObjectURL` 存在当前浏览器内存里，**不会上传到任何服务器**。
- 摄像头画面只在浏览器本地由 MediaPipe 分析，**不会录制或发送**。
- 如果刷新页面，照片会消失；这是刻意设计，避免把私人合照留在云端。

## 🎨 简单定制

打开 `app.js` 顶部附近的参数即可调整：

| 想改什么 | 改哪里 |
| --- | --- |
| 粒子数量 | `TREE_COUNT` |
| 树的高度 / 半径 | `TREE_HEIGHT` / `TREE_RADIUS` |
| 粒子配色分带 | `festivePalette`（自下而上的颜色数组） |
| 粒子螺旋圈数 | `SWIRL_TURNS` |
| 雪花数量 | `SNOW_COUNT` |
| 左上角标题 | `index.html` 里的 `.brand` |
| 底部花体字 | `index.html` 里的 `.center-title h1` |

## 📦 依赖

- [Three.js r160](https://threejs.org/)（jsDelivr CDN）
- [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision) 0.10.21（点击手势按钮后才加载）
- Google Fonts（Great Vibes / Inter）

首次打开需要联网；断网时 3D 树和飘雪仍可运行，但手势不可用。

## 📄 License

[MIT](./LICENSE) — 随便改，记得给星星 ⭐

Merry Christmas!
