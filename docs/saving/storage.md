---
level: 进阶
tags: [光伏, 储能, 峰谷套利, 需量管理]
summary: 光伏自用率、储能往返效率怎么算，套利和削峰哪个更值钱，为什么简单回收期常常过于乐观。
---

# 光伏与储能：削峰、套利与收益

> [!ABSTRACT] 一句话版本
> - 光伏的收益取决于**自用率**：自用省的是零售电价，上网拿的是低得多的价格。
> - 储能收益 = 价差套利 + 降需量；要扣掉往返损耗、衰减和运维，再算回收期。
> - 价格曲线已经市场化，收益测算必须能随价格数据重算，不能依赖一张固定的时段表。

## 一、光伏：自用率决定收益

<figure class="fig">
<svg viewBox="0 0 760 270" class="dg" role="img" aria-label="图 1：一天的负载、光伏发电与储能充放电的配合">
<line class="l" x1="50" y1="230" x2="730" y2="230" marker-end="url(#arr)"/>
<rect class="b3" x="54" y="230" width="12" height="0.1"/>
<rect class="b3" x="82" y="230" width="12" height="0.1"/>
<rect class="b3" x="110" y="230" width="12" height="0.1"/>
<rect class="b3" x="138" y="230" width="12" height="0.1"/>
<rect class="b3" x="166" y="230" width="12" height="0.1"/>
<rect class="b3" x="194" y="230" width="12" height="0.1"/>
<rect class="b3" x="222" y="230" width="12" height="0.1"/>
<rect class="b3" x="250" y="214" width="12" height="16"/>
<rect class="b3" x="278" y="186" width="12" height="44"/>
<rect class="b3" x="306" y="154" width="12" height="76"/>
<rect class="b3" x="334" y="130" width="12" height="100"/>
<rect class="b3" x="362" y="118" width="12" height="112"/>
<rect class="b3" x="390" y="118" width="12" height="112"/>
<rect class="b3" x="418" y="134" width="12" height="96"/>
<rect class="b3" x="446" y="162" width="12" height="68"/>
<rect class="b3" x="474" y="194" width="12" height="36"/>
<rect class="b3" x="502" y="218" width="12" height="12"/>
<rect class="b3" x="530" y="230" width="12" height="0.1"/>
<rect class="b3" x="558" y="230" width="12" height="0.1"/>
<rect class="b3" x="586" y="230" width="12" height="0.1"/>
<rect class="b3" x="614" y="230" width="12" height="0.1"/>
<rect class="b3" x="642" y="230" width="12" height="0.1"/>
<rect class="b3" x="670" y="230" width="12" height="0.1"/>
<rect class="b3" x="698" y="230" width="12" height="0.1"/>
<polyline class="la" points="60,158 88,158 116,158 144,158 172,158 200,158 228,158 256,62 284,62 312,62 340,62 368,62 396,110 424,62 452,62 480,62 508,62 536,62 564,126 592,126 620,126 648,126 676,158 704,158"/>
<text class="ts" x="60" y="246" text-anchor="middle" dominant-baseline="middle">0:00</text>
<text class="ts" x="144" y="246" text-anchor="middle" dominant-baseline="middle">3:00</text>
<text class="ts" x="228" y="246" text-anchor="middle" dominant-baseline="middle">6:00</text>
<text class="ts" x="312" y="246" text-anchor="middle" dominant-baseline="middle">9:00</text>
<text class="ts" x="396" y="246" text-anchor="middle" dominant-baseline="middle">12:00</text>
<text class="ts" x="480" y="246" text-anchor="middle" dominant-baseline="middle">15:00</text>
<text class="ts" x="564" y="246" text-anchor="middle" dominant-baseline="middle">18:00</text>
<text class="ts" x="648" y="246" text-anchor="middle" dominant-baseline="middle">21:00</text>
<rect class="b2" x="334" y="24" width="140" height="24" rx="4"/>
<text class="ts" x="404" y="36" text-anchor="middle" dominant-baseline="middle">电价低：充电</text>
<rect class="b4" x="530" y="24" width="140" height="24" rx="4"/>
<text class="ts" x="600" y="36" text-anchor="middle" dominant-baseline="middle">电价高：放电</text>
<text class="t" x="110" y="140" dominant-baseline="middle">粗线：负载 kW</text>
<text class="t" x="200" y="200" text-anchor="middle" dominant-baseline="middle">柱：光伏 kW</text>
<text class="ts" x="390" y="262" text-anchor="middle" dominant-baseline="middle">示例工厂的一个工作日</text>
</svg>
<figcaption>图 1：便宜时充、贵时放，中午还有光伏</figcaption>
</figure>

```python
import numpy as np
load = np.array([180] * 7 + [420] * 5 + [300] + [420] * 5 + [260] * 4 + [180] * 2, float)
pv = np.array([0] * 7 + [40, 110, 190, 250, 280, 280, 240, 170, 90, 30] + [0] * 7, float)
price = np.array([0.35] * 7 + [0.75] * 3 + [0.30] * 5 + [0.70] * 2 + [1.10] * 5 + [0.55] * 2)

def pv_income(load, pv, price, feed_in=0.25):
    self_use = np.minimum(load, pv)
    export = pv - self_use
    return self_use.sum() / pv.sum(), float((self_use * price).sum() + export.sum() * feed_in)

for scale in (1, 2, 3):
    rate, income = pv_income(load, pv * scale, price)
    print(f"{scale} 倍容量：自用率 {rate:.0%}，日收益 {income:.0f} 元，每度 {income / (pv.sum() * scale):.2f} 元")
```

```output
1 倍容量：自用率 100%，日收益 705 元，每度 0.42 元
2 倍容量：自用率 84%，日收益 1383 元，每度 0.41 元
3 倍容量：自用率 64%，日收益 1956 元，每度 0.39 元
```

容量翻倍，自用率下降，**每度电的平均收益也在降**。新增的部分大多在中午上网，而中午恰好是电价低的时段。装多大不是看屋顶有多大，而是看中午的负载有多少。周末停产的工厂更要按全年数据算。

## 二、储能：先算损耗

<figure class="fig">
<svg viewBox="0 0 760 180" class="dg" role="img" aria-label="图 2：储能充 100 度电最终能放出多少">
<rect class="b1" x="16" y="46" width="130" height="60" rx="8"/>
<text class="tb" x="81" y="66" text-anchor="middle" dominant-baseline="middle">从电网充入</text>
<text class="ts" x="81" y="87" text-anchor="middle" dominant-baseline="middle">100 kWh</text>
<line class="l" x1="146" y1="76" x2="164" y2="76" marker-end="url(#arr)"/>
<rect class="b" x="164" y="46" width="130" height="60" rx="8"/>
<text class="tb" x="229" y="66" text-anchor="middle" dominant-baseline="middle">变流器</text>
<text class="ts" x="229" y="87" text-anchor="middle" dominant-baseline="middle">损失 4</text>
<line class="l" x1="294" y1="76" x2="312" y2="76" marker-end="url(#arr)"/>
<rect class="b2" x="312" y="46" width="130" height="60" rx="8"/>
<text class="tb" x="377" y="66" text-anchor="middle" dominant-baseline="middle">电池</text>
<text class="ts" x="377" y="87" text-anchor="middle" dominant-baseline="middle">损失 5</text>
<line class="l" x1="442" y1="76" x2="460" y2="76" marker-end="url(#arr)"/>
<rect class="b" x="460" y="46" width="130" height="60" rx="8"/>
<text class="tb" x="525" y="66" text-anchor="middle" dominant-baseline="middle">变流器</text>
<text class="ts" x="525" y="87" text-anchor="middle" dominant-baseline="middle">损失 4</text>
<line class="l" x1="590" y1="76" x2="608" y2="76" marker-end="url(#arr)"/>
<rect class="b3" x="608" y="46" width="130" height="60" rx="8"/>
<text class="tb" x="673" y="66" text-anchor="middle" dominant-baseline="middle">放出使用</text>
<text class="ts" x="673" y="87" text-anchor="middle" dominant-baseline="middle">约 87 kWh</text>
<text class="ta" x="380" y="142" text-anchor="middle" dominant-baseline="middle">往返效率约 87%：价差要先盖住这 13% 的损失，才谈得上收益</text>
</svg>
<figcaption>图 2：每个环节都有损失</figcaption>
</figure>

往返效率 87% 意味着：以 0.30 元充电，放出一度电的成本是 0.30 ÷ 0.87 ≈ 0.345 元，加上电池折旧才是真实成本：

```python
def cost_per_kwh_out(charge_price, eff=0.87, capex_per_kwh=900, cycles=6000, dod=0.9):
    """每放出一度电的成本：电费 + 电池折旧（示例参数）"""
    energy = charge_price / eff
    wear = capex_per_kwh / (cycles * dod)
    return energy, wear, energy + wear

e, w, total = cost_per_kwh_out(0.30)
print(f"电费 {e:.3f} + 折旧 {w:.3f} = {total:.3f} 元，放电时段价格要高于它才赚钱")
```

```output
电费 0.345 + 折旧 0.167 = 0.511 元，放电时段价格要高于它才赚钱
```

## 三、套利怎么排

最简单的策略：在最便宜的几个小时充，最贵的几个小时放。要满足三个限制：功率上限、容量上限、**放电不能超过当时负载**（多数项目不允许向电网倒送）。

```python
def arbitrage(net_load, price, cap=400, power=200, eff=0.87):
    """单次循环：先充后放。返回每小时电池功率（正为充电）与当日收益"""
    best, plan = 0.0, np.zeros(24)
    for split in range(1, 24):                                   # 枚举充、放的分界时刻
        p, stored = np.zeros(24), 0.0
        for h in sorted(range(split), key=lambda h: price[h]):
            x = min(power, cap / eff - stored)
            p[h] = x; stored += x
        left = stored * eff
        for h in sorted(range(split, 24), key=lambda h: -price[h]):
            x = min(power, left, max(net_load[h], 0))
            p[h] = -x; left -= x
        gain = -float((p * price).sum())
        if gain > best: best, plan = gain, p
    return best, plan

net = load - np.minimum(load, pv)
gain, plan = arbitrage(net, price)
print(f"日收益 {gain:.0f} 元")
print("充电", {h: round(plan[h]) for h in range(24) if plan[h] > 0})
print("放电", {h: round(-plan[h]) for h in range(24) if plan[h] < 0})
```

```output
日收益 302 元
充电 {10: 200, 11: 200, 12: 60}
放电 {17: 200, 18: 200}
```

程序从价格数据里自己找出了时段，换一条价格曲线就会得到不同的计划。这就是前面说「价格要当数据存」的原因。现货市场里第二天的价格要先预测，实际收益会低于这种「事后最优」。

## 四、削峰：盯住需量

需量按月计费，一个月只要有一次没压住，当月收益就没了。

```python
def shave(load, limit, cap, power):
    """按时间顺序放电，把负载压到 limit 以下；返回压不住的最大值"""
    soc, worst = cap, 0.0
    for x in load:
        need = max(0.0, x - limit)
        out = min(need, power, soc)
        soc -= out
        if need == 0: soc = min(cap, soc + min(power, limit - x) * 0.87)      # 有余量就补电
        worst = max(worst, x - out)
    return worst

spike = np.array([500, 500, 760, 720, 500, 780, 790, 740, 500, 500], float)
for cap in (100, 200, 400):
    print(f"{cap} kWh 电池，目标 600 kW：实际最大 {shave(spike, 600, cap, 200):.0f} kW")
print(f"400 kWh 电池，目标 700 kW：实际最大 {shave(spike, 700, 400, 200):.0f} kW")
```

```output
100 kWh 电池，目标 600 kW：实际最大 790 kW
200 kWh 电池，目标 600 kW：实际最大 790 kW
400 kWh 电池，目标 600 kW：实际最大 763 kW
400 kWh 电池，目标 700 kW：实际最大 700 kW
```

容量不够时，**前面放完了，后面的峰照样冲上去**，一分钱都没省下。同样 400 kWh 的电池，目标定 600 只压到 763，目标定 700 反而稳稳压在 700。宁可少压一点，也比激进策略可靠。

套利和削峰会抢同一块电池：为了套利把电放光，下午来一个冲高就没电可用。实际控制中通常先保留一部分容量给削峰。

## 例子：回收期到底是几年

400 kWh / 200 kW 的储能，投资 36 万元（示例）。

```python
invest, daily, days = 360_000, gain, 300
simple = invest / (daily * days)

def payback(invest, first_year, decay=0.025, opex=0.02, years=20):
    """逐年计算：容量每年衰减，运维费按投资比例"""
    total = 0.0
    for y in range(1, years + 1):
        net = first_year * (1 - decay) ** (y - 1) - invest * opex
        if total + net >= invest:
            return y - 1 + (invest - total) / net
        total += net
    return None

year1 = daily * days
print(f"首年收益 {year1:,.0f} 元；简单回收期 {simple:.1f} 年")
print(f"计入衰减和运维：{payback(invest, year1):.1f} 年")
low = payback(invest, year1 * 0.8)
print(f"价差再缩小 20%：{low:.1f} 年")
```

```output
首年收益 90,621 元；简单回收期 4.0 年
计入衰减和运维：4.5 年
价差再缩小 20%：5.9 年
```

| 假设 | 影响 |
| --- | --- |
| 每年运行天数 | 停产、检修、价差不够的日子都不该充放 |
| 衰减 | 容量逐年下降，后期收益减少 |
| 价差 | **最不确定**，价格机制和时段会调整 |
| 资金成本 | 上面还没有折现，贷款利息会让回收期更长 |

给决策者看的不应该是一个数字，而是「乐观、基准、悲观」三种情况，并说明哪个假设影响最大。回收期超过电池质保年限的项目要格外谨慎。

## 深化：组合起来时要注意的计量问题

光伏、储能、负载和电网四者互联，装表位置决定能不能算清楚。至少需要：

- 并网点**双向**计量，分别记录正反向；
- 光伏发电侧单独计量；
- 储能交流侧单独计量，充放电分开；
- 负载可以由前三者算出，但最好也有实测，用于核对。

```python
grid_in, grid_out, pv_gen, ch, dis = 3000, 120, 1680, 460, 400
load_calc = grid_in - grid_out + pv_gen - ch + dis
print("推算负载", load_calc, "| 储能往返效率", f"{dis / ch:.0%}")
```

```output
推算负载 4500 | 储能往返效率 87%
```

储能效率要用交流侧电量算，并选取电池电量相同的首尾时刻；某一天充多放少，单日算出的效率没有意义，应按月统计。

> [!CAUTION] 储能首先是安全问题
> 电池热失控一旦发生很难扑灭。选址、消防、通风、电池管理系统的告警联动，必须符合现行规范并由专业单位设计。平台侧要把电芯温度、温差、绝缘告警放在最高优先级，不能被普通告警淹没。

## 常见坑

- **收益按满充满放、365 天算**：实际可用深度、可用天数都达不到。
- **只看套利不看需量**：充电本身会抬高需量。在负载高峰时充电，省下的电费还不够交需量电费。
- **光伏装完，储能策略没改**：中午电网取电已经很少，再按老策略在夜里充满，中午便宜的电就装不下了。
- **忽略功率因数变化**：见[功率因数](#/basic/power-factor)中光伏的例子。

## 自测题

> [!QUESTION] 0.40 元充电，往返效率 85%，放出一度的电费成本是多少？
> 0.40 ÷ 0.85 ≈ 0.47 元，还没算电池折旧。

> [!QUESTION] 光伏日发 1000 度，自用 700 度，零售价 0.7、上网价 0.25，日收益多少？
> 700 × 0.7 + 300 × 0.25 = 565 元，平均每度 0.565 元。

> [!QUESTION] 储能在负载高峰时段充电，会有什么后果？
> 充电功率叠加在负载上，抬高最大需量，可能让当月需量电费增加的钱超过套利收益。应限制充电功率，使总功率不超过需量目标。

> [!QUESTION] 为什么削峰目标不能定得太低？
> 电池容量有限，目标太低会提前放完，后面的峰压不住，当月最大需量还是按未压住的那一次计算，等于白做。

> [!QUESTION] 简单回收期 5 年，为什么实际可能要 7 年？
> 没有计入容量衰减、运维费用、停运天数和价差变化，也没有考虑资金的时间成本。
