<div class="hero">
<div class="eyebrow">Energy IoT Notes · 从电表到平台</div>
<h1>让每一度电都说得清楚</h1>
<p>从电流互感器里的 5 安培，到报表上的电费、节能量和碳排放。讲清每个数字怎么来、误差多大、哪里容易错，例子都用同一个虚构工厂，计算全部实际跑过。</p>
<div class="hero-actions">
<a class="btn btn-primary" href="#/basic/roadmap">从学习路线开始</a>
<a class="btn btn-ghost" href="#/smart/cheatsheet">直接看公式速查</a>
</div>
</div>

<div id="reviewBox"></div>
<div id="home-stats"></div>

## 学习地图

<figure class="fig">
<svg viewBox="0 0 760 240" class="dg" role="img" aria-label="学习路线：电学基础、电能计量、电能质量、采集与通信、数据平台、节能与双碳、智能与复习">
<text class="ts" x="380" y="22" text-anchor="middle" dominant-baseline="middle">上排弄懂现场的量，下排把数据用起来</text>
<a href="#/basic/roadmap">
<rect class="b1" x="20" y="40" width="162" height="60" rx="10"/>
<text class="tb" x="101" y="60" text-anchor="middle" dominant-baseline="middle">① 电学基础</text>
<text class="ts" x="101" y="81" text-anchor="middle" dominant-baseline="middle">有功、三相、功率因数</text>
</a>
<line class="l" x1="182" y1="70" x2="206" y2="70" marker-end="url(#arr)"/>
<a href="#/metering/meter">
<rect class="b2" x="206" y="40" width="162" height="60" rx="10"/>
<text class="tb" x="287" y="60" text-anchor="middle" dominant-baseline="middle">② 电能计量</text>
<text class="ts" x="287" y="81" text-anchor="middle" dominant-baseline="middle">互感器、误差、电费</text>
</a>
<line class="l" x1="368" y1="70" x2="392" y2="70" marker-end="url(#arr)"/>
<a href="#/quality/overview">
<rect class="b3" x="392" y="40" width="162" height="60" rx="10"/>
<text class="tb" x="473" y="60" text-anchor="middle" dominant-baseline="middle">③ 电能质量</text>
<text class="ts" x="473" y="81" text-anchor="middle" dominant-baseline="middle">谐波、暂降、不平衡</text>
</a>
<line class="l" x1="554" y1="70" x2="578" y2="70" marker-end="url(#arr)"/>
<a href="#/comm/modbus">
<rect class="b5" x="578" y="40" width="162" height="60" rx="10"/>
<text class="tb" x="659" y="60" text-anchor="middle" dominant-baseline="middle">④ 采集与通信</text>
<text class="ts" x="659" y="81" text-anchor="middle" dominant-baseline="middle">Modbus、网关、MQTT</text>
</a>
<a href="#/data/model">
<rect class="b1" x="113" y="148" width="162" height="60" rx="10"/>
<text class="tb" x="194" y="168" text-anchor="middle" dominant-baseline="middle">⑤ 数据平台</text>
<text class="ts" x="194" y="189" text-anchor="middle" dominant-baseline="middle">建模、清洗、统计</text>
</a>
<line class="l" x1="275" y1="178" x2="299" y2="178" marker-end="url(#arr)"/>
<a href="#/saving/baseline">
<rect class="b2" x="299" y="148" width="162" height="60" rx="10"/>
<text class="tb" x="380" y="168" text-anchor="middle" dominant-baseline="middle">⑥ 节能与双碳</text>
<text class="ts" x="380" y="189" text-anchor="middle" dominant-baseline="middle">基线、M&amp;V、储能</text>
</a>
<line class="l" x1="461" y1="178" x2="485" y2="178" marker-end="url(#arr)"/>
<a href="#/smart/forecast">
<rect class="b3" x="485" y="148" width="162" height="60" rx="10"/>
<text class="tb" x="566" y="168" text-anchor="middle" dominant-baseline="middle">⑦ 智能与复习</text>
<text class="ts" x="566" y="189" text-anchor="middle" dominant-baseline="middle">预测、检测、速查</text>
</a>
<line class="l" x1="659" y1="100" x2="659" y2="124"/>
<line class="l" x1="659" y1="124" x2="194" y2="124"/>
<line class="l" x1="194" y1="124" x2="194" y2="148" marker-end="url(#arr)"/>
</svg>
<figcaption>图 1：七个阶段的推荐顺序，方块可点击</figcaption>
</figure>

## 按目标选路线

| 你想做什么 | 怎么读 |
| --- | --- |
| **做软件，要接电表、建平台** | [电表原理](#/metering/meter) → [互感器](#/metering/ct) → [Modbus 实战](#/comm/modbus) → [边缘网关](#/comm/gateway) → [数据模型](#/data/model) → [数据质量](#/data/quality) |
| **看懂并降低电费** | [电费构成](#/metering/tariff) → [功率因数](#/basic/power-factor) → [光伏与储能](#/saving/storage) |
| **做节能项目** | [能耗统计](#/data/statistics) → [能耗基线](#/saving/baseline) → [M&V](#/saving/mv) → [碳排放](#/saving/carbon) |
| **排查电能质量问题** | [指标与限值](#/quality/overview) → [谐波](#/quality/harmonics) → [电压暂降](#/quality/sag) → [三相不平衡](#/quality/unbalance) |
| **数据对不上，要找原因** | [精度与误差](#/metering/accuracy) → [接线错误](#/metering/ct) → [数据质量](#/data/quality) → [速查表](#/smart/cheatsheet) |

<div id="home-cats"></div>

## 每篇怎么用

- **先看「一句话版本」**，再跟着「例子」里的表格把数字算一遍。
- 计算用 Python 演示，**代码可以从上到下依次复制运行**；不写代码也能看懂，每个结果都有文字解释。
- 国家标准、政策和排放因子都注明了出处。它们会更新，各地执行也有差异，**用于设计、结算或申报前请核对现行原文**。涉及带电操作的内容，必须由有资质的人员执行。
- 自测题标记掌握程度后，会按 1 / 3 / 7 / 14 / 30 天安排复习，进度只存在本机浏览器。
- 快捷键：<kbd>Ctrl</kbd> + <kbd>K</kbd> 或 <kbd>/</kbd> 打开全文搜索。

相关笔记站：[模电数电](https://hhb97.github.io/electronics-notes/)、[嵌入式](https://hhb97.github.io/embedded-notes/)（串口与 Modbus 从站实现）、[Java 后端](https://hhb97.github.io/java-notes/)（MQTT 协议与 InfluxDB）、[Python](https://hhb97.github.io/python-notes/)。
