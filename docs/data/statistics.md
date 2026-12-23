---
level: 进阶
tags: [能耗统计, 分时电费, 分项计量, 线损]
summary: 从 15 分钟电量算出分时电费、分项占比、总分差和单位产品能耗，并避开口径不一致的问题。
---

# 能耗统计：分时、分项与损耗

> [!ABSTRACT] 一句话版本
> - 先把电量对齐到统一的时间格子，再乘价格、再分类，顺序不能反。
> - 分项合计和总表之间的差值要**单独列出**，不能摊掉或隐藏。
> - 绝对能耗随产量变，比较要用**单耗**；但单耗也受产量影响，低产时天然偏高。

## 一、对齐到时间格子

电价按小时或 15 分钟变化，电量也必须切成同样的格子。

<figure class="fig">
<svg viewBox="0 0 760 200" class="dg" role="img" aria-label="图 1：一条跨越电价边界的电量记录按时间比例拆分">
<line class="l" x1="40" y1="120" x2="720" y2="120" marker-end="url(#arr)"/>
<rect class="b1" x="180" y="60" width="360" height="44"/>
<text class="t" x="270" y="82" text-anchor="middle" dominant-baseline="middle">10:50～11:00</text>
<text class="t" x="450" y="82" text-anchor="middle" dominant-baseline="middle">11:00～11:10</text>
<text class="tb" x="130" y="82" text-anchor="middle" dominant-baseline="middle">共 60 kWh</text>
<line class="la" x1="360" y1="40" x2="360" y2="140"/>
<text class="ta" x="360" y="26" text-anchor="middle" dominant-baseline="middle">11:00 电价切换</text>
<text class="ts" x="270" y="142" text-anchor="middle" dominant-baseline="middle">10 分钟 → 30 kWh × 0.75</text>
<text class="ts" x="450" y="142" text-anchor="middle" dominant-baseline="middle">10 分钟 → 30 kWh × 0.30</text>
<text class="t" x="380" y="180" text-anchor="middle" dominant-baseline="middle">有整点表底时直接用表底；没有才按时间比例拆</text>
</svg>
<figcaption>图 1：跨了电价边界就要拆开</figcaption>
</figure>

```python
def split(start, end, kwh, step=15):
    """把一段电量按时间比例拆到 step 分钟的格子里，返回 {格子起点分钟: 电量}"""
    out, t = {}, start
    while t < end:
        nxt = min((t // step + 1) * step, end)
        slot = t // step * step
        out[slot] = out.get(slot, 0) + kwh * (nxt - t) / (end - start)
        t = nxt
    return out

parts = split(650, 670, 60)                          # 10:50 = 650 分钟，11:10 = 670 分钟
print({f"{m // 60}:{m % 60:02d}": round(v, 1) for m, v in parts.items()}, sum(parts.values()))
```

```output
{'10:45': 30.0, '11:00': 30.0} 60.0
```

按比例拆分假设功率均匀，是估算。能让采集时刻对准整点，就不用拆。

## 二、分时电费

```python
import pandas as pd

idx = pd.date_range("2026-12-01", periods=96, freq="15min", tz="Asia/Shanghai")
kwh = pd.Series([45.0] * 28 + [105.0] * 24 + [75.0] * 4 + [105.0] * 20 + [65.0] * 12 + [45.0] * 8, index=idx)
price = pd.Series([0.35] * 7 + [0.75] * 3 + [0.30] * 5 + [0.70] * 2 + [1.10] * 5 + [0.55] * 2,
                  index=pd.date_range("2026-12-01", periods=24, freq="1h", tz="Asia/Shanghai"))

p15 = price.reindex(idx, method="ffill")             # 小时价格展开到 15 分钟
cost = kwh * p15
print(f"电量 {kwh.sum():.0f} kWh，电费 {cost.sum():.1f} 元，加权均价 {cost.sum() / kwh.sum():.4f}")
top = cost.groupby(p15).agg(["sum", "count"]).sort_values("sum", ascending=False).head(2)
print({f"{k:.2f} 元": round(v) for k, v in top["sum"].items()})
```

```output
电量 7320 kWh，电费 4548.0 元，加权均价 0.6213
{'1.10 元': 1782, '0.75 元': 945}
```

均价要用「总电费 ÷ 总电量」，不能对 24 个价格求平均：后者假设每小时用电一样多。

## 三、分项与总分差

<figure class="fig">
<svg viewBox="0 0 760 270" class="dg" role="img" aria-label="图 2：能源从总进线到分项用途的流向，以及总分差">
<rect class="b1" x="20" y="40" width="60" height="160"/>
<text class="tb" x="50" y="120" text-anchor="middle" dominant-baseline="middle">总表</text>
<text class="tm" x="50" y="22" text-anchor="middle" dominant-baseline="middle">10 000</text>
<rect class="b2" x="330" y="40" width="60" height="57.6"/>
<line class="ld" x1="80" y1="40" x2="330" y2="40"/>
<text class="t" x="402" y="68.8" dominant-baseline="middle">空压机　3,600 kWh　36%</text>
<rect class="b2" x="330" y="110.6" width="60" height="65.6"/>
<line class="ld" x1="80" y1="110.6" x2="330" y2="110.6"/>
<text class="t" x="402" y="143.4" dominant-baseline="middle">注塑　4,100 kWh　41%</text>
<rect class="b3" x="330" y="189.2" width="60" height="20.8"/>
<line class="ld" x1="80" y1="189.2" x2="330" y2="189.2"/>
<text class="t" x="402" y="199.6" dominant-baseline="middle">空调　1,300 kWh　13%</text>
<rect class="b3" x="330" y="223" width="60" height="9.6"/>
<line class="ld" x1="80" y1="223" x2="330" y2="223"/>
<text class="t" x="402" y="227.8" dominant-baseline="middle">照明　600 kWh　6%</text>
<rect class="b4" x="330" y="245.6" width="60" height="6.4"/>
<line class="ld" x1="80" y1="245.6" x2="330" y2="245.6"/>
<text class="t" x="402" y="248.8" dominant-baseline="middle">总分差　400 kWh　4%</text>
<text class="ta" x="640" y="190" text-anchor="middle" dominant-baseline="middle">差值也要列出来</text>
</svg>
<figcaption>图 2：分母是总表，差值单独成一项</figcaption>
</figure>

```python
main = 10_000
sub = pd.Series({"空压机": 3600, "注塑": 4100, "空调": 1300, "照明": 600})
table = pd.concat([sub, pd.Series({"总分差": main - sub.sum()})]).to_frame("kwh")
table["占比"] = (table["kwh"] / main).map("{:.1%}".format)
print(table.to_string())
```

```output
      kwh     占比
空压机  3600  36.0%
注塑   4100  41.0%
空调   1300  13.0%
照明    600   6.0%
总分差   400   4.0%
```

占比的分母用总表 10 000，不用分表合计 9 600。后者会让所有占比偏高，而且 400 kWh 就此消失。总分差的合理范围和排查方法见[精度与误差合成](#/metering/accuracy)。

## 四、损耗怎么估

变压器损耗分两部分：**空载损耗**一直存在，与负载无关；**负载损耗**与负载率平方成正比。

```python
def transformer_loss(kva, load_kva, p0, pk, hours):
    """p0 空载损耗、pk 额定负载损耗，单位 kW（见铭牌或产品样本）"""
    beta = load_kva / kva
    return p0 * hours, pk * beta ** 2 * hours

for load in (200, 500, 900):
    a, b = transformer_loss(1000, load, p0=0.83, pk=8.13, hours=730)
    print(f"负载 {load} kVA：空载 {a:.0f} + 负载 {b:.0f} = {a + b:.0f} kWh/月，占输送电量约 {(a + b) / (load * 0.95 * 730):.2%}")
```

```output
负载 200 kVA：空载 606 + 负载 237 = 843 kWh/月，占输送电量约 0.61%
负载 500 kVA：空载 606 + 负载 1484 = 2090 kWh/月，占输送电量约 0.60%
负载 900 kVA：空载 606 + 负载 4807 = 5413 kWh/月，占输送电量约 0.87%
```

损耗比例最低点出现在两部分相等时，即负载率 `√(p0 / pk) = √(0.83 / 8.13) ≈ 32%`。两台轻载变压器合并成一台，能省下一份空载损耗，但负载损耗会上升，要两部分一起算。这里的 0.83 和 8.13 是示例参数，实际以铭牌为准。

计量装在变压器高压侧还是低压侧，差的正是这一部分。「高供低计」的用户，账单上会另外加收变压器损耗，和平台低压总表对不上属于正常。

## 例子：单耗下降，真的更节能了吗

| 月份 | 产量（吨） | 用电（kWh） | 单耗（kWh/吨） |
| --- | --- | --- | --- |
| 9 月 | 800 | 440 000 | 550 |
| 10 月 | 1 000 | 520 000 | 520 |

单耗下降 5.5%，看起来节能了。假设工厂用电可以拆成固定部分和随产量变化的部分：

```python
import numpy as np
prod = np.array([600, 700, 800, 900, 1000, 1100])
kwh_hist = np.array([361_000, 399_000, 441_000, 480_500, 519_000, 560_500])
slope, base = np.polyfit(prod, kwh_hist, 1)
print(f"固定 {base:,.0f} kWh/月，每吨 {slope:.0f} kWh")
for p, k in ((800, 440_000), (1000, 520_000)):
    exp = base + slope * p
    print(f"产量 {p}：预期 {exp:,.0f}，实际 {k:,}，偏差 {k / exp - 1:+.1%}")
```

```output
固定 120,895 kWh/月，每吨 399 kWh
产量 800：预期 440,210，实际 440,000，偏差 -0.0%
产量 1000：预期 520,038，实际 520,000，偏差 -0.0%
```

| 指标 | 9 月 → 10 月 | 说明 |
| --- | --- | --- |
| 单耗 | 550 → 520，降 5.5% | 产量增加，固定能耗被摊薄 |
| 与预期相比 | 两个月都基本持平 | **能效没有变化** |

单耗下降完全来自产量上升。反过来，淡季单耗升高也不代表管理变差。考核能效要和**同产量下的预期值**比，这就是[能耗基线](#/saving/baseline)要解决的问题。

## 深化：口径要写在数字旁边

同一个「10 月用电量」，不同人可能得到不同结果：

- 自然月，还是供电局的抄表周期（例如每月 25 日到次月 24 日）；
- 含不含光伏自发自用的部分；
- 含不含变压器损耗；
- 含不含转供给外部租户的电；
- 用修正后的数据，还是原始数据。

```python
grid, pv_gen, pv_export, tenant = 280_000, 36_000, 6_000, 12_000
self_use = pv_gen - pv_export
print("从电网购电", grid)
print("全厂实际消耗", grid + self_use)
print("自己生产消耗", grid + self_use - tenant)
```

```output
从电网购电 280000
全厂实际消耗 310000
自己生产消耗 298000
```

三个数都对，回答的是三个问题：电费、能耗、单耗。报表上每个数字都应该能点开看口径，而且全公司只维护一份定义。

## 常见坑

- **百分比相加**：各车间分别节能 10%、5%，全厂不是 15%，要按用电量加权。
- **同比不看工作日**：今年 10 月比去年多两个工作日，用电多几个百分点很正常。
- **先四舍五入再汇总**：上百个分项各自取整，合计差几十。应汇总后再取整。
- **把功率曲线的面积当电量**：采样稀疏时误差大，用表底。

## 自测题

> [!QUESTION] 三个时段电价 0.3、0.6、0.9，用电 700、200、100 kWh，均价是多少？
> (210 + 120 + 90) ÷ 1000 = 0.42 元。直接平均是 0.6，错误地假设了各时段用电相等。

> [!QUESTION] 分表合计 9 600，总表 10 000，空调 1 300，占比怎么算？
> 用总表作分母，13.0%。另外 400 kWh 作为「总分差」单列。

> [!QUESTION] 变压器空载损耗 0.83 kW，一年空挂要耗多少电？
> 0.83 × 8760 ≈ 7 271 kWh。长期不用的变压器应停运。

> [!QUESTION] 工厂本月单耗比上月高 8%，能直接判断能效变差吗？
> 不能。先看产量，产量低时固定能耗分摊到每吨上更多。应与该产量下的预期能耗比较。

> [!QUESTION] 购电 28 万，光伏发 3.6 万、上网 0.6 万，全厂消耗多少？
> 28 + (3.6 − 0.6) = 31 万 kWh。只看购电量会漏掉自发自用的 3 万。
