---
level: 进阶
tags: [精度等级, 误差合成, 不确定度, 能量平衡]
summary: 0.5S 级到底保证什么，电表和互感器的误差怎么合起来，总表和分表差 4% 算不算正常。
---

# 精度等级与误差合成

> [!ABSTRACT] 一句话版本
> - 等级数字是**规定条件下**的误差上限，不是平均误差；轻载、低功率因数时允许误差更大。
> - 系统误差由电表和互感器共同决定，只换高精度电表、不换互感器，意义不大。
> - 总表和分表对不上，先算允许的偏差范围，再决定要不要去现场查。

## 一、等级保证的是什么

有功电能表常见等级（IEC 62053-21 / 62053-22，功率因数为 1 时）：

| 等级 | 正常电流范围 | 轻载段允许误差 | 典型用途 |
| --- | --- | --- | --- |
| 0.2S | ±0.2%（5% 额定电流以上） | 1%～5% 时 ±0.4% | 大用户结算、关口 |
| 0.5S | ±0.5%（5% 额定电流以上） | 1%～5% 时 ±1.0% | 工商业结算、重点设备 |
| 1 级 | ±1.0%（10% 以上） | 5%～10% 时 ±1.5% | 分项计量、内部考核 |
| 2 级 | ±2.0% | ±2.5% | 粗略统计 |

另一个容易混的地方是误差相对于谁：

<figure class="fig">
<svg viewBox="0 0 760 220" class="dg" role="img" aria-label="图 1：同样标着 0.5 级，按量程计和按读数计的误差随负载变化的对比">
<line class="l" x1="70" y1="180" x2="720" y2="180" marker-end="url(#arr)"/>
<line class="l" x1="70" y1="180" x2="70" y2="20" marker-end="url(#arr)"/>
<text class="ts" x="700" y="210" text-anchor="middle" dominant-baseline="middle">负载 / 量程</text>
<text class="ts" x="30" y="30" text-anchor="middle" dominant-baseline="middle">误差</text>
<polyline class="l" points="132,40 144.4,63.3 156.8,80 169.2,92.5 181.6,102.2 194,110 206.4,116.4 218.8,121.7 231.2,126.2 243.6,130 256,133.3 268.4,136.2 280.8,138.8 293.2,141.1 305.6,143.2 318,145 330.4,146.7 342.8,148.2 355.2,149.6 367.6,150.8 380,152 392.4,153.1 404.8,154.1 417.2,155 429.6,155.9 442,156.7 454.4,157.4 466.8,158.1 479.2,158.8 491.6,159.4 504,160 516.4,160.6 528.8,161.1 541.2,161.6 553.6,162.1 566,162.5 578.4,162.9 590.8,163.3 603.2,163.7 615.6,164.1 628,164.4 640.4,164.8 652.8,165.1 665.2,165.4 677.6,165.7 690,166"/>
<line class="la" x1="101" y1="166" x2="690" y2="166"/>
<text class="ts" x="132" y="192" text-anchor="middle" dominant-baseline="middle">10%</text>
<text class="ts" x="225" y="192" text-anchor="middle" dominant-baseline="middle">25%</text>
<text class="ts" x="380" y="192" text-anchor="middle" dominant-baseline="middle">50%</text>
<text class="ts" x="690" y="192" text-anchor="middle" dominant-baseline="middle">100%</text>
<text class="t" x="240" y="60" dominant-baseline="middle">按量程计：10% 负载时误差已到 5%</text>
<text class="ta" x="400" y="126" dominant-baseline="middle">按读数计：始终约 0.5%</text>
</svg>
<figcaption>图 1：等级一样，含义不同。选型时先看误差是按量程还是按读数</figcaption>
</figure>

很多指针表、变送器的等级是**按满量程**算的（写作 % F.S.）。0.5 级、量程 500 A 的电流表，误差上限是 ±2.5 A；只测 50 A 时，相对误差已经是 5%。电能表的等级是按读数算的，这一点比它们严格得多。

## 二、误差怎么合起来

最坏情况是直接相加；如果各项互相独立，更现实的估计是平方和开根：

```python
from math import sqrt, acos, tan

def combine(meter, ct_ratio, ct_angle_min, pf):
    angle = 0.0291 * ct_angle_min * tan(acos(pf))      # 角差换算成百分比
    parts = [meter, ct_ratio, angle]
    return sum(parts), sqrt(sum(x * x for x in parts))

for name, args in {
    "0.5S 表 + 0.5S CT, PF 1.0": (0.5, 0.5, 30, 1.0),
    "0.5S 表 + 0.5S CT, PF 0.8": (0.5, 0.5, 30, 0.8),
    "0.2S 表 + 0.5S CT, PF 0.8": (0.2, 0.5, 30, 0.8),
    "0.2S 表 + 0.2S CT, PF 0.8": (0.2, 0.2, 10, 0.8),
}.items():
    worst, rss = combine(*args)
    print(f"{name}  最坏 {worst:.2f}%  独立合成 {rss:.2f}%")
```

```output
0.5S 表 + 0.5S CT, PF 1.0  最坏 1.00%  独立合成 0.71%
0.5S 表 + 0.5S CT, PF 0.8  最坏 1.65%  独立合成 0.96%
0.2S 表 + 0.5S CT, PF 0.8  最坏 1.35%  独立合成 0.85%
0.2S 表 + 0.2S CT, PF 0.8  最坏 0.62%  独立合成 0.36%
```

第二行到第三行，电表从 0.5S 升到 0.2S，合成误差只从 0.96% 降到 0.85%。瓶颈在互感器。**精度投入要先补最差的一环。**

> [!NOTE] 这里用的是限值，不是标准不确定度
> 严格的不确定度评定要把限值换算成标准不确定度，再乘包含因子。工程上判断「差这么多正不正常」，用限值做平方和已经够用。

## 三、系统误差与随机误差

- **随机误差**：读数忽高忽低，数据多了会互相抵消，月电量比单个 15 分钟的数据可靠。
- **系统误差**：一直偏向一边，例如互感器比差、变比设错。数据再多也不会抵消。

节能量验证里这一点很关键：改造前后用**同一套**表计，系统误差大部分会抵消；改造时顺便换了表，两边的系统误差不同，差值里就混进了表计的差别。

## 例子：总表与分表差 4%，正常吗

<figure class="fig">
<svg viewBox="0 0 760 220" class="dg" role="img" aria-label="图 2：总表与四块分表之间的差值由线损、未计量负载和误差组成">
<rect class="b1" x="20" y="80" width="150" height="60" rx="8"/>
<text class="tb" x="95" y="100" text-anchor="middle" dominant-baseline="middle">总表</text>
<text class="ts" x="95" y="121" text-anchor="middle" dominant-baseline="middle">10 000 kWh</text>
<rect class="b2" x="330" y="16" width="170" height="38" rx="6"/>
<text class="t" x="415" y="35" text-anchor="middle" dominant-baseline="middle">空压机  3 600</text>
<line class="l" x1="170" y1="110" x2="330" y2="35" marker-end="url(#arr)"/>
<rect class="b2" x="330" y="64" width="170" height="38" rx="6"/>
<text class="t" x="415" y="83" text-anchor="middle" dominant-baseline="middle">注塑  4 100</text>
<line class="l" x1="170" y1="110" x2="330" y2="83" marker-end="url(#arr)"/>
<rect class="b2" x="330" y="112" width="170" height="38" rx="6"/>
<text class="t" x="415" y="131" text-anchor="middle" dominant-baseline="middle">空调  1 300</text>
<line class="l" x1="170" y1="110" x2="330" y2="131" marker-end="url(#arr)"/>
<rect class="b2" x="330" y="160" width="170" height="38" rx="6"/>
<text class="t" x="415" y="179" text-anchor="middle" dominant-baseline="middle">照明  600</text>
<line class="l" x1="170" y1="110" x2="330" y2="179" marker-end="url(#arr)"/>
<rect class="b3" x="560" y="80" width="180" height="60" rx="8"/>
<text class="tb" x="650" y="100" text-anchor="middle" dominant-baseline="middle">差值 400 kWh</text>
<text class="ts" x="650" y="121" text-anchor="middle" dominant-baseline="middle">4.0%</text>
<text class="ts" x="650" y="164" text-anchor="middle" dominant-baseline="middle">线损 + 没装表的 + 误差</text>
<line class="l" x1="500" y1="110" x2="560" y2="110" marker-end="url(#arr)"/>
<text class="ts" x="415" y="212" text-anchor="middle" dominant-baseline="middle">分表合计 9 600</text>
</svg>
<figcaption>图 2：总分差不是一个数，要拆开看</figcaption>
</figure>

```python
main, subs = 10_000, {"空压机": 3600, "注塑": 4100, "空调": 1300, "照明": 600}
gap = main - sum(subs.values())
u_main = main * 0.0096                                   # 总表：0.5S 表 + 0.5S CT
u_subs = sqrt(sum((v * 0.0154) ** 2 for v in subs.values()))   # 分表：1 级表 + 0.5 级 CT，按 1.54%
u_gap = sqrt(u_main ** 2 + u_subs ** 2)
print(f"差值 {gap} kWh（{gap / main:.1%}），由表计误差造成的范围约 ±{u_gap:.0f} kWh")
print("超出误差能解释的部分至少", round(gap - u_gap), "kWh")
```

```output
差值 400 kWh（4.0%），由表计误差造成的范围约 ±129 kWh
超出误差能解释的部分至少 271 kWh
```

误差最多解释 129 kWh，剩下至少 271 kWh 有真实来源：

| 可能来源 | 怎么验证 |
| --- | --- |
| 配电线路和开关损耗 | 按电流平方估算，厂内一般 1%～2% |
| 没有装分表的回路 | 对照配电图逐路核对，办公、消防常被漏掉 |
| 某块分表偏小 | 看[接线错误](#/metering/ct)的特征，用钳形表抽查 |
| 采集时刻不一致 | 总表整点采，分表晚几分钟，负载变化大时影响明显 |

更有用的是看**差值随时间怎么变**：和负载平方成正比的是线损；恒定不变的是未计量的常开负载；某天突然跳变的，是接线或参数被改动过。

如果差值是负的，也就是分表之和大于总表，超出误差范围就一定有错，因为物理上不可能。优先查变比和重复统计。

## 深化：小电流下为什么都不准

电表和互感器在轻载时误差同时变大，低于启动电流甚至完全不计。一个装了 200 块分表的园区，每块表后面都有 20 W 左右的待机负载，合起来 4 kW，一年 3.5 万度，可能大半没有被分表记到，全部出现在「线损」里。

所以轻载时间占比高的场所，要用宽量程的表和 S 级互感器，并在统计上把「总分差」单独列一项，不要硬摊到各部门头上。

## 常见坑

- **小数点后保留四位，就以为很准**：分辨率不是精度。0.5 级的表显示 12345.6789 kWh，可信的只到前三位有效数字左右。
- **拿两块表互相校准**：两块都是 1 级，差 1.5% 仍在允许范围内，说明不了谁对。校准要用高两个等级的标准表。
- **用最坏误差判断一切**：直接相加过于保守，会漏掉真问题；合成误差更贴近实际。
- **分表精度很高，互感器用最便宜的**：见上面的计算，瓶颈没有动。

## 自测题

> [!QUESTION] 0.5S 级电表配 0.5 级 CT，长期运行在 CT 额定电流的 3%，误差是多少？
> 无法保证。0.5 级 CT 从 5% 额定电流开始才有误差限值。应换变比更小的互感器或 0.5S 级。

> [!QUESTION] 满量程 1000 A、1.0 级（按量程）的电流表，读数 100 A，真实值可能在什么范围？
> 误差上限 ±10 A，真实值在 90～110 A，相对误差 10%。

> [!QUESTION] 分表之和比总表大 3%，可能是线损吗？
> 不可能。损耗只会让分表之和更小。应查分表变比、是否有回路被重复统计，以及总表自身的接线。

> [!QUESTION] 节能改造时顺便把旧表换成了新表，对节能量有什么影响？
> 新旧表的系统误差不同，差异会混进节能量。应让新旧表并行运行一段时间求出换算关系，或者基线期就用新表。
