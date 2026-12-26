# 项目结构与本地预览

[国内阅读（花生壳）](https://gicp.fun/s/gix5cd/) · [GitHub Pages](https://altanishsjdhsj.github.io/chunhe-album/) · [阅读提示](./reading.md) · [项目首页](../README.md)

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
| 段落书签、章节与讲述人 | [reading.js](../scripts/scenes/reading.js) |
| 铅笔圈记与相片工具 | [album-tools.js](../scripts/scenes/album-tools.js) |
| 慢网下的原图重试与第五章对照 | [index.html](../index.html) 中的 `recovery` 脚本 |
| 人物圈记、题名、两张周家照片与修片台 | [register.js](../scripts/scenes/register.js)、[retouch.js](../scripts/scenes/retouch.js) |
| 横竖屏切换与相片定位 | [layout.js](../scripts/layout.js) |
| 资源路径、重试和媒体缓存 | [library.js](../scripts/library.js) |
| 磁带和家庭录像的播放控制 | [players.js](../scripts/players.js) |
| 配乐、音效与音量控制 | [scripts/audio](../scripts/audio/) 与 [音量设置](../scripts/audio/levels.js) |
| 局部动作、放映与场景转换 | [scripts/scenes](../scripts/scenes/) |
| 排版、动效和不同屏宽的规则 | [styles](../styles/) 下的 [工具](../styles/tools.css)、[版式](../styles/edition.css) 和 [窄屏](../styles/small.css) |
| 相片、纸纹、字标、影片静帧 | [assets/images](../assets/images/) |
| 配乐、磁带、机械与环境声 | [score](../assets/audio/score/)、[tapes](../assets/audio/tapes/)、[effects](../assets/audio/effects/) |
| 两段家庭录像与横竖屏放映片 | [assets/video](../assets/video/) |
| 宋体分片及字体许可 | [assets/fonts/noto-serif-sc](../assets/fonts/noto-serif-sc/) |
| 仅供仓库展示的横竖版封面和二维码 | [docs/images](./images/) |

## 手机阅读

相簿用图片铺纸，正文用 CSS 着色。页面在首个样式表前声明 `only light`，避免浏览器自动反转墨色后仍保留浅色纸纹。夜景仍由阅读进度触发。

[底层样式表](../styles/album.css)末尾有 9 张轻量预览，取自字标和关键相片。更新这些原图时，也要同步相应的预览和窄屏字标。图片加载成功后换回原件。第五章两张印相分开判断，重试只请求尚未到达的原图。

恢复脚本随正文送达，不依赖外部模块。主程序稍后就绪时会接过刚选的年份。修改这段脚本后，要用标签内的完整文本（含换行）重新计算 SHA-256 的 Base64 值，同步更新页面内容安全策略中的脚本哈希。检查脚本会核对两者。若浏览器完全禁用脚本，仍可阅读正文和预览，互动需要开启 JavaScript。

用移动视口分别测试普通深色偏好和强制网页深色。再延迟两张印相，分别阻断其中一张，确认年份、图层和重试提示相符。重连时应保留原先的选择。

## 发布前检查

在仓库根目录用 Node.js 22 或更高版本运行以下命令。检查脚本只使用 Node.js 内置模块，无需安装依赖。

```sh
node --test tests/site.test.mjs
```

检查覆盖本地引用和版本指纹、模块依赖、相册资源、文档链接、章节锚点、版权署名和发布文件边界。实际播放和触控仍需在浏览器中检查。

1. 以未读状态打开首页，确认照片加载、页面无横向滚动，开声前不播放影音。
2. 翻面、圈人、核对题名、切换相纸与重印件并旋转屏幕，观察衬纸、相片和标记是否对齐。
3. 试听配乐，播放录音和录像，拖动进度后暂停。检查字幕和播放位置。
4. 切换字号与减弱动态，在长章节中途刷新，从书签接着读。用测试浏览器还原相簿，确认偏好仍在。

GitHub Pages 使用 `main` 分支根目录。本项目位于 `/chunhe-album/` 子路径，资源使用相对路径。样式、脚本及素材网址中的版本号取对应文件 SHA-256 的前 12 位。维护时从素材开始更新引用，再更新模块的导入路径及主页的入口链接。主页只预载封面照片和纸纹，脚本依赖由 `reader.js` 逐层载入。修改素材名称时，同时检查 HTML、[样式表](../styles/) 和 [资源表](../scripts/library.js) 中的引用。移动站点时也要更新分享链接、页面元数据与二维码。

花生壳版将同一正文、样式与脚本合并到首页，原图与影音文件独立加载。发布前需按最终内联内容重算内容安全策略中的摘要。更新作品时，请在花生壳上更新原有资源，保留读者链接。两个入口都要复查照片、录音和视频。

## 素材与使用说明

© 2026 Atlantis。[版权声明与第三方许可](../LICENSE.md)说明了分享和再使用范围。网页仅提供成品音视频。两面录音和末句回放包含 Fish Audio 合成的双人对白，不需要读者连接配音服务。配乐和音效可在浏览器内按需播放。原始配音、录制工程和修订底稿不随站点分发。

Noto Serif SC 字体来自 `@fontsource/noto-serif-sc`，沿用 [SIL Open Font License 1.1](../assets/fonts/noto-serif-sc/OFL.txt)。文件名中的数字对应字体包的字符分片编号，加载范围见 [fonts.css](../styles/fonts.css)。
