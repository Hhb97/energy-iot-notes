---
level: 进阶
tags: [电费, 需量, 分时电价, 力调]
summary: 拆开一张工商业电费账单，算清电量、需量和力调三部分，并说明 2026 年起分时电价规则的变化对系统设计的影响。
---

# 电费构成：电量、需量与力调

> [!ABSTRACT] 一句话版本
> - 工商业电费 = 电量电费 + 容（需）量电费 ± 力调电费 + 基金附加，各自对应不同的省钱办法。
> - 需量是**一段时间的平均功率**，一次 15 分钟的冲高会影响整月的钱。
> - 分时电价不再是全年固定的几个时段，系统里价格必须按**时间序列**存，不能写死峰谷平。

> [!IMPORTANT] 政策会变，也因地而异
> 本文引用的文件都写明了出处。实际计费以当地现行文件和供用电合同为准，示例中的单价都是假设值。

## 一、账单的四个部分

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：一张工商业电费账单的四个组成部分">
<rect class="b1" x="16" y="30" width="170" height="70" rx="8"/>
<text class="tb" x="101" y="55" text-anchor="middle" dominant-baseline="middle">电量电费</text>
<text class="ts" x="101" y="76" text-anchor="middle" dominant-baseline="middle">每度电的价格 × 用电量</text>
<text class="ts" x="101" y="124" text-anchor="middle" dominant-baseline="middle">跟着用了多少走</text>
<rect class="b3" x="202" y="30" width="170" height="70" rx="8"/>
<text class="tb" x="287" y="55" text-anchor="middle" dominant-baseline="middle">容量或需量电费</text>
<text class="ts" x="287" y="76" text-anchor="middle" dominant-baseline="middle">变压器容量或最大需量</text>
<text class="ts" x="287" y="124" text-anchor="middle" dominant-baseline="middle">跟着峰值走</text>
<rect class="b2" x="388" y="30" width="170" height="70" rx="8"/>
<text class="tb" x="473" y="55" text-anchor="middle" dominant-baseline="middle">力调电费</text>
<text class="ts" x="473" y="76" text-anchor="middle" dominant-baseline="middle">功率因数达标与否</text>
<text class="ts" x="473" y="124" text-anchor="middle" dominant-baseline="middle">按比例增减</text>
<rect class="b" x="574" y="30" width="170" height="70" rx="8"/>
<text class="tb" x="659" y="55" text-anchor="middle" dominant-baseline="middle">基金及附加</text>
<text class="ts" x="659" y="76" text-anchor="middle" dominant-baseline="middle">按电量征收</text>
<text class="ts" x="659" y="124" text-anchor="middle" dominant-baseline="middle">不参与力调</text>
<rect class="nf" x="16" y="154" width="728" height="52"/>
<text class="ta" x="380" y="170" text-anchor="middle" dominant-baseline="middle">想省钱，对应四个动作：少用电 / 挪时段，压峰值，补无功，最后一项省不了</text>
<text class="ts" x="380" y="194" text-anchor="middle" dominant-baseline="middle">具体项目名称和范围以当地电网公司的账单为准</text>
</svg>
<figcaption>图 1：四个部分由四个不同的量决定</figcaption>
</figure>

## 二、电量电费：价格是一条曲线

过去的做法是把一天分成尖、峰、平、谷，全年使用同一张时段表。这一点已经改变：《电力中长期市场基本规则》（发改能源规〔2025〕1656 号）规定，**自 2026 年 3 月 1 日起，对直接参与市场交易的经营主体，不再人为规定分时电价水平和时段**；由电网代理购电的用户，仍由各地价格主管部门划分时段并可调整。

对系统的影响很直接：

```python
# 不要这样：时段写死在代码里
def price_wrong(hour):
    return 1.1 if 8 <= hour < 12 else 0.4

# 应该这样：价格是带生效时间的数据，每个时段一行，粒度可以是 1 小时或 15 分钟
prices = [0.35] * 7 + [0.75] * 3 + [0.30] * 5 + [0.70] * 2 + [1.10] * 5 + [0.55] * 2
usage = [180] * 7 + [420] * 5 + [300] * 1 + [420] * 5 + [260] * 4 + [180] * 2
assert len(prices) == len(usage) == 24

cost = sum(p * q for p, q in zip(prices, usage))
print(f"日电量 {sum(usage)} kWh，电费 {cost:.0f} 元，均价 {cost / sum(usage):.3f} 元/kWh")

shifted = usage.copy()                          # 把傍晚每小时 100 度挪到中午
for src, dst in ((17, 10), (18, 11), (19, 12)):
    shifted[src] -= 100; shifted[dst] += 100
new = sum(p * q for p, q in zip(prices, shifted))
print(f"挪移后 {new:.0f} 元，省 {cost - new:.0f} 元/天")
```

```output
日电量 7160 kWh，电费 4372 元，均价 0.611 元/kWh
挪移后 4132 元，省 240 元/天
```

示例里中午最便宜，这反映了光伏多的地区的真实趋势：中午电价低，傍晚光伏退出后最贵。沿用「白天贵、夜里便宜」的老经验去排产，可能正好反了。

## 三、需量电费：为一次冲高买单一个月

两部制用户可以选择按**变压器容量**（元/kVA·月）或按**最大需量**（元/kW·月）交费。需量通常是 15 分钟平均功率的当月最大值。

<figure class="fig">
<svg viewBox="0 0 760 240" class="dg" role="img" aria-label="图 2：同一段负载按固定 15 分钟区间与滑动窗口计算的最大需量不同">
<line class="l" x1="60" y1="190" x2="730" y2="190" marker-end="url(#arr)"/>
<rect class="b1" x="60" y="134" width="21" height="56"/>
<rect class="b1" x="81" y="134" width="21" height="56"/>
<rect class="b1" x="102" y="134" width="21" height="56"/>
<rect class="b1" x="123" y="134" width="21" height="56"/>
<rect class="b1" x="144" y="134" width="21" height="56"/>
<rect class="b1" x="165" y="134" width="21" height="56"/>
<rect class="b1" x="186" y="134" width="21" height="56"/>
<rect class="b1" x="207" y="134" width="21" height="56"/>
<rect class="b1" x="228" y="134" width="21" height="56"/>
<rect class="b1" x="249" y="134" width="21" height="56"/>
<rect class="b3" x="270" y="64" width="21" height="126"/>
<rect class="b3" x="291" y="64" width="21" height="126"/>
<rect class="b3" x="312" y="64" width="21" height="126"/>
<rect class="b3" x="333" y="64" width="21" height="126"/>
<rect class="b3" x="354" y="64" width="21" height="126"/>
<rect class="b3" x="375" y="64" width="21" height="126"/>
<rect class="b3" x="396" y="64" width="21" height="126"/>
<rect class="b3" x="417" y="64" width="21" height="126"/>
<rect class="b3" x="438" y="64" width="21" height="126"/>
<rect class="b3" x="459" y="64" width="21" height="126"/>
<rect class="b1" x="480" y="134" width="21" height="56"/>
<rect class="b1" x="501" y="134" width="21" height="56"/>
<rect class="b1" x="522" y="134" width="21" height="56"/>
<rect class="b1" x="543" y="134" width="21" height="56"/>
<rect class="b1" x="564" y="134" width="21" height="56"/>
<rect class="b1" x="585" y="134" width="21" height="56"/>
<rect class="b1" x="606" y="134" width="21" height="56"/>
<rect class="b1" x="627" y="134" width="21" height="56"/>
<rect class="b1" x="648" y="134" width="21" height="56"/>
<rect class="b1" x="669" y="134" width="21" height="56"/>
<line class="l" x1="60" y1="190" x2="60" y2="206"/>
<line class="l" x1="375" y1="190" x2="375" y2="206"/>
<line class="l" x1="690" y1="190" x2="690" y2="206"/>
<line class="l" x1="270" y1="56" x2="480" y2="56"/>
<text class="t" x="375" y="42" text-anchor="middle" dominant-baseline="middle">10 分钟，900 kW</text>
<text class="t" x="217" y="212" text-anchor="middle" dominant-baseline="middle">区间 1：567 kW</text>
<text class="t" x="532" y="212" text-anchor="middle" dominant-baseline="middle">区间 2：567 kW</text>
<text class="ta" x="640" y="90" text-anchor="middle" dominant-baseline="middle">滑动窗口能抓到</text>
<text class="ta" x="640" y="110" text-anchor="middle" dominant-baseline="middle">733 kW</text>
</svg>
<figcaption>图 2：冲高正好跨在两个区间上，固定区间会低估</figcaption>
</figure>

```python
import numpy as np
kw = np.array([400] * 10 + [900] * 10 + [400] * 10)        # 每分钟平均功率，共 30 分钟

block = [float(kw[i:i + 15].mean()) for i in range(0, 30, 15)]
slide = max(float(kw[i:i + 15].mean()) for i in range(0, 16))
print("固定区间", [round(x) for x in block], "滑动窗口", round(slide))
```

```output
固定区间 [567, 567] 滑动窗口 733
```

同样的负载，两种算法差 166 kW，按 40 元计就是每月 6640 元。所以平台自己算的需量和账单对不上时，先问清楚供电局的电表用的是哪一种、滑差步长是多少。最稳妥的是直接读电表里的最大需量寄存器。

按合同最大需量计费时，国家发展改革委办公厅的通知（发改办价格〔2016〕1583 号）规定：实际最大需量**超过合同确定值 105% 的部分，加一倍收取**；申请的核定值不得低于总容量的 40%。

```python
def demand_fee(actual, contract, price):
    limit = contract * 1.05
    if actual <= limit:
        return contract * price
    return (contract + (actual - limit) * 2) * price

for actual in (680, 730, 800):
    print(actual, round(demand_fee(actual, 700, 40)))
```

```output
680 28000
730 28000
800 33200
```

合同 700 kW 时，730 kW 还在 105%（735 kW）以内，不多收；到 800 kW，超出的 65 kW 按双倍，多交 5200 元。

容量计费还是需量计费，看**最大需量占变压器容量的比例**。假设容量单价 25 元/kVA、需量单价 40 元/kW，临界点是 25 ÷ 40 = 62.5%：低于它选需量划算，高于它选容量。

## 四、力调电费

由月平均功率因数决定，规则和计算见[功率因数](#/basic/power-factor)。以 0.90 为标准，0.86 加收 2%，0.95 及以上减收 0.75%。它按比例作用在电费上（基金附加一般不参与，具体范围看当地规定），电费越高，影响的绝对金额越大。

## 例子：算一张完整的账单

工厂：1000 kVA 变压器，合同需量 700 kW。本月用电 28 万 kWh，均价 0.62 元；实际最大需量 730 kW；无功 16.6 万 kvarh；基金附加 0.03 元/kWh。

```python
from math import sqrt
kwh, kvarh = 280_000, 166_000
energy = kwh * 0.62
demand = demand_fee(730, 700, 40)
pf = kwh / sqrt(kwh ** 2 + kvarh ** 2)
rate = 0.5 * (90 - round(pf * 100)) / 100          # 0.70～0.90 区间
adjust = (energy + demand) * rate
fund = kwh * 0.03
total = energy + demand + adjust + fund
print(f"电量 {energy:.0f}  需量 {demand:.0f}  PF {pf:.2f} → 力调 {adjust:.0f}  基金 {fund:.0f}")
print(f"合计 {total:.0f} 元，折合 {total / kwh:.3f} 元/kWh")
```

```output
电量 173600  需量 28000  PF 0.86 → 力调 4032  基金 8400
合计 214032 元，折合 0.764 元/kWh
```

| 改进动作 | 每月效果 |
| --- | --- |
| 功率因数提高到 0.95 | 力调从 +4032 变成约 −1512，合计省 5544 元 |
| 把合同需量按实际改为 660 kW 并控制住 | 省 1600 元，但一旦冲高会被加倍 |
| 每天挪 300 kWh 避开高价时段 | 按前面示例每天省 240 元，一个月 5000 元以上 |

加电容往往是投资最小、见效最快的一项。

## 深化：需量控制怎么做

知道「现在 700 kW」没用，要预测**这 15 分钟结束时**的平均值，才来得及动作：

```python
def forecast(avg_so_far, minutes_passed, current_kw, window=15):
    """区间结束时的预计需量：已过去的部分 + 剩余时间按当前功率估计"""
    return (avg_so_far * minutes_passed + current_kw * (window - minutes_passed)) / window

need = forecast(650, 9, 850)
cut = (need - 700) * 15 / (15 - 9)                 # 剩余时间内要降多少功率
print(f"预计 {need:.0f} kW，剩余 6 分钟需要降 {cut:.0f} kW")
```

```output
预计 730 kW，剩余 6 分钟需要降 75 kW
```

超标 30 kW，因为只剩 6 分钟，要降 75 kW 才能拉回来。越晚动作代价越大。实际控制要先列出可中断的负载（空调、充电桩、储水加热），排好顺序，并设置最短停机时间，避免设备频繁启停。

## 常见坑

- **把容量电费和需量电费都算进去**：两者二选一。
- **自己算的需量当结算依据**：时钟不同步、窗口不同都会有差异，结算以计费电表为准。
- **价格表不带生效日期**：电价每月都可能变，重算历史账单时会用错价格。
- **只盯电量电费**：负荷率低的工厂，需量电费占比可能超过两成。
- **跨时段的电量不拆分**：10:50～11:10 的一条数据跨了两个价格时段，要在边界上切开，所以采集时刻要对齐整点或 15 分钟。

> [!NOTE] 来源
> - [国家发展改革委办公厅关于完善两部制电价用户基本电价执行方式的通知（发改办价格〔2016〕1583 号）](https://www.ndrc.gov.cn/xxgk/zcfb/tz/201607/t20160706_963122.html)
> - [国家能源局转载：全国 9 地取消固定分时电价](https://www.nea.gov.cn/20260206/185f3d029e514da89013bf63aa5516d3/c.html)
> - 《电力中长期市场基本规则》（发改能源规〔2025〕1656 号），[中国能源新闻网报道](https://www.cpnn.com.cn/news/xwtt/202512/t20251229_1856830.html)

## 自测题

> [!QUESTION] 15 分钟内前 5 分钟 1200 kW，后 10 分钟 300 kW，需量是多少？
> (1200 × 5 + 300 × 10) ÷ 15 = 600 kW。短时冲高会被平均，但仍然抬高了整段。

> [!QUESTION] 合同需量 500 kW，实际 560 kW，按 40 元/kW 要交多少？
> 105% 是 525 kW，超出 35 kW，加倍计 70 kW，(500 + 70) × 40 = 22 800 元。

> [!QUESTION] 变压器 1250 kVA，最大需量常年 500 kW，选容量还是需量？
> 比例是 40%。按容量单价 25、需量单价 40 估算，容量法 31 250 元，需量法 20 000 元，选需量。还要确认当地对最低核定值 40% 的要求。

> [!QUESTION] 为什么系统里不能把峰谷时段写死？
> 2026 年 3 月起，直接参与市场交易的用户不再执行统一划定的时段，价格由市场形成，每天甚至每 15 分钟都可能不同；代理购电用户的时段也会被各地调整。价格应作为带生效时间的数据存储。

> [!QUESTION] 平台算的最大需量是 690 kW，账单是 735 kW，可能是什么原因？
> 平台按固定 15 分钟区间算，电表用滑动窗口，后者只会更大或相等；也可能是采集时刻没有对齐，或漏采了那一段。
