# 项目结构与本地预览

[在线阅读](https://altanishsjdhsj.github.io/chunhe-album/) · [阅读提示](./reading.md) · [项目首页](../README.md)

《全家福》是一篇由 Atlantis 创作的静态互动小说。这个仓库包含可直接运行的网页、使用中的影音素材、阅读说明与检查脚本。正文在 HTML 中，交互采用原生 JavaScript 模块，样式按阅读场景拆分。站点无需数据库、账号服务或包管理器。

## 本地预览

下载完整仓库并解压，在含有 `index.html` 的目录中运行以下命令。Python 3 只负责启动本机静态服务。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

打开 [本机预览](http://127.0.0.1:8000/)。结束时在同一终端按 `Ctrl+C`。若系统的 Python 3 命令为 `python3`，把命令开头的 `python` 改成 `python3` 即可。端口被占用时，命令和预览地址需要一起改。

页面使用浏览器模块与按需请求。直接双击 `index.html` 可能导致脚本或声音无法加载。预览时要保留完整目录，使用本机服务打开。

## 目录与入口

| 需要查看的内容 | 入口 |
| --- | --- |
| 正文、章节顺序、录音文字与时间点 | [index.html](../index.html) |
| 阅读流程、点击响应和书签 | [reader.js](../scripts/reader.js)、[session.js](../scripts/session.js) |
| 人物圈记、题名、两张周家照片与修片台 | [register.js](../scripts/scenes/register.js)、[retouch.js](../scripts/scenes/retouch.js) |
| 横竖屏切换与相片定位 | [layout.js](../scripts/layout.js) |
| 资源路径、重试和媒体缓存 | [library.js](../scripts/library.js) |
| 磁带和家庭录像的播放控制 | [players.js](../scripts/players.js) |
| 配乐、音效与音量控制 | [scripts/audio](../scripts/audio/) |
| 局部动作、放映与场景转换 | [scripts/scenes](../scripts/scenes/) |
| 排版、动效和不同屏宽的规则 | [styles](../styles/) |
| 相片、纸纹、字标、影片静帧 | [assets/images](../assets/images/) |
| 配乐、磁带、机械与环境声 | [score](../assets/audio/score/)、[tapes](../assets/audio/tapes/)、[effects](../assets/audio/effects/) |
| 两段家庭录像与横竖屏放映片 | [assets/video](../assets/video/) |
| 宋体分片及字体许可 | [assets/fonts/noto-serif-sc](../assets/fonts/noto-serif-sc/) |
| 仅供仓库展示的横竖版封面和二维码 | [docs/images](./images/) |

## 发布前检查

在仓库根目录用 Node.js 22 或更高版本运行以下命令。检查脚本只使用 Node.js 内置模块，无需安装依赖。

```sh
node --test tests/site.test.mjs
```

检查覆盖本地引用和版本指纹、模块依赖、相册资源、文档链接、章节锚点、版权署名和发布文件边界。实际播放和触控仍需在浏览器中检查。

1. 以未读状态打开首页，确认照片加载、页面无横向滚动，开声前不播放影音。
2. 翻面、圈人、核对题名、切换相纸与重印件并旋转屏幕，观察衬纸、相片和标记是否对齐。
3. 试听配乐，播放录音和录像，拖动进度后暂停。检查字幕和播放位置。
4. 切换减弱动态，刷新后从书签接着读。用测试浏览器还原相簿，确认偏好仍在。

GitHub Pages 使用 `main` 分支根目录。本项目位于 `/chunhe-album/` 子路径，资源使用相对路径。样式、脚本及素材网址中的版本号取对应文件 SHA-256 的前 12 位。维护时从素材开始更新引用，再更新模块的导入路径及主页的预载链接。修改素材名称时，同时检查 HTML、[样式表](../styles/) 和 [资源表](../scripts/library.js) 中的引用。移动站点时也要更新分享链接、页面元数据与二维码。

## 素材与使用说明

© 2026 Atlantis。[版权声明与第三方许可](../LICENSE.md)说明了分享和再使用范围。网页仅提供成品音视频。两面录音和末句回放包含 Fish Audio 合成的双人对白，不需要读者连接配音服务。配乐和音效可在浏览器内按需播放。原始配音、录制工程和修订底稿不随站点分发。

Noto Serif SC 字体来自 `@fontsource/noto-serif-sc`，沿用 [SIL Open Font License 1.1](../assets/fonts/noto-serif-sc/OFL.txt)。文件名中的数字对应字体包的字符分片编号，加载范围见 [fonts.css](../styles/fonts.css)。
