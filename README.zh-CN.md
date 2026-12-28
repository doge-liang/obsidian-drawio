[English](README.md) | **中文**

# Drawio for Obsidian

[![Release](https://img.shields.io/github/v/release/doge-liang/obsidian-drawio?label=release&color=blue)](https://github.com/doge-liang/obsidian-drawio/releases/latest)
[![Downloads](https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads&query=%24%5B%22drawio-editor%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json)](https://obsidian.md/plugins?id=drawio-editor)
[![draw.io](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdoge-liang%2Fobsidian-drawio%2Fmain%2Fdrawio-version.json&query=%24.version&label=draw.io&color=F08705)](https://github.com/jgraph/drawio/releases)
[![License](https://img.shields.io/github/license/doge-liang/obsidian-drawio)](LICENSE)

在笔记中直接嵌入、预览并编辑 [draw.io](https://www.drawio.com/)（diagrams.net）图表。预览在所有平台上完全离线渲染，图表以可读、便于 diff 的 XML 形式存储。

![演示：翻页浏览内嵌图表，然后在 Obsidian 内直接打开完整的 drawio 编辑器](https://raw.githubusercontent.com/doge-liang/obsidian-drawio/main/docs/assets/demo.gif)

## 亮点

- **三种载体，一个插件** —— 行内 `` ```drawio `` 代码块、独立的 `.drawio` 文件（Excalidraw 风格：编辑器直接嵌在文件所在标签页中），以及 `![[file.drawio]]` 嵌入。代码块和 `.drawio` 嵌入会在编辑视图和阅读视图中实时渲染 SVG 预览。桌面端点击预览的行为由 **Preview click action** 决定（默认打开编辑器）。双格式 `.drawio.svg` / `.drawio.png` 显示为普通图片，并在此保持可编辑。
- **从旧版 Diagrams 插件迁移** —— 扫描库中带内嵌 drawio 数据的普通 `.svg`，一步改名为 `.drawio.svg`（桌面端）。
- **预览始终离线** —— 预览由打包进插件的 drawio 自带 viewer 生成：无 iframe、无网络请求，桌面端与移动端皆然。
- **预览支持图标库与公式** —— XML stencil 图标库（包括 Office 图标）随插件打包，未安装离线编辑器也能离线显示。在 draw.io 中开启 **Mathematical Typesetting** 后，HTML 标签中的 `\(...\)`、`\[...\]` 或 `$$...$$` LaTeX 公式会通过 Obsidian 自带的数学引擎排版。
- **编辑器可选离线** —— 编辑器默认使用打包的、完全离线的 drawio 构建，由本地服务器提供。商店安装不包含该构建（约 145 MB）；可在插件设置中一键安装，或将编辑器来源切换为 Online。
- **可读、对 git 友好的存储** —— 图表保存为未压缩、经过美化排版的 XML，而非压缩后的二进制块，因此 diff、同步和版本历史都保持有意义。
- **支持多页** —— 多页图表会在预览下方显示紧凑的翻页控件（‹ 2 / 5 ›），且 `![[file.drawio#Page-2]]` 会让嵌入在名为 “Page-2” 的页面上打开。
- **交互式预览（桌面端）** —— 可选：点击预览后在原位浏览图表，支持滚轮/触控板缩放、拖拽平移、**Fit** 和 **Full screen**；需要改图时再点 **Edit**。默认关闭 —— 将 **Preview click action** 设为 **Interactive viewer** 即可启用。
- **融入 Obsidian** —— 跟随亮色/暗色主题，在弹出窗口中依然可用，在插入前对渲染的 SVG 做净化处理，并支持手机和平板（在这些设备上仅预览 —— 参见[平台支持](#平台支持)）。

## 快速开始

1. 从[社区插件商店](https://obsidian.md/plugins?id=drawio-editor)安装 **Drawio** 并启用（需要 Obsidian 1.4.0 及以上）。
2. 点击**侧边栏按钮**、运行 **Create new diagram** 命令，或在文件浏览器中右键某个文件夹并选择 **New drawio diagram**。
3. 一个新的 `.drawio` 文件会打开，编辑器嵌在其标签页中。开始绘制 —— 更改会自动保存回文件。

编辑器需要二者之一：已安装的离线编辑器（在设置中一键完成，下载约 53 MB），或在插件设置中选择 **Editor source → Online**。参见[离线编辑器（可选）](#离线编辑器可选)。

## 用法

| 载体 | 创建 | 编辑 |
| --- | --- | --- |
| **代码块** | 在任意笔记中添加 `` ```drawio `` 代码块（可留空，或粘贴 drawio XML） | 点击预览（见 **Preview click action**；默认：全屏编辑器） |
| **`.drawio` 文件** | 侧边栏按钮 / **Create new diagram** 命令 / 文件夹右键菜单 | 编辑器直接嵌入文件的标签页 |
| **嵌入** | 在 Markdown 编辑器中运行 **Create and insert diagram**，或在任意笔记中写 `![[your-diagram.drawio]]` | 点击预览（见 **Preview click action**；默认：快速编辑模态框） |
| **`.drawio.svg` / `.drawio.png` 文件** | 同样的入口，先设置 **New diagram format** | 点击嵌入、图片页签上的 **Edit**，或右键 → **Edit drawio diagram** |

代码块和 `.drawio` 嵌入在编辑视图和阅读视图中渲染为 SVG 预览。双格式文件显示为原生图片。每次编辑都会自动保存回其源头 —— 代码块的 XML 或图表文件。有对应文件的嵌入会在底层文件变化时自动重新渲染。


**直接在笔记中创建（桌面端）：** 在 Markdown 编辑器中运行 **Create and insert diagram**。它遵循 **New diagram location** 和 **New diagram format**，先在光标处插入嵌入（有选区时插在选区末端，不替换选中文字），再打开图表编辑器。链接遵循 Obsidian 的链接设置；即使直接关闭图表编辑器而不作修改，嵌入仍留在笔记中。在笔记中撤销可移除本次插入，图表文件仍保留。**Create new diagram**、侧边栏按钮和文件夹菜单仍只创建独立文件，不向笔记插入任何内容。

**返回笔记：** 在图表编辑弹窗中按 **Esc**，会先提交正在编辑的文字、保存图表，待保存完成后再关闭；保存失败时编辑器保持打开，可重试。关闭弹窗后，仅当原笔记仍处于活动状态时返回其编辑区焦点。独立 `.drawio` 编辑器标签页不使用 **Esc** 关闭。

**点击预览（桌面端）：** **设置 → Drawio → Preview click action** 决定点击预览时发生什么：

- **Open built-in editor**（默认）—— 代码块预览打开全屏编辑器；嵌入打开快速编辑模态框。
- **Open in system default app** —— 用系统默认应用打开对应的 `.drawio` 文件。代码块没有对应文件，因此仍会打开内置编辑器。
- **Interactive viewer** —— 在原位浏览图表（滚轮/触控板缩放、拖拽平移、**Fit**、**Full screen**）。要改图时点 **Edit**；**Edit button action** 决定它打开内置编辑器还是系统默认应用（代码块始终使用内置编辑器）。拖动代码块或嵌入预览下方的手柄可调整高度 —— 按笔记中的每一处插入单独记住（该代码块或嵌入上方会写入 `<!-- drawio-viewer: height=N -->` 注释），并在实时预览与阅读视图之间保持同步。
- **Do nothing** —— 预览不可点击。

交互式预览适用于 `` ```drawio `` 代码块、`![[file.drawio]]` 嵌入，以及只读的 `.drawio` 文件标签页。直接打开 `.drawio` 文件时仍使用内嵌编辑器，除非开启了 **Open diagram files read-only**。`![[file.drawio.svg]]` / `![[file.drawio.png]]` 嵌入在实时预览和阅读视图中都遵循同一设置，但 **Interactive viewer** 会回退到编辑器 —— 它们显示为原生图片，没有可缩放的 SVG。

**双格式文件（`.drawio.svg` / `.drawio.png`）**：文件本体*就是*标准的 SVG 或 PNG 图片，图表数据内嵌其中 —— 它在任何地方（GitHub、导出物、其他工具、Obsidian 自身的图片视图与嵌入）都显示为普通图片，同时在这里保持完全可编辑。在设置中选择 **New diagram format** 即可默认创建这类文件。桌面端可以点击嵌入、用图片页签上的 **Edit**、文件右键（**Edit drawio diagram**），或 **Edit diagram in the current image file** 命令编辑。每次保存都会重新导出图片部分，使图像与图表保持同步。与 VS Code drawio 扩展格式相同，文件可互换使用。

![嵌入文件标签页中的 drawio 编辑器](https://raw.githubusercontent.com/doge-liang/obsidian-drawio/main/docs/assets/file-editor.png)

**多页图表：** 当图表包含多个页面时，预览会在图表下方显示翻页控件（‹ N / M ›）。`![[file.drawio#Page-2]]` 按名称选择初始页面（若无匹配页面则回退到第一页）。打开编辑器时始终显示所有页面标签。

**代码块与文件互转：** 命令面板提供两个命令，在图表的两种存放形式之间切换（移动端同样可用）。**Extract diagram code block to file** —— 光标位于 `` ```drawio `` 代码块内时 —— 会把块内 XML 移入笔记同文件夹下新建的 `<笔记名> diagram.drawio` 文件（重名时依次编号 `2`、`3`……），并把代码块替换为嵌入。**Convert diagram embed to code block** —— 光标所在行含 `![[….drawio]]` 嵌入时 —— 会把嵌入替换为包含该文件 XML 的 `` ```drawio `` 代码块；文件本身保留，链接上的 `#Page-…` 或 `|别名` 部分会被丢弃。

**导出为普通图片（桌面端）：** **Export diagram as SVG** 与 **Export diagram as PNG** 命令 —— 也出现在 `.drawio` 及 `.drawio.svg`/`.drawio.png` 文件的右键菜单中 —— 会把图表导出为不含内嵌图表数据的普通 `.svg`/`.png` 图片，写入源文件所在文件夹（重名时依次编号 `2`、`3`……）。

**从旧版 Diagrams 插件迁移（桌面端）：** 那个插件把图表存成普通 `.svg`，drawio XML 写在 SVG 的 `content` 属性里。运行 **Migrate diagrams from the old Diagrams plugin**（命令面板，或 **Settings → Drawio → Scan vault…**）会先列出匹配文件，确认后再改名为 `.drawio.svg`。随后 Obsidian 会询问是否更新内部链接 —— 选 **Just once** 或 **Always update**，`![[diagram.svg]]` 才会变成 `![[diagram.drawio.svg]]`。本来就是 `.drawio` 的文件可以直接打开；迁完后可以禁用旧插件。

### 平台支持

| 功能 | 桌面 | 平板 | 手机 |
| --- | :---: | :---: | :---: |
| 代码块与嵌入预览（编辑视图和阅读视图） | 是 | 是 | 是 |
| 独立 `.drawio` 文件标签页 | 内联编辑器（或只读预览，需手动开启） | 只读预览 | 只读预览 |
| 多页翻页控件与 `#Page-N` 嵌入 | 是 | 是 | 是 |
| 跟随亮色/暗色主题 | 是 | 是 | 是 |
| 交互式预览（缩放 / 平移 / 全屏） | 是 | — | — |
| 编辑图表（模态框 / 内联编辑器） | 是 | — | — |
| 创建图表（侧边栏、命令、文件夹菜单） | 是 | — | — |
| 离线编辑器（打包 webapp + 本地服务器） | 是 | — | — |
| 迁移旧 Diagrams 插件的 `.svg` 文件 | 是 | — | — |

手机和平板行为一致：处处可预览，但不能编辑。在这些设备上点按预览会提示编辑需要桌面端；创建入口也会被隐藏，因为它们的唯一用途就是打开编辑器。

<img src="https://raw.githubusercontent.com/doge-liang/obsidian-drawio/main/docs/assets/mobile-preview.png" alt="移动端的只读预览" width="320">

## 设置

| 设置项 | 说明 |
| --- | --- |
| **Editor source**（编辑器来源） | **Offline**（打包 webapp，默认）、**Online**（diagrams.net），或 **Custom URL**（自定义 URL）。Offline 需要完成下文的一次性安装 —— 没有自动回退。 |
| **Custom drawio URL**（自定义 drawio URL） | 当 Editor source 为 “Custom URL” 时使用（例如 `https://embed.diagrams.net/`）。 |
| **New diagram location**（新图表位置） | 命令和侧边栏按钮创建图表的位置：库根目录（默认）、当前笔记所在文件夹，或固定文件夹（不存在则创建）。文件夹右键菜单始终在被点击的文件夹中创建。 |
| **New diagram format**（新图表格式） | `.drawio`（纯 XML，默认）、`.drawio.svg` 或 `.drawio.png` —— 后两者是内嵌图表数据的标准图片，随处可看，在此可编辑。 |
| **PNG export scale**（PNG 导出倍率） | 保存 `.drawio.png` 和导出 PNG 时的分辨率：1×、2×（默认）、3× 或 4×。倍率越高，图片越清晰、尺寸越大。选择 1× 可保留此前的分辨率。 |
| **Open diagram files read-only**（以只读方式打开图表文件） | 桌面端：打开 `.drawio` 文件时显示静态预览而非内嵌编辑器 —— 适用于以 drawio-desktop 为中心的工作流。对新打开的标签页生效。 |
| **Preview click action**（预览点击行为） | 桌面端：点击预览的行为 —— **Open built-in editor**（默认）、**Open in system default app**、**Interactive viewer**，或 **Do nothing**。代码块没有对应文件，因此“用系统默认应用打开”会回退到内置编辑器。 |
| **Edit button action**（编辑按钮行为） | 桌面端：仅在 **Preview click action** 为 **Interactive viewer** 时显示。控制交互预览里 **Edit** 对有文件的图表做什么 —— 内置编辑器或系统默认应用。代码块始终使用内置编辑器。 |
| **Preview alignment**（预览对齐） | 渲染的预览居中（默认）或左对齐。 |
| **Follow Obsidian theme**（跟随 Obsidian 主题） | 让编辑器匹配 Obsidian 的亮色/暗色主题。 |
| **Show shape libraries**（显示形状库） | 切换编辑器的形状面板。 |
| **Fit diagram to window on open**（打开时适应窗口） | 桌面端：打开编辑器时自动缩放，使整个图表填满可见区域，效果同 drawio 的 **View → Fit window**（视图 → 适应窗口）。默认关闭，保持 drawio 原有的缩放行为。若编辑器初次加载时没有可见区域，则跳过自动适应。 |
| **Server idle timeout**（服务器空闲超时） | 空闲达到此时长后停止本地服务器（最小 5 秒）。仅在 Offline 模式下有意义。 |
| **Migrate from the old Diagrams plugin**（从旧版 Diagrams 插件迁移） | 桌面端：**Scan vault…** 会列出带内嵌 drawio 数据的普通 `.svg`，确认后改名为 `.drawio.svg`。 |

在移动端只显示 **Preview alignment** 和 **Follow Obsidian theme** —— 其余设置项配置的是桌面编辑器。

## 网络使用

- **预览从不使用网络。** 它们由 drawio 的 `viewer.min.js` 渲染，而该文件已打包进插件。
- **使用打包的离线编辑器时**，插件**完全不发起任何网络请求** —— 编辑器由本地 `127.0.0.1` HTTP 服务器提供。
- **当打包构建未安装时**，Offline 模式会显示安装提示，而不是悄悄转用在线编辑器。若你选择 **Online**（或 Custom URL），编辑器界面将从该来源加载。你的图表内容仍留在本地设备上 —— 它在页面内传给编辑器，**不会被上传**；只有编辑器自身的资源会被获取。

## 离线编辑器（可选）

商店安装不包含离线 drawio webapp（约 145 MB，超出商店限制）。若要安装：打开 **设置 → Drawio**，选择 **Editor source → Offline (bundled webapp)**，然后点击 **Install** —— 一次性从 GitHub 下载约 53 MB；此后编辑完全离线。当某次插件更新提升了内置的 drawio 版本后，同一设置行会显示 **Update**，直到已安装的 webapp 与之重新一致。

**库所在的机器没有网络？** 每个 release 还附带 `drawio-editor-<version>-offline.zip` —— 完整的插件文件夹，离线编辑器已内置其中。在有网络的机器上从 [releases 页面](https://github.com/doge-liang/obsidian-drawio/releases/latest)下载，关闭 Obsidian 后解压到 `<vault>/.obsidian/plugins/`（压缩包内只有一个 `drawio-editor/` 文件夹；覆盖解压到现有安装之上也没有问题），然后启用插件并选择 **Editor source → Offline (bundled webapp)**。

从源码构建同样可行，产物布局相同：先运行 `npm run fetch-drawio` 再 `npm run build`，并将 `webapp/` 文件夹与 `main.js` 一并复制（参见下文的[开发](#开发)章节）。

## 疑难解答

**点击图表没有反应 / 编辑器打不开。** 编辑仅限桌面端，移动端只能预览。在桌面端，请检查 **设置 → Drawio → Preview click action**：设为 **Do nothing** 时预览不可点击；**Interactive viewer** 会在原位浏览图表而不是打开编辑器（改图请点 **Edit**）；**Open in system default app** 会在 Obsidian 外打开该文件。

**找不到交互式预览。** 它不是默认行为。在桌面端把 **设置 → Drawio → Preview click action** 设为 **Interactive viewer**，然后点击 `` ```drawio `` 预览或 `.drawio` 嵌入。直接打开 `.drawio` 文件仍会显示内嵌编辑器，除非开启了 **Open diagram files read-only**。`.drawio.svg` / `.drawio.png` 嵌入会回退到编辑器（它们渲染为原生图片）。

**提示「离线编辑器未安装」，或 Offline 模式下编辑器打开是空白。** 商店安装不含约 145 MB 的离线 webapp。打开 **设置 → Drawio**，保持 **Editor source → Offline (bundled webapp)**，点击 **Install**（一次性约 53 MB 下载）。也可以把 **Editor source** 切到 **Online**，从 diagrams.net 加载编辑器。若想完全离线安装、不在应用内下载，参见[离线编辑器](#离线编辑器可选)。

**插件更新后编辑器变空白。** 插件更新可能提升内置的 drawio 版本。打开 **设置 → Drawio**，在 Offline 行点击 **Update**，让已安装的编辑器与之一致；在此之前它仍以旧版本工作。

**在弹出窗口（pop-out）里编辑器保持空白。** 这本应正常工作 —— 若在弹出窗口中打开的图表渲染为空白，请附上你的 Obsidian 版本提交 bug。临时办法是在主窗口中编辑该图表。

**预览显示「Invalid drawio diagram」。** 该代码块或文件不含有效的 drawio 图表。对于 ` ```drawio ` 代码块，内容必须是 drawio/mxGraph XML（`<mxfile>` / `<mxGraphModel>`，或从 draw.io 导出的完整图表）。把 AI 生成的 draw.io XML 粘进代码块通常即可渲染。

**`.drawio.svg` / `.drawio.png` 图片在别处编辑图表后显得过时。** 双格式文件把可编辑的 XML 存在图片内部。如果 XML 被改动却未重新导出（例如某次回退保存），图片可能落后于数据。在此打开该文件并保存一次 —— 编辑器会重新导出图片以与之匹配。

**移动端什么都渲染不出来，或无法在移动端编辑。** 移动端按设计只做预览（代码块、嵌入，以及 `.drawio` 文件的只读视图，含多页导航）。请在桌面端打开库以进行编辑。

**迁移扫描不到文件。** 只会列出 SVG 根元素 `content` 属性里带有 drawio XML 的普通 `.svg`。普通图片、已经是 `.drawio.svg` 的文件、以及 `.drawio` 文件都会被跳过。迁完后请禁用旧 Diagrams 插件，以免它继续接管所有 `.svg`。

**迁完了，但笔记里的 `![[….svg]]` 嵌入坏了。** 改名后 Obsidian 会询问是否更新内部链接。选 **Just once** 或 **Always update** —— **Do not update** 会把旧路径留在笔记里。

仍未解决？打开开发者控制台（**Ctrl/Cmd+Shift+I → Console**），复现问题，并在[提交 issue](https://github.com/doge-liang/obsidian-drawio/issues/new/choose) 时附上任何红色报错。

## 注意事项与限制

- **编辑仅限桌面端** —— 它需要基于 iframe 的 drawio 编辑器，且在 Offline 模式下需要本地 HTTP 服务器。移动端可预览（参见[平台支持](#平台支持)）。
- **包体积**：`main.js` 约 11 MB，包含用于离线预览的 draw.io viewer 和压缩后的 XML stencil 图标库。预览需要使用某个图标库时才会解压它。
- **安全性**：渲染的 SVG 预览在插入前会被净化 —— 移除脚本/嵌入元素、内联事件处理器、携带脚本的 URL scheme、外部 `<use>` 引用、SMIL 注入以及危险的 CSS，同时保留 drawio 的 `foreignObject` 文本标签。打包的 viewer 运行时不注入任何 `<script>` 元素，其唯一的外部脚本加载器（一个未使用的、从 CDN 加载 MathJax 的辅助代码）在构建时被剥除，因此预览不会获取或执行任何外部代码。在 Offline 模式下，本地服务器只绑定 `127.0.0.1`，且只提供打包的 `webapp/` 目录。

## 开发

```bash
npm install
npm run fetch-drawio   # 每次克隆后运行一次：获取 drawio，并打包 viewer 和 stencil 图标库
npm run dev            # 监听构建
npm test               # 单元测试（vitest）
npm run build          # 类型检查 + 生产构建
```

欢迎提交 bug 报告和 pull request —— 较大的改动请先开一个 [issue](https://github.com/doge-liang/obsidian-drawio/issues)。

## 项目趋势

[![GitHub Star 历史](https://api.star-history.com/svg?repos=doge-liang/obsidian-drawio&type=Date)](https://www.star-history.com/#doge-liang/obsidian-drawio&Date)

[![Obsidian 累计下载量趋势](https://raw.githubusercontent.com/doge-liang/obsidian-drawio/stats/obsidian-downloads.svg)](https://community.obsidian.md/plugins/drawio-editor)

下载曲线每日从 [Obsidian 官方统计](https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugin-stats.json)更新。早期快照来自[公开下载归档](https://github.com/yulei-chen/obsidian-plugin-download-stats)。

## 贡献者

- [@Raumo0](https://github.com/Raumo0) 提议加入[安装包校验](https://github.com/doge-liang/obsidian-drawio/issues/17)和[交互式预览](https://github.com/doge-liang/obsidian-drawio/issues/18)，并实现了[交互式预览和预览高度调节](https://github.com/doge-liang/obsidian-drawio/pull/19)。
- [@xialu4820723](https://github.com/xialu4820723) 修复了[嵌入预览尺寸和保存后的图片刷新](https://github.com/doge-liang/obsidian-drawio/pull/36)，并加入了[直接在笔记中创建图表](https://github.com/doge-liang/obsidian-drawio/pull/37)的功能。
- [@eugenezimin](https://github.com/eugenezimin) 加入了[打开时自动适应窗口的设置](https://github.com/doge-liang/obsidian-drawio/pull/41)。

感谢每一位报告问题、提出建议和提交 PR 的朋友。[GitHub 贡献者统计](https://github.com/doge-liang/obsidian-drawio/graphs/contributors)记录了仓库的提交活动。

## 许可证

[MIT](LICENSE)
