# Gunpowder Central

<div align="center"><img alt="Tests: Node test suite" src="https://img.shields.io/badge/tests-node%20test-blue"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache--2.0-green"><img alt="Version: 2.5.2" src="https://img.shields.io/badge/version-2.5.2-lightgrey"><img alt="Language: HTML and JavaScript" src="https://img.shields.io/badge/language-HTML%20%2F%20JavaScript-orange"></div>

[访问网站](https://home.hachile.org/)

## 目录

- [介绍](#介绍)
- [本地预览](#本地预览)
- [维护](#维护)
- [讨论区 API](#讨论区-api)
- [参与贡献](#参与贡献)
- [许可证](#许可证)

## 介绍

`home.hachile.org` 的八语个人主页，汇集个人介绍、常用站点、社群、联系方式和 [Status 更新日志入口](https://status.hachile.org/#changelog)。静态页面由 GitHub Pages 托管。新留言和回复在 [Hachile Forum](https://forum.hachile.org/#/board/home) 发布，原有的公开留言也已迁入论坛。

GC 图标沿用 1.x 的双线设计。原图保存在 `icon.png`，导航栏使用 `assets/images/gc-192.png`，浏览器标签页使用 `assets/images/gc-32.png`。自我介绍中的头像来自 `火药.png`。从自我介绍打开 [Hachile ID](https://id.hachile.org/) 可以查看五张身份卡，链接沿用主页的语言。主页展示七个社群，点击卡片可复制群号。完整名单见 [社群目录](https://groups.hachile.org/)。

推荐站点依次为 [HACH News](https://news.hachile.org/)、[UniGun Portal](https://unigun.hachile.org/) 和 [Site](https://site.hachile.org/)。Site 收录了个人主页、同济相关应用和其他站点，最后一页提供完整索引入口。各语言的「个人站点」都通过 [Sky](https://sky.hachile.org/en/) 打开英文版地图。

切换明暗模式可以看到上海街景的日夜变化。夜景中，月亮相对楼群保持静止，窗灯陆续亮起和熄灭。使用搜索按钮、Ctrl + K 或 ⌘ + K 查找作品、文章、站点和社群。点击右下角的 Hachi 可以询问站内入口。

| 语言 | 桌面与自适应 | 手机版 |
| --- | --- |
| 简体中文 | [/](https://home.hachile.org/) | [/m/](https://home.hachile.org/m/) |
| 繁體中文 | [/fz/](https://home.hachile.org/fz/) | [/m/fz/](https://home.hachile.org/m/fz/) |
| English | [/en/](https://home.hachile.org/en/) | [/m/en/](https://home.hachile.org/m/en/) |
| 日本語 | [/ja/](https://home.hachile.org/ja/) | [/m/ja/](https://home.hachile.org/m/ja/) |
| 한국어 | [/ko/](https://home.hachile.org/ko/) | [/m/ko/](https://home.hachile.org/m/ko/) |
| Deutsch | [/de/](https://home.hachile.org/de/) | [/m/de/](https://home.hachile.org/m/de/) |
| Français | [/fr/](https://home.hachile.org/fr/) | [/m/fr/](https://home.hachile.org/m/fr/) |
| Italiano | [/it/](https://home.hachile.org/it/) | [/m/it/](https://home.hachile.org/m/it/) |

语言菜单保留当前栏目和手机路径。开启系统的减少动态效果选项后，页面停用点击火花、窗灯变化和街景动效。访客提交的留言保留原文。

刷新时更换两件作品和三篇文章，同一标签页中切换语言会保留当前选择。浏览器只在本次会话内保存展示顺序。联系方式里的「申请友链」直接打开[论坛申请表](https://forum.hachile.org/#/new/links)。

## 本地预览

在仓库根目录启动静态服务器：

```sh
python -m http.server 8000
```

访问 http://localhost:8000/。本地预览只展示论坛入口，Hachi 只在已登记的 HTTPS 站点上启动。讨论区的 Worker 配置见 [worker/README.md](worker/README.md)。

## 维护

| 文件 | 用途 |
| --- | --- |
| `index.html` | 中文桌面版源页面与版本记录 |
| `tools/features.json` | 精选作品和文章的链接、配图、日期及八语文案 |
| `tools/build-en.mjs` | 读取中文源文件，生成八种语言的桌面和手机页面 |
| `tools/languages.mjs`、`tools/interface.mjs`、`tools/locales/` | 路由、交互文案和各语言的页面及日志译文 |
| `en/index.html`、`m/index.html`、`m/en/index.html` | 生成的英文与移动版页面示例 |
| `assets/app.js`、`assets/home.css`、`assets/page-controls.js` | 搜索、导航、主题与响应式布局 |
| `assets/shanghai.js`、`assets/featured/` | 上海像素街景和精选作品配图 |
| `assets/discussion.js` | 论坛留言预览和旧留言管理 |
| `comment/index.html`、`m/comment/index.html` | 跳转到论坛的主页留言分区 |
| `worker/` | 讨论区 API 与数据库迁移 |

每件作品填写分类、标题、简介和本地封面，每篇文章填写分类、标题和发布日期。作品至少保留 4 件，文章至少保留 6 篇，以免相邻两次刷新出现重复条目。构建时会检查链接是否重复、图片是否存在和八语文案是否齐全。

地铁示意图和《站长》截图见 [Dev 素材说明](https://github.com/GPDdev/dev.hachile.org/blob/main/assets/README.md)，作品权利归原作者所有。

修改中文主页、精选内容或更新日志后，在仓库根目录运行以下命令。

```sh
node tools/build-en.mjs
```

各语言共用同一版本号。将新记录按原格式插入中文源页的 `template#release-history` 顶部，再运行生成命令。生成器读取首条记录的版本号，主页只显示版本号和指向 Status 更新日志的链接。发布时请将新增的中文记录同步到 [Site 的同步数据](https://github.com/GPDdev/site.hachile.org/blob/main/_data/showcase.html)，在 [Status](https://status.hachile.org/#changelog) 查阅完整日志，并核对两个站点的版本、日期和正文。

添加文案时，在生成器中补充英文映射，同时更新 `tools/locales/` 下对应语言的字典。早期日志按版本号保存在 `history-*.json` 和 `notes-*.json` 中。运行生成命令后，一起提交所有生成的 HTML。

## 讨论区 API

线上主页在接近留言区时，从 [Forum API](https://forum-api.hachile.org/api/threads?board=home&sort=new&limit=3&exclude=system) 读取最近三条非站务留言。点击主题可查看详情和回复，点「写留言」可发新帖。加载失败时仍可直接进入论坛。

访客可以在论坛的[我的帖子](https://forum.hachile.org/#/mine)删除自己的主题。对于从 Home 迁入的旧帖，只有保存了删除凭证的浏览器会显示[管理我的留言](https://home.hachile.org/#discussion-archive)。展开后按需读取旧讨论区，仅列出与本地凭证匹配的主题和回复。原作者可用发布时的浏览器删除自己的内容，数据库同步移除对应的论坛内容，主页随即刷新最新三条留言。发布旧帖时保存在原浏览器的删除凭证只发送给 `home-api.hachile.org`，不会传给论坛。请保留旧 Worker 和数据库，部署说明见 [worker/README.md](worker/README.md)。请勿将密钥提交到仓库。

## 参与贡献

欢迎通过 [Issues](https://github.com/GPDdev/home.hachile.org/issues) 报告页面问题。修改讨论区后，可在 `worker/` 运行 `npm test`。

## 许可证

仓库现有许可证为 [Apache License 2.0](LICENSE)。第三方素材仍遵守各自的授权条款。
