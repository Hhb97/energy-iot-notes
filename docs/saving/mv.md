---
level: 深入
tags: [M&V, IPMVP, 节能量, 不确定度]
summary: 节能量为什么测不出来只能算出来，四种验证方案怎么选，怎么处理新增设备，以及节能量的误差有多大。
---

# M&V：节能量怎么算才可信

> [!ABSTRACT] 一句话版本
> - 节能量是「没发生的用电」，**无法直接测量**，只能用调整后的基线减去实际用量。
> - 方案要在**改造之前**定好并签字：边界、变量、公式、数据来源、异常怎么处理。
> - 节能量要和误差一起报。节 3% 而误差 5%，等于什么都没证明。

## 一、核心公式

<figure class="fig">
<svg viewBox="0 0 760 270" class="dg" role="img" aria-label="图 1：节能量等于调整后基线减去改造后实际用量">
<line class="l" x1="50" y1="220" x2="730" y2="220" marker-end="url(#arr)"/>
<line class="l" x1="50" y1="220" x2="50" y2="20" marker-end="url(#arr)"/>
<polyline class="la" points="60,110 100,96 140,104 180,84 220,98 260,92 300,100"/>
<polyline class="ld" points="360,96 400,78 440,60 480,56 520,66 560,84 600,92 640,88 700,80"/>
<polyline class="la" points="360,134 400,120 440,106 480,102 520,112 560,126 600,132 640,130 700,124"/>
<rect class="b3" x="306" y="30" width="48" height="190" rx="4"/>
<text class="tb" x="330" y="120" text-anchor="middle" dominant-baseline="middle">改造</text>
<text class="t" x="180" y="150" text-anchor="middle" dominant-baseline="middle">基线期：实测</text>
<text class="t" x="530" y="36" text-anchor="middle" dominant-baseline="middle">调整后基线：没改造的话会用多少</text>
<text class="t" x="540" y="160" text-anchor="middle" dominant-baseline="middle">报告期：实测</text>
<line class="l" x1="480" y1="60" x2="480" y2="98" marker-end="url(#arr)"/>
<text class="ta" x="494" y="82" dominant-baseline="middle">节能量</text>
<text class="ts" x="390" y="250" text-anchor="middle" dominant-baseline="middle">虚线是用基线模型 + 报告期的产量和天气算出来的，不是测出来的</text>
</svg>
<figcaption>图 1：中间那段差距才是节能量</figcaption>
</figure>

`节能量 = 调整后基线 − 报告期实际用量 ± 非常规调整`

- **调整后基线**：把报告期的产量、天气代入[基线模型](#/saving/baseline)，得到「如果没改造，会用多少」。
- **非常规调整**：模型没有考虑的变化，例如新增一条产线、营业面积扩大。

国际上通用的框架是 IPMVP，国内有 GB/T 28750-2012《节能量测量和验证技术通则》。下面四种方案的划分来自 IPMVP，美国能源部 FEMP 的 M&V 指南采用同样的分类。

## 二、四种方案怎么选

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 2：四种 M&amp;V 方案的选择路径">
<rect class="b1" x="16" y="90" width="150" height="50" rx="8"/>
<text class="t" x="91" y="115" text-anchor="middle" dominant-baseline="middle">改造前有数据吗？</text>
<rect class="b" x="230" y="30" width="160" height="50" rx="8"/>
<text class="t" x="310" y="55" text-anchor="middle" dominant-baseline="middle">节能占全厂 10% 以上？</text>
<rect class="b5" x="230" y="160" width="160" height="44" rx="8"/>
<text class="t" x="310" y="182" text-anchor="middle" dominant-baseline="middle">选项 D：校准模拟</text>
<rect class="b2" x="460" y="16" width="280" height="36" rx="8"/>
<text class="t" x="600" y="34" text-anchor="middle" dominant-baseline="middle">选项 C：看整栋 / 整厂的总表</text>
<rect class="b" x="460" y="72" width="280" height="36" rx="8"/>
<text class="t" x="600" y="90" text-anchor="middle" dominant-baseline="middle">改造设备能单独测量</text>
<rect class="b3" x="460" y="140" width="130" height="56" rx="8"/>
<text class="tb" x="525" y="158" text-anchor="middle" dominant-baseline="middle">选项 A</text>
<text class="ts" x="525" y="178" text-anchor="middle" dominant-baseline="middle">测关键参数</text>
<rect class="b3" x="610" y="140" width="130" height="56" rx="8"/>
<text class="tb" x="675" y="158" text-anchor="middle" dominant-baseline="middle">选项 B</text>
<text class="ts" x="675" y="178" text-anchor="middle" dominant-baseline="middle">测全部参数</text>
<line class="l" x1="166" y1="104" x2="230" y2="62" marker-end="url(#arr)"/>
<line class="l" x1="166" y1="126" x2="230" y2="176" marker-end="url(#arr)"/>
<text class="ts" x="192" y="74" text-anchor="middle" dominant-baseline="middle">有</text>
<text class="ts" x="192" y="160" text-anchor="middle" dominant-baseline="middle">没有</text>
<line class="l" x1="390" y1="48" x2="460" y2="36" marker-end="url(#arr)"/>
<line class="l" x1="390" y1="64" x2="460" y2="88" marker-end="url(#arr)"/>
<text class="ts" x="424" y="34" text-anchor="middle" dominant-baseline="middle">是</text>
<text class="ts" x="424" y="88" text-anchor="middle" dominant-baseline="middle">否</text>
<line class="l" x1="560" y1="108" x2="530" y2="140" marker-end="url(#arr)"/>
<line class="l" x1="640" y1="108" x2="670" y2="140" marker-end="url(#arr)"/>
</svg>
<figcaption>图 2：先看有没有数据，再看节能占比</figcaption>
</figure>

| 方案 | 做法 | 例子 | 代价 |
| --- | --- | --- | --- |
| A 隔离，测关键参数 | 关键参数实测，其余约定 | 灯具：实测功率，运行小时数约定 | 最便宜，争议在约定值 |
| B 隔离，测全部参数 | 改造设备装表，连续测量 | 水泵变频：装电表前后对比 | 中等 |
| C 全厂 / 整栋 | 用总表加回归模型 | 多项措施同时做 | 分析成本高 |
| D 校准模拟 | 建立仿真模型，用实测数据校准 | 新建筑，没有改造前数据 | 最贵 |

FEMP 指南对选项 C 给出的使用条件很有参考价值：预计节能量大于总表月用量的约 **10%～15%**；改造前至少有 12 个月（最好 24 个月以上）的数据；改造后至少 9 个月（最好 12 个月）的数据。节能比例太小，会淹没在正常波动里。

## 三、算一遍

水泵改造后 90 天，基线模型是 `日用电 = 1200 + 14 × 供水量`（基线期 90 天，CV(RMSE) = 6%）：

```python
import numpy as np
rng = np.random.default_rng(5)
water = rng.normal(300, 40, 90)                               # 报告期每天供水量
actual = 1000 + 11.5 * water + rng.normal(0, 200, 90)         # 报告期实测用电

adjusted = 1200 + 14 * water                                  # 调整后基线
saving = float((adjusted - actual).sum())
F = saving / float(adjusted.sum())
print(f"调整后基线 {adjusted.sum():,.0f} kWh，实际 {actual.sum():,.0f} kWh")
print(f"节能量 {saving:,.0f} kWh，节能率 {F:.1%}")
```

```output
调整后基线 475,451 kWh，实际 391,726 kWh
节能量 83,725 kWh，节能率 17.6%
```

## 四、误差有多大

ASHRAE Guideline 14 给出了一个常用近似，适合数据点之间相互独立的情况：

`相对误差 ≈ t × 1.26 × CV × √[(1 + 2/n) / m] ÷ F`

n 是基线期点数，m 是报告期点数，F 是节能率，t 取决于置信度（90% 置信度约 1.645）。

```python
def savings_uncertainty(cv, n, m, F, t=1.645):
    return t * 1.26 * cv * np.sqrt((1 + 2 / n) / m) / F

print(f"本例 ±{savings_uncertainty(0.06, 90, 90, F):.0%}")
for F_, m in ((0.03, 12), (0.10, 12), (0.20, 12)):
    print(f"月数据 CV=10%，节能率 {F_:.0%}，{m} 个月：±{savings_uncertainty(0.10, 12, m, F_):.0%}")
```

```output
本例 ±8%
月数据 CV=10%，节能率 3%，12 个月：±215%
月数据 CV=10%，节能率 10%，12 个月：±65%
月数据 CV=10%，节能率 20%，12 个月：±32%
```

一个常用的可接受标准是：90% 置信度下，误差不超过节能量的 50%。「节能率 3%」那一行误差超过 200%，意思是真实节能量可能是负的，用总表月数据根本无法验证；10% 也还差一点，20% 才达标。这和前面「节能量要大于 10%～15%」的经验门槛是一致的。达不到时，要么换成选项 B 单独装表，要么用更细的数据、更准的模型。

> [!NOTE] 日数据、小时数据不能直接套
> 相邻两天的误差往往相关，上面的公式会低估误差。严格的做法是按自相关系数折算出「有效点数」，再代入。

## 例子：改造后新增了设备

报告期第 31 天起，车间新装了一台空压机，每天固定多用 800 kWh，和水泵改造无关：

```python
extra = np.where(np.arange(90) >= 30, 800.0, 0.0)
metered = actual + extra                                      # 总表看到的
naive = float((adjusted - metered).sum())
fixed = naive + float(extra.sum())                            # 非常规调整：加回新增设备的用电
print(f"不调整：{naive:,.0f} kWh；调整后：{fixed:,.0f} kWh；差 {fixed - naive:,.0f}")
```

```output
不调整：35,725 kWh；调整后：83,725 kWh；差 48,000
```

| 处理方式 | 节能量 | 问题 |
| --- | --- | --- |
| 不调整 | 明显偏低 | 新增设备的用电被算到节能项目头上 |
| 按铭牌功率估算扣除 | 不确定 | 实际负载率不知道，双方必有争议 |
| **给新增设备单独装表，按实测扣除** | 正确 | 需要当时就发现并装表 |

关键不在计算，而在**流程**：合同里要写明「现场发生什么变化必须在几天内通知对方，由谁装表」。过了半年再回头争论，谁都拿不出证据。

也可以让数据提醒你：每天看实际值与模型预测的偏差，出现**突然且持续**的台阶，就去现场问发生了什么。

## 深化：常见的节能量「水分」

| 手法 | 为什么不对 | 怎么识别 |
| --- | --- | --- |
| 选用电最高的几个月当基线 | 基线偏高，节能量虚增 | 要求覆盖完整的运行周期，至少一年 |
| 用额定功率 × 小时数当改造前用电 | 设备很少满载运行 | 要求改造前实测 |
| 相对节能率相加 | 照明省 50%、空调省 20%，不等于全厂省 70% | 换算成占总用电的比例 |
| 同时改了多项，每项各算一遍 | 有相互作用：灯具发热减少，空调也省电 | 用选项 C 验证总和 |
| 改造后不再跟踪 | 效果会衰减，参数会被人改回去 | 约定持续验证的年限 |

```python
print(f"照明占 15% 省一半，空调占 30% 省两成：全厂节能 {0.15 * 0.5 + 0.30 * 0.2:.1%}")
```

```output
照明占 15% 省一半，空调占 30% 省两成：全厂节能 13.5%
```

合同能源管理按节能量分钱，双方利益相反。平台能提供的最大价值，是让双方看到**同一份不可随意修改的数据**：原始值、修正记录、模型版本、每一步计算都可以追溯。

## 常见坑

- **改造完才想起要基线**：改造前的数据再也补不回来了。先装表，至少测一段时间再动工。
- **改造时换了电表**：前后系统误差不同，见[精度与误差合成](#/metering/accuracy)。
- **用电费代替电量**：电价变化会混进来。先算电量，再按约定价格折算金额。
- **基线模型中途修改**：除非双方同意并记录原因，否则模型一经确认就不能再动。
- **验证成本超过节能收益**：年省 2 万元的项目，不值得花 5 万元做验证，选简单的方案 A。

> [!NOTE] 来源
> - [美国能源部 FEMP《M&V Guidelines 5.0》](https://www.energy.gov/sites/default/files/2024-10/mv_guide_5_0.pdf)：四种方案的定义、选项 C 的使用条件
> - GB/T 28750-2012《节能量测量和验证技术通则》

## 自测题

> [!QUESTION] 为什么说节能量不能直接测量？
> 它是「如果没有改造会用多少」与实际用量的差，前者没有发生，只能由模型推算。能测的只有改造前和改造后的实际用量。

> [!QUESTION] LED 灯改造，功率可实测，亮灯时间很稳定，选哪种方案？
> 选项 A。实测改造前后的灯具功率，运行小时数由双方约定或短期测量确定，成本低且争议小。

> [!QUESTION] 预计节能 4%，只有总表月账单，能用选项 C 吗？
> 不合适。4% 远小于 10%～15% 的经验门槛，会淹没在月度波动中。应对改造设备单独装表，用选项 A 或 B。

> [!QUESTION] 报告期天气比基线期热，不做调整会怎样？
> 空调用电本来就会增加，直接相减会低估节能量，甚至算出负值。应把报告期气温代入基线模型，得到调整后基线再比较。

> [!QUESTION] 节能率 10%、误差 ±6 个百分点，该怎么理解？
> 相对误差 60%，超过常用的 50% 标准，说明确实有节能，但具体数量不够可靠，不适合直接用于结算。应延长报告期，或改进模型和计量。
