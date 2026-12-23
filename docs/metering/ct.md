---
level: 进阶
tags: [互感器, 变比, 接线错误, 误差]
summary: 互感器变比怎么选、误差有多大，装反、错相各会让电量少多少，以及怎么从数据里看出接线错误。
---

# 互感器：变比、误差与接线错误

> [!ABSTRACT] 一句话版本
> - 电流互感器（CT）把大电流按比例变成 5 A 或 1 A；真实电量 = 二次电量 × 变比。
> - 接线错误不报错：装反一相，三相平衡时电量**只剩三分之一**；两相错位，接近**零**。
> - 变比选大了，轻载时跌出保证精度的范围；大多数负载波动的场所应选带 S 的等级。

## 一、它做什么，怎么才安全

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：电流互感器把 200 A 变成 5 A，二次侧开路会产生高电压">
<line class="la" x1="20" y1="70" x2="300" y2="70"/>
<text class="t" x="60" y="54" text-anchor="middle" dominant-baseline="middle">一次 200 A</text>
<rect class="nf" x="130" y="40" width="60" height="60"/>
<circle class="b3" cx="160" cy="70" r="24"/>
<text class="tb" x="160" y="70" text-anchor="middle" dominant-baseline="middle">CT</text>
<line class="l" x1="150" y1="94" x2="150" y2="150"/>
<line class="l" x1="170" y1="94" x2="170" y2="150"/>
<rect class="b1" x="110" y="150" width="100" height="40" rx="6"/>
<text class="tb" x="160" y="170" text-anchor="middle" dominant-baseline="middle">电表</text>
<text class="t" x="232" y="126" dominant-baseline="middle">二次 5 A</text>
<text class="tb" x="160" y="212" text-anchor="middle" dominant-baseline="middle">变比 200/5 = 40</text>
<rect class="b4" x="370" y="40" width="176" height="62" rx="8"/>
<text class="tb" x="458" y="61" text-anchor="middle" dominant-baseline="middle">CT 二次不能开路</text>
<text class="ts" x="458" y="82" text-anchor="middle" dominant-baseline="middle">断开瞬间产生危险高压</text>
<rect class="b4" x="560" y="40" width="176" height="62" rx="8"/>
<text class="tb" x="648" y="61" text-anchor="middle" dominant-baseline="middle">PT 二次不能短路</text>
<text class="ts" x="648" y="82" text-anchor="middle" dominant-baseline="middle">短路电流烧毁绕组</text>
<rect class="nf" x="370" y="130" width="366" height="62"/>
<text class="ta" x="553" y="150" text-anchor="middle" dominant-baseline="middle">换表前：先短接 CT 二次端子，再拆表</text>
<text class="ta" x="553" y="174" text-anchor="middle" dominant-baseline="middle">换表后：接好线，再拆掉短接片</text>
</svg>
<figcaption>图 1：CT 按变比缩小电流；CT 怕开路，PT 怕短路</figcaption>
</figure>

> [!CAUTION] CT 二次侧绝对不能开路
> 正常时二次电流产生的磁通抵消一次侧的磁通。一旦开路，全部一次电流都用来励磁，铁芯饱和，二次端子会感应出很高的电压，危及人身和设备。电压互感器（PT）相反，二次侧**不能短路**。这类操作必须由有资质的电工停电进行。

高压系统还要用 PT，总倍率是两者相乘：10 kV 系统 PT 为 10000/100、CT 为 100/5，倍率就是 100 × 20 = 2000。表上走 1 度，实际是 2000 度。

## 二、误差有多大

测量用 CT 的误差限值（IEC 61869-2，国内对应 GB/T 20840.2）：

| 等级 | 1% 额定电流 | 5% | 20% | 100%～120% |
| --- | --- | --- | --- | --- |
| 0.2S 比差 | ±0.75% | ±0.35% | ±0.2% | ±0.2% |
| 0.2S 角差 | ±30′ | ±15′ | ±10′ | ±10′ |
| 0.5S 比差 | ±1.5% | ±0.75% | ±0.5% | ±0.5% |
| 0.5S 角差 | ±90′ | ±45′ | ±30′ | ±30′ |
| 0.5 比差 | **不保证** | ±1.5% | ±0.75% | ±0.5% |
| 0.5 角差 | **不保证** | ±90′ | ±45′ | ±30′ |

带 S 的等级从 1% 就有保证，不带 S 的从 5% 开始。限值的前提是二次负荷在额定值的 25%～100% 之间，所以二次线过长、过细也会超差。

角差（相位误差）的影响取决于功率因数，近似为 `误差% ≈ 0.029 × 角差（分） × tanφ`：

```python
from math import acos, cos, radians, tan

def angle_error(minutes, pf):
    phi = acos(pf)
    return cos(phi - radians(minutes / 60)) / pf - 1

for pf in (1.0, 0.9, 0.5):
    print(pf, f"{angle_error(30, pf):.2%}", f"近似 {0.0291 * 30 * tan(acos(pf)):.2f}%")
```

```output
1.0 -0.00% 近似 0.00%
0.9 0.42% 近似 0.42%
0.5 1.51% 近似 1.51%
```

## 三、变比怎么选

原则是让**正常负载电流落在额定值的 30%～80%**，最大不超过 120%。常见错误是「往大了选，留点余量」：

```python
def ct_load(load_a, primary):
    return load_a / primary

for primary in (200, 400, 1000):
    day, night = ct_load(150, primary), ct_load(8, primary)
    print(f"{primary}/5：白天 {day:.0%}，夜间 {night:.1%}", "→ 0.5 级夜间无保证" if night < 0.05 else "")
```

```output
200/5：白天 75%，夜间 4.0% → 0.5 级夜间无保证
400/5：白天 38%，夜间 2.0% → 0.5 级夜间无保证
1000/5：白天 15%，夜间 0.8% → 0.5 级夜间无保证
```

夜间 8 A 的待机负载，三种变比下 0.5 级都没有保证，换成 0.5S 级后 200/5 和 400/5 就有了（1% 起）。1000/5 连 0.5S 也管不到。节能项目关心的恰好常常是夜间待机，选型时就要想到。

## 四、三类接线错误

<figure class="fig">
<svg viewBox="0 0 760 260" class="dg" role="img" aria-label="图 2：一相电流互感器反接与两相电流互换时的相量关系">
<line class="l" x1="130" y1="110" x2="130" y2="30" marker-end="url(#arr)"/>
<text class="ts" x="130" y="16" text-anchor="middle" dominant-baseline="middle">Ua</text>
<line class="l" x1="130" y1="110" x2="199.3" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="211.4" y="157" text-anchor="middle" dominant-baseline="middle">Ub</text>
<line class="l" x1="130" y1="110" x2="60.7" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="48.6" y="157" text-anchor="middle" dominant-baseline="middle">Uc</text>
<line class="la" x1="130" y1="110" x2="147.8" y2="61.1" marker-end="url(#arr-a)"/>
<text class="ta" x="165.8" y="56.9" text-anchor="middle" dominant-baseline="middle">Ia</text>
<line class="la" x1="130" y1="110" x2="163.4" y2="149.8" marker-end="url(#arr-a)"/>
<text class="ta" x="158.1" y="167.5" text-anchor="middle" dominant-baseline="middle">Ib</text>
<line class="la" x1="130" y1="110" x2="78.8" y2="119" marker-end="url(#arr-a)"/>
<text class="ta" x="66.2" y="105.5" text-anchor="middle" dominant-baseline="middle">Ic</text>
<text class="tb" x="130" y="216" text-anchor="middle" dominant-baseline="middle">接线正确</text>
<text class="ts" x="130" y="238" text-anchor="middle" dominant-baseline="middle">三相都为正</text>
<line class="l" x1="380" y1="110" x2="380" y2="30" marker-end="url(#arr)"/>
<text class="ts" x="380" y="16" text-anchor="middle" dominant-baseline="middle">Ua</text>
<line class="l" x1="380" y1="110" x2="449.3" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="461.4" y="157" text-anchor="middle" dominant-baseline="middle">Ub</text>
<line class="l" x1="380" y1="110" x2="310.7" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="298.6" y="157" text-anchor="middle" dominant-baseline="middle">Uc</text>
<line class="la" x1="380" y1="110" x2="362.2" y2="158.9" marker-end="url(#arr-a)"/>
<text class="ta" x="344.2" y="163.1" text-anchor="middle" dominant-baseline="middle">Ia</text>
<line class="la" x1="380" y1="110" x2="413.4" y2="149.8" marker-end="url(#arr-a)"/>
<text class="ta" x="408.1" y="167.5" text-anchor="middle" dominant-baseline="middle">Ib</text>
<line class="la" x1="380" y1="110" x2="328.8" y2="119" marker-end="url(#arr-a)"/>
<text class="ta" x="316.2" y="105.5" text-anchor="middle" dominant-baseline="middle">Ic</text>
<text class="tb" x="380" y="216" text-anchor="middle" dominant-baseline="middle">A 相装反</text>
<text class="ta" x="380" y="238" text-anchor="middle" dominant-baseline="middle">A 相为负，合计只剩 1/3</text>
<line class="l" x1="630" y1="110" x2="630" y2="30" marker-end="url(#arr)"/>
<text class="ts" x="630" y="16" text-anchor="middle" dominant-baseline="middle">Ua</text>
<line class="l" x1="630" y1="110" x2="699.3" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="711.4" y="157" text-anchor="middle" dominant-baseline="middle">Ub</text>
<line class="l" x1="630" y1="110" x2="560.7" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="548.6" y="157" text-anchor="middle" dominant-baseline="middle">Uc</text>
<line class="la" x1="630" y1="110" x2="647.8" y2="61.1" marker-end="url(#arr-a)"/>
<text class="ta" x="665.8" y="56.9" text-anchor="middle" dominant-baseline="middle">Ia</text>
<line class="la" x1="630" y1="110" x2="578.8" y2="119" marker-end="url(#arr-a)"/>
<text class="ta" x="566.2" y="105.5" text-anchor="middle" dominant-baseline="middle">Ib</text>
<line class="la" x1="630" y1="110" x2="663.4" y2="149.8" marker-end="url(#arr-a)"/>
<text class="ta" x="658.1" y="167.5" text-anchor="middle" dominant-baseline="middle">Ic</text>
<text class="tb" x="630" y="216" text-anchor="middle" dominant-baseline="middle">B、C 电流互换</text>
<text class="ta" x="630" y="238" text-anchor="middle" dominant-baseline="middle">合计接近 0</text>
</svg>
<figcaption>图 2：细线是电压，粗线是电流。电流该跟着自己的电压走</figcaption>
</figure>

```python
import numpy as np
a = np.exp(1j * np.radians(120))
U = 220 * np.array([1, a**2, a])
I = 100 * np.array([1, a**2, a]) * np.exp(-1j * np.radians(20))     # 平衡负载，滞后 20°

def metered(i):
    p = (U * np.conj(i)).real / 1000
    return p.round(1).tolist(), round(float(p.sum()), 1)

print("正确      ", metered(I))
print("A 相装反  ", metered(I * [-1, 1, 1]))
print("BC 互换   ", metered(I[[0, 2, 1]]))
print("三相错一位", metered(I[[1, 2, 0]]))
```

```output
正确       ([20.7, 20.7, 20.7], 62.0)
A 相装反   ([-20.7, 20.7, 20.7], 20.7)
BC 互换    ([20.7, -16.9, -3.8], 0.0)
三相错一位 ([-16.9, -16.9, -16.9], -50.6)
```

| 错误 | 总功率 | 各相特征 |
| --- | --- | --- |
| 一相装反 | 约 1/3 | 该相为负，绝对值正常 |
| 两相电流互换 | 约 0 | 三相大小差异很大，有正有负 |
| 三相整体错一位 | 常为负或很小 | 三相相等，但功率因数和负载不符 |
| 变比设错 | 按固定比例偏大或偏小 | **各相都正常**，只能靠对比发现 |

最后一种最难找，因为数据完全自洽。

## 例子：从数据里找出接线错误

平台收到一块表的分相数据。现场是普通工厂，没有发电设备：

| 相 | 电压 | 电流 | 有功 | 算出的 PF |
| --- | --- | --- | --- | --- |
| A | 221 V | 98 A | 20.4 kW | 0.94 |
| B | 220 V | 101 A | −20.7 kW | **−0.93** |
| C | 222 V | 96 A | 19.9 kW | 0.93 |

```python
def diagnose(rows, has_generation=False):
    pf = [p * 1000 / (u * i) for u, i, p in rows]
    neg = [k for k, x in enumerate(pf) if x < -0.1]
    if has_generation or not neg:
        return "未见明显接线错误"
    others = [x for x in pf if x > 0]
    if len(neg) == 1 and others and all(abs(abs(pf[neg[0]]) - x) < 0.1 for x in others):
        return f"{'ABC'[neg[0]]} 相电流互感器疑似装反"
    return "疑似电压电流相别不对应，请核对接线"

rows = [(221, 98, 20.4), (220, 101, -20.7), (222, 96, 19.9)]
print(diagnose(rows))
print("现在计量 %.1f kW，应为 %.1f kW" % (sum(r[2] for r in rows), sum(abs(r[2]) for r in rows)))
print(diagnose([(220, 100, 20.7), (220, 100, -16.9), (220, 100, -3.8)]))
```

```output
B 相电流互感器疑似装反
现在计量 19.6 kW，应为 61.0 kW
疑似电压电流相别不对应，请核对接线
```

判断依据：B 相功率因数的**绝对值**和另外两相接近，只有符号相反，说明大小都对、只是方向反了。如果绝对值也对不上，就要怀疑相别。

历史数据能不能修？装反的情况可以：把 B 相取反重新合计即可，前提是平台**存了分相功率或分相电量**。只存了总电量，就只能按比例估算。这就是建测点时要保留分相数据的理由。

## 深化：不停电的软件纠正

很多电表支持在参数里设置电流方向和相序映射，不停电就能纠正。使用时注意：

- 改之前记录当时的表底和时间，前后数据要分段处理；
- 贸易结算用的表不能私自改动，由供电部门处理；
- 改完用钳形表核对各相电流，用功率因数核对相别，两样都对才算完成。

开口式互感器安装方便、可以不停电卡在电缆上，但铁芯接合面有气隙，角差通常更大，适合做分项能耗和节能分析，不适合结算。接合面夹了异物或没扣紧，读数会明显偏小，这也是「某一路突然少了 20%」的常见原因。

## 常见坑

- **倍率乘了两次**：表里已经设了变比，平台又乘一遍。接入时用钳形表核对一次就能发现。
- **换了 CT 却没改平台的变比**：从那一刻起数据按比例错。变比要带生效时间，见[数据模型](#/data/model)。
- **一次电缆绕了多圈**：穿心式 CT 绕 2 圈，实际变比要除以 2。
- **CT 卡在了多芯电缆外面**：三相电流抵消，读数接近 0。必须一相一个。

## 自测题

> [!QUESTION] CT 为 300/5，PT 为 10000/100，表底走了 12.5，实际用电多少？
> 倍率 60 × 100 = 6000，12.5 × 6000 = 75 000 kWh。

> [!QUESTION] 三相平衡，其中一相 CT 装反，电量为什么是三分之一？
> 三相各贡献一份。反的那相从 +1 变成 −1，合计 1 + 1 − 1 = 1，而正确值是 3。

> [!QUESTION] 三相功率都为正、功率因数都合理，但比账单少 33%，查什么？
> 查变比。接线错误会让各相出现异常的正负或功率因数，变比错误只是整体按比例缩放，例如 300/5 被设成 200/5。

> [!QUESTION] 0.5 级 CT 为 1000/5，长期负载 30 A，有什么问题？
> 只有额定的 3%，低于 0.5 级保证精度的 5% 起点，误差没有上限保证。应换成 50/5 或 100/5，或选用 0.5S 级并把变比降下来。

> [!QUESTION] 为什么建议平台保存分相数据？
> 分相的功率和功率因数能看出装反、错相；发现后还能逐相修正历史数据。只存合计值，既难发现，也无法准确还原。
