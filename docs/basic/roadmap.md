---
level: 基础
tags: [学习路线, 数据链路, 能源管理]
summary: 跟着一度电走一遍完整链路，看清电学、计量、通信、数据和节能分别解决什么问题，以及该按什么顺序学。
---

# 学习路线：从一度电到一条数据

> [!ABSTRACT] 一句话版本
> - 能源系统的难点不在写代码，而在**数字对不对**：链路上每一环都可能出错，而且多半不报错。
> - 先懂电学和计量，才看得出数据不合理；再学通信和数据处理，才存得下、算得准。
> - 学完应该能回答：这个数怎么来的、误差多大、能不能拿去结算。

## 一、一度电走过的路

<figure class="fig">
<svg viewBox="0 0 760 210" class="dg" role="img" aria-label="图 1：一度电从导线里的电流变成报表上一个数，经过的六个环节及各自容易出的错">
<rect class="b" x="16" y="34" width="104" height="58" rx="8"/>
<text class="tb" x="68" y="53" text-anchor="middle" dominant-baseline="middle">导线</text>
<text class="ts" x="68" y="74" text-anchor="middle" dominant-baseline="middle">300 A</text>
<rect class="b" x="16" y="140" width="104" height="34" rx="6"/>
<text class="ts" x="68" y="157" text-anchor="middle" dominant-baseline="middle">—</text>
<line class="ld" x1="68" y1="92" x2="68" y2="140"/>
<line class="l" x1="120" y1="63" x2="140" y2="63" marker-end="url(#arr)"/>
<rect class="b3" x="140" y="34" width="104" height="58" rx="8"/>
<text class="tb" x="192" y="53" text-anchor="middle" dominant-baseline="middle">互感器</text>
<text class="ts" x="192" y="74" text-anchor="middle" dominant-baseline="middle">变成 5 A</text>
<rect class="b4" x="140" y="140" width="104" height="34" rx="6"/>
<text class="ts" x="192" y="157" text-anchor="middle" dominant-baseline="middle">变比设错</text>
<line class="ld" x1="192" y1="92" x2="192" y2="140"/>
<line class="l" x1="244" y1="63" x2="264" y2="63" marker-end="url(#arr)"/>
<rect class="b1" x="264" y="34" width="104" height="58" rx="8"/>
<text class="tb" x="316" y="53" text-anchor="middle" dominant-baseline="middle">电表</text>
<text class="ts" x="316" y="74" text-anchor="middle" dominant-baseline="middle">算出电量</text>
<rect class="b4" x="264" y="140" width="104" height="34" rx="6"/>
<text class="ts" x="316" y="157" text-anchor="middle" dominant-baseline="middle">接线接反</text>
<line class="ld" x1="316" y1="92" x2="316" y2="140"/>
<line class="l" x1="368" y1="63" x2="388" y2="63" marker-end="url(#arr)"/>
<rect class="b1" x="388" y="34" width="104" height="58" rx="8"/>
<text class="tb" x="440" y="53" text-anchor="middle" dominant-baseline="middle">网关</text>
<text class="ts" x="440" y="74" text-anchor="middle" dominant-baseline="middle">读寄存器</text>
<rect class="b4" x="388" y="140" width="104" height="34" rx="6"/>
<text class="ts" x="440" y="157" text-anchor="middle" dominant-baseline="middle">字节序错</text>
<line class="ld" x1="440" y1="92" x2="440" y2="140"/>
<line class="l" x1="492" y1="63" x2="512" y2="63" marker-end="url(#arr)"/>
<rect class="b2" x="512" y="34" width="104" height="58" rx="8"/>
<text class="tb" x="564" y="53" text-anchor="middle" dominant-baseline="middle">平台</text>
<text class="ts" x="564" y="74" text-anchor="middle" dominant-baseline="middle">求差、汇总</text>
<rect class="b4" x="512" y="140" width="104" height="34" rx="6"/>
<text class="ts" x="564" y="157" text-anchor="middle" dominant-baseline="middle">归零没处理</text>
<line class="ld" x1="564" y1="92" x2="564" y2="140"/>
<line class="l" x1="616" y1="63" x2="636" y2="63" marker-end="url(#arr)"/>
<rect class="b2" x="636" y="34" width="104" height="58" rx="8"/>
<text class="tb" x="688" y="53" text-anchor="middle" dominant-baseline="middle">报表</text>
<text class="ts" x="688" y="74" text-anchor="middle" dominant-baseline="middle">元 / 吨 CO₂</text>
<rect class="b4" x="636" y="140" width="104" height="34" rx="6"/>
<text class="ts" x="688" y="157" text-anchor="middle" dominant-baseline="middle">系数用旧了</text>
<line class="ld" x1="688" y1="92" x2="688" y2="140"/>
<text class="ts" x="380" y="198" text-anchor="middle" dominant-baseline="middle">下面一排是每个环节最常见的错误，它们不会报错，只会让数字悄悄不对</text>
</svg>
<figcaption>图 1：能源数据的六个环节，以及各自最容易出的错</figcaption>
</figure>

写软件的人习惯从「平台收到一条数据」开始想。但一台 300 A 的变压器出线，电流先经过互感器变成 5 A 以内，电表采样后算出电量，网关按寄存器读出来，平台再乘上变比、前后相减、按时段汇总。任何一步错了，页面照样正常显示。

举一个真实而常见的例子：互感器是 300/5，表里却按 200/5 设置，用电量会**稳定地少算三分之一**。曲线形状完全正常，不会触发任何告警，往往到年底和供电局账单对不上才发现。

## 二、七个阶段

<figure class="fig">
<svg viewBox="0 0 760 240" class="dg" role="img" aria-label="图 2：七个学习阶段的推荐顺序">
<rect class="b1" x="20" y="30" width="166" height="62" rx="8"/>
<text class="tb" x="103" y="51" text-anchor="middle" dominant-baseline="middle">① 电学基础</text>
<text class="ts" x="103" y="72" text-anchor="middle" dominant-baseline="middle">有功、无功、三相</text>
<line class="l" x1="186" y1="61" x2="206" y2="61" marker-end="url(#arr)"/>
<rect class="b2" x="206" y="30" width="166" height="62" rx="8"/>
<text class="tb" x="289" y="51" text-anchor="middle" dominant-baseline="middle">② 电能计量</text>
<text class="ts" x="289" y="72" text-anchor="middle" dominant-baseline="middle">电表、互感器、电费</text>
<line class="l" x1="372" y1="61" x2="392" y2="61" marker-end="url(#arr)"/>
<rect class="b3" x="392" y="30" width="166" height="62" rx="8"/>
<text class="tb" x="475" y="51" text-anchor="middle" dominant-baseline="middle">③ 电能质量</text>
<text class="ts" x="475" y="72" text-anchor="middle" dominant-baseline="middle">谐波、暂降、不平衡</text>
<line class="l" x1="558" y1="61" x2="578" y2="61" marker-end="url(#arr)"/>
<rect class="b5" x="578" y="30" width="166" height="62" rx="8"/>
<text class="tb" x="661" y="51" text-anchor="middle" dominant-baseline="middle">④ 采集与通信</text>
<text class="ts" x="661" y="72" text-anchor="middle" dominant-baseline="middle">Modbus、网关、MQTT</text>
<rect class="b1" x="113" y="150" width="166" height="62" rx="8"/>
<text class="tb" x="196" y="171" text-anchor="middle" dominant-baseline="middle">⑤ 数据平台</text>
<text class="ts" x="196" y="192" text-anchor="middle" dominant-baseline="middle">建模、清洗、统计</text>
<line class="l" x1="279" y1="181" x2="299" y2="181" marker-end="url(#arr)"/>
<rect class="b2" x="299" y="150" width="166" height="62" rx="8"/>
<text class="tb" x="382" y="171" text-anchor="middle" dominant-baseline="middle">⑥ 节能与双碳</text>
<text class="ts" x="382" y="192" text-anchor="middle" dominant-baseline="middle">基线、M&amp;V、储能</text>
<line class="l" x1="465" y1="181" x2="485" y2="181" marker-end="url(#arr)"/>
<rect class="b3" x="485" y="150" width="166" height="62" rx="8"/>
<text class="tb" x="568" y="171" text-anchor="middle" dominant-baseline="middle">⑦ 智能与复习</text>
<text class="ts" x="568" y="192" text-anchor="middle" dominant-baseline="middle">预测、检测、速查</text>
<line class="l" x1="661" y1="92" x2="661" y2="121"/>
<line class="l" x1="661" y1="121" x2="196" y2="121"/>
<line class="l" x1="196" y1="121" x2="196" y2="150" marker-end="url(#arr)"/>
</svg>
<figcaption>图 2：先懂量，再懂数，最后用数做决策</figcaption>
</figure>

| 你的背景 | 建议顺序 |
| --- | --- |
| 软件开发，没学过电 | ① → ② → ④ → ⑤，这四块够你看懂并做好一个能源平台 |
| 电气专业，要做数字化 | ② 快速过 → ④ → ⑤ → ⑥ |
| 做节能服务 | ① → ② → ⑥，再看 ⑤ 里的数据质量 |
| 排查电能质量问题 | ① → ③ → ② 里的互感器 |

## 三、贯穿全站的一个工厂

后面的例子大多用同一个虚构工厂，方便前后对照：

- 一台 1000 kVA 变压器，低压侧 380 V 三相四线；
- 总表一块，下面有空压机、注塑、空调、照明四路分表；
- 屋顶有 300 kW 光伏，后来又加了储能；
- 每 15 分钟采一次表底，数据传到平台做统计和节能分析。

所有数字都是编的，但计算过程和量级与真实项目一致。

## 例子：同一段数据，三种人看到的问题

某天 10:00～11:00，四条表底读数（单位 kWh，已乘变比）：

| 时间 | 10:00 | 10:15 | 10:30 | 10:45 | 11:00 |
| --- | --- | --- | --- | --- | --- |
| 表底 | 52 000 | 52 090 | 52 180 | 52 420 | 52 510 |

```python
base = [52000, 52090, 52180, 52420, 52510]
kwh = [b - a for a, b in zip(base, base[1:])]      # 每 15 分钟用电量
kw = [x / 0.25 for x in kwh]                       # 平均功率 = 电量 ÷ 小时数
print(kwh, kw)
```

```output
[90, 90, 240, 90] [360.0, 360.0, 960.0, 360.0]
```

- **软件工程师**：第三个点是正常的四条数据之一，没有缺失，没有重复。
- **电气工程师**：平均功率跳到 960 kW，变压器才 1000 kVA，功率因数按 0.9 算视在功率已经到 1067 kVA，过载了。要么有大设备短时启动，要么数据有问题。
- **财务**：这一刻钟的 960 kW 如果是真的，会成为当月最大需量。按每千瓦每月 40 元（示例单价），比平时的 360 kW 多交 2.4 万元。

同一个数，要三种知识合起来才能判断该修数据还是该改生产排班。这就是本站把电学、计量、数据放在一起讲的原因。

## 深化：四个必须分清的量

| 量 | 单位 | 含义 | 怎么得到 |
| --- | --- | --- | --- |
| 瞬时功率 | kW | 这一刻的功率 | 直接读寄存器 |
| 表底（累计电量） | kWh | 从装表到现在的总量 | 直接读寄存器，只增不减（除非归零或换表） |
| 用电量 | kWh | 一段时间用了多少 | 两次表底相减 |
| 需量 | kW | 一段时间（如 15 分钟）的**平均**功率 | 用电量 ÷ 时间，或由电表直接给出 |

最常见的错误是用瞬时功率乘时间来算电量。每 15 分钟只采一个瞬时值，中间发生了什么完全不知道，误差可以很大。**只要能读到表底，电量就用表底相减。** 中间断网几小时也不影响总量，补上后一次相减就回来了。

## 常见坑

- **把 kW 和 kWh 混用**：前者是快慢，后者是多少。「今天用了 500 kW」这句话没有意义。
- **只看单点，不看上下级关系**：总表应该约等于各分表之和，对不上就有问题。
- **没有记录变比、量程、换表时间**：半年后没人能解释历史数据。
- **标准限值抄来就用**：本站引用的国家标准和政策都标了编号，正式使用前请核对现行原文，当地的执行细则也可能不同。

## 自测题

> [!QUESTION] 互感器 300/5 错设成 200/5，电量会怎样？
> 实际变比是 60，表里按 40 乘，结果是真实值的 40 ÷ 60 ≈ 66.7%，少算三分之一。趋势曲线完全正常，只有和上级表或账单对比才能发现。

> [!QUESTION] 一块表 10:00 断网、14:00 恢复，这四小时的用电量丢了吗？
> 总量没丢。恢复后的表底减去断网前的表底，就是四小时的总用电量。丢的是这段时间内部的分布，如果中间跨了不同电价时段，费用分摊只能估算。

> [!QUESTION] 15 分钟用了 90 kWh，平均功率是多少？
> 90 ÷ 0.25 = 360 kW。除以的是小时数 0.25，不是 15。

> [!QUESTION] 为什么用瞬时功率累加算电量不可靠？
> 采样间隔内功率一直在变，只取一个点代表整段。一台每 15 分钟启停一次的空压机，可能每次都采到运行，也可能每次都采到停机，结果可以差一倍以上。
