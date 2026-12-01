<h1>epubsite 规范 v1.3</h1>

<div align="center">
<b>零改写 EPUB → 静态单页阅读器</b><br>
<sub>把 EPUB 原封不动地放在静态托管上，用 htmx 叠加一层无刷新阅读体验，并保证每个可分享链接都落到阅读器而非裸页面上。</sub>
</div>

<blockquote>
<p><b>本版是一次重写，不是增补。</b>v1.1 与 v1.2 从此冻结。v1.2 把改动记在文末附录 E 里，导致读者必须把正文和补丁表叠着读才能知道系统到底是什么样；v1.3 把 E.1–E.12 全部并入正文，并补齐了 v1.2 完全没写的那一类事实——<b>布局</b>：壳是一个两面板视口，它的正确性有自己的一组不变量，而这些不变量在实现中逐条以缺陷的形式暴露过。</p>
<p>§1–§14 与附录 A–D 的<b>编号保持不变</b>，因为源码与测试里有大量形如「§5.4.3」「§8.2」「§D.2」的引用。新增内容一律追加到所在章的末尾（§1.4、§4.9、§5.9、§5.10、§5.11、§5.12、§5.13、§5.14、§11.3），不改动既有编号。附录 E 保留为 v1.2 的历史记录，本版的修订记在附录 F。</p>
<p><b>唯一例外：</b>章节节点的 <code>url</code> 改为数组之后，§5.8、§7.3、§7.5、§8.5 里原来说「令牌路径只用于剪贴板」的那几处断言不再成立，因此在<b>原地改写</b>。编号未动，改的是内容——把一段已被推翻的话留在原处，比改动它更糟。此后另有六处按同一条规则就地改写：<b>canonical 只属于落地页</b>（§4.6、§5.4、§5.6、§7.5、§8.5、§9）、<b>工具栏的首页控件与符号化的目录开关</b>（§5.1、§5.7、§5.11、§11.1）、<b>落地页末尾的致谢行</b>（§4.6、§5.1、§11.1、§13.2）、<b>按 spine 阅读顺序翻页的上/下一页</b>（§5.1、§5.4、§5.7、<b>§5.12</b>、§7.5、§12、§13.2）、<b>工具栏横向可滚</b>（§5.10、§11.3、§13.2），以及<b>标识符照抄而非派生</b>（<b>§7.4</b>、§7.5、§7.7、§12、§12.1）。此后又有三处：<b>壳的类名与 id 命名空间</b>（§1.3、§5.1、§5.3、§5.7、§5.10、§5.11、§5.12、<b>§5.13</b>、§11.1、§11.2）、<b>阅读器自己的内容样式</b>（§1.2、§5.4、§5.5、<b>§5.14</b>、§9、§11.2、§12、A.2），以及<b>分享反馈所在的槽位</b>（<b>§5.8</b>、§5.10、§11.1）——三者都已落地实现，因此原地改写不是选择而是必需。九处都记在附录 F。</p>
<p><b>词汇约定：</b>「必须」= 违反即为缺陷；「应当」= 有正当理由可偏离，但须在代码里说明；「可以」= 实现自由。</p>
</blockquote>

---

<h2>1. 概述</h2>

<h3>1.1 目标</h3>

<table>
<tr><th>#</th><th>目标</th><th>验收</th></tr>
<tr><td>G1</td><td>生成一个可静态托管的目录，双击任意章节都能阅读</td><td>基于 HTTP 服务，任意章节深链接可独立打开</td></tr>
<tr><td>G2</td><td><b>EPUB 内容零改写</b></td><td>排除保留命名空间后，站点上的条目路径集合与源 EPUB 中央目录一致，且每个文件与对应条目的<b>字节长度相同</b>（不要求逐字节一致）</td></tr>
<tr><td>G3</td><td>无刷新导航，侧边栏常驻</td><td>导航前后侧边栏 DOM 节点引用不变</td></tr>
<tr><td>G4</td><td>内容里的相对路径（图片、字体、样式、交叉链接）全部正确</td><td>端到端测试中<b>零 4xx</b></td></tr>
<tr><td>G5</td><td>分享链接落到阅读器，而非裸 EPUB 页面</td><td>分享按钮产出的 URL 打开后带侧边栏</td></tr>
<tr><td>G6</td><td>结构化数据：书籍级 + 章节级 JSON-LD，外加一份标准 Web Publication Manifest</td><td>两层 JSON-LD 通过 <code>@id</code> 互链成一张图；<code>publication.json</code> 通过规范校验</td></tr>
<tr><td>G7</td><td>产物可移植</td><td>换域名或换子路径部署无需重新构建（见 I4）</td></tr>
<tr><td>G8</td><td>站内全文搜索</td><td><code>--search</code> 启用后，正文中的词可被检出、高亮并导航到对应章节，且点击结果<b>留在阅读器里</b>。搜索不可用时构建<b>警告并继续</b>（§D.3）</td></tr>
</table>

<h3>1.2 非目标</h3>

<table>
<tr><th>非目标</th><th>理由</th></tr>
<tr><td>支持 <code>file://</code> 直接打开</td><td>ES Module 与 XHR 在 <code>file://</code> 下受 CORS 限制。要求 HTTP 服务是明确前提</td></tr>
<tr><td>为每个章节生成独立可索引的 HTML 页面</td><td>与零改写冲突；且会破坏单一入口的 URL 模型。<b>注意区分</b>：章节文件本身就是独立的可索引页面（它们是书里的真实文件），这里拒绝的是「另外生成一份」</td></tr>
<tr><td>解密受 DRM 保护的 EPUB</td><td>检测到 <code>META-INF/encryption.xml</code> 即失败退出（退出码 5）</td></tr>
<tr><td>固定版式（<code>pre-paginated</code>）EPUB 的 SPA 模式</td><td>固定像素视口与响应式壳不兼容。<b>自动降级</b>为多页模式，并在落地页说明原因（§4.6、§12）</td></tr>
<tr><td>改写书的文件名或目录结构</td><td>零改写是硬约束。命名冲突一律<b>报错</b>（退出码 4），不靠改名，也不靠改变布局</td></tr>
<tr><td><b>把书放在站点子目录</b>（v1.1 曾预留的 <code>--book-dir</code>）</td><td>本方案的正确性建立在<b>站点根 = EPUB 根</b>这一条恒等式上（§3.1）。子目录布局会在三处同时打破它：<code>SITE_ROOT</code> 不再是书根（§5.2、I4）、404 引导的前缀剥离失去唯一答案（§8.3 约束 2）、<code>?p=</code> 不再是站点相对路径（§8.2）。收益只是「站点根多一层」，代价是三处同时变复杂——<b>永久移除</b>，详见 E.9</td></tr>
<tr><td>同一个站点里放多本书</td><td>默认假设「一本书就是一个站点」。多书用部署路径（<code>/book-a/</code>、<code>/book-b/</code>）区分</td></tr>
<tr><td><b>分页（<code>numberOfPages</code>、<code>pagination</code>）</b></td><td>可重排 EPUB 本就没有固定分页。一个取自不存在数据源的字段，正确的读法是<b>不输出</b>，而不是输出一个看起来像样但没依据的数字，详见 E.10</td></tr>
<tr><td>为书的内容<b>重新排版</b>（重写字号、重排章节、重新分页）</td><td>壳只做两件事：约束视口、叠加级联层（§5.5）。它<b>不</b>接管书的排版。两处例外，且都写明：I6 要求的可断行（§2）——那是让内容能待在列里所必需的，且只在原本就会溢出的长令牌上生效；以及<b>出版方明确要求用阅读器自己的样式表</b>（<code>--content-style reader</code>，§5.14）。后者是<b>选项</b>而不是默认：不给这个选项，书就保留自己的排版；给了，壳就确实接管了——因为「接管」正是这条选项的全部含义</td></tr>
</table>

<h3>1.3 术语</h3>

<table>
<tr><th>术语</th><th>定义</th></tr>
<tr><td><b>壳（shell）</b></td><td>生成的 <code>epubsite.html</code>：侧边栏 + 工具栏 + 内容容器，装载 htmx</td></tr>
<tr><td><b>章节文件</b></td><td>EPUB 内的 XHTML 文档（<code>spine</code> 中的项），原样复制到站点根</td></tr>
<tr><td><b>内容区</b></td><td><code>#epubsite-content</code>，唯一被 htmx 交换的节点</td></tr>
<tr><td><b>面板（pane）</b></td><td>壳里各自独立滚动的两个区域：<code>#epubsite-toc</code> 与 <code>#epubsite-content</code>（§5.10）</td></tr>
<tr><td><b>壳命名空间</b></td><td>壳自己输出的一切类名与 id 共用的前缀 <code>epubsite-</code>（§5.13）。这些选择器与书的标记在<b>同一个文档</b>里求值，所以不前缀就会撞上书的元素</td></tr>
<tr><td><b>令牌路径</b></td><td>形如 <code>…/text/@ch3.xhtml</code> 的 URL：不对应任何真实文件，作为分享与无障碍入口用的路由令牌。它也只在这一个意义上出现——不进 canonical，但会进运行期章节节点的 <code>url</code>（§7.3、§8.5）</td></tr>
<tr><td><b>真实路径</b></td><td>形如 <code>…/text/ch3.xhtml</code> 的 URL：指向书里实际存在的文件</td></tr>
<tr><td><b>保留命名空间</b></td><td>站点根下由构建期独占的路径集合（§3.2）</td></tr>
<tr><td><b>文档基准</b></td><td>无 <code>&lt;base&gt;</code> 时的 <code>document.baseURI</code>，等于文档自身的 URL，每次访问时重新求值</td></tr>
<tr><td><b>不可断令牌</b></td><td>不含空格、连字符等断行机会的字符串。CSS 只在空格与连字符处断行，<b>不在 <code>.</code>、<code>_</code>、<code>/</code> 处断</b>，所以 <code>a_b.c</code> 与长路径都是原子词（I6）</td></tr>
<tr><td><b>降级（degrade）</b></td><td>功能缺席时<b>继续工作并说明原因</b>，而不是抛错或假装成功。搜索不可用、固定版式、htmx 未加载都走这条路</td></tr>
</table>

<h3>1.4 实现状态</h3>

<p>规范描述的是<b>目标状态</b>。这一节说明当前实现与它的距离，以免读者把未实现的行为当作既定事实。</p>

<table>
<tr><th>能力</th><th>状态</th></tr>
<tr><td>构建（零改写、导航、壳、令牌、结构化数据、审计）</td><td><b>已实现</b></td></tr>
<tr><td><code>--search</code>（Pagefind 索引 + 组件化检索 UI）</td><td><b>已实现</b>（附录 D）</td></tr>
<tr><td><code>--theme</code>、固定版式自动降级、<code>icon.svg</code></td><td><b>已实现</b></td></tr>
<tr><td><code>serve</code>（本地预览）</td><td><b>已实现</b></td></tr>
<tr><td><code>--hosting rewrite</code> 与 <code>all</code></td><td><b>未实现</b>。按约定留报错桩，退出码 2，桩的注释里写明完整契约（§8.4、C.6.1）</td></tr>
<tr><td>CLI 暴露 <code>--host</code></td><td><b>未实现</b>。<code>startServer</code> 接受 <code>host</code>，但 <code>args.ts</code> 的选项表里没有它，命令行传了会报 usage 错。记在附录 F 未决项</td></tr>
<tr><td><code>--content-style reader</code>（阅读器自己的内容样式）</td><td><b>已实现</b>（§5.14）</td></tr>
</table>

<p>真机验证：IDPF EPUB 3 样本五种（<code>accessible_epub_3</code>、<code>cc-shared-culture</code>、<code>childrens-literature</code>、<code>moby-dick</code>、<code>page-blanche</code>）与一份商用技术书（Apress，27 章，含固定版式外的全部边界情形）全部构建通过。</p>

---

<h2>2. 设计不变量</h2>

<p>整个系统可压缩为七条不变量。所有后续设计都是它们的推论；违反任意一条都会导致可观测的功能失效。</p>

<table>
<tr><th>#</th><th>不变量</th><th>违反的后果</th><th>保障手段</th></tr>
<tr><td><b>I1</b></td><td><b><code>location</code> 的目录部分必须等于当前章节文件的真实目录</b>（文件名可任意）</td><td>内容里所有相对 URL 解析错误 → 图片、字体、交叉链接全部失效</td><td>pushState 早于 swap；入口处 <code>replaceState</code></td></tr>
<tr><td><b>I2</b></td><td><b>壳自有 URL 一律绝对化</b>（对冻结的 <code>SITE_ROOT</code>）</td><td>侧边栏跳转后得到双层前缀路径 → 目录全灭；清单拉取 404 → 内容区空白</td><td>两条互补的路径：DOM 属性走 <code>data-shell</code> 标记 + 启动时一次性绝对化；<b>非属性的引用点</b>（<code>fetch</code>、<code>import</code>、<code>@import</code>、<code>htmx.ajax</code>）在其出现处直接 <code>new URL(…, SITE_ROOT)</code> 锚定。凡是在壳的 URL 上被「重新解析」的东西都算 DOM 属性（§5.3）</td></tr>
<tr><td><b>I3</b></td><td><b>禁止根相对路径（<code>/…</code>）</b>；允许由 <code>--base-url</code> 派生的完整绝对 URL</td><td>子路径部署（<code>/mybook/</code>）下全站 404</td><td>构建期校验 + 运行期对 <code>SITE_ROOT</code> 解析</td></tr>
<tr><td><b>I4</b></td><td><b>位置无关性只允许存在于 404 引导文件里</b>；壳必须始终被服务在它自己的位置上</td><td>壳失去 <code>SITE_ROOT</code> 的运行时来源 → 必须烘焙构建期 URL → 产物不可移植</td><td>架构约束（见 §8.2）</td></tr>
<tr><td><b>I5</b></td><td><b>内容区的每一次导航都必须 push URL</b></td><td>位置停在旧地址 → I1 失效</td><td>CI 断言（见 §13.1）</td></tr>
<tr><td><b>I6</b></td><td><b>文档本身永不滚动；滚动是每个面板各自的职责</b>，且固定宽的列里文本必须可断行</td><td>整章把页面撑长 → 工具栏被推出视口、两面板滚动耦合、章节被裁掉且无法滚动；一个不可断令牌即产生横向滚动条，右内边距（读者的右边距）被推出屏幕</td><td>CSS 结构约束（§5.10）：<b>每条承载内容的网格轨道都声明 <code>minmax(0, …)</code></b>；每个面板 <code>min-height: 0</code> + 自己的 <code>overflow</code>；<code>html</code>/<code>body</code> 用 <code>overflow: clip</code>；<code>html</code> 与 <code>body</code> 上 <code>overflow-wrap: break-word</code></td></tr>
<tr><td><b>I7</b></td><td><b>第三方组件的内部状态由其自己的 API 独占</b>，外壳不得绕过它直接操作其 DOM</td><td>组件的内部控制静默失效：本方案的 Pagefind 模态曾因直接调用 <code>showModal()</code> 而使其自带的关闭按钮毫无反应（§5.9）</td><td>只用组件公开的 <code>open()</code>/<code>close()</code>；把绕过写成测试断言（§13.2）</td></tr>
</table>

<h3>2.1 I1 为什么依赖 pushState</h3>

<p>htmx 的 <code>hx-boost</code> 导航顺序为：<mark>XHR 请求 → <code>pushState</code>(章节 URL) → 内容 swap → 浏览器解析新内容里的相对 URL</mark>。因为 URL 在 swap 之前就已更新，文档基准在解析发生时已指向章节文件所在目录，所以内容里的 <code>../Images/x.png</code>、<code>ch02.xhtml</code>、<code>#fn1</code> 全部自然正确。</p>

<p><b>推论：目录必须保留，只有文件名可以变。</b>这是令牌路径设计的硬约束：</p>

<pre><code>真实路径  /OEBPS/text/ch3.xhtml        目录 /OEBPS/text/
合法令牌  /OEBPS/text/@ch3.xhtml       ← 同目录，✓  ../Images/x.png → /OEBPS/Images/x.png
非法令牌  /OEBPS/@ch3.xhtml            ← 换了目录，✗  ../Images/x.png → /Images/x.png</code></pre>

<p>同理，令牌路径与真实路径之间必须是<b>路径的纯函数且互为双射</b>——因为 404 引导文件工作在任意深度、拿不到任何清单，只能靠字符串变换还原真实路径。</p>

<h3>2.2 I2 的适用范围：凡是会被「重新解析」的都算</h3>

<p>I2 常被理解成「链接要绝对化」，这不够。I2 管的是<b>一切会在文档基准改变后被浏览器重新解析的 URL</b>。v1.3 补进了两类此前漏掉的成员，都来自实测：</p>

<table>
<tr><th>成员</th><th>为什么要重解析</th></tr>
<tr><td>被 htmx 在启动后程序化取用的 URL（<code>fetch</code>、动态 <code>import</code>、<code>@import</code>、<code>htmx.ajax</code>）</td><td>它们求值发生在 <code>pushState</code> 之后，相对写法会解析到章节目录下</td></tr>
<tr><td><b>favicon（<code>&lt;link rel="icon"&gt;</code>）</b></td><td>浏览器在文档 URL 变化后会<b>按当前基准重新解析</b> favicon 的 <code>href</code>。相对写法因此在导航后请求 <code>/OEBPS/text/_epubsite_assets/icon.svg</code> 而 404——并且<b>静默</b>：favicon 404 不报错，只是图标不显示，没人会注意到（§5.3）</td></tr>
</table>

<p>样式表 <code>&lt;link rel="stylesheet"&gt;</code> <b>不必</b>标记：它只在解析期取一次，基准此后变化不影响已加载的样式表。这是规则「按会不会重解析来判」的直接后果，而不是随意豁免。</p>

---

<h2>3. 产物结构</h2>

<h3>3.1 站点根 = EPUB 根</h3>

<p><b>默认假设：一本书就是一个站点。</b>书直接铺在站点根，章节的真实 URL 就是它在书内的路径，不带任何前缀：</p>

<pre><code>https://mybook.surge.sh/OEBPS/text/ch03.xhtml      真实路径
https://mybook.surge.sh/OEBPS/text/@ch03.xhtml     令牌路径</code></pre>

<pre><code>dist/                              ← 站点根 = EPUB 根
├── epubsite.html                  壳（唯一入口，含静态书籍 JSON-LD）        ⟨保留⟩
├── index.html                     仅当书内无同名文件时生成：跳转到 epubsite.html  ⟨保留⟩
├── 404.html                       令牌引导 + 深链接恢复                    ⟨保留⟩
├── publication.json               站点的公开清单                           ⟨保留⟩
├── .epubsite-root                 根标记，供 404.html 探测站点根            ⟨保留⟩
├── _epubsite_assets/              壳的运行期资产                          ⟨保留⟩
│   ├── shell.js                   壳的运行期模块
│   ├── shell.css                  壳样式（含 @layer 声明）
│   ├── htmx.esm.js                vendored htmx（SPA 模式才有）
│   ├── shell-data.json            壳专用数据（SPA 模式才有）
│   ├── icon.svg                   站点图标
│   └── pagefind/                  `--search` 的索引与组件（可选）
├── OEBPS/                         ← 以下全部来自书，逐字节原样
│   ├── package.opf
│   ├── text/ch03.xhtml
│   └── …
└── META-INF/container.xml
</code></pre>

<p><b>为什么 <code>dist/</code> 里的东西和书可以混在一起：</b>因为保留命名空间（§3.2）是一个<b>可判定的前缀集合</b>——<code>epubsite.html</code>、<code>404.html</code>、<code>index.html</code>、<code>publication.json</code>、<code>.epubsite-root</code> 五个文件名，加上 <code>_epubsite_assets/</code>、<code>_hosting/</code> 两个目录前缀。构建期在写盘前检查书里有没有撞上它们，撞上即退出码 4（§3.2）。</p>

<h3>3.2 保留命名空间</h3>

<table>
<tr><th>路径</th><th>用途</th><th>书占用时</th></tr>
<tr><td><code>epubsite.html</code></td><td>壳。可用 <code>--name</code> 改名（但不得为 <code>index.html</code>）</td><td>退出码 4</td></tr>
<tr><td><code>index.html</code></td><td>站点根中转页。仅当书内无同名文件时生成</td><td><b>让位</b>，不生成中转页</td></tr>
<tr><td><code>404.html</code></td><td>令牌引导 + 深链接恢复</td><td>退出码 4</td></tr>
<tr><td><code>publication.json</code></td><td>Web Publication Manifest</td><td>退出码 4</td></tr>
<tr><td><code>.epubsite-root</code></td><td>根标记；404 引导靠它定位站点根（§8.3）</td><td>退出码 4</td></tr>
<tr><td><code>_epubsite_assets/</code></td><td>壳的全部运行期资产（见 §3.1 目录树）</td><td>退出码 4</td></tr>
<tr><td><code>_hosting/</code></td><td>托管规则（<code>--hosting rewrite</code>，尚未实现）</td><td>退出码 4</td></tr>
<tr><td><code>@</code> 开头的文件名</td><td>令牌命名空间（§8.2）。书占用即与令牌路径产生二义</td><td>退出码 4</td></tr>
</table>

<p><code>.epubsite-root</code> 是 v1.2 补进这张表的（E.4）：§8.3 要求探测它，而 v1.1 的表里没有它，书一旦占用该名字，位置无关性就静默失效。</p>

<p><b>检查发生在写盘之前，且检查的是书的条目路径而非磁盘。</b>先写一半再发现冲突，会留下一个既不是书也不是站点的目录。</p>

---

<h2>4. 构建期</h2>

<h3>4.1 流水线</h3>

<pre><code>解析选项 → 保留命名空间检查 → 打开 ZIP
  → 加密检查（encryption.xml → 退出 5）
  → container.xml → OPF → 导航（nav 优先，NCX 回退）→ 各章 &lt;head&gt;
  → 书籍模型 → 结构化数据（JSON-LD + 清单）
  → 固定版式判定 → SPA 判定（--spa && 非固定版式）
  → 逐条抽取书内文件（verbatim）→ 生成壳与资产
  → 零改写校验（§13.1）
  → [--search] 构建检索索引（最后一件事，§4.9）
</code></pre>

<p><code>--dry-run</code> 在前三步之后、写盘之前返回，仍然报告全部诊断。搜索索引<b>必须最后做</b>：它索引的是构建产物，此后写入的任何文件对它都不可见。</p>

<h3>4.2 EPUB 解析</h3>

<p>只用 <code>yauzl</code> 读中央目录，不信任任何未经验证的路径。容器根引用（以 <code>/</code> 开头）<b>翻译</b>为条目路径；ZIP 条目名以 <code>/</code> 开头则是 zip-slip，<b>拒绝</b>。同一个前缀在两者入口处的处置相反，判定必须发生在各自入口（E.7）。</p>

<p>宿主机文件名约束（E.5）：末尾空格与 Windows 保留设备名（<code>CON</code>、<code>NUL</code>、<code>COM1</code>…）无法落盘，且判定<b>不得依赖平台</b>，否则同一本书在两台机器上结论不同。</p>

<h3>4.3 导航提取与 href 解析</h3>

<p>优先 EPUB 3 <code>nav</code> 文档，回退 NCX，都没有则用 spine 合成目录。四条 href 规则覆盖裸片段继承、相对路径、根相对路径与外部 URL。解析时<b>父项 href 必须先于子项解析</b>：游标是文档序的，先解析子项会让每一层嵌套都继承错文件。</p>

<p>页列表（<code>page-list</code>）<b>不解析</b>：分页不是本方案的需求（§1.2、E.10）。</p>

<p>RTL 的「反转」是<b>呈现层</b>职责（E.8）：<code>readingOrder</code> 与每章 <code>position</code> 都派生自 spine 序号，在解析层反转 spine 会同时污染两者，而产物看上去正常——只有读屏与搜索引擎会察觉。</p>

<h3>4.4 章节资产抽取</h3>

<p>每章的 <code>&lt;head&gt;</code> 被解析成槽位数据（外链样式、<code>@import</code>、内联 <code>&lt;style&gt;</code>、<code>body</code> 的 class/dir/lang、<code>&lt;title&gt;</code>、首个 <code>&lt;h1&gt;</code>），写进 <code>shell-data.json</code>，由运行期在导航时逐章应用（§5.4）。</p>

<p><code>url()</code> <b>不重写</b>：改写它需要理解每一处引用的相对基准，而零改写承诺不允许我们猜。外链样式经 <code>@import url(…绝对…) layer(epub)</code> 引入，<code>@import</code> 的 URL 在注入时已锚定到站点根。</p>

<h3>4.5 结构化数据生成</h3>

<p>一个 <code>describe()</code> 同时产出书籍节点、章节节点与清单，避免同一条元数据有三份互相漂移的推导。详见 §7。</p>

<h3>4.6 壳渲染</h3>

<p>标签模板，无模板引擎。壳的 <code>&lt;head&gt;</code> <b>完整服务端渲染</b>：标题、描述、canonical、书籍 JSON-LD 全部静态，所以不执行 JavaScript 的抓取器得到的是一个完整可用的文档。<b>其中 canonical 只对落地页成立</b>——它断言「本文档住在这里」，而这句话对章节是假的，因此读者进入章节后由运行期移除、回到落地页时恢复（§5.4）。</p>

<p>落地页的标记同样服务端渲染，末尾一行是<b>对本项目的致谢</b>：<code>&lt;footer class="epubsite-credit"&gt;Built with &lt;a href="…"&gt;epubsite&lt;/a&gt;&lt;/footer&gt;</code>。它写在 <code>#epubsite-content</code> <b>里面</b>，于是「只属于落地页」是位置的结果而不是一条需要维护的条件：章节打开时整个面板被书的标记替换，致谢随之离开，首页控件把这一段换回来时它也一并回来（§5.7）。从令牌路径或 <code>?p=</code> 直接进入章节的读者从未看到它。它不上 404 引导页，也不上中转页——那两个文件不是壳。</p>

<p>三个属性是「这是阅读器而不是一页链接」的全部依据，各自都有一个看似合理的错误替代：<code>hx-boost="true"</code> 在 <code>&lt;body&gt;</code> 上（唯一零改写地接管书内成百上千个普通链接的办法）、<code>hx-target="#epubsite-content"</code>（覆盖 boost 默认的 <code>&lt;body&gt;</code>；侧边栏能在导航中存活<b>完全</b>靠它——它在目标之外，htmx 从不触碰它）、<code>hx-swap="innerHTML show:top"</code>。</p>

<p><code>--no-spa</code> 不输出这三个属性，也不输出运行期模块，于是同一份标记就是一份普通的多页站点。这不是「降级模式」，而是 SPA 层所增强的基线。</p>

<p><b>固定版式自动降级</b>：<code>pre-paginated</code> 的书无法被壳重排，所以构建把 <code>spa</code> 关闭并在落地页写明原因。假装能重排的结果比诚实说明更差。</p>

<h3>4.7 404 引导与 <code>index.html</code> 中转页</h3>

<p>引导页是 I4 里唯一允许位置无关的产物：它工作在任意部署深度，靠 <code>.epubsite-root</code> 向上探测站点根（§8.3）。中转页把站点根访问转移到壳，并且<b>不留在历史记录里</b>——读者按「后退」应当离开站点，而不是在两页之间摆动。</p>

<h3>4.8 托管规则生成（<code>--hosting</code>）</h3>

<table>
<tr><th>模式</th><th>行为</th></tr>
<tr><td><code>none</code></td><td>只出文件，不生成任何托管配置</td></tr>
<tr><td><code>404</code>（默认）</td><td>生成 <code>404.html</code>。这是令牌协议在 GitHub Pages / Netlify / Cloudflare Pages 上生效的方式</td></tr>
<tr><td><code>rewrite</code> / <code>all</code></td><td><b>未实现</b>：报错桩，退出码 2，消息里写明原因。连带后果见 C.6.1：路径形态的 <code>--base-url</code> 会被校验但对产物不产生任何影响</td></tr>
</table>

<h3>4.9 检索索引构建</h3>

<p>由 <code>--search</code> 启用，是构建的<b>最后一步</b>。三个决定值得记录：</p>

<table>
<tr><th>决定</th><th>理由</th></tr>
<tr><td>索引范围由 <b>spine</b> 派生</td><td>Pagefind 默认递归通吃所有 <code>.html</code>，那会把壳、中转页与 404 引导一并索引——它们是<i>关于</i>书的文档，不是书的内容。排除它们最顺手的工具 <code>data-pagefind-body</code> 被<b>禁用</b>：它是全站开关，放到壳上就等于把每一章从索引里去掉（§5.1）</td></tr>
<tr><td>失败一律<b>警告并继续</b>，退出 0</td><td>站点的其余部分是完整正确的；为一个可选能力让整个产物构建失败，是把可选当成必需（§D.3）</td></tr>
<tr><td>Pagefind <b>不是任何形式的依赖</b></td><td>连可选依赖都不是。它只是被发现的<b>外部工具</b>：显式 <code>--pagefind</code> → 向上找 <code>node_modules/.bin</code> → <code>npx --no-install</code> → <code>npx --yes</code>。发布的包里没有它</td></tr>
</table>

<p>索引在临时工作目录里生成，配置以 <code>pagefind.yml</code> 写入该目录，命令以该目录为 cwd 运行，<b>与调用者的 cwd 隔离</b>。<code>GLOB_LIMIT = 8000</code> 是兜底：书大到让模式串本身不合理时，退化为递归 glob 并发 <code>W_SEARCH_GLOB_FALLBACK</code>，而不是拼出一个几兆的路径列表。</p>

---

<h2>5. 运行期</h2>

<h3>5.1 壳结构</h3>

<pre><code>&lt;body hx-boost="true" hx-target="#epubsite-content" hx-swap="innerHTML show:top" hx-indicator="#epubsite-progress"&gt;
  &lt;a class="epubsite-skip-link" data-shell&gt;          ← 跳过导航，名字必须带壳文件名（§5.2）
  &lt;nav id="epubsite-toc" aria-label="Table of contents"&gt;   侧边栏（面板 1）
  &lt;div id="epubsite-frame"&gt;
    &lt;header id="epubsite-toolbar"&gt;                   ← 目录开关（符号）/ 首页 / 书名 / 上一页 / 下一页 / 搜索 / 折叠 / 分享 / 进度
    &lt;main id="epubsite-content" tabindex="-1" aria-live="polite"&gt;   内容（面板 2；落地页末尾为致谢行）
  &lt;/div&gt;
&lt;/body&gt;</code></pre>

<p><b>壳输出的每一个类名与 id 都带 <code>epubsite-</code> 前缀</b>（§5.13）。这不是整理癖：这些选择器与书的标记在同一个文档里求值，一个通用的名字（<code>#toc</code>、<code>.toc-row</code>、<code>.notice</code>）就是一条等着被书的样式表撞上的规则，两个方向都错。</p>

<p><code>#epubsite-content</code> 是唯一被交换的节点；<code>#epubsite-toc</code> 与 <code>#epubsite-toolbar</code> 都在它之外，这是侧边栏 DOM 节点引用不变的全部原因（G3）。<b>落地页末尾的致谢行也在它里面，因此共享同一命运</b>：它是落地页的一部分，不是阅读器永久 chrome 的一部分。</p>

<p><strong>禁止在壳的任何元素上加 <code>data-pagefind-body</code></strong>。它是全站开关：标在壳上，索引里就只剩下壳。</p>

<h3>5.2 URL 与基准机制</h3>

<p>站点根在启动时读取一次并<b>冻结</b>（<code>SITE_ROOT</code>），来源是 <code>&lt;html data-site-root&gt;</code>，缺省为 <code>.</code>。冻结是关键：导航会改变文档基准，如果 <code>SITE_ROOT</code> 是「当前基准的某处」，它就会在每次导航后漂移，而 I2 要求它是一个不动点。</p>

<p>跳过链接在 SPA 模式下必须写明壳文件名：<code>pushState</code> 之后裸 <code>#epubsite-content</code> 会对着章节目录解析，把读者带离阅读器。</p>

<h3>5.3 壳自有链接绝对化（I2）</h3>

<p>两条互补路径，缺一不可：</p>

<ol>
<li><b>DOM 属性</b>：凡是带 <code>data-shell</code> 且有 <code>href</code> 的元素，启动时一次性绝对化（<code>data-abs</code> 保证幂等，因此壳的 DOM 变化后可以再跑一次）。用 <code>setAttribute</code> 而不是 <code>a.href =</code>，让内容属性与 IDL 属性保持同步。</li>
<li><b>非属性引用点</b>：<code>fetch</code>、动态 <code>import</code>、<code>@import</code>、<code>htmx.ajax</code> 在各自出现处直接 <code>new URL(…, SITE_ROOT)</code>。给它们加标记没有意义——标记是给「浏览器会读属性」这件事用的。</li>
</ol>

<p>标在 <code>data-shell</code> 上的选择本身有理由：用选择器（如 <code>#epubsite-toc a</code>）挑选会<b>静默漏掉</b>下一个被加进壳的链接，而失败只在导航之后、在没人测的页面上出现。</p>

<p><b>favicon 属于第 1 类</b>（§2.2）：它是 DOM 属性，而且会被重新解析。</p>

<p><b>章节的子资源同样要绝对化，但时机不同。</b>图片、音视频与 <code>srcset</code> 的 URL 在内容被交换进来的那一刻，按<b>当时的</b>文档基准钉成绝对地址（§5.4 的 <code>afterSwap</code>）。触发原因不是导航本身，而是 htmx 的历史快照：它把上一章保留为 HTML，并在地址栏已经移到新章节<b>之后</b>才把这段标记重新插回文档，于是 <code>../Images/pic.png</code> 会按新章节的目录再解析一次，变成一个没人看见的 404。只要标记里已经是绝对地址，任何一次重新解析都得到同一个 URL。章节内部的链接<b>不</b>做这件事：它们只有被点击时才会请求，而绝对化会改变阅读器自身导航所比较的东西。</p>

<h3>5.4 章节资产同步（head 槽位）</h3>

<p><code>syncChapter()</code> 一次做完六件事——样式、<b>落地页的 canonical 链接</b>、<b>工具栏上一页/下一页的目标</b>、<code>body</code> 属性、侧边栏高亮、文档标题——因为它们由同一个 key 驱动，拆成多个监听器就是它们开始互相漂移的方式：一个在 <code>afterSwap</code> 触发、另一个在 <code>afterSettle</code>，页面会有若干帧停在一个没人设计过的状态里。翻页控件排在章节/落地页分支<b>之前</b>，因为落地页也有它的状态：「下一页」是读者不进侧边栏也能开始读这本书的方式（§5.7）。</p>

<p>为什么要同步 <code>body</code> 属性：htmx 交换的是章节的 <b>body 内容</b>，不是它的 <code>&lt;body&gt;</code> 元素，所以 <code>class</code>、<code>dir</code>、<code>lang</code> 会静默丢失。一本在 body 上写 <code>class="calibre"</code> 的书会在第二章丢掉它、在第一章保留它——这类缺陷会长时间伪装成样式问题。</p>

<p>回到落地页时必须<b>清除</b>书的样式，否则落地页会用上一章的字体重排。</p>

<p><b>canonical 槽位是其中唯一一个必须在两个方向上都正确的槽位。</b>进入章节时它必须消失：那个标签描述的是落地页，而读者此刻看的是章节，留着它就等于宣称每一章都是落地页的副本——canonical 能说出的最伤的一句假话。回到落地页时它必须回来：只删不还的实现能通过「进入章节」的检查，却会把标签永久留在删除状态，而读者按「后退」时<b>没有任何东西</b>会重新断言 <code>&lt;head&gt;</code> 的状态（htmx 的历史缓存只存 body、标题与滚动位置）。恢复的是<b>原节点本身、插回它当时的前一个后继兄弟之前</b>，而不是重新创建一个再追加到 <code>&lt;head&gt;</code> 末尾：后者会让头部结构随运行期槽位的增减而漂移，而前者还原的正是构建期写下的那份结构。</p>

<h3>5.5 样式与级联层</h3>

<p><code>shell.css</code> 的第一行 <code>@layer shell-invariants, epub, shell;</code> 是承重的，不是装饰。它固定整个文档的层序，于是书贡献的每一条规则（运行期注入时都裹在 <code>@layer epub</code> 里）都输给壳的每一条规则，<b>与选择器特异性和源序无关</b>。</p>

<p>但层序只解决<b>冲突</b>。壳没声明的属性，书仍然生效——这是 I6 那类缺陷的温床：书若在某处设了 <code>white-space</code>，壳自有的元素也会被影响，因为壳没表态。规则：<b>决定壳自身布局的属性，壳必须自己声明</b>（§5.10）。这条规则有一个真实的反例，值得把数字写下来：Heydon Pickering 的 <i>Every Layout</i> 在 <code>@media (min-width: 800px) { body { max-inline-size: 68ch } }</code> 里给 <code>body</code> 设了壳从未声明过的 <code>max-inline-size</code>，于是 1038px 的两栏视口被裁成 638px 的一栏，右边 400px 是空白。</p>

<p><b><code>!important</code> 的层序是反的，所以看守盒子要另开一层。</b>上面的顺序对<b>普通</b>声明成立；对 <code>!important</code> 声明，<b>越早的层越强</b>，未分层的 <code>!important</code> 反而最弱（未分层的<b>普通</b>声明则最强，两者方向相反）。也就是说，写在 <code>@layer shell</code> 里的 <code>!important</code> 会输给书在 <code>@layer epub</code> 里的 <code>!important</code>——「壳用 <code>!important</code> 守住 <code>body</code>」这件事在 <code>shell</code> 层里做不到。因此 <code>shell-invariants</code> 排在 <code>epub</code> 之前，只放 <code>&lt;html&gt;</code> 与 <code>&lt;body&gt;</code> 自身盒子的属性：对普通声明它是最弱的层，<b>所以这一层里每一条声明都必须带 <code>!important</code></b>（漏一条就等于把该属性让给书，而错误是静默的）；对重要声明它最强，书的任何 <code>!important</code> 都盖不掉。规则由 <code>test/unit/shell-invariants.test.ts</code> 守着。</p>

<p><b>层的成员可以换，层序不变。</b>运行期注入到 <code>@layer epub</code> 的那一份，在 <code>--content-style reader</code> 下就是阅读器自己的排版默认值而不是书的样式表（§5.14）。这不是新开一层，而是同一个槽位换内容：§5.10 的布局不变量仍然压在它上面，否则「读者自己的排版」会成为一种能撑开侧边栏的力量。</p>

<h3>5.6 章节 JSON-LD 的注入</h3>

<p>运行期只注入<b>章节</b>节点（带 <code>data-epub-ld</code> 标记），书籍节点是壳 <code>&lt;head&gt;</code> 里的静态内容、不带标记，因此永远不会被移除。这是两层一图能同时服务「执行 JS」与「不执行 JS」两批消费者的原因。</p>

<p>落地页的 canonical 链接是第二个带标记的 head 槽位，标记为 <code>data-epub-canonical</code>（§5.4）。标记的含义与上面一致：这个节点归运行期管。差别在于它是唯一一个<b>必须被移除</b>才算正确的静态标签——其余槽位都是「按需注入」。</p>

<h3>5.7 导航交互</h3>

<p><code>hx-boost</code> 接管链接，两个<b>刻意</b>的例外：</p>

<ul>
<li><b>同章节内的片段链接</b>：htmx 的 <code>shouldCancel</code> 会取消任何原始 href 不匹配 <code>/^#.+/</code> 的链接的默认行为，所以这类链接必须由我们<b>自己执行跳转</b>（<code>window.location.hash</code> + scroll），否则读者点了目录项却什么也不会发生。</li>
<li><b>外部链接</b>：标 <code>hx-boost="false"</code>。没有这个退出开关，boost 会拦截点击、<code>selfRequestsOnly</code> 会拒绝请求，链接彻底失效——比不 boost 更糟。</li>
<li><b>上一页 / 下一页</b>：标 <code>hx-boost="false"</code>，由运行期用 <code>htmx.ajax</code> 自己发起交换。它们是壳里唯二 <code>href</code> 随章节改变的链接，而 boost 在处理节点时只读一次地址——这两个事实放在一起曾让翻页<b>静默失效</b>，完整记录在 §5.12，实现见 <code>runtime/pager.ts</code>。</li>
</ul>

<p><b>翻页走的是阅读序列，不是侧边栏。</b>两者本就不同（§7.5、E.11）：侧边栏展示的是书自己的目录，而翻页走 <code>shell-data.json</code> 的 <code>readingOrder</code>——&#8203;spine 的 <code>linear</code> 项，也就是 <code>publication.json</code> 里同一个名字的字段。因此一本把封面或导航文档标为 <code>linear="no"</code> 的书不会被翻进去。查找只有一条规则：在序列里找不到当前位置（落地页、未知路径、以及那些 <code>linear="no"</code> 的文档）就当作「在序列之前」——后退无处可去，「下一页」指向第一章。落地页因此不需要任何特例。</p>

<p><b>没有目标时控件留在原地并变灰</b>（<code>aria-disabled</code> + 去掉 <code>href</code>），不隐藏也不重排：工具栏在书的开头和结尾处跳动，比一个暂时不可用的按钮更让人困惑。去掉 <code>href</code> 是实话——一个无处可去的链接不是链接，因此没有可激活的东西，中键也不会打开什么；<code>role="link"</code> 与保留的 <code>tabindex</code> 让它在辅助技术里仍然被读成「上一章，不可用」，而不是默默从 Tab 顺序里消失。</p>

<p><b>返回落地页的控件</b>是壳里唯一一个 href 指向壳自身的链接，它靠两个属性成立。<code>data-shell</code> 让它在 <code>pushState</code> 之后仍指向站点根（§5.3）——相对写法会指向章节目录，而 §8.2 的引导页<b>不会</b>救它，因为那里只重定向 <code>@</code> 形状的路径。<code>hx-select="#epubsite-content &gt; *"</code> 把它变成一次普通的交换请求：落地页不是片段，它就是壳文档，所以增强导航请求回来的是一整份壳；而 htmx 的选择器交出的是<b>匹配到的节点本身</b>，于是选中 <code>#epubsite-content</code> 会把内容面板套进它自己（重复 id、两个侧边栏），选中它的<b>子节点</b>才是「把面板内容换成落地页」。目的地状态全部由 §5.4 的同一个同步负责：样式、章节 JSON-LD、<code>body</code> 属性、侧边栏高亮、canonical 一起切换；文档标题由 htmx 从响应的 <code>&lt;title&gt;</code> 恢复；滚动位置由上面的 <code>afterSettle</code> 归零。</p>

<h3>5.8 分享</h3>

<p>把当前章节转成<b>令牌路径</b>放进剪贴板。令牌路径在产物里只出现两处：剪贴板，以及<b>运行期注入的章节节点的 <code>url</code></b>（§7.3）。除此之外它不在 <code>readingOrder</code> 里、不在 canonical 里、不在 Open Graph 里、也不在地址栏里。</p>

<p>这两处看着像多留了一道口子，其实区分是必要的：<b>canonical 断言「这才是这一章的家」，而 <code>url</code> 里的一条只断言「也可以从这里到达」。</b>前者在默认托管模式下是假的——那个地址返回 404；后者是真的——§8.2 的 404 引导确实能把读者送到这一章。把两句话当成同一句话，才会得出「令牌路径应当被彻底排除」的结论。<b>本版把这条原则推到底：章节在阅读器里根本不写 canonical</b>——不只否决令牌地址，连真实地址也不写（§5.4、§8.5）。读者是壳，壳自己的地址是落地页；替章节断言「它住在这里」本来就是章节自己的文件更有资格做的事。</p>

<p>同一个 404 也解释了为什么它<b>不</b>进静态的 <code>book.hasPart</code>：那份引用是给不执行 JS 的抓取器准备的（§7.2），而令牌地址恰恰只有执行 JS 才走得到。两件事的受众不重叠，因此可以各取所需而不矛盾。</p>

<p>落地页上没有章节可令牌化，于是复制<b>阅读器自己的地址</b>——「这是这本书」。按钮<b>永不禁用</b>：一个首次使用时什么都不做的控件，读起来就是一个坏掉的控件。片段被保留，因为分享一条脚注引用就应该落到那条脚注上。</p>

<p><b>结果的反馈写在一个状态元素里，不画在按钮上。</b>按钮的内容就是那个符号，往里写文字等于删掉图标；而把气泡画成按钮的 <code>::after</code> 在这里也做不到——工具栏的块轴是裁剪的（§5.10：它要能横向滚动），气泡定在工具栏盒子之外就会被切掉，读者什么也看不到（F.19）。因此消息落在 <code>#epubsite-flash</code> 上：它是 <code>&lt;body&gt;</code> 的子元素、用 <code>position: fixed</code> 锚在工具栏下方、带 <code>role="status"</code>，既逃出了裁剪，也变成一次真正的朗读——按钮是符号，结果本来就是这个控件唯一能说出的东西。元素在构建期就存在且为空，只在运行期被<b>更新</b>：一个在填充的同一刻才进入文档的实时区域不会被读出。1.5 秒后它清空自己。</p>

<h3>5.9 检索运行期</h3>

<p>按需加载：首次打开才取 Pagefind 的组件包（约 250 KB），大多数读者从不搜索。三个决定：</p>

<table>
<tr><th>决定</th><th>理由</th></tr>
<tr><td><b>模态的生命周期交给组件，用它的 <code>open()</code>/<code>close()</code></b></td><td>I7。<code>&lt;pagefind-modal&gt;</code> 有自己的 <code>_isOpen</code> 状态；直接对内部的 <code>&lt;dialog&gt;</code> 调 <code>showModal()</code> 会打开对话框却让标志仍为 <code>false</code>，于是组件认为自己已关闭，<b>它自己渲染、自己标注「close」的关闭按钮点击后毫无反应</b>。必须 <code>modal.open()</code>，那个标志才会被设置</td></tr>
<tr><td><b>关闭按钮在所有宽度都显示</b></td><td>组件默认在 640px 以上隐藏它（假定桌面读者会按 Esc）。一个唯一的出口是「没人告诉过你的某个键」的模态是个陷阱，而且触屏笔记本就是桌面宽度。覆盖需要 <code>!important</code>：Pagefind 的样式表是<b>非分层</b>注入的，而非分层的普通声明胜过一切分层声明——<code>@layer shell</code> 里的任何东西都压不住它</td></tr>
<tr><td><b>结果点击在捕获阶段拦截，并用 <code>composedPath()</code></b></td><td>结果指向章节的真实路径，交给浏览器就等于把读者丢到一个没有侧边栏的裸页面上——正是 §8 要防的失败，从一个没人看守的门进来。用 <code>composedPath()</code> 是因为组件在 shadow root 里渲染结果，普通 <code>closest('a')</code> 什么也看不到</td></tr>
</table>

<p>组件样式表以<b>非分层</b> <code>&lt;link&gt;</code> 注入，因此按层序压过 <code>layer(epub)</code> 的每一条规则。404 引导<b>永不</b>加载 Pagefind（§D.2）。</p>

<h3>5.10 布局与滚动（I6）</h3>

<p>壳是一个<b>两面板视口</b>：<code>#epubsite-toc</code> 与 <code>#epubsite-content</code> 各自滚动，文档本身永不滚动。这组不变量在实现中逐条以缺陷的形式暴露过，所以每条都同时写出它防的是什么。</p>

<table>
<tr><th>构造</th><th>防的是什么</th></tr>
<tr><td><b>每条承载内容的网格轨道都声明 <code>minmax(0, …)</code></b>：<code>body</code> 的行与列、<code>#epubsite-frame</code> 的列与行</td><td><code>1fr</code>（以及隐式 <code>auto</code>）轨道的下限是内容，不是 0。于是一章长文会把行撑到章节高度、<code>1fr</code> 没有余量可分、<code>overflow: auto</code> 永不生效，整个页面变成一张三万像素的长纸。<code>minmax(0, …)</code> 两次打断这个循环：轨道就是容器的高度，显式 <code>0</code> 下限让内容无法把它吹大。<b>这一条在四个不同位置各错过一次</b>，最后一次的元凶是工具栏里不换行的 flex 项把列撑到 511px（视口 500px），于是内容区的右内边距——读者的整个右边距——被推到屏幕之外</td></tr>
<tr><td>每个面板 <code>min-height: 0</code> + 自己的 <code>overflow</code></td><td>网格项的最小尺寸是内容，不声明 <code>0</code> 它就会长大而不是滚动</td></tr>
<tr><td><code>html</code>/<code>body</code> 用 <code>overflow: clip</code></td><td><code>overflow: hidden</code> <b>仍然是滚动容器</b>：<code>scrollIntoView</code> 与 htmx 的 <code>show:top</code> 依然能滚动它。工具栏正是这样滑到视口上方 51px 处的——滚章节把整个 <code>body</code> 滚了，工具栏跟着走。<code>clip</code> 根本不创建滚动容器</td></tr>
<tr><td><code>html</code> 上 <code>overflow-wrap: break-word</code>（可继承，<code>body</code> 上再声明一次）</td><td>CSS 只在空格与连字符处断行，<b>不在 <code>.</code>、<code>_</code>、<code>/</code> 处断</b>。于是 <code>spec.add_development_dependency</code>（侧边栏里的方法名）与 <code>/home/someuser/.local/share/…/example.rb</code>（正文里的路径）都是<b>原子词</b>，固定宽的列对此只有一条出路：长出横向滚动条。用 <code>break-word</code> 而非 <code>anywhere</code>：前者只在原本会溢出时才断，且不改变固有尺寸计算，表格与浮动仍按书的本意度量。在 <code>body</code> 上重复一次，因为继承只是兜底：书的一条 <code>body { overflow-wrap: normal }</code> 是对<b>这个元素</b>的声明，会盖过继承来的值，与它在哪一层无关</td></tr>
<tr><td><b><code>&lt;html&gt;</code>/<code>&lt;body&gt;</code> 的盒子整组声明在最早的层 <code>shell-invariants</code> 里，且每条都带 <code>!important</code></b></td><td>层序解决冲突，但解决不了壳没表态的属性：<i>Every Layout</i> 的 <code>@media (min-width: 800px) { body { max-inline-size: 68ch } }</code> 不需要赢过任何东西就能生效，实测把 1038px 的两栏视口裁成 638px，右边 400px 是空白。而 <code>!important</code> 的层序与普通声明相反，<code>shell</code> 层里的 <code>!important</code> 输给 <code>epub</code> 层里的 <code>!important</code>，所以守卫只能写在 <code>epub</code> 之前的层（§5.5）。这一层里漏一个 <code>!important</code> 就等于把该属性让给书，因此由 <code>test/unit/shell-invariants.test.ts</code> 逐条检查；窄屏的单栏覆盖也必须留在同一层里，否则它会输给本层的两栏基础规则</td></tr>
<tr><td><code>--shell-toolbar-height</code> 单一令牌，同时驱动工具栏高度与抽屉的上边距</td><td>见 §5.11：两处需要同一个数，而它们一旦漂移，抽屉就会盖住工具栏</td></tr>
<tr><td><b>工具栏横向可滚</b>：<code>overflow-x: auto</code>，配一条细滚动条；块轴 <code>overflow-y: hidden</code></td><td><b>溢出必须可恢复</b>，与抽屉那条同源：控件画在容器之外就是够不着。这不是假想——控件尺寸用 <code>rem</code>，于是在手机宽度配一个大号默认字体的机器上，一整行就超出容器，而书名此时早就不再收缩（它已经缩到 0）。块轴不滚是因为这一行按设计只有一行；<code>clip</code> 在这里表达不出意图——只要行内轴在滚，引擎就把 <code>clip</code> 算成 <code>hidden</code>（实测），而这是安全的，因为壳里每一处 <code>scrollIntoView</code> 与 <code>show:top</code> 都指向面板，从不指向工具栏控件。细滚动条是承重的，不是装饰：它保证滚动条自身待在<code>--shell-toolbar-height</code> 这个预算里，不会把按钮裁掉</td></tr>
</table>

<p><b>内容区允许横向滚动，但只在它已恰好等于视口宽度之后。</b>此时右内边距是稳定的右边距，少数真正更宽的行（设置了 <code>white-space: pre</code> 的代码）可以滚动而不是被裁掉。</p>

<p><b>不要枚举「哪些东西可能很宽」。</b>曾经为了让内容区不横向滚动，把溢出交给 <code>pre, table</code> 自行处理。这个列表只活了一本书：Apress 把代码放在 <code>&lt;div class="ProgramCode"&gt;</code> 里，于是长代码行变得<b>够不着</b>。手工维护的「可能是宽的东西」清单永远不完整，而读不到一行的结尾比一条滚动条更糟。</p>

<h3>5.11 窄屏抽屉</h3>

<p>窄屏下侧边栏变成覆盖层，由工具栏上的一个按钮开关。该按钮在宽屏下不显示（那里侧边栏常驻），在窄屏下是一个<b>符号</b>而不是文字「Contents」——它的可及名称在 <code>aria-label</code> 上（§11.1）。</p>

<p><b>不变量：覆盖层不得盖住开关它的那个控件。</b>抽屉最初占满整个视口高度，于是打开它就盖住了打开它的那个按钮——唯一的出路是刷新页面。修法是几何的，不是加一个控件：抽屉从工具栏<b>下方</b>开始，开关因此始终可点，同一个按钮负责开也负责关。一个控件、一个布尔量，两者不可能互相矛盾。</p>

<p>这要求工具栏的高度<b>精确</b>而非近似，所以 <code>--shell-toolbar-height</code> 声明一次，同时驱动 <code>#epubsite-toolbar</code> 的 <code>height</code>（配 <code>box-sizing: border-box</code>）与抽屉的 <code>inset-block-start</code>。</p>

<p>状态放在 <code>&lt;html&gt;</code> 的 <code>data-drawer-open</code> 上：一个属性要同步的东西只有一件，样式表可以在任意断点响应它而 JavaScript 无需知道布局，<code>aria-expanded</code> 可以从它派生而不是另行跟踪。注意 <code>aria-expanded</code> 是<b>字符串</b>：<code>setAttribute(name, false)</code> 会写入字面量 "false"，辅助技术读成<i>已展开</i>，与意图完全相反。</p>

<p><b>验收必须用命中测试。</b><code>toBeVisible()</code> 在被面板盖住的按钮上照样通过。真正的断言是「在按钮中心点做命中测试，结果是这个按钮」——这也正是浏览器在读者点击时做的事。</p>

<p><b>样式陷阱，必须记下：</b>目录开关与其余符号控件共用一组样式，而那组选择器是两个 id 宽（<code>#epubsite-toolbar #…</code>，为了压过 <code>#epubsite-toolbar button</code>）。因此 <code>#epubsite-toc-toggle</code> 的 <code>display: none</code>（宽屏）与窄屏下的 <code>display: inline-flex</code> 也必须写成两个 id，否则它们会<b>输给那一组</b>，开关会在所有宽屏下现形——一个只在把新控件加进那组时才出现的缺陷，与加进去的那行规则看起来毫无关系。<b>前缀不改变这条规则</b>：宽度是两个 id 还是一对 id，与它们叫什么名字无关（§5.13）</p>

<h3>5.12 决策记录：<code>href</code> 会变的链接不能只靠 boost</h3>

<p>这一节记录一次<b>实际发生过的失败</b>，因为它的形状值得记住：一个属性看起来完全正确的控件，按下去什么也不发生，而且哪里都不报错。</p>

<p><b>失败。</b>上一页/下一页是壳里唯二 <code>href</code> 随章节改变的链接（§5.7）：运行期在每次章节同步时改写它们，指向当前章的邻居。它们原本与其他链接一样交给 <code>hx-boost</code>。结果：<b>第一次点击正常，之后每一次点击都毫无反应</b>——浏览器地址不变、内容不变、控制台为空。</p>

<p><b>机制。</b>htmx 的 <code>boostElement</code> 是在<b>处理节点时</b>读一次地址并把它闭包进点击处理器（<code>path = getRawAttribute(elt, 'href')</code>），此后不再看属性。于是一次 boosted 点击请求的是「这个链接第一次被 htmx 看到时指向的那一章」。而 §5.7 的同路径短接又会把「请求当前地址」的点击取消——两件事各自都对，合起来就是一次静默的空操作：地址变了（所以看起来是对的）、请求发出了（所以网络面板有痕迹）、然后被取消（所以什么都没发生）。</p>

<table>
<tr><th>修法</th><th>为什么是这一条</th></tr>
<tr><td>两个控件标 <code>hx-boost="false"</code></td><td>让 htmx 不再接管它们，而把 <code>href</code> 留给浏览器。这不是放弃：中键、新标签页、复制链接、以及 htmx 从未到达时的降级，靠的都是这个属性——它也是这个控件选 <code>&lt;a&gt;</code> 而不是 <code>&lt;button&gt;</code> 的全部理由</td></tr>
<tr><td>运行期用 <code>htmx.ajax</code> 发起交换（<code>runtime/pager.ts</code>）</td><td>与入口协议（§8.2）同一个公开 API。<b>路径是参数而不是属性</b>，所以没有任何可被缓存的东西；目标与交换规格与 <code>body</code> 上的 boost 属性逐字一致（<code>#epubsite-content</code>、<code>innerHTML show:top</code>）</td></tr>
<tr><td>传 <code>push: href</code></td><td>非 boost 元素不会自己压历史，不传就只是地址栏不动。htmx 的 <code>push</code> 收的是<b>要压入的地址</b>而不是布尔量（传 <code>true</code> 会压入字面量 <code>/true</code>——这个坑已经踩过一次，见 <code>Htmx.ajax</code> 的注释）</td></tr>
<tr><td>传 <code>source</code>（控件本身）</td><td>请求的「来源元素」决定继承属性从哪里解析：<code>hx-indicator</code> 在 <code>&lt;body&gt;</code> 上，不传就变成一次没有「Loading…」的慢请求。它同时让 <code>htmx:beforeRequest</code> 在控件上触发，于是同路径短接对翻页依然生效（正好也是我们想要的：连点两下不会重复请求刚到达的那一章）</td></tr>
</table>

<p><b>推广成一条规则（与 §6.4 同类）：</b>壳里任何 <b><code>href</code> 随状态改变</b>的链接都不能交给 boost——不是 boost 有问题，而是它<b>有意</b>把 URL 的决定权放在处理时刻，那正是普通链接想要的（不重复解析），也恰好是这类控件不想要的。<b>需要 htmx 在点击的那一刻读地址，就自己发起请求；属性不变就继续交给 boost。</b></p>

<p><b>三个探测器钉住它，各钉一处：</b>集成测试断言两个控件带 <code>hx-boost="false"</code>（下一次「顺手删掉这个属性」的改动会在这里变红，而且红得清楚）；e2e 用<b>真点击</b>沿 <code>location.pathname</code> 走完 spine 并跨过侧边栏没列出的那一章——这是唯一的「点击真的到了下一章」的证据；两端变灰后仍留在原地、仍可被读到，钉住的是不可用状态而不是导航本身（§13.2）。</p>

---

<h3>5.13 决策：壳的类名与 id 命名空间</h3>

<p>壳输出的一切类名与 id 都以 <code>epubsite-</code> 开头（§5.1），这不是整理癖。章内容是被交换进壳的<b>同一个文档</b>里的，而书的样式表在章节显示期间也活着（§5.4），于是「壳的选择器」与「书的标记」在同一棵树上求值——两个方向都会出事：</p>

<table>
<tr><th>方向</th><th>本该发生的</th><th>实际发生的</th></tr>
<tr><td>书的规则打到壳</td><td>书只该管自己的内容</td><td>书里一句 <code>#toc { display: none }</code> 会让<b>侧边栏消失</b>。更糟的是窄屏：壳自己的 <code>#toc</code> 规则是 <code>position: fixed</code> 的抽屉（§5.11），于是书里一个普通的 <code>&lt;nav id="toc"&gt;</code> 会在读者屏幕上变成一块浮动的覆盖层——书自己的目录被阅读器的样式改造成了阅读器的控件</td></tr>
<tr><td>壳的规则打到书</td><td>壳只该管自己的 chrome</td><td>壳的 <code>.notice</code> 与 <code>.credit</code> 是落地页自己的类，而书里同样叫 <code>.notice</code> 的告示块会拿到壳的左边框与底色。方向是壳赢，因为壳在更强的层里（§5.5）——所以这不是「书用错了类名」，是<b>壳越界了</b></td></tr>
</table>

<p>修法只能是换词。加前缀是能做的最小动作：书的规则再也命不中壳，壳的规则再也命不中书，而结构、源序、层序一处不动。</p>

<p><b>四条必须一起记住的细节：</b></p>

<ul>
<li><b>id 保持 id，不改成 class。</b>符号控件那一组的宽度是两个 id，正是为了压过 <code>#epubsite-toolbar button</code>（id + 类型，§5.11）。换成类选择器会输给它，开关会在所有宽屏下现形——前缀改变的是名字，不是宽度，把 <code>#epubsite-toolbar</code> 写成一个类会静默推翻 §5.11 那条陷阱记录的修法。</li>
<li><b>裸类型选择器的历史规模不变。</b><code>#epubsite-landmarks h2</code> 与 <code>#epubsite-toc a</code> 仍然是「id + 类型」，与重命名前一样。</li>
<li><b><code>data-*</code> 标记不动。</b><code>data-shell</code>、<code>data-key</code>、<code>data-toc-branch</code>、<code>data-collapsed</code>、<code>data-drawer-open</code> 是属性而非类，书的样式表几乎不可能按它们选择；而 <code>data-shell</code> 是 §5.3 的承重标记，改名的收益是零、风险是漏改一处。</li>
<li><b>别人的名字一个都不碰。</b><code>.htmx-indicator</code>/<code>.htmx-request</code> 是 htmx 按名字找元素的开关，<code>.pf-modal-close</code> 与 <code>.pagefind-ui__*</code> 属于 Pagefind 组件（§5.9、I7）。前缀规则只管我们输出的名字。</li>
</ul>

<p><b>这条规则由测试守着，而不是由记忆守着。</b>单元测试读 <code>shell.css</code>，断言其中每一个类与 id 选择器都带前缀；例外白名单里只有上面两个第三方名字，并且要求它们确实出现在文件里——白名单一旦能悄悄加人，它就会变成垃圾桶。集成测试读构建出的壳，断言每个 <code>class</code>/<code>id</code> 属性里的记号都带前缀，并断言壳自己属性中引用的每个 id（<code>hx-target</code>、<code>hx-indicator</code>、<code>hx-select</code>、<code>aria-controls</code>）都真的存在于那份文档里——后者正是重命名最容易漏掉的一处。e2e 里另有一本<b>专门敌对的书</b>：它的样式表写着上面那些通用名字并配 <code>display: none</code>，断言壳的面板、侧边栏与工具栏全都还在；同一份样式表对书自己的元素仍然生效，那是「样式表确实加载了」的对照，没有它，「什么都没被藏起来」也可能只是「什么都没加载」。</p>

<p><b>已知的残留：类型选择器不在这条规则的射程内。</b>书的 <code>nav { display: none }</code> 仍会让侧边栏消失，因为层序只解决<b>冲突</b>，而壳没为 <code>#epubsite-toc</code> 声明过 <code>display</code>（§5.5）。修法是另一条规则——壳为自己 chrome 的每个元素声明决定其布局的属性——与命名无关，因此记进附录 F 的未决项，而不是混进这一条。</p>

<h3>5.14 决策：阅读器自己的内容样式（<code>--content-style</code>）</h3>

<p>默认是 <code>book</code>：书保留自己的样式表，壳按 §5.4 把它们注入 <code>&lt;head&gt;</code>。<code>reader</code> 则相反——书自己的样式表<b>不注入</b>，运行期改为注入阅读器自带的一张排版默认样式表。这是 §1.2 的第二处例外，也是唯一一处由选项开启的例外。</p>

<p><b>它不碰书的文件。</b>零改写（G2、§13.1）说的是站点的条目集合与书的中央目录一致、每个文件字节数相同；换不换样式表是<b>阅读器呈现</b>的事，靠的是不注入，而不是改写。因此 <code>reader</code> 模式下书的内容文件仍然一字未改，直接打开任何章节（裸页面）看到的仍是书自己的排版——那条路径上没有壳，也就没有这张表。</p>

<p><b>它不改变层序。</b>阅读器那张表注入的仍是 <code>@layer epub</code> 里的一个槽位（§5.4、§5.5），因此 §5.10 的布局不变量——面板量度、媒体的 <code>max-width: 100%</code>、I6 的断行——照旧压得住它。这是刻意的边界：读者自己的排版默认值不该有能力撑开侧边栏，或把图顶出列外。</p>

<p><b>替换发生在构建期，运行期只有一个槽位。</b><code>shell-data.json</code> 里 <code>readerStyles</code> 存在时，每章的 <code>headStyles</code> 是三个空数组（A.2）；运行期照旧把「本槽位的样式」注入 <code>&lt;head&gt;</code>，只是内容换成了阅读器那一张。两个好处：运行期没有模式分支，且书的 <code>&lt;style&gt;</code> 正文不再随产物传输。槽位顺序也写下来了——阅读器的表排在书的前面——因为同一个层里后写的赢，于是「默认铺在书之下、由书细化」这种将来可能的模式只需要改构建期一处。</p>

<p><b>回到落地页时它和书的样式一起被移除</b>（§5.4）：落地页用的是壳自己的排版，不该带着一本书的正文样式。</p>

<p><b>无处可用时整个构建失败</b>（退出码 2，§9.2），理由与上一条同源：这张表要由壳来应用，而 <code>--no-spa</code> 与固定版式书（§12）都让章节回到「书自己的文件」这条路上，此时这条选项只能被无视——悄悄产出一个无视了用户明确要求的站点，正是 §9 反复拒绝的那类失败。<b>消息里写清是哪一种情形</b>：一个是用户自己选的（<code>--no-spa</code>），一个是书决定的（<code>rendition:layout=pre-paginated</code>）。</p>

<p><b>它只管样式表，不管书的标记。</b>书里写成 <code>style="…"</code> 的属性、以及 <code>align</code>/<code>bgcolor</code>/<code>width</code> 这类表现型属性是标记的一部分，零改写不允许我们动它们，因此这条选项的承诺精确到「书的样式表不被注入」。代价明说：一本大量使用行内样式的书，在深色主题下仍可能带着自己的颜色。</p>

<p><b>落地页不为此加提示。</b>§12 的落地页提示是给「书逼我们降级」这类情形用的；这条选项是出版方自己的选择，读者不需要被通知。</p>

<h3>5.15 章节是 XHTML：两处 HTML 解析拿不到的东西</h3>

<p><b>缺陷是部署出来的，不是推断出来的，而且有两个。</b><i>Handbook of Financial Risk Management</i> 把每个公式写成 <code>&lt;mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML"&gt;</code>（一章 14,583 个带前缀元素、280 个公式），并把多行推导写成 <code>mtable</code>，每行以空的 <code>&lt;mml:mtd/&gt;</code> 开头。裸页面按 <code>application/xhtml+xml</code> 送出，XML 解析器两件事都做对；壳里文档是 HTML，htmx 交换的是一个 HTML 片段，而 HTML 解析在<b>两处</b>与 XML 不同：</p>

<p><b>一、前缀不是 HTML 的概念。</b>解析器只为不带前缀的 <code>&lt;math&gt;</code> 启动 MathML 外来内容模式，于是 <code>&lt;mml:math&gt;</code> 成为一个名为 <code>mml:math</code> 的未知 HTML 元素，14,582 个子元素同理。未知元素是 <code>display: inline</code> 且没有布局能力，280 个公式塌成一行行粘在一起的字符。</p>

<p><b>二、自闭合标记只在外来内容里才算数。</b><code>&lt;mml:mtd/&gt;</code> 在 HTML 里打开一个永不关闭的单元格，于是<b>下一个单元格成了它的子节点</b>。实测：那一章每个等式都因此从两列变成一列，推导竖着堆成 10 行。</p>

<p><b>第二处是修第一处时学到的。</b>第一版修法是在 HTML 解析之后走一遍内容区，按 <code>xmlns:*</code> 声明把带前缀的元素用 <code>createElementNS</code> 重建——名字对了，但<b>层级已经错了</b>，而任何重命名都还原不出「哪个子节点原本是兄弟」。所以修法必须换一层：<b>不能修 HTML 解析出来的树，必须让它按 XML 解析</b>。</p>

<p><b>因此修在交换之前，且只修内存里的字符串。</b><code>htmx:beforeSwap</code> 的 <code>detail.serverResponse</code> 是可替换的（htmx 先交给监听器，然后才解析并交换）。运行期在这里做三件事：若响应里<b>没有带前缀的元素就原样放行</b>（一个正则，普通书只付这一遍）；否则用 <code>DOMParser</code> 以 <code>application/xhtml+xml</code> 解析，把 body 导入 HTML 文档，再把每个带前缀的元素按<b>文档自己声明的命名空间</b>改名为本地名，最后 <code>innerHTML</code> 序列化回去交给 htmx。交给 htmx 的那份标记里，外来子树写作 <code>&lt;math&gt;</code>/<code>&lt;svg&gt;</code>——<b>这才是 HTML 解析器认识的写法</b>，而序列化必然写出显式结束标签，自闭合的问题也随之消失。盘上的字节一个未动（G2、§1.2），重建的只是浏览器手里的那棵树。</p>

<p><b>两条更省事的路都不能走。</b>构建期把 <code>mml:</code> 抹掉是最省代码的做法，但那是改写书的标记，直接违反零改写；跟着书的 MathJax 跑也不成立——裸页面正是靠它把 MathML 转成 SVG，而壳有意不携带书的脚本（§10 措施 1，<code>allowScriptTags = false</code>），也不自带排版引擎。</p>

<p><b>命名空间来自书自己的声明，不靠猜。</b><code>xmlns:mml</code> 常见于根元素 <code>&lt;mml:math&gt;</code> 上，也常写在 <code>&lt;html&gt;</code> 上——后者不在被交换的片段里，这正是「只看片段的重命名」做不到、而「按整份文档做 XML 解析」做得到的事。第一版那张写死的 <code>mml</code>/<code>m</code>/<code>svg</code> 前缀表因此被删掉：XML 解析之后，前缀的含义由文档定义，不需要项目的猜测。属性按限定名复制，不按命名空间：HTML 解析器自己的「adjust foreign attributes」会把 <code>xlink:href</code>、<code>xml:lang</code> 放回各自的命名空间，而它不认识的 <code>epub:type</code> 保持普通属性——与同一本书今天得到的结果一致。</p>

<p><b>解析失败就退回原样。</b>不是每本 EPUB 都是良构 XML（老的 HTML-in-EPUB 就不是）。解析出错时直接放行原始响应，行为与本条之前完全相同：那本书里的公式仍然坏着，但读者仍能读到章节。<b>不做部分归一化</b>——半归一化的标记是第三种需要推理的行为，而它换不来任何东西。</p>

<p><b>历史快照不需要第二遍。</b>htmx 存的是交换后的 <code>innerHTML</code>，而 HTML 序列化器按<b>本地名</b>写出带命名空间的元素——写 <code>&lt;math&gt;</code> 而不是 <code>&lt;mml:math&gt;</code>——因此从快照恢复时解析器自己就落回 MathML。这是同一次归一化的副产品，<code>test/e2e/namespaces.spec.ts</code> 把「返回时仍完好」也测了，正因如此 <code>historyRestore</code> 上没有挂任何东西。</p>

<p><b>代价写明（实测，那一章：469KB、17,817 个元素）。</b>XML 解析 14ms、导入 20ms、改名 78ms、序列化 2ms，htmx 之后重新按 HTML 解析 23ms——总计约 140ms，且只发生在带前缀的书上。普通章节只付一个正则的时间。这是正确的代价：名字对、层级也对，而不是只对一半。</p>

<h2>6. Head 管理策略 · 决策记录</h2>

<h3>6.1 结论</h3>

<p><b>不使用 htmx 的 head-support 扩展。</b>章节的 <code>&lt;head&gt;</code> 由壳自己按槽位同步（§5.4）。</p>

<h3>6.2 为什么不使用 head-support</h3>

<p>它解决的是「交换片段时把片段里的 head 也合并进来」。我们要的不是合并，而是<b>替换</b>：章与章之间，上一章的样式必须消失，否则两本书的字体与边距会叠加。合并语义需要我们把「移除」表达成合并的补集，而那正是错的抽象方向。</p>

<h3>6.3 决定性论证</h3>

<p>head-support 只在 htmx 处理交换时生效。而<b>入口导航</b>、<code>historyRestore</code>、以及裸页面加载都不经过它的路径。于是同一件事会有两套代码路径，其中一套只在读者按了后退时才跑——那是最不容易被测到的地方。</p>

<h3>6.4 判断规则</h3>

<p>需要「上一状态必须消失」时自己管；需要「新状态叠加到旧状态上」时才考虑合并语义。</p>

---

<h2>7. JSON-LD 图模型</h2>

<h3>7.1 两层一图，外加一份清单</h3>

<p>书籍节点静态存在于壳的 <code>&lt;head&gt;</code>，章节节点由运行期注入并与前者通过 <code>@id</code> 互链。清单（<code>publication.json</code>）是<b>面向外部</b>的标准产物，与 JSON-LD 是两件事（C.7）。</p>

<h3>7.2 书籍节点</h3>

<p><code>@type: ["Book"]</code>，含标识符、标题、作者（含 <code>role</code>）、译者、出版社、语言、描述、日期、以及 <code>hasPart</code>——<b>每一章的 name/url/position 都在这里</b>（<code>url</code> 只在绝对 <code>--base-url</code> 下存在，且只是真实地址，§7.3、§7.5）。这是「不执行 JS 的抓取器也能看到全貌」的全部依据（§7.7）。</p>

<p>不含 <code>numberOfPages</code>，不含 <code>pagination</code>（E.10）。</p>

<h3>7.3 章节节点</h3>

<p><code>@type: ["Chapter", "Article"]</code>，<code>@id</code> 为 <code>{bookId}#ch-{position}</code>，<code>isPartOf</code> 指向书籍节点，并带 <code>articleSection</code>（父级标题）与 <code>position</code>（阅读顺序）。</p>

<p><code>url</code> 是一个<b>数组</b>，列出这一章可以到达的地址：真实路径，以及 §8.2 的令牌路径。两个地址指向同一份内容，这是<b>事实</b>而非冗余——令牌地址在默认托管模式下确实能到达这一章，只是要绕一次 404 引导。</p>

<p>它因此是<b>唯一一个构建期与运行期共同写入的字段</b>，而分工不是随意的：</p>

<table>
<tr><th>时机</th><th>写入什么</th><th>为什么只能在这里</th></tr>
<tr><td>构建期</td><td>真实地址，且<b>仅当 <code>--base-url</code> 为绝对形态</b></td><td>路径形态不携带 origin（§7.5）。「站点此刻被服务在哪个源」是 G7 明确要求不猜的东西</td></tr>
<tr><td>运行期</td><td>读者真正到达的真实地址，加上它的令牌形态</td><td>只有此刻才知道自己是在哪个 origin、哪个子路径下被打开的——预览地址、改名的域名、本地端口都算数</td></tr>
</table>

<p>运行期的写法是<b>并集而不是覆盖</b>：已有的值原样保留，只追加缺失的，比较时把两边都化到 URL 的规范形态。这两条各自都有一个具体理由。保留是因为构建期写下的值可能正是对的（绝对 <code>--base-url</code> 下就是），覆盖等于用运行期的猜测替换构建期的事实；比较要规范化的理由是同一个地址有两种拼法——构建期写的是 zip 里的条目名，浏览器写的是百分号编码后的形态，<code>a b.xhtml</code> 与 <code>a%20b.xhtml</code> 是同一个文档，按字符串比会把它列两遍，恰好违反「只追加缺失的」。</p>

<p>节点是<b>替换</b>而非累积的：每次导航重建整个 <code>jsonld</code> 槽位（§5.6），落地页上则连章节节点都不存在。滞留下来的旧 <code>url</code> 会宣称「本页也是读者已经离开的那一章」，而这正是 <code>url</code> 存在时要做的断言，只不过做假了。</p>

<p><b>静态 <code>book.hasPart</code> 的引用不带令牌地址</b>，这是决定而非遗漏。它是给不执行 JS 的抓取器看的（§7.2），而令牌地址<b>只有</b>执行 JS 才走得到。于是两类消费者恰好各取所需：执行 JS 的看到两个地址，不执行的看到一个，而那个一定可用。</p>

<h3>7.4 决策：<code>@id</code> 用标识符而非 URL</h3>

<p>URL 会随部署位置改变，标识符不会。用 URL 会让「换域名不必重新构建」（G7）失效：图里的每一个 <code>@id</code> 都会变成构建期的猜测。</p>

<p><b>标识符照抄，不派生。</b>上一段说的是「用哪个字段当身份」，这一段说的是「它写成什么样」。规则只有一条：<code>dc:identifier</code> 的文本<b>原样照抄</b>，只有两种形态补前缀——裸 ISBN 与裸 UUID——因为补前缀是无损的，且让一个裸数字不再有歧义。其余一律按书里的写法输出。</p>

<table>
<tr><th>书里的写法</th><th><code>@id</code></th><th>为什么</th></tr>
<tr><td><code>urn:isbn:9780000000000</code></td><td>原样</td><td>已经是一个身份</td></tr>
<tr><td><code>http://www.gutenberg.org/ebooks/25545</code></td><td>原样</td><td>合法的 IRI，而且是出版方自己选的身份（E.13）</td></tr>
<tr><td><code>code.google.com.epub-samples.moby-dick-basic</code></td><td>原样</td><td><b>不是 IRI，但这正是本条规则的赌注</b>。旧版在这里取文本的 SHA-256 前 16 位（F.16）</td></tr>
<tr><td><code>9780000000000</code>、<code>0-8044-2957-x</code></td><td><code>urn:isbn:9780000000000</code>、<code>urn:isbn:080442957X</code></td><td>补前缀无损，且让裸数字不再有歧义；同一个 ISBN 的两种标点因此是一本书</td></tr>
<tr><td><code>6EC0BD7F-11C0-…</code></td><td><code>urn:uuid:6ec0bd7f-11c0-…</code></td><td>同上（小写是 UUID 的规范形态）</td></tr>
<tr><td>没有 <code>dc:identifier</code>，或元素为空</td><td>标题的 slug：<code>Moby-Dick; or, The Whale</code> → <code>moby-dick-or-the-whale</code></td><td>书什么都没断言，而图需要一条连接章节与书籍的边（§7.3）。这是<b>我们替书做的断言</b>，所以做法与照抄相反：<b>塑形</b></td></tr>
</table>

<p><b>旧规则在这里发过一条警告，本版把警告和产生它的哈希一起删掉。</b>旧版把无法解析的文本取 SHA-256 前 16 位、装进自造的 <code>urn:epubsite:</code> 命名空间，并发 <code>W_IDENTIFIER_UNPARSEABLE</code> 说明「改文本即改身份」。那条警告把一个事实说清楚了，却没有解决它：<b>哈希是我们发明的身份，文本是书发布的身份</b>。「换域名不必重新构建」（G7）依赖身份来自书；由我们计算出来的身份，下一次改动那段文本就会变，正是 G7 要避免的东西。代价必须明说：<b>照抄的文本可能不是合法的 IRI</b>，严格校验的 JSON-LD 消费者会报错。这是一个诚实的取舍——<b>一个不合法但真实、且永不改变的身份，胜过一个合法但由我们编造、随时会变的身份</b>。实测中五本 IDPF 样本里有四本用的不是 URN 标识符，所以这不是防御性条款。</p>

<p>因此「标识符不可解析」这个状态<b>不再存在</b>：只有「照抄」与「补前缀」两种情形，没有第二种分类在背后等着失败。没有东西可警告，警告码也就不必存在——<b>§12.1 的清单因此少一项，而它依旧是完整清单</b>（F.16）。</p>

<p><b>没有标识符时用标题，但标题是另一类东西。</b>书什么都没说时，图仍然需要那条把章节连到书籍的边（§7.3），于是用一个替代者。替代者是<b>我们的</b>断言，因此被<b>塑形</b>成标识符的样子：NFC 归一化、小写、把非字母数字的连续段折成一个 <code>-</code>、掐掉首尾的 <code>-</code>。三个细节各自会错一次。<b>字符类用 <code>\p{L}\p{M}\p{N}</code> 而不是 <code>[a-z0-9]</code></b>：否则中文与西里尔标题会 slug 成空串，而 <code>\p{M}</code> 尤其要紧——XML 工具链产出的是分解形，重音是<b>组合记号</b>（<code>e</code> + U+0301），漏掉它 <code>Café</code> 会变成 <code>cafe-</code>。<b>小写用 <code>toLowerCase()</code> 而不是 <code>toLocaleLowerCase()</code></b>：一本书的身份不该随构建机器的区域设置改变。<b>slug 之后为空则回退到标题原文</b>：编造一个 <code>untitled</code> 会把所有这类书并成一个节点，而一个没用但真实的标识符胜过一个好看但不真的（<code>...</code> 的 slug 就是 <code>...</code>）。</p>

<p>替代者会一路传进章节 <code>@id</code>（<code>moby-dick#ch-1</code>），所以它必须能当片段前缀用；也正因如此，标题里的 <code>#</code> 会被折成 <code>-</code>——否则章节地址会多出一个片段边界。同样地，<b>替代者不会被回头当成标识符解析</b>：一个恰好长得像 ISBN 的标题不会因此变成 <code>urn:isbn:</code>，因为我们塑形的是自己的替代品，而识别 ISBN 是为了保留书<b>已经做出</b>的断言。</p>

<h3>7.5 字段映射</h3>

<table>
<tr><th>来源</th><th>去向</th><th>备注</th></tr>
<tr><td><code>dc:identifier</code></td><td>书籍 <code>@id</code> / <code>identifier</code></td><td><b>原样照抄</b>，只有裸 ISBN/UUID 补 <code>urn:isbn:</code>／<code>urn:uuid:</code> 前缀（无损且消歧）；没有标识符或元素为空时用标题的 slug。规则、例外与取舍见 §7.4。<code>identifier</code> 取<b>被选中</b>的那一条（§4.2）——旧版只在它不是 ISBN 时才写入第二条，结果是标识符不是 ISBN 的书（五本 IDPF 样本里的四本）一个 <code>identifier</code> 都没有；同一数值仍然不会同时落进 <code>isbn</code> 与 <code>identifier</code> 两处</td></tr>
<tr><td>spine 序号</td><td><code>position</code>、<code>#ch-N</code></td><td>解析层永不反转（E.8）</td></tr>
<tr><td>spine 序号</td><td>清单 <code>readingOrder</code></td><td><b>只收 <code>linear</code> 项</b>。EPUB 的 <code>linear="no"</code> 标记的是「不在线性阅读序列里」的内容——封面、版权页，以及<b>导航文档自身</b>——而 Publication Manifest 没有表达该标记的词汇。把它放进 <code>readingOrder</code> 等于叫消费者把目录当正文读。那些条目改列 <code>resources</code> 并带 <code>rel="contents"</code>；阅读器侧边栏不受影响，它展示的是书自己的目录，与「什么是阅读顺序」是两个问题（E.11）</td></tr>
<tr><td>nav 祖先</td><td><code>isPartOf</code></td><td><b>单节点</b>，不输出祖先链：链需要祖先节点具备身份，而 nav 树只给出祖先的 <i>label</i>，要拼出链条就得为书中从未命名的节点编造 <code>@id</code>。链条本想承载的信息已由 <code>articleSection</code> 与 <code>position</code> 给出（E.11）</td></tr>
<tr><td>spine 条目路径</td><td>章节 <code>url</code></td><td><b>数组</b>，且是唯一由构建期与运行期共同写入的字段（§7.3）。构建期只在<b>绝对</b> <code>--base-url</code> 下写真实地址，并按 URL 规则百分号编码（条目名含空格的书不能写出一个带空格的「URL」）；运行期再把读者实际到达的地址与其令牌形态并入，已有的值原样保留。令牌地址<b>只</b>进这个数组：不进 canonical、不进 <code>book.hasPart</code>（§5.8、§8.5）。<code>--json-ld thin</code> 只裁剪 <code>book.hasPart</code>，运行期注入的章节节点<b>不裁剪</b>；<code>--json-ld none</code> 下根本没有章节节点，因此也就没有 <code>url</code> 可言。另：阅读器显示章节时<b>不写 canonical</b>（§5.4），因此这个数组是阅读器对章节地址做的唯一声明。<b>阅读序列</b>本身（spine 的 <code>linear</code> 项）另以 <code>readingOrder</code> 之名同时进入 <code>publication.json</code> 与 <code>shell-data.json</code>，由构建期同一个函数产出——工具栏的翻页按它走（§5.7、A.2）</td></tr>
</table>

<h3>7.6 为什么 <code>@type</code> 是数组</h3>

<p>JSON-LD 允许一个节点属于多个类型，而章节既是 <code>Chapter</code> 也是 <code>Article</code>——不同消费者认不同的词。输出数组让两边都拿到自己认的那个，代价只是一个方括号。</p>

<h3>7.7 局限（必须明说）</h3>

<ul>
<li><b>只有两层。</b>没有 <code>Part</code>、没有章节内的 <code>Section</code>，图深不超过 2。</li>
<li><b>不执行 JS 的消费者看不到章节节点</b>——这是刻意的：书籍节点的 <code>hasPart</code> 已经给出了每一章，章节节点是给执行 JS 的消费者的<i>增量</i>，不是唯一入口。因此<b>令牌地址只对执行 JS 的消费者可见</b>，而那恰好是能用得上令牌地址的一类（§8.5）；反过来也成立——不执行 JS 的抓取器从来看不到一个它取不到的地址，因为那个地址只存在于它看不到的节点里。</li>
<li><b><code>@id</code> 可能不是合法的 IRI</b>：标识符按书里的写法照抄（§7.4），书若写了一段自由文本，图里就有一段自由文本，严格校验的 JSON-LD 消费者会报错。这是为了让身份永不由我们发明而接受的代价。</li>
<li><b>没有标识符的书，身份由标题派生</b>：改标题即改身份。但改标题本来就是一个有意的动作，而不是编译器在背后重算哈希的副作用——这正是它与 F.16 删掉的那条规则的区别。</li>
</ul>

---

<h2>8. URL 与入口 · 决策记录</h2>

<h3>8.1 问题</h3>

<p>零改写意味着 <code>/OEBPS/text/ch03.xhtml</code> 是书里的真实文件，直接打开它是一个<b>没有侧边栏的裸页面</b>。这在 G1 下是正确的（每个章节都能独立阅读），但读者从搜索结果或别人的分享点进来时，期望的是阅读器。这两种期望指向同一个 URL，而我们不能改这个 URL——它就是文件。</p>

<h3>8.2 方案：令牌路径 + 404 引导</h3>

<p>保留一个<b>平行的</b>寻址方案：在文件名前加 <code>@</code>。该路径不对应任何文件，因此必然 404，而 404 的响应体就是我们的引导页。</p>

<pre><code>读者请求  /OEBPS/text/@ch03.xhtml
  → 404，响应体是引导页（URL 不变）
  → 引导页识别 @ 令牌，探测站点根（.epubsite-root）
  → 跳转到 epubsite.html?p=%2FOEBPS%2Ftext%2Fch03.xhtml
  → 壳 replaceState 到 /OEBPS/text/ch03.xhtml 并加载章节</code></pre>

<p>读者最终停在<b>诚实的地址</b>上：复制它、刷新它、发给别人，全都可用，有没有壳都一样。</p>

<p><b>这个方案需要 404-作为-响应体，所以 <code>--hosting none</code> 下它不生效</b>，裸页面依然正确服务。<b>代价明言接受</b>（E.9）：令牌协议依赖默认托管模式。</p>

<h3>8.3 入口文件的约束</h3>

<ol>
<li><b>URI 复杂度不得增加</b>：令牌不得引入查询串或额外路径段，否则 <code>?p=</code> 与 <code>#fragment</code> 会互相干扰。</li>
<li><b>前缀剥离必须有唯一答案</b>：引导页拿不到站点根，只能靠向上探测 <code>.epubsite-root</code>。</li>
<li><b>不得劫持缺失资源</b>：书里缺失的图片必须仍然是 404，不能被引导页变成一次章节加载。这条最容易违反，因为「任何 404 都跳转」是最省事的写法。</li>
<li><b>中转页不得留在历史记录里</b>（§4.7）。</li>
<li><b>入口参数不得丢失</b>：令牌入口带回 <code>?p=</code> 与片段。</li>
</ol>

<h3>8.4 可选：托管重写规则</h3>

<p>见 §4.8。<b>未实现</b>，退出码 2。</p>

<h3>8.5 被否决的替代方案</h3>

<table>
<tr><th>方案</th><th>否决理由</th></tr>
<tr><td>在壳里用 <code>history.replaceState</code> 把裸页面「改造」成阅读器</td><td>裸页面里没有壳的代码，也没法在不改写书的前提下把它放进去</td></tr>
<tr><td>把令牌 URL 放进 canonical / sitemap / Open Graph</td><td>默认托管模式下它 404。把搜索引擎指向一个失败，是最糟的一种 SEO。本版把这条原则用到极限：阅读器显示章节时<b>连真实地址也不写 canonical</b>，因为那个标签描述的是落地页而不是这一章（§5.4）</td></tr>
<tr><td>为每章生成包装页</td><td>那不是零改写，而且会让同一内容有两个 URL</td></tr>
<tr><td><b>把令牌地址列进运行期章节节点的 <code>url</code>（本版采纳，作为上一条的例外）</b></td><td><b>不与上一条矛盾，但确实放松了一条原则，因此写在这里而不是埋进 §7.3。</b>上一条否决的是把令牌地址当作<b>规范地址</b>：canonical 说的是「这才是这一章的家」，而在默认托管模式下那是个 404。数组里的一条说的是「也可以从这里到达」，这是真的。代价必须记下来：一个不执行 JS 的抓取器如果看到这个 <code>url</code>，会拿到一个它取不到的地址；但这个字段只出现在<b>需要执行 JS 才能看到的</b>章节节点里（§5.6），两个受众恰好错开，而静态的 <code>book.hasPart</code> 不带令牌地址正是为了让这个错开成立。三处输出对同一件事给出三种说法是设计，不是不一致</td></tr>
</table>

---

<h2>9. CLI</h2>

<pre><code>epubsite &lt;book.epub&gt; [options]
epubsite serve [dir] [--port &lt;n&gt;]</code></pre>

<table>
<tr><th>选项</th><th>默认</th><th>说明</th></tr>
<tr><td><code>-o, --out &lt;dir&gt;</code></td><td><code>./dist</code></td><td>相对<b>调用者</b>的 cwd，绝不相对包自身</td></tr>
<tr><td><code>--name &lt;file&gt;</code></td><td><code>epubsite.html</code></td><td>不得为 <code>index.html</code></td></tr>
<tr><td><code>--base-url &lt;url&gt;</code></td><td><code>/</code></td><td>路径形态（<code>/sub/</code>）或绝对形态（<code>https://host/sub/</code>）。<b>只有绝对形态</b>才能产出<b>落地页的</b> canonical 与<b>静态</b> JSON-LD <code>url</code>／<code>image</code>——路径形态知道站点住哪，但不携带 origin。canonical 另受 §5.4 约束：它描述落地页，读者进入章节后即移除。<b>本版同时删掉一处旧陈述：<code>og:image</code> 从未实现</b>——产物里没有任何 <code>og:*</code> 标签，「绝对形态解锁 og:image」是错的。运行期注入的章节节点不受此限：它自己知道被打在哪个源下，因此总会写入 <code>url</code>（§7.3）</td></tr>
<tr><td><code>--hosting &lt;mode&gt;</code></td><td><code>404</code></td><td><code>none</code> / <code>404</code> / <code>rewrite</code> / <code>all</code>。后两者未实现</td></tr>
<tr><td><code>--json-ld &lt;mode&gt;</code></td><td><code>full</code></td><td><code>full</code> / <code>thin</code> / <code>none</code>；<code>--no-json-ld</code> 是后者的简写。<b>不影响</b> <code>publication.json</code>（A.1）</td></tr>
<tr><td><code>--search</code></td><td>关</td><td>构建 Pagefind 索引（附录 D）</td></tr>
<tr><td><code>--pagefind &lt;path&gt;</code></td><td>自动发现</td><td>显式指定二进制，覆盖发现顺序</td></tr>
<tr><td><code>--pagefind-force-language &lt;code&gt;</code></td><td>逐文档检测</td><td>整站按这一 ISO 639-1 语言索引，而不是逐文档检测。值以 <code>force_language</code> 写入 <code>pagefind.yml</code>，<b>不进命令行</b>：它是用户输入，而 Windows 上 Pagefind 经由 <code>.cmd</code> 外壳启动，那里的引号无法让 <code>%</code> 之类安全。它只影响词干化与语言判定，不改写书里任何 <code>lang</code> 属性；没有 <code>--search</code> 时无效果</td></tr>
<tr><td><code>--no-spa</code></td><td>—</td><td>只出多页站点，不注入 htmx</td></tr>
<tr><td><code>--theme &lt;t&gt;</code></td><td><code>auto</code></td><td><code>auto</code> / <code>light</code> / <code>dark</code>。<code>auto</code> <b>不输出任何属性</b>，让 <code>prefers-color-scheme</code> 决定——输出 <code>data-theme="auto"</code> 会成为样式表要处理的第三个状态，并把选择冻结在加载时刻</td></tr>
<tr><td><code>--content-style &lt;s&gt;</code></td><td><code>book</code></td><td><code>book</code> / <code>reader</code>。<code>book</code> 是默认：书保留自己的样式表。<code>reader</code> 不注入书的样式表，改用阅读器自带的排版默认（跟随 <code>--theme</code>）。<b>无阅读器可用时退出码 2</b>——<code>--no-spa</code> 或固定版式书下这条选项无处生效（§5.14、§12）</td></tr>
<tr><td><code>--clean</code> / <code>--force</code></td><td>关</td><td>删除输出目录 / 允许写入非空目录</td></tr>
<tr><td><code>--dry-run</code></td><td>关</td><td>校验并报告，不写盘</td></tr>
<tr><td><code>--verbose</code> / <code>--json</code></td><td>关</td><td>详细 stderr / 机器的 stdout 结果</td></tr>
<tr><td><code>-h</code> / <code>-v</code></td><td>—</td><td>帮助 / 版本</td></tr>
</table>

<h3>9.1 子命令 <code>serve</code></h3>

<ul>
<li><b>URL 打到 stdout</b>，因为它是命令的结果、是脚本可能要读的东西；其余全部走 stderr。</li>
<li>它是开发服务器：GET/HEAD 之外一律 405；<code>.xhtml</code> 以 <code>application/xhtml+xml</code> 送出；<b>不做目录列表</b>；未知路径返回 <code>404.html</code> 的<b>响应体</b>而 URL 不变（否则令牌协议无法测试）。</li>
<li>遍历防护在 <code>decodeURIComponent</code> <b>之后</b>判定，否则编码过的 <code>..</code> 会绕过。</li>
<li><b>即使对 HEAD 也设置 <code>content-length</code></b>：省略它会让浏览器报 <code>ERR_ABORTED</code>。</li>
<li>被要求停止的服务器是成功了，不是失败了：收到 SIGINT/SIGTERM 后返回 0。</li>
</ul>

<h3>9.2 退出码</h3>

<table>
<tr><th>码</th><th>含义</th></tr>
<tr><td><code>0</code></td><td>成功（含「警告并继续」的全部情形）</td></tr>
<tr><td><code>1</code></td><td>非预期的内部错误。见到这个就是缺陷</td></tr>
<tr><td><code>2</code></td><td>用法错误，或已记录的缺口（<code>--hosting rewrite</code>）</td></tr>
<tr><td><code>3</code></td><td>输入不是合法的 EPUB</td></tr>
<tr><td><code>4</code></td><td>与保留命名空间冲突，或输出目录非空</td></tr>
<tr><td><code>5</code></td><td>书中含加密内容</td></tr>
</table>

<p>未知选项是<b>用法错误</b>，不是被静默忽略。<code>parseArgs</code> 以 strict 模式运行：一个在 CI 脚本里写错、却仍然产出一个「成功」的、选项不对的构建——那是最坏的结果。</p>

<h3>9.3 库与 CLI 的分层</h3>

<p>库<b>从不</b>调用 <code>process.exit</code>，只设置 <code>process.exitCode</code>。<code>build()</code> 抛出带稳定 <code>code</code> 与 <code>exitCode</code> 的 <code>EpubSiteError</code>。<code>--verbose</code> 下打印栈<b>而不是</b>「消息 + 栈」：栈本身已含消息，两者都打就是把每件事说两遍——正是那种让人不再读 stderr 的噪音。</p>

<p><b>流纪律</b>：结果是 stdout，诊断是 stderr。因此 <code>epubsite book.epub &gt; result.json</code> 是安全的。</p>

---

<h2>10. 安全</h2>

<ul>
<li><b>章节内容以脚本禁用方式插入。</b>托管出来的书不能在读者的会话里执行任意代码。</li>
<li><b>zip 路径穿透</b>：最终防线委托给解包库（yauzl 的 <code>validateFileName</code>），并以测试钉住该行为，而不是再加一道永远跑不到的守卫。换解包库必须重新验证这两条断言。</li>
<li><b><code>selfRequestsOnly</code></b>：htmx 不被允许向站外发请求。</li>
<li><b>剪贴板失败要说出来</b>：剪贴板需要安全上下文与用户手势，两者在任何真实部署里都成立。一个看起来成功、实际什么都没复制的按钮，比一个承认失败的按钮更糟。消息写在 <code>role="status"</code> 的状态元素里（§5.8），因此除了可见，也会被朗读——按钮本身是符号，没有文字可以更新。</li>
</ul>

---

<h2>11. 无障碍与响应式</h2>

<h3>11.1 无障碍</h3>

<ul>
<li>侧边栏是带 <code>aria-label</code> 的 <code>&lt;nav&gt;</code>；当前章节用 <code>aria-current="page"</code>，由内容路径的<b>精确键比较</b>得出，而不是比较 href——后者要为需要百分号编码的文件名重建 URL，是一堆等着互相矛盾的边界情况。</li>
<li>跳过链接指向 <code>#epubsite-content</code>；SPA 模式下必须带壳文件名（§5.2）。</li>
<li>焦点在导航后移到 <code>#epubsite-content</code>，用 <code>preventScroll: true</code>：焦点移动是为了让键盘用户落到新内容上，不是为了滚动。</li>
<li>内容区 <code>aria-live="polite"</code>。</li>
<li>锚点用逻辑属性（<code>inset-inline-start</code>）以便 RTL 正确翻转；<code>translateX</code> 没有各浏览器都懂的逻辑等价物，这是唯一使用物理方向的地方，且已注明。</li>
<li>模态的关闭控件在所有宽度可见（§5.9）；<code>aria-expanded</code> 写字符串而非布尔（§5.11）。</li>
<li><b>符号控件必须自带可及名称。</b>搜索、分享、折叠、目录开关、首页都是画出来的符号而非文字，符号一律 <code>aria-hidden</code>，名称从控件自己的 <code>aria-label</code> 来——否则辅助技术只会读出一个「按钮」。目录开关原本写的就是「Contents」，改成符号之后那个词只剩 <code>aria-label</code> 一处容身之地；<code>aria-expanded</code> 与 <code>aria-controls</code> 不受影响（它们描述的是状态与从属关系，不是外观）。</li>
<li><b>壳里的外部链接是真正的锚点</b>，不是由运行期接管的控件。落地页的致谢行指向本项目仓库，带 <code>target="_blank"</code> 与 <code>rel="noopener noreferrer"</code>——跟随一条致谢不该让读者丢掉阅读位置——并按 §5.7 标 <code>hx-boost="false"</code>（§4.6）。链接文字就是项目名，因此可及名称本身是可读的，而不是一个「点这里」。</li>
</ul>

<h3>11.2 响应式</h3>

<p>断点 <code>52.5rem</code>（840px；这个数是设备测量而不是口味，推导见 §5.10）。窄屏下 <code>#epubsite-toc</code> 变成覆盖式抽屉，工具栏出现开关。<code>prefers-reduced-motion: reduce</code> 下取消抽屉过渡。</p>

<p><b>主题也管书的内容，但只有在被要求时。</b>默认下书自己的颜色、字体与行高一律保留，<code>--theme</code> 只决定壳的调色板；<code>--content-style reader</code> 时（§5.14）阅读器那张样式表只从 <code>--shell-*</code> 令牌取色，于是内容与 chrome 的明暗不会各说各话。</p>

<h3>11.3 布局不变量（I6 的可操作形式）</h3>

<p>这一节把 §5.10 的规则写成可检查的清单。任何一条被违反，都会以「读者报告页面看起来坏了」的形式回来。</p>

<ol>
<li>每条承载内容的网格轨道都声明 <code>minmax(0, …)</code>。<b>没有例外</b>，也不因为「这一级是隐式的」而豁免——隐式轨道正是 <code>auto</code>，正是缺陷所在。</li>
<li>每个滚动面板都有 <code>min-height: 0</code>。</li>
<li><code>html</code> 与 <code>body</code> 用 <code>overflow: clip</code>（<code>hidden</code> 不够）。</li>
<li><code>html</code> 上 <code>overflow-wrap: break-word</code>（<code>body</code> 上重复一次）。</li>
<li>需要同一个尺寸的两处规则，共用一个自定义属性，而不是各写一个数。</li>
<li>覆盖层不得盖住开关它的控件。</li>
<li><b>溢出必须可恢复。</b>容器装不下的东西要么滚、要么换行，不能只是画到边界之外——工具栏横向可滚（§5.10），内容区同样。</li>
</ol>

---

<h3>11.4 侧边栏折叠</h3>

<p>书的目录常常是一棵树，而且不短：一本技术书可以嵌套几百个条目，三层并列。全展开的侧边栏会变成读者<i>滚过去</i>的一面墙，而不是一张图。折叠分支是让一棵树变得可导航的方式。</p>

<table>
<tr><th>决定</th><th>理由</th></tr>
<tr><td>状态是 <code>&lt;li&gt;</code> 上的一个属性 <code>data-collapsed</code>，样式表据此隐藏嵌套的 <code>&lt;ol&gt;</code></td><td>三条推论，每条都是选它的理由：状态在重新渲染后仍在，因为它是标记而不是 JavaScript 对象；隐藏由 CSS 负责，所以 DOM 与视觉状态不会出现不一致的那一帧；<code>aria-expanded</code> 可以从同一个属性派生，而不是另行跟踪</td></tr>
<tr><td>折叠控件放在标签<b>之后</b></td><td>叶子条目渲染成一个裸 <code>&lt;a&gt;</code>；把按钮放在标签之前会让每个分支标题缩进，破坏侧边栏作为一列的对齐</td></tr>
<tr><td>状态<b>不持久化</b></td><td>折叠后刷新就恢复展开，与其它一切行为一致，也避免发明一个没人想过其生命周期的存储键</td></tr>
<tr><td>“全部折叠”是<b>开关</b>，并且只在目录确实有嵌套时才输出</td><td>只有一个方向的按钮在无东西可折时就是一个死控件——与 <code>--no-spa</code> 下不输出搜索按钮是同一条理由。符号按钮没有文字可改，所以它的可及名称必须跟着变，否则会宣称将做与事实相反的事</td></tr>
<tr><td>到达某章时<b>展开其所在分支</b></td><td>否则 <code>aria-current</code> 会标在读者看不见的地方，侧边栏就失去了它唯一的作用。代价是：读者主动折叠当前分支后再导航进去，它会被重新展开——这是应当偏向的一侧，看不见自己在哪比一节重新打开更糟</td></tr>
<tr><td>折叠控件只在 SPA 模式输出</td><td>没有运行期它就是一个什么都不做的控件，与分享、搜索按钮同一条理由（§5.8、§D.4）</td></tr>
</table>

<p><b>已知局限：</b>折叠状态不随章节切换保留到下一次进入（它属于当前文档）；<code>rotate(-90deg)</code> 是物理方向，RTL 下雪佛龙转向与 LTR 相同——纯外观问题，已注明而未解决。</p>

---

<h2>12. 边界情况</h2>

<table>
<tr><th>情形</th><th>处置</th></tr>
<tr><td>书占用保留命名空间</td><td>退出码 4。不通过改名或改布局绕开——零改写是硬约束</td></tr>
<tr><td>书里有 <code>index.html</code></td><td><b>让位</b>，不生成中转页。站点根访问落到书的那个文件上，这是正确的：它是书的一部分</td></tr>
<tr><td><code>META-INF/encryption.xml</code> 存在</td><td>退出码 5</td></tr>
<tr><td>固定版式（<code>pre-paginated</code>）</td><td>关闭 SPA，落地页说明原因，发 <code>W_PRE_PAGINATED</code></td></tr>
<tr><td>无导航文档</td><td>用 spine 合成目录，标签取 <code>&lt;title&gt;</code> 或 <code>&lt;h1&gt;</code>，否则 <code>Chapter N</code></td></tr>
<tr><td>标识符不是 URN/ISBN/UUID/URL</td><td><b>原样照抄</b>，不解析、不派生、不警告（§7.4、F.16）。代价是一个可能不合法的 IRI，换来的身份由书发布且永不改变</td></tr>
<tr><td>书引用了站外资源</td><td>不失败。<b>报告</b>到诊断里（外部引用 / 越界链接分别列出），让作者知道什么会在离线或内网下失效</td></tr>
<tr><td>章节标题含不可断令牌</td><td>断行，见 I6</td></tr>
<tr><td>同一个以 <code>/</code> 开头的字符串，来源不同</td><td>清单 href 的 <code>/OEBPS/x.xhtml</code> 是合法容器根引用，<b>翻译</b>为条目路径；ZIP 条目名的 <code>/etc/passwd</code> 是 zip-slip，<b>拒绝</b>。共用一条「去掉前导斜杠」的路径会让 zip-slip 被静默洗白（E.7）</td></tr>
<tr><td>宿主机无法落盘的文件名</td><td>末尾空格、Windows 保留设备名。判定<b>不得依赖平台</b>（E.5）</td></tr>
<tr><td>RTL 书</td><td>只反转<b>呈现层</b>的侧边栏顺序与上一页/下一页这对控件；<code>readingOrder</code> 与 <code>position</code> 保持 spine 序（E.8）。翻页的镜像值得看两眼：箭头在两种方向下都朝外，所以镜子里的排列<b>看起来一样而意义相反</b>——RTL 下左边那枚箭头是「下一页」——这正是对称图形镜像后的样子，只比位置是看不出对错的（§13.2）</td></tr>
<tr><td>搜索二进制找不到</td><td><code>W_SEARCH_UNAVAILABLE</code>，退出 0，站点完整（§D.3）</td></tr>
<tr><td><code>--content-style reader</code>，但没有阅读器可用（<code>--no-spa</code>，或书是固定版式而壳被自动降级）</td><td><b>退出码 2</b>，消息指明是哪一种情形（§5.14）。这条选项要靠壳才能生效，而这两种情形都让章节回到「书自己的文件」上；与其产出一个悄悄无视了明确要求的站点，不如报错</td></tr>
</table>

<h3>12.1 诊断码</h3>

<p>诊断<b>从不</b>导致失败（终止性错误走退出码，§9.2）。它们是「书里有东西我们处理不了，但站点仍然是完整正确的」这一类的统一出口。<b>这是完整清单</b>，因为它是用户可见的接口：脚本会 grep 它。</p>

<table>
<tr><th>码</th><th>含义</th></tr>
<tr><td><code>W_CONTAINER</code></td><td>ZIP 目录结构异常（缺 <code>mimetype</code>、条目顺序不标准等），但仍可解析</td></tr>
<tr><td><code>W_ENTRY_PATH</code></td><td>条目路径需要被整理（去前导斜杠、折叠 <code>.</code>/<code>..</code>）才落到磁盘上</td></tr>
<tr><td><code>W_EXTRA_ROOTFILE</code></td><td>站点根出现了一个既不在书里、也不是我们生成的顶层文件</td></tr>
<tr><td><code>W_HEAD_UNREADABLE</code></td><td>某章的 <code>&lt;head&gt;</code> 解析失败；该章仍然原样复制，只是它的样式槽位为空</td></tr>
<tr><td><code>W_NAV_ABSENT</code> / <code>W_NAV_MISSING</code></td><td>书没有导航文档 / 导航文档存在但读不到。目录回退到 spine 合成</td></tr>
<tr><td><code>W_PRE_PAGINATED</code></td><td>固定版式书，SPA 关闭，落地页说明原因</td></tr>
<tr><td><code>W_SEARCH_UNAVAILABLE</code></td><td>找不到 Pagefind 二进制，未生成索引</td></tr>
<tr><td><code>W_SEARCH_DOWNLOADED</code></td><td>索引是通过 <code>npx --yes</code> 现取二进制完成的——记录它，因为这意味着构建依赖了网络</td></tr>
<tr><td><code>W_SEARCH_PATH_MISSING</code></td><td><code>--pagefind</code> 指的文件不存在</td></tr>
<tr><td><code>W_SEARCH_NO_DOCUMENTS</code></td><td>索引建起来了，但一页都没收到</td></tr>
<tr><td><code>W_SEARCH_FAILED</code></td><td>Pagefind 以非零码退出，附带首行输出</td></tr>
<tr><td><code>W_SEARCH_GLOB_FALLBACK</code></td><td>书大到索引范围模式串不合理，退化为递归 glob（§4.9）</td></tr>
</table>

<p>此外，外部引用与越界链接是<b>逐章</b>报告的结构化条目（不是警告码），让作者知道什么会在离线或内网下失效。它们按固定顺序排序并去重，理由是 C.5 的顺序纪律：让 diff 可读。</p>

<h2>13. 测试</h2>

<h3>13.1 四条探测线</h3>

<p>设计依赖若干会在<b>静默</b>中失效的前提——基准移动了、不该发的请求发出去了、不该执行的脚本跑了——每一条都有一个清晰的观测点，前提一破就变红。这四条是验收的骨架：</p>

<table>
<tr><th>#</th><th>断言</th></tr>
<tr><td>T1</td><td>排除保留命名空间后，产物条目路径集合 = 源 EPUB 中央目录路径集合，且每个文件<b>字节长度相同</b>（G2）</td></tr>
<tr><td>T2</td><td>导航前后侧边栏 DOM 节点引用不变（G3、I5）</td></tr>
<tr><td>T3</td><td>端到端<b>零 4xx</b>（G4）。令牌请求本身除外——那是机制，不是缺陷</td></tr>
<tr><td>T4</td><td>令牌 URL 打开后带侧边栏（G5）</td></tr>
</table>

<p><b>T1 只用长度，不用逐字节比对</b>（E.1）：逐字节既脆弱又昂贵，而它想防的事故——截断、重编码、遗漏文件、凭空多出文件——全部表现为路径集合或长度异常。保留长度就保住了全部探测能力。</p>

<p><b>不写「两次构建字节一致」这类断言</b>（E.2）：跨运行字节级可复现想买到的只是审阅便利，而我们保留的是一组<b>顺序纪律</b>（显式排序、按 spine 序号回填、不把构建机绝对路径写进产物），目的是让 diff 可读，而不是让哈希相等。</p>

<h3>13.2 端到端用例</h3>

<p>站点由真实库构建、由真实 <code>serve</code> 服务，因此被测的是用户拿到的产物，不是它的替身。服务器不是可选项：令牌协议<i>就是</i>自定义 404 语义，一个用自家错误页回答未知路径的服务器会让整条入口链无法测试。</p>

<p>布局类缺陷<b>各有独立探测器</b>，因为每个症状就是读者会报告的那句话。一句「布局正常」会在变红时不说清是哪一条回来了。当前覆盖：</p>

<ul>
<li>章节在自身面板内滚动，而不是把页面撑长</li>
<li>长章节滚到底不会把工具栏推走</li>
<li>侧边栏保留自己的滚动条；两面板滚动互不影响</li>
<li>两个面板都不横向滚动，即使存在 CSS 无法在空格处断开的令牌</li>
<li>章节面板永不超出视口，右边距因此存活</li>
<li>抽屉能被同一个开关关掉；抽屉打开时整个工具栏仍可命中</li>
<li>检索模态在每个宽度都有可见的关闭控件，且点击确实关闭</li>
<li>favicon 在文档 URL 移动后仍能被取到</li>
<li>带 <code>mml:</code>/<code>svg:</code> 前缀的标记在交换后是真正的命名空间（§5.15）：<code>mfrac</code> 算出 <code>display: block math</code>、SVG 的 <code>fill</code> 真的被画出来，且空的 <code>&lt;mml:mtd/&gt;</code> 不会吞掉下一个单元格；「后退」从历史快照恢复时同样完好，非良构 XML 的章节仍能打开</li>
</ul>

<p>行为类探测器另有五个，都不看几何：<b>首页控件</b>回到落地页时不重载文档（窗口上的标记证明文档未被替换）且只交换内容面板（侧边栏节点引用不变，证明没有把整份壳套进面板）；<b>落地页的 canonical</b> 在进入章节后消失，并在「后退」与首页这两条返回路径上<b>都</b>恢复——只覆盖前进方向的实现会在这里变红；<b>工具栏的每个符号控件</b>都有 <code>aria-label</code> 且自身没有文字；<b>致谢链接真正可用</b>——点击后新标签页落在仓库地址上（用 context 级路由桩住 github.com，测试不碰真实网络），并对照断言它在章节打开后消失；<b>翻页按钮真的能翻</b>——从落地页起沿 <code>location.pathname</code> 走完 spine、跨过侧边栏没列出的那一章、两端各自变灰，再原路退回来。最后两条都用<b>真点击</b>而不是断言属性：一个被 boost 吃掉的链接、以及一个 href 更新了但 htmx 仍在请求旧地址的翻页按钮（§5.12），<b>看起来都与正常的一模一样</b>，只有点下去才知道（§5.7）。</p>

<h3>13.3 单元测试</h3>

<p>纯函数优先：路径与令牌变换（双射性质）、选项校验、导航 href 四条规则、<code>@import</code> 切分、诊断排序与去重、标识符归一化、搜索 glob 生成。</p>

<h3>13.4 测试方法论：三条纪律</h3>

<p>这三条都是被实际浪费掉的时间换来的。</p>

<table>
<tr><th>纪律</th><th>为什么</th></tr>
<tr><td><b>失败的断言先确认它复现了，再动手修</b></td><td>曾把一个未复现的失败断言改成 <code>fixme</code>，于是它停止了测试——而它本来就是对的。把失败断言改成 <code>fixme</code>，等于删掉它</td></tr>
<tr><td><b>断言要通过的手段，不是碰巧的结果</b></td><td>一个「滚到底能看到最后一段」的断言在布局全坏时也会通过，因为 <code>overflow: hidden</code> 的 <code>body</code> 仍然可以被程序化滚动。它测的不是布局，是运气</td></tr>
<tr><td><b>「可点击」要用命中测试断言</b></td><td><code>toBeVisible()</code> 在被覆盖的按钮上照样通过。命中测试才是浏览器回答「读者点下去会发生什么」的方式</td></tr>
</table>

---

<h2>14. 实施阶段</h2>

<p>P0–P8 全部完成并通过验证（§1.4）。此后附录 F 的九处就地修订（F.10–F.14、F.16–F.19）落地，全量验证：类型检查、lint 干净，单元 + 集成 <b>20 个文件 / 365 个测试</b>，端到端 <b>61 个</b>（60 通过，另 1 个是 I1 探针里按设计跳过的 <code>fixme</code>，真实 Chrome）。</p>

<table>
<tr><th>阶段</th><th>内容</th></tr>
<tr><td>P0</td><td>脚手架 + I1 探针门槛</td></tr>
<tr><td>P1</td><td>构建核心：ZIP、容器、OPF、抽取、零改写校验、裸多页壳</td></tr>
<tr><td>P2</td><td>导航提取 + SPA 壳（htmx、抽屉、级联层）</td></tr>
<tr><td>P3</td><td><code>&lt;head&gt;</code> 槽位 + <code>shell-data.json</code></td></tr>
<tr><td>P4</td><td>令牌协议 + 404 引导 + 入口 + 分享</td></tr>
<tr><td>P5</td><td>结构化数据（JSON-LD + 清单）</td></tr>
<tr><td>P6</td><td><code>serve</code> + 端到端套件</td></tr>
<tr><td>P7</td><td>固定版式自动降级、<code>--theme</code>、引用审计、URL 标识符</td></tr>
<tr><td>P8</td><td><code>--search</code>（构建 + 运行期）</td></tr>
</table>

---

<h2>附录 A · <code>publication.json</code> 与 <code>shell-data.json</code></h2>

<h3>A.1 <code>publication.json</code>（站点根，面向外部）</h3>

<p>符合 W3C Publication Manifest REC 的<b>扁平</b>结构（E.6）：</p>

<ul>
<li>没有嵌套的 <code>metadata</code>；<code>@context</code> 是<b>二元数组</b> <code>["https://schema.org", "https://www.w3.org/ns/pub-context"]</code>；<code>conformsTo</code> 必需；结构性 <code>rel</code>（<code>contents</code> 等）<b>不得</b>出现在 <code>links</code> 里。</li>
<li><code>readingOrder</code> 只含 spine 的 <code>linear</code> 项；非线性的（含导航文档）进 <code>resources</code> 并带 <code>rel="contents"</code>（E.11）。</li>
<li><b><code>--json-ld</code> 不影响它</b>：那个开关管的是 <code>&lt;script&gt;</code> 块，不是清单的描述属性。</li>
</ul>

<p>v1.1 的示例与它自己引用的规范相矛盾：照 v1.1 写出的清单<b>过不了校验</b>。</p>

<h3>A.2 <code>_epubsite_assets/shell-data.json</code>（壳专用）</h3>

<p>启动时一次拉取，含每章的路径、标题、<code>body</code> 属性、样式引用与章节 JSON-LD，外加一项<b>阅读序列</b><code>readingOrder</code>（条目路径数组，spine 的 <code>linear</code> 项，即 <code>publication.json</code> 里同名字段；§7.5）。<b>不含</b>书籍节点（E.12）：它已经是壳 <code>&lt;head&gt;</code> 里的静态内容，而 <code>syncJsonLd</code> 只处理章节节点，书籍那块不带 <code>data-epub-ld</code>、永远不会被移除。再拷一份到启动时拉取的文件里，是为一个不存在的读者重复最大的一块数据。</p>

<p><code>byKey</code> 不能充当那个序列：它含<b>每一个</b> spine 项（包括 <code>linear="no"</code> 的封面与导航文档），而且它的键序是 JSON 序列化的性质，不是契约。</p>

<p>另有一项<b>可选</b>字段 <code>readerStyles</code>：<code>--content-style reader</code> 时才有，内容是阅读器自己的那张样式表（§5.14）。它必须放在这里而不是放进 <code>_epubsite_assets/</code>：运行期要把它当作一个<b>槽位</b>注入与移除（§5.4），而一个文件无法随章节状态来回增减；何况那里的一份副本还得再发一次请求才读得到。同一模式下每章的 <code>headStyles</code> 是三个空数组——构建期已经把「书自己的样式表这次不注入」这件事写在数据里了，运行期不需要自己判断。</p>

---

<h2>附录 B · 关键流程图汇总</h2>

<h3>B.1 运行期导航</h3>

<pre><code>点击书内链接
  → htmx boost 拦截
  → 同章节片段？ → 我们自己执行跳转，不请求（§5.7）
  → XHR 取章节
  → pushState(章节真实 URL)        ← 必须在 swap 之前（I1）
  → swap #epubsite-content（innerHTML show:top）
  → syncChapter：样式 / body 属性 / 侧边栏高亮 / 标题（§5.4）

点击上一页 / 下一页
  → 不经过 boost（这两个控件的 href 每章都变，boost 只会记住第一次那章）
  → 运行期读当前 href → preventDefault → htmx.ajax(target #epubsite-content, push 该 URL)
  → 之后的流程与上面完全相同（同一套 swap 与 syncChapter）</code></pre>

<h3>B.2 令牌入口</h3>

<pre><code>GET /OEBPS/text/@ch03.xhtml
  → 404（响应体 = 引导页）
  → 探测 .epubsite-root 定位站点根
  → epubsite.html?p=%2FOEBPS%2Ftext%2Fch03.xhtml
  → replaceState 到真实路径
  → 加载章节，侧边栏就位</code></pre>

<h3>B.3 站点根入口</h3>

<pre><code>GET /
  → index.html（中转页）
  → 跳转 epubsite.html，不留在历史记录里（§8.3 约束 4）</code></pre>

<h3>B.4 站点根来源与可移植性（I4）</h3>

<pre><code>壳：位置已知 → SITE_ROOT = 自身目录（启动时冻结）
引导页：位置未知 → 向上探测 .epubsite-root
两者共同构成「换域名/换子路径无需重新构建」</code></pre>

---

<h2>附录 C · 实现细节与依赖选型</h2>

<h3>C.1 模块划分与依赖边界</h3>

<table>
<tr><th>路径</th><th>可用</th><th>由 lint 强制</th></tr>
<tr><td><code>src/shared/</code></td><td>什么都不行——无 import，无 <code>node:</code></td><td>是</td></tr>
<tr><td><code>src/build/</code></td><td>Node。永不碰 DOM</td><td>是</td></tr>
<tr><td><code>src/runtime/</code></td><td>DOM。永不碰 Node</td><td>是</td></tr>
</table>

<p><code>src/shared/</code> 同时被构建期与运行期引用（路径常量、令牌变换），所以它必须是零依赖的——它是两侧唯一共享的词汇表，两边对它的理解不可能不一致。</p>

<h3>C.2 依赖选型</h3>

<table>
<tr><th>依赖</th><th>角色</th></tr>
<tr><td><code>yauzl</code></td><td>唯一被信任做 ZIP 解析的库。手写 ZIP 解析是安全面，不是节省面</td></tr>
<tr><td><code>htmlparser2</code></td><td>解析 OPF / nav / NCX / 章节 <code>&lt;head&gt;</code>。不用完整 DOM：构建期不需要，而它把攻击面与内存占用都放大一个数量级</td></tr>
<tr><td><code>htmx</code></td><td>vendored 到 <code>_epubsite_assets/htmx.esm.js</code>，<b>不</b>从 CDN 取。上游 2.0.10 不发布压缩过的 ESM 构建，所以文件名就是上游真实的那个，不再自己压一份名字对不上的产物（E.3）</td></tr>
<tr><td><code>Pagefind</code></td><td><b>不是依赖</b>，只是被发现的外部工具（§4.9）</td></tr>
</table>

<h3>C.3 程序化 API 与 CLI 调用约定</h3>

<p><code>build()</code> 接受部分选项，未给的取默认值；抛出 <code>EpubSiteError</code>。<code>parseArgs</code> 严格模式。<code>serve</code> 作为位置参数识别，不引入子命令框架：多一个关键字不值得一个依赖，而框架会接管帮助文本，那份文本最终还是得手工跟规范对齐。</p>

<h3>C.4 运行期代码的产出方式</h3>

<p>四个 tsup 入口：<code>bin/epubsite</code>（Node，shebang）、<code>index</code>（库，含 dts）、<code>runtime/shell</code>（浏览器 ESM）、<code>runtime/token-iife</code>（浏览器 IIFE，压缩，内联进 404 引导）。</p>

<p>令牌 IIFE 是刻意的：引导页必须在构建站点时就能内联一段脚本，而不需要 esbuild。IIFE 的产物名要显式压制 tsup 的 <code>.global.js</code> 后缀。</p>

<p><code>shell.css</code> 与 <code>icon.svg</code> 由一段拷贝脚本放进 <code>build/runtime/</code>，构建期用 <code>runtimeAsset()</code> 定位。<b>资产定位靠 <code>import.meta.dirname</code> 而不是 <code>process.cwd()</code></b>：整个 <code>--out ./dist</code> 的意义就是 cwd 属于<i>调用者</i>，用它定位我们自己的资产会「在本仓库里能用、在别处全坏」。向上搜 <code>package.json</code> 而不是数 <code>..</code> 的层数——数层数是那种一加第三个入口就静默失效的算术。</p>

<h4>C.4.1 <code>package.json</code> 是发布边界</h4>

<p>根目录的 <code>package.json</code> 是 npm 包的唯一发布元数据来源。它必须声明 Node.js 引擎下限 <code>&gt;=20.11</code>、<code>epubsite</code> CLI 的 <code>bin</code> 入口 <code>build/bin/epubsite.js</code>、库入口 <code>build/index.js</code>、声明文件 <code>build/index.d.ts</code>，以及 <code>epubsite/package.json</code> 的显式导出。发布白名单 <code>files</code> 只包含 <code>build/</code>、<code>vendor/</code>、<code>README.md</code> 与 <code>LICENSE</code>；源码、测试、示例 EPUB 与构建脚本不属于发布物。</p>

<p>依赖边界也由它表达：<code>htmlparser2</code> 与 <code>yauzl</code> 是运行期依赖；<code>htmx</code>、TypeScript、tsup、Vitest、Playwright 与 ESLint 仅是开发期依赖。Pagefind 不在任何依赖字段中，它是 <code>--search</code> 请求时才发现的外部工具。<code>scripts/copy-assets.mjs</code> 把运行期需要但 tsup 不会发出的 CSS、SVG、许可证与 PWA 注册脚本复制到 <code>build/runtime/</code>，因此 <code>npm pack</code> 后的 <code>files</code> 白名单与资产定位规则必须保持一致。</p>

<h4>C.4.2 PWA 的离线令牌入口</h4>

<p>启用 <code>--pwa</code> 时，生成的 service worker 预缓存完整站点，并接管导航请求。若导航 URL 的最后一个路径段以 <code>@</code> 开头，它只返回预缓存的 <code>404.html</code>，并保留 <code>404</code> 状态码；因此现有的 404 引导仍负责把令牌还原为真实章节路径。普通缺失资源不会进入这条分支，继续按普通请求处理。</p>

<p><b>缓存查找只按 URL，不按请求对象。</b>Cache API 的匹配会把响应的 <code>Vary</code> 头与<i>请求</i>的头逐一比对：预缓存条目由一次普通 <code>fetch</code> 写入（<code>Accept: */*</code>），而导航请求带的是 <code>Accept: text/html,application/xhtml+xml,…</code>。因此只要托管方发送 <code>Vary: Accept</code>，两者就不相等，查找落空，站点看起来装好了、断网却是一片空白。静态站点每个 URL 只有一份表示，所以匹配时忽略 <code>Vary</code> 并丢弃查询串不是取舍：查询串从不选择另一个文件，而 <code>epubsite.html?p=…</code> 必须仍然找到壳。</p>

<p>同样的道理作用于写入端：若响应带 <code>Vary: *</code>，<code>Cache.put</code> 会直接拒绝，预缓存便整体失效。因此预缓存先取得响应、去掉 <code>Vary</code> 再写入，并且逐个文件写入而不是 <code>addAll</code>——<code>addAll</code> 是全有或全无，托管方只要拒绝一个条目（例如不提供 dotfile 的 <code>.epubsite-root</code>），整个站点就完全没有离线能力。失败条目会汇总为一条 <code>console.warn</code>，而不是让安装阶段静默中止。</p>

<p>404 引导会以 <code>HEAD</code> 请求探测 <code>.epubsite-root</code>。按 URL 查找后，<code>HEAD</code> 与预缓存的 <code>GET</code> 条目指向同一个键，service worker 返回无正文的对应响应。这样部署在子路径下的离线令牌链接也能找到站点根，而无需网络。</p>

<h3>C.5 确定性与 diff 稳定性</h3>

<p>不承诺跨运行字节一致（E.2）。承诺的是一组顺序纪律：显式排序、按 spine 序号回填、不把构建机绝对路径写进产物。目标是<b>diff 可读</b>。</p>

<h3>C.6 两处规范补漏</h3>

<h4>C.6.1 <code>--base-url</code> 路径形态的后果</h4>

<p>路径形态会被校验但<b>对产物不产生任何影响</b>。它是「站点住哪」的声明，而所有引用也都是相对或站点根相对的。唯一消费它的是 <code>rewrite</code> 模式的托管规则生成，而那个模式尚未实现。这个连带后果必须写明，否则「我设了 <code>--base-url</code> 却什么都没变」会被当成缺陷。</p>

<h4>C.6.2 <code>--name</code> 与 <code>index.html</code></h4>

<p><code>--name</code> 不得为 <code>index.html</code>：中转页的职责是「跳到壳」，而壳自己占了那个位置时两者冲突。这是<b>用法错误</b>，退出码 2，而不是让构建去猜。</p>

<h3>C.7 为什么清单拆成两份</h3>

<p><code>publication.json</code> 面向外部消费者，遵循标准；<code>shell-data.json</code> 面向壳自己，可以随实现演化。<b>把两者合一</b>的代价是：壳的每个内部细节都变成公开契约，或者标准产物被内部需求污染。两份的代价是一次重复的小数据（章节路径与标题），而这个重复是<b>可被测试钉住的</b>——断言两份对同一章节的路径一致即可。</p>

---

<h2>附录 D · 搜索</h2>

<h3>D.1 为什么是 Pagefind</h3>

<p>它索引<b>已构建的静态文件</b>，不需要服务器、不需要在页面里嵌运行时索引，且把索引切片成按需加载的小块。这正是静态产物的形状。</p>

<h3>D.2 三个会静默失败的坑</h3>

<table>
<tr><th>坑</th><th>后果</th></tr>
<tr><td><b><code>data-pagefind-body</code> 是全站开关</b></td><td>它有「只有标了这个属性的元素才被索引」的语义。标在壳上，索引里就只剩壳——而站点看起来完全正常，只是搜不到东西</td></tr>
<tr><td><b>默认 glob 会索引站点自身的页面</b></td><td>壳、中转页、404 引导都是 HTML，都在同一棵树里。默认递归 glob 会把它们全部收进去，于是搜索「关于这本书的文档」</td></tr>
<tr><td><b>索引构建必须排在最后</b></td><td>它索引的是产物；此后写入的任何文件对它都不可见</td></tr>
</table>

<h3>D.3 构建期集成</h3>

<p>见 §4.9。<b>失败是警告，退出码 0</b>。没有索引时按钮仍然输出并在按下时报告失败：一个点了没反应的按钮，比一个说明「索引没生成」的提示更糟。</p>

<h3>D.4 运行期</h3>

<p>见 §5.9。</p>

<h3>D.5 验收</h3>

<ul>
<li>构建后在 <code>_epubsite_assets/pagefind/</code> 下存在索引与组件包</li>
<li><code>pagefind-entry.json</code> 的 <code>page_count</code> ≤ spine 项数——这证明默认 glob 没被使用</li>
<li>壳里有搜索控件；<code>--no-spa</code> 下没有（没有运行期去驱动它）</li>
<li>在真实浏览器里：查询有结果、命中被高亮、点击结果<b>留在阅读器里</b>（侧边栏仍在、模态已关、<code>aria-current</code> 已设、URL 是章节的真实路径）</li>
<li>关闭控件在每个宽度都可见且可用</li>
<li>二进制不可用时：警告、退出 0、站点完整</li>
</ul>

<h3>D.6 已知局限</h3>

<ul>
<li>索引体积随书线性增长，没有对超大书的裁剪策略。</li>
<li>词干化与停用词由 Pagefind 决定，我们不干预。</li>
<li>搜索结果只按 Pagefind 的相关性排序，不考虑书本身的阅读顺序。</li>
</ul>

---

<h2>附录 E · 相对 v1.1 的修订记录（v1.2）</h2>

<p>v1.1 与 v1.2 均已冻结。以下逐条保留<b>为什么改</b>，因为每一条都是实现过程中被事实推翻的假设，而不是风格偏好。其内容<b>已并入</b> v1.3 正文，此处保留编号供追溯。</p>

<table>
<tr><th>#</th><th>修订</th><th>理由</th></tr>
<tr><td>E.1</td><td>G2 不再要求逐字节一致，改为路径集合 + 字节长度等价</td><td>见 §13.1</td></tr>
<tr><td>E.2</td><td>放弃跨运行字节级可复现承诺</td><td>见 §13.1、C.5</td></tr>
<tr><td>E.3</td><td><code>htmx.esm.min.js</code> → <code>htmx.esm.js</code></td><td>上游不发布压缩过的 ESM 构建。规范原本指着一个不存在的文件</td></tr>
<tr><td>E.4</td><td><code>.epubsite-root</code> 纳入保留命名空间</td><td>见 §3.2</td></tr>
<tr><td>E.5</td><td>新增宿主机约束与条目名来源的区别</td><td>见 §4.2、§12</td></tr>
<tr><td>E.6</td><td><code>publication.json</code> 改为 W3C REC 扁平结构</td><td>见 A.1</td></tr>
<tr><td>E.7</td><td>同一个以 <code>/</code> 开头的字符串，来源不同处置相反</td><td>见 §12</td></tr>
<tr><td>E.8</td><td>RTL 的「反转」明确为呈现层职责</td><td>见 §4.3</td></tr>
<tr><td>E.9</td><td><b>永久移除 <code>--book-dir</code></b></td><td>见 §1.2</td></tr>
<tr><td>E.10</td><td>移除 <code>numberOfPages</code> 与 <code>pagination</code></td><td>见 §1.2、§7.2</td></tr>
<tr><td>E.11</td><td>清单 <code>readingOrder</code> 只收 <code>linear</code> 项；<code>isPartOf</code> 改为单节点</td><td>见 §7.5</td></tr>
<tr><td>E.12</td><td><code>shell-data.json</code> 不再重复书籍节点</td><td>见 A.2</td></tr>
</table>

---

<h2>附录 F · 相对 v1.2 的修订记录（v1.3）</h2>

<p>E 记的是「被事实推翻的假设」，F 记的是「v1.2 根本没说、而实现中我们必须回答的问题」。后者的主体是一类此前完全没有被规范覆盖的东西：<b>布局</b>。</p>

<table>
<tr><th>#</th><th>修订</th><th>理由</th></tr>
<tr><td>F.1</td><td><b>新增 I6：文档永不滚动，滚动是面板各自的职责</b>（§2、§5.10、§11.3）</td><td>v1.2 通篇没有一句关于布局的话，而实现中四个独立缺陷全部源自同一条被忽略的 CSS 规则：<code>1fr</code> 轨道的下限是<b>内容</b>而非 0。同一类错误在四处各犯一次（<code>body</code> 的行、<code>body</code> 的列、<code>#epubsite-frame</code> 的列、窄屏的列），其中最后一次的元凶是工具栏里不换行的 flex 项。规则本身是抽象的（「每条承载内容的轨道都声明 <code>minmax(0, …)</code>」），而它的四个实例是具体的，因此两者都写进规范</td></tr>
<tr><td>F.2</td><td><b>新增 I7：第三方组件的内部状态由其 API 独占</b>（§2、§5.9）</td><td>直接对 Pagefind 模态内部的 <code>&lt;dialog&gt;</code> 调 <code>showModal()</code>，会打开对话框却让组件的 <code>_isOpen</code> 仍为 <code>false</code>，于是<b>组件自己渲染的关闭按钮点击后毫无反应</b>。这不是配置错误，是绕过封装的必然结果：组件用它自己的状态推断该做什么，我们让那个状态说了谎</td></tr>
<tr><td>F.3</td><td><b>新增 I2 的适用范围</b>：凡会被「重新解析」的壳 URL 都算（§2.2、§5.3）</td><td>I2 原先读起来像「链接要绝对化」。favicon 是反例：它不是链接、没人点它，但浏览器在文档 URL 变化后会按当前基准<b>重新解析</b>它的 <code>href</code>，于是相对写法在导航后请求 <code>/OEBPS/text/_epubsite_assets/icon.svg</code> 而 404——并且静默，因为 favicon 404 只表现为图标不显示。规则按「会不会重解析」判，样式表因此被正当地豁免</td></tr>
<tr><td>F.4</td><td><b>新增 §5.11 窄屏抽屉</b>，含不变量「覆盖层不得盖住开关它的控件」</td><td>抽屉原本占满视口高度，打开即盖住打开它的按钮，唯一出路是刷新。修法是几何的（抽屉从工具栏下方开始）而不是加一个关闭按钮：一个控件、一个布尔量，不可能互相矛盾。连带的构造要求是工具栏高度由一个令牌精确决定（§5.10）</td></tr>
<tr><td>F.5</td><td><b>新增 §5.9 检索运行期</b>与 §1.4 实现状态</td><td>v1.2 的附录 D 写到「运行期」就停在方案层面，没有记录模态归属、关闭控件的宽度策略、以及结果点击必须拦截这三件实现中确定下来的事</td></tr>
<tr><td>F.6</td><td><b>G8 从「可选」改为目标</b>；<code>--search</code> 与 <code>icon.svg</code> 进入产物结构（§3.1、§3.2、§9）</td><td>搜索已实现，而图标是壳的固有组成部分——它在 <code>--no-spa</code> 下也存在（那是唯一与样式表一起发布的资产）。两者此前不在规范里</td></tr>
<tr><td>F.7</td><td><b>新增 §13.4 测试方法论</b></td><td>三条纪律各由一次实际浪费换来：把未复现的失败断言改成 <code>fixme</code>（等于删掉它）、写了在布局全坏时也会通过的断言（因为 <code>overflow: hidden</code> 的 body 仍可被程序化滚动）、用 <code>toBeVisible()</code> 断言一个被覆盖的按钮「可用」。这些不是风格偏好，是错误答案的具体形状</td></tr>
<tr><td>F.8</td><td>术语表补入「面板」「不可断令牌」「降级」；§1.2 补入「不为内容重新排版」及其唯一例外</td><td>I6 要求断行，而断行是壳对书内容的唯一一处呈现干预。不写明例外，§1.2 的承诺就会与 §5.10 的实施相矛盾</td></tr>
<tr><td>F.9</td><td><b>章节 <code>url</code> 改为数组，运行期并入真实地址与令牌地址</b>（§5.8、§7.3、§7.5、§8.5、§9）</td><td>v1.2 与 v1.3 都写了「令牌路径在整个系统里的唯一用途是剪贴板」。这条断言被一个具体需求推翻：只给真实地址时，抓取器要么索引裸页面（可读，但没有阅读器），要么根本看不到章节节点。列两个地址等于说「这一章在这两个地址都能到达」，这是真的。它要求把两句话分开——canonical（仍否决）与 <code>url</code> 列表项（采纳）——并要求运行期承担这个字段，因为「站点此刻被打在哪个源下」构建期无从得知（G7）。顺带修掉一处构造缺陷：构建期写 <code>url</code> 时直接用 zip 里的条目名，含空格的书会写出一个带空格的「URL」，而运行期写的是浏览器形态；同一个地址两种拼法使「已有则跳过」失效，地址被列两遍。改法是构建期按 URL 规则编码，运行期按规范形态比较。<b>这也是首次出现「必须原地改写既有章节」的情况，理由记在文首</b></td></tr>
<tr><td>F.10</td><td><b>canonical 只属于落地页：进入章节时移除，回到落地页时恢复</b>（§4.6、§5.4、§5.6、§7.5、§8.5、§9）</td><td>canonical 此前是壳 <code>&lt;head&gt;</code> 里的静态标签，因此在阅读器里<b>永远</b>存在——而它断言的是「本文档住在这里」。读者进入章节之后这句话是假的，且是后果最重的一句假话：它告诉爬虫每一章都是落地页的副本。修法不是在构建期少写一个标签（那样落地页也失去了它），而是承认它是一个<b>槽位</b>：由 §5.4 的同一个同步切换，标签带 <code>data-epub-canonical</code> 让运行期找得到它。恢复时保留<b>原节点</b>并插回它当时的前一个后继兄弟之前，而不是重新创建后追加——否则 <code>&lt;head&gt;</code> 的结构会随运行期槽位的增减而漂移。<b>章节不写 canonical，连真实地址也不写</b>：读者是壳，替章节声明它住哪里不是它该做的事。同时删去一处从未兑现的旧陈述：<code>og:image</code> 从来没有被实现过</td></tr>
<tr><td>F.11</td><td><b>工具栏新增「首页」控件，目录开关改为符号</b>（§5.1、§5.7、§5.11、§11.1）</td><td>两点合成一条，因为它们是同一个问题：工具栏此前没有任何回到落地页的路径（只能按「后退」），而那个唯一带文字的控件恰好在最窄的屏幕上最重要。首页控件是<b>链接</b>而不是按钮——它是导航，中键与新标签页都该照常工作——因此靠两个属性成立：<code>data-shell</code> 让它在 <code>pushState</code> 之后仍指向站点根，<code>hx-select="#epubsite-content &gt; *"</code> 让「请求壳」变成「把面板内容换成落地页」。后者是承重的：增强导航请求回来的是一整份壳，而 htmx 的 <code>hx-select</code> 交出的是<b>匹配到的节点本身</b>，选中 <code>#epubsite-content</code> 会把面板套进它自己（重复 id、两个侧边栏）。目录开关去掉文字之后可及名称只剩 <code>aria-label</code>；连带的样式陷阱也记进 §5.11：符号控件的样式组是两个 id 宽，<code>#epubsite-toc-toggle</code> 的显隐规则若仍写一个 id 就会输给它，开关将在所有宽屏下现形</td></tr>
<tr><td>F.12</td><td><b>落地页末尾加入对本项目的致谢行</b>（§4.6、§5.1、§11.1、§13.2）</td><td>它写在 <code>#epubsite-content</code> 里面，因此<b>只属于落地页</b>：章节打开时面板被整体替换，致谢随之消失，首页控件把落地页换回来时它一并回来；深链入口从未显示它。这是刻意选的，不是将就——把致谢固定在视口底部（<code>#epubsite-frame</code> 的第三行）会让 §5.10 那句「每条承载内容的网格轨道都声明 <code>minmax(0, …)</code>」自相矛盾，因为工具栏那一行本来就已经是 <code>auto</code>；那意味着额外一次措辞收紧与一组布局探测器的重新标定，换一行代码不值得。链接是真正的锚点：<code>target="_blank"</code> 配 <code>rel="noopener noreferrer"</code>，并按 §5.7 标 <code>hx-boost="false"</code>。实测 htmx 本来也不会接管它——<code>isLocalLink</code> 比较主机名，且 <code>boostElement</code> 要求 <code>target</code> 为空或 <code>_self</code>——但把结论写出来比让它靠推断成立更好。验收用<b>真点击</b>（context 级路由桩住 github.com，断言弹窗落在仓库地址），因为被 boost 吃掉的跨源链接与能用的链接看起来完全一样。URL 是渲染器里的一个常量，不从 <code>package.json</code> 读：<code>render/</code> 不碰文件系统，<code>readPackageVersion()</code> 保持 CLI 专属。同一条决定下<b>没有</b>提供关闭开关，若出版商日后要求，再加 <code>--no-credit</code> 并记进未决项</td></tr>
<tr><td>F.13</td><td><b>工具栏新增按 spine 阅读顺序翻页的上/下一页</b>（§5.1、§5.4、§5.7、§7.5、§12、§13.2、A.2）</td><td>读这本书此前只有两条路：侧边栏，或者后退。翻页走的是<b>阅读序列而非侧边栏</b>，两者本来就不同（§7.5、E.11）：侧边栏展示书自己的目录，翻页走 <code>linear</code> spine 项——与 <code>publication.json</code> 的 <code>readingOrder</code> 同一份列表，因此构建期把它抽成一个函数（<code>readingOrder()</code>）供两边使用，两个产物不可能对「第二章之后是什么」有不同看法；运行期则把它放进 <code>shell-data.json</code>（<code>byKey</code> 含所有 spine 项且键序无契约，不能充当序列）。查找只有一条规则：找不到当前位置就当作「在序列之前」，于是落地页、未知路径与 <code>linear="no"</code> 的文档全部得到同一个结果——后退无处可去，「下一页」指向第一章，无需任何特例。两端无目标时控件变灰留在原地（去掉 <code>href</code>，保留 <code>role=link</code> 与 Tab 停靠）。<b>实现上最值得记住的一条坑：这两个控件不能只靠 boost</b>——<code>boostElement</code> 在处理节点时读一次 <code>href</code> 并闭包住它，而它们的 href 每章都变，于是点击请求的是首次被处理时那一章，又被同路径短接取消，<b>什么也不发生且无任何报错</b>。完整的失败机制、修法的四条理由与推广规则记在 <b>§5.12</b>；这里只留结论：标 <code>hx-boost="false"</code>，交换由运行期用 <code>htmx.ajax</code> 发起，<code>href</code> 留给浏览器。RTL 下这对控件按 §12 镜像，而镜像的呈现恰好与 LTR 一样（箭头在两种方向下都朝外），所以规范里写明：只比位置看不出对错</td></tr>
<tr><td>F.14</td><td><b>工具栏溢出时横向可滚</b>（§5.10、§11.3、§13.2）</td><td>控件尺寸用 <code>rem</code>，所以「手机宽度 + 大号默认字体」会让一整行超出容器；此时书名早已缩到 0，flex 行只能溢出，而 <code>body</code> 是 <code>overflow: clip</code>，于是最右边的控件被<b>永久藏起来</b>——抽屉那个缺陷的另一个翻版（「画在容器之外就是够不着」）。修法就是让它滚：<code>overflow-x: auto</code> 配一条细滚动条，块轴保持一行不滚。两处代价必须记账：滚动条与控件抢的正是 <code>--shell-toolbar-height</code> 那点余量，所以块内边距从 0.5rem 收到 0.375rem；<code>overflow-y: clip</code> 在这种组合下会被引擎算成 <code>hidden</code>（实测），规范因此写 <code>hidden</code> 并在 §5.10 说明为什么它在这里是安全的</td></tr>
<tr><td>F.16</td><td><b><code>@id</code> 照抄 <code>dc:identifier</code>，没有标识符时用标题的 slug；删掉 <code>W_IDENTIFIER_UNPARSEABLE</code></b>（§7.4、§7.5、§7.7、§12、§12.1）</td><td>旧规则把「不是 URN/ISBN/UUID/URL」的标识符取文本 SHA-256 前 16 位、装进自造的 <code>urn:epubsite:</code>，并发警告说「改文本即改身份」。它想要的是让 <code>@id</code> 保持合法 IRI，代价却是把身份从书手里拿走：五本 IDPF 样本里有四本的标识符不是 URN，于是四本书的身份都由我们计算，而 G7 要的恰好是身份来自书。本版把规则与警告一起删掉——<b>照抄</b>，例外只有两个：裸 ISBN 与裸 UUID 补前缀，因为补前缀无损、且让一个裸数字不再有歧义。顺带补上一个更旧的缺口：<code>identifier</code> 原先只写「第二条非 ISBN 标识符」，于是标识符不是 ISBN 的书一个 <code>identifier</code> 都没有——那正是四本样本的样子；现在它取<b>被选中</b>的那一条（§4.2），而同一数值仍不会同时落进 <code>isbn</code> 与 <code>identifier</code>。空标识符归入「没有标识符」：「没有」是事实，<code>@id: ""</code> 是假装有。标题替代者的 slug 规则也写进 §7.4，其中 <code>\p{M}</code>（分解形里的重音是组合记号）与不随区域设置变化的小写各对应一个会静默出错的细节。<b>E.13 的 URL 特例被本条吸收</b>：此后没有「URL 是特例」这回事，URL 只是照抄的一种。§12.1 的清单因此少一项，而它依旧被声明为完整清单</td></tr>
<tr><td>F.17</td><td><b>新增 <code>--content-style book|reader</code>：阅读器可以完全不使用书的样式表</b>（§1.2、§5.4、§5.5、§5.14、§9、§11.2、§12、A.2）</td><td>本版之前有一个具体缺口，而不是一个理论缺口：<code>--theme</code> 只决定壳自己的调色板，书的正文则是书说了算——一本写死黑字白底的书，在深色主题下得到的是「深色外壳包着一张白纸」。填法不是给内容强加颜色（那会与 §1.2 冲突到底），而是承认有些出版商要的正是「用阅读器的排版」。于是新增一条选项，值为 <code>reader</code> 时：构建期不再把书的样式表写进 <code>shell-data.json</code>（每章的 <code>headStyles</code> 变成三个空数组，附带好处是书的 <code>&lt;style&gt;</code> 正文不再随产物传输），改为捬上一张阅读器自带的排版默认（<code>src/runtime/reader.css</code>）；运行期照旧往同一个槽位里注入，只是内容换了一张——因此运行期没有模式分支，层序也不变（§5.5：它仍在 <code>@layer epub</code>，仍输给 §5.10 的布局不变量）。三处实现细节各有理由：只做排版不做装饰，颜色一律从 <code>--shell-*</code> 令牌取（否则暗色主题下会出现第二套颜色在漂移）；所有选择器限定在内容区，因为这张表活着的时候侧边栏与工具栏也在同一个文档里；<code>pre</code> <b>不给</b> <code>overflow</code>，那是 F.14 已经量过的一条结论。承诺的边界也写明：它管的是<b>样式表</b>，书标记里的 <code>style="…"</code> 与 <code>align</code>/<code>bgcolor</code> 仍然是标记，零改写不允许我们动它们。无处生效时（<code>--no-spa</code>、固定版式书）退出码 2 并说明是哪一种——一张只能由壳应用的样式表，在没有壳时只能被无视，而这正是 §9 一直拒绝的那类失败。落地页不加提示：这是出版方自己的选择，不是书逼我们降级</td></tr>
<tr><td>F.18</td><td><b>壳的类名与 id 一律加 <code>epubsite-</code> 前缀</b>（§5.1、§5.10、§5.11、§5.12、<b>§5.13</b>、§11.1、§11.2）</td><td>书的内容被交换进壳的<b>同一个文档</b>，书的样式表在章节显示期间也活着，于是「壳的选择器」与「书的标记」在同一棵树上求值，两个方向都会出事。方向一（书的规则打到壳）有一个具体到可以复述的后果：窄屏下壳自己的 <code>#toc</code> 规则是 <code>position: fixed</code> 的抽屉，因此书里一个普通的 <code>&lt;nav id="toc"&gt;</code> 会变成一块浮动的覆盖层——书自己的目录被阅读器的样式改造成了阅读器的控件；同一条规则还会让侧边栏本身消失。方向二（壳的规则打到书）是方向一的反面，而且更容易被忽略：壳在更强的层里（§5.5），所以书里同样叫 <code>.notice</code> 的告示块会拿到壳的左边框与底色——这不是书用错了名字，是壳越界了。修法只能是换词：加前缀，结构与层序一处不动。<b>两条容易被顺手做错的细节写进了 §5.13</b>：id 必须保持 id（符号控件那一组的宽度是两个 id，换成类选择器会输给 <code>#epubsite-toolbar button</code>，静默推翻 §5.11 那条陷阱记录的修法）；<code>data-*</code> 标记与第三方类名（<code>.htmx-indicator</code>、<code>.pf-modal-close</code>、<code>.pagefind-ui__*</code>）一律不碰。规则由测试守着：单元测试读 <code>shell.css</code> 断言每个类/id 选择器都带前缀（白名单只有那两个第三方名字，且要求它们确实出现，免得白名单变成垃圾桶），集成测试断言构建出的壳里每个 id/class 记号都带前缀、且壳自己属性里引用的 id 都真实存在——后者正是重命名最容易漏的一处。e2e 增加一本专门敌对的书（样式表把上面这些通用名字配 <code>display: none</code>），断言壳的面板、侧边栏、工具栏全都还在；同一份样式表对书自己的元素仍然生效，作为「确实加载了」的对照。顺带修掉一处与本题无关但同样会误导人的旧陈述：§11.2 写的断点 <code>40rem</code> 早已不是实现里的值（实现是 <code>52.5rem</code>，推导见 §5.10）。附录 F 里先前几行引用的壳选择器也一并改成了当前名字——它们描述的元素都还在，留着旧名只会让人按图索骥地扑空</td></tr>
<tr><td>F.19</td><td><b>分享的反馈从按钮的 <code>::after</code> 移到工具栏之外的状态元素</b>（§5.8、§5.10、§5.11、§11.1）</td><td><b>这是一次回归，而成因值得写下来。</b>F.14 为了让工具栏横向可滚给它加了 <code>overflow-y: hidden</code>（那种组合下引擎把 <code>clip</code> 算成 <code>hidden</code>，§5.10 已记），于是工具栏成了一个<b>裁剪</b>容器；而「Link copied」当时是分享按钮的 <code>::after</code>、<code>position: absolute</code>、定位在按钮<b>下方</b>——整块落在工具栏盒子之外，被裁掉了。实测：按钮底边 40px、工具栏盒子到 52px、气泡从 46px 开始，只有底部内边距那一条 6px 露出，文字一个像素也看不见。<b>比缺陷本身更值得记的是它的测试</b>：那条 e2e 只断言按钮上有 <code>data-flash</code> 属性，而属性一直在——测试把一个看不见的反馈认证成了好的，F.7 的同一课再上一遍。修法不是把气泡挪几像素，而是承认「必须逃出容器裁剪的消息不能布在容器里」：改成 <code>&lt;body&gt;</code> 下的一个 <code>role="status"</code> 元素，<code>position: fixed</code> 锚在工具栏下方；<code>pointer-events: none</code> 让它永远不挡点击；空状态用 <code>opacity</code> 而不是 <code>display: none</code> 隐藏，因为一个在填充那一刻才进入文档的实时区域不会被读出。顺带两件事：消息不再是生成的伪内容，而是一次真正的朗读（按钮是符号，结果本来就是这个控件唯一能说出的东西）；该元素在内容面板之外，所以书的 <code>p { … }</code> 会够到它——这是 F.15 未决项中「类型选择器」那一条的第二个实例，因此它的排版属性全部显式声明，不靠继承。新的探测器三件套：断言元素存在且带 <code>role="status"</code>、断言它在 <code>&lt;/header&gt;</code> 之后（结构），以及<b>在浏览器里做命中测试</b>——<code>getBoundingClientRect</code> 与 Playwright 的可见性都不看祖先裁剪，只有「在气泡中心点 <code>elementFromPoint</code> 得到的就是它」这一句会红。实测：把元素放回旧结构后，盒仍在、属性仍在，命中结果却是内容面板，三条断言全红</td></tr>
<tr><td>F.20</td><td><b><code>&lt;body&gt;</code> 的盒子是壳的：新增最早层 <code>shell-invariants</code>，盒子的整组属性在此声明并全部 <code>!important</code></b>（<b>§5.5</b>、§5.10）</td><td>失败是现成的，来自一本公开的书：Heydon Pickering 的 <i>Every Layout</i>（<code>every-layout.surge.sh</code>）在 <code>@media (min-width: 800px)</code> 里给 <code>body</code> 设了 <code>max-inline-size: 68ch</code>。壳从未声明过这个属性，而层序只解决<b>冲突</b>（§5.5 自己写着这条），于是一条普通的、没有任何 <code>!important</code> 的书的规则就把 1038px 的两栏视口裁成 638px 的一栏，内容区只剩 358px，右边 400px 是空白。修法不是再补一条属性——那只是下一次漏声明的开始——而是把 <code>&lt;html&gt;</code>/<code>&lt;body&gt;</code> 自身的盒子当成一份契约整组写下来：display、position/inset/float、尺寸与 max/min、内外边距、边框、overflow、网格轨道与 gap、字体与配色，以及 transform/zoom。<b>但 <code>!important</code> 的层序与普通声明相反</b>：<code>@layer epub</code> 里的 <code>!important</code> 赢过 <code>@layer shell</code> 里的 <code>!important</code>，所以在 <code>shell</code> 层里加 <code>!important</code> 挡不住书的 <code>body { display: block !important }</code>。唯一能赢的位置是声明在 <code>epub</code> <b>之前</b>的层，于是第一行变成 <code>@layer shell-invariants, epub, shell;</code>。代价是一条必须由测试守住的规则：对普通声明这一层最弱，<b>漏一个 <code>!important</code> 就等于把该属性让给书，而且完全静默</b>——<code>test/unit/shell-invariants.test.ts</code> 解析该层并逐条断言。窄屏的单栏覆盖也一并移入该层：它与基础两栏规则同为 <code>!important</code>，只有在同层内靠源序才能生效。e2e 增加一本把 Every Layout 的原规则与一组 <code>!important</code> 敌意规则叠在一起的书，断言 <code>body</code> 仍是 grid、无尺寸约束、宽高等于视口、内容区右边缘在屏内。刻意<b>不</b>冻结 <code>direction</code>：方向属于书，运行期已从 <code>dir</code> 同步，冻住它会把 RTL 书改回 LTR</td></tr>
<tr><td>F.21</td><td><b>新增 §5.15：交换前把响应按 XHTML 解析并归一化前缀</b>（§5.4、§5.14、§10、§13.2）</td><td>又一条来自部署现场的缺陷，形态与 F.20 相反：F.20 是书的样式打到了壳，这一条是<b>壳的解析方式打坏了书的内容</b>，而且<b>有两处</b>。<i>Handbook of Financial Risk Management</i> 的每个公式都是 <code>&lt;mml:math xmlns:mml="…"&gt;</code>（一章 14,583 个带前缀元素），多行推导则写成每行以空的 <code>&lt;mml:mtd/&gt;</code> 开头的 <code>mtable</code>。裸页面按 <code>application/xhtml+xml</code> 送出、由 XML 解析器处理，两处都对；壳里文档是 HTML，而 HTML 解析<b>不认识前缀</b>（只有裸的 <code>&lt;math&gt;</code> 才进入 MathML 外来内容模式，于是这些元素成了 <code>display: inline</code> 的未知元素，280 个公式塌成粘在一起的字符），并且<b>只在外来内容里承认自闭合标记</b>（<code>&lt;mml:mtd/&gt;</code> 打开一个永不关闭的单元格，下一个单元格成了它的子节点：每个等式从两列变一列）。<b>第一版修法只修了名字</b>——交换后按 <code>xmlns:*</code> 重建带前缀元素——并在部署前就撞上了第二处：名字对了、层级已经错了，而任何重命名都还原不出「哪个子节点原本是兄弟」。于是修法上移一层：在 <code>htmx:beforeSwap</code> 里替换 <code>detail.serverResponse</code>（htmx 先交给监听器再解析交换），用 <code>DOMParser</code> 按 <code>application/xhtml+xml</code> 解析、把 body 导入 HTML 文档、按文档自己声明的命名空间把带前缀元素改名为本地名，再序列化回字符串——交给 htmx 的是 <code>&lt;math&gt;</code>/<code>&lt;svg&gt;</code> 这种它认识的写法，且序列化必然写出显式结束标签。没有带前缀元素的响应只付一个正则；解析失败（非良构 XML）则原样放行，不做部分归一化。第一版那张写死的前缀表因此删除——命名空间改由 XML 解析从书自己的声明里读出，<code>xmlns:mml</code> 写在 <code>&lt;html&gt;</code> 上也照样生效。历史快照无需第二遍：序列化器按本地名写出 <code>&lt;math&gt;</code>，恢复时解析器自己落回 MathML（有测试钉住）。实测（那一章 469KB、17,817 个元素）：解析 14ms、导入 20ms、改名 78ms、序列化 2ms，另加 htmx 的 HTML 重解析 23ms。探测器全是「只有正确解析才产生」的值——未知元素算出 <code>display: inline</code>，MathML 的 <code>mfrac</code> 算出 <code>display: block math</code>；未知元素忽略 <code>fill</code>，SVG 的 <code>rect</code> 会把它画出来；<code>mtable</code> 的一行有两个 <code>mtd</code>、第一个为空，而嵌套的单元格算作 <code>block</code>。移除接线后第一条即红</td></tr>
</table>

<h3>F.15 未决项</h3>

<table>
<tr><th>项</th><th>状态</th></tr>
<tr><td><code>--hosting rewrite</code> / <code>all</code></td><td>按约定<b>不实现</b>，源码留报错桩（退出码 2），桩的注释里写明完整契约。连带后果见 §4.8、C.6.1</td></tr>
<tr><td>CLI 暴露 <code>--host</code></td><td><code>startServer</code> 支持 <code>host</code>，<code>args.ts</code> 的选项表里没有它。<b>缺口</b>：命令行传 <code>--host</code> 会报用法错误。修法很小（选项表加一项），但既然 §9 的选项表是契约，就得先决定它是否应该在契约里</td></tr>
<tr><td>书的代码块设了 <code>white-space: pre</code> 时</td><td>长行仍会产生横向滚动条。当前有意不动它：那需要把书的内容改成 <code>pre-wrap</code>，属于 §1.2 所限制的呈现干预，而「一条被包住的滚动条」是可接受的代价。<b>若要改，是一行</b>，但应当是明确的产品决定而非默认行为</td></tr>
<tr><td>路径穿透的最终防线归属</td><td>委托给解包库（yauzl 的 <code>validateFileName</code>），以测试钉住而非再加一道永远跑不到的守卫。换解包库必须重新验证这两条断言</td></tr>
<tr><td>搜索索引规模</td><td>无裁剪策略（D.6）。对超大书，索引体积随正文线性增长</td></tr>
<tr><td>类型选择器打到壳的那一半（命名空间管不到）</td><td>书的 <code>nav { display: none }</code> 仍会让侧边栏消失：层序只解决<b>冲突</b>，而壳没为 <code>#epubsite-toc</code> 这类元素声明过 <code>display</code>（§5.5、§5.13）。修法是把 §5.10 那条规则推到每个 chrome 元素上——「决定壳自身布局的属性，壳必须自己声明」——但那是一次逐元素的测量与声明清单，与命名无关，因此留在这里而不是混进 F.18</td></tr>
</table>

<div align="center">
<sub>规范结束 · v1.3</sub>
</div>
