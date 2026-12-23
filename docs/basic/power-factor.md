---
level: 进阶
tags: [功率因数, 电容补偿, 谐振, 力调电费]
summary: 功率因数怎么算、要补多少电容、为什么装了光伏反而被罚，以及电容和谐波撞在一起会发生什么。
---

# 功率因数与无功补偿

> [!ABSTRACT] 一句话版本
> - 补偿容量 `Qc = P × (tanφ₁ − tanφ₂)`，不改变有功，只减少从电网取的无功。
> - 考核用的是**月平均功率因数**，由有功电量和无功电量算出，倒送的无功也按绝对值计入。
> - 有谐波的场所不能直接上纯电容，要串电抗器，否则可能谐振放大谐波。

## 一、补多少

一台变压器带 800 kW，功率因数 0.75，想提高到 0.95：

```python
from math import acos, tan, sqrt

def qc(P, pf1, pf2):
    return P * (tan(acos(pf1)) - tan(acos(pf2)))

P = 800
q = qc(P, 0.75, 0.95)
S1, S2 = P / 0.75, P / 0.95
I1, I2 = (S / (sqrt(3) * 0.38) for S in (S1, S2))
print(f"需要 {q:.0f} kvar；视在 {S1:.0f} → {S2:.0f} kVA；电流 {I1:.0f} → {I2:.0f} A")
print(f"变压器和线路的铜损降为 {(I2 / I1) ** 2:.0%}")
```

```output
需要 443 kvar；视在 1067 → 842 kVA；电流 1621 → 1279 A
变压器和线路的铜损降为 62%
```

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：并联电容后，电网只需提供剩下的无功，视在功率从 1067 降到 842 kVA">
<line class="la" x1="60" y1="190" x2="348" y2="190"/>
<line class="l" x1="348" y1="190" x2="348" y2="32.5"/>
<line class="l" x1="60" y1="190" x2="348" y2="32.5"/>
<line class="ld" x1="60" y1="190" x2="348" y2="131.3"/>
<text class="tb" x="204" y="208" text-anchor="middle" dominant-baseline="middle">P = 800 kW（不变）</text>
<text class="t" x="150" y="84" text-anchor="middle" dominant-baseline="middle">补偿前 S = 1067 kVA</text>
<text class="t" x="280" y="174" text-anchor="middle" dominant-baseline="middle">补偿后 S = 842 kVA</text>
<line class="ld" x1="368" y1="33" x2="368" y2="131"/>
<text class="ta" x="380" y="78" dominant-baseline="middle">电容提供 443 kvar</text>
<text class="t" x="380" y="164" dominant-baseline="middle">电网还要提供 263 kvar</text>
<rect class="b4" x="560" y="40" width="180" height="60" rx="8"/>
<text class="tb" x="650" y="60" text-anchor="middle" dominant-baseline="middle">补偿前 PF 0.75</text>
<text class="ts" x="650" y="81" text-anchor="middle" dominant-baseline="middle">每月加收 7.5%</text>
<rect class="b2" x="560" y="130" width="180" height="60" rx="8"/>
<text class="tb" x="650" y="150" text-anchor="middle" dominant-baseline="middle">补偿后 PF 0.95</text>
<text class="ts" x="650" y="171" text-anchor="middle" dominant-baseline="middle">每月减收 0.75%</text>
</svg>
<figcaption>图 1：有功不变，电容就近提供大部分无功</figcaption>
</figure>

原来 1000 kVA 的变压器已经过载 6.7%，补偿后只用 84%，**等于白得了 200 多千伏安的容量**。很多「变压器不够用要增容」的需求，先查功率因数可能就解决了。

## 二、供电局怎么考核

依据是 1983 年的《功率因数调整电费办法》（水电财字第 215 号），至今仍是各地执行的基础：

| 标准 | 适用（概括） |
| --- | --- |
| 0.90 | 160 kVA 以上的高压供电工业用户等 |
| 0.85 | 100 kVA（kW）及以上的其他工业、非工业用户等 |
| 0.80 | 100 kVA（kW）及以上的农业用户、趸售用户 |

以 0.90 为标准时，调整比例是：

```python
def adjust_090(pf):
    """0.90 标准：返回电费增减百分比，正数为加收"""
    n = round(pf * 100)
    if n >= 95: return -0.75
    if n > 90: return -0.15 * (n - 90)
    if n >= 70: return 0.5 * (90 - n)
    if n >= 65: return 10.0 + 1.0 * (70 - n)
    return 15.0 + 2.0 * (65 - n)

print([(pf, round(adjust_090(pf), 2)) for pf in (0.98, 0.93, 0.90, 0.85, 0.75, 0.70, 0.65, 0.60)])
```

```output
[(0.98, -0.75), (0.93, -0.45), (0.9, 0.0), (0.85, 2.5), (0.75, 7.5), (0.7, 10.0), (0.65, 15.0), (0.6, 25.0)]
```

加收没有封顶，越低涨得越快；减收最多 0.75%。所以目标定在 0.95 左右就够，再往上没有收益，还容易过补偿。

月平均功率因数用电量算：

```python
def monthly_pf(kwh, kvarh_import, kvarh_export=0):
    q = abs(kvarh_import) + abs(kvarh_export)      # 倒送的无功按绝对值相加
    return kwh / sqrt(kwh ** 2 + q ** 2)

print(round(monthly_pf(280_000, 92_000), 3), round(monthly_pf(280_000, 92_000, 60_000), 3))
```

```output
0.95 0.879
```

第二种情况是夜里负载很轻，电容却没有切除，向电网倒送了 6 万 kvarh。白天补得再好，月底仍然不达标。**过补偿和欠补偿一样会被罚。**

## 三、补偿装置怎么选

| 方式 | 特点 | 适合 |
| --- | --- | --- |
| 固定电容 | 便宜，不能调 | 变压器空载、常年运行的电机 |
| 自动投切电容柜 | 一组一组投切，秒级到分钟级 | 负载变化较慢的工厂 |
| 串电抗器的电容柜 | 避开谐振，能在有谐波时使用 | 有变频器、整流设备的场所 |
| 静止无功发生器（SVG） | 毫秒级连续可调，能补感性也能补容性 | 冲击负载、光伏接入、轻载过补偿 |

电容的输出与电压平方成正比：电压降到 90%，无功只剩 81%。最需要支撑电压的时候，它反而出力不足，SVG 没有这个缺点。

## 例子：装了光伏，功率因数反而不达标

工厂原来 PF 0.95，屋顶装了 500 kW 光伏后，月底突然收到力调电费。

<figure class="fig">
<svg viewBox="0 0 760 220" class="dg" role="img" aria-label="图 2：装光伏后电网侧有功下降、无功不变，功率因数变差">
<text class="tb" x="20" y="20" dominant-baseline="middle">装光伏前</text>
<rect class="b" x="20" y="40" width="80" height="50" rx="6"/>
<text class="tb" x="60" y="65" text-anchor="middle" dominant-baseline="middle">电网</text>
<rect class="b1" x="270" y="40" width="90" height="50" rx="6"/>
<text class="tb" x="315" y="65" text-anchor="middle" dominant-baseline="middle">负载</text>
<line class="l" x1="100" y1="54" x2="270" y2="54" marker-end="url(#arr)"/>
<text class="ts" x="185" y="44" text-anchor="middle" dominant-baseline="middle">有功 800 kW</text>
<line class="ld" x1="100" y1="76" x2="270" y2="76" marker-end="url(#arr)"/>
<text class="ts" x="185" y="88" text-anchor="middle" dominant-baseline="middle">无功 263 kvar</text>
<text class="ta" x="190" y="186" text-anchor="middle" dominant-baseline="middle">电网侧功率因数 0.95</text>
<text class="tb" x="400" y="20" dominant-baseline="middle">中午光伏发 500 kW</text>
<rect class="b" x="400" y="40" width="80" height="50" rx="6"/>
<text class="tb" x="440" y="65" text-anchor="middle" dominant-baseline="middle">电网</text>
<rect class="b1" x="650" y="40" width="90" height="50" rx="6"/>
<text class="tb" x="695" y="65" text-anchor="middle" dominant-baseline="middle">负载</text>
<line class="l" x1="480" y1="54" x2="650" y2="54" marker-end="url(#arr)"/>
<text class="ts" x="565" y="44" text-anchor="middle" dominant-baseline="middle">有功 300 kW</text>
<line class="ld" x1="480" y1="76" x2="650" y2="76" marker-end="url(#arr)"/>
<text class="ts" x="565" y="88" text-anchor="middle" dominant-baseline="middle">无功 263 kvar</text>
<text class="ta" x="570" y="186" text-anchor="middle" dominant-baseline="middle">电网侧功率因数 0.75</text>
<rect class="b2" x="650" y="120" width="90" height="40" rx="6"/>
<text class="t" x="695" y="140" text-anchor="middle" dominant-baseline="middle">光伏 500</text>
<line class="l" x1="695" y1="120" x2="695" y2="90" marker-end="url(#arr)"/>
<text class="ts" x="200" y="130" text-anchor="middle" dominant-baseline="middle">负载 800 kW、263 kvar</text>
</svg>
<figcaption>图 2：分子少了，分母里的无功没少</figcaption>
</figure>

| | 负载有功 | 光伏 | 从电网取的有功 | 从电网取的无功 | 电网侧 PF |
| --- | --- | --- | --- | --- | --- |
| 装之前 | 800 | 0 | 800 | 263 | 0.95 |
| 中午 | 800 | 500 | 300 | 263 | **0.75** |
| 假设光伏发 780 | 800 | 780 | 20 | 263 | **0.08** |

```python
for pv in (0, 500, 780):
    p, q = 800 - pv, 263
    print(pv, round(p / sqrt(p * p + q * q), 2))
```

```output
0 0.95
500 0.75
780 0.08
```

光伏通常只发有功，负载需要的无功还是从电网取。分子变小，分母里的无功不变，功率因数自然下降。设备没坏，电容柜也正常，只是考核点看到的比例变了。

处理办法：让光伏逆变器同时发出一部分无功（多数逆变器支持，功率因数可调）；把电容柜的采样点移到电网侧总进线；或者加装 SVG。

## 深化：电容与谐波的谐振

电网和变压器呈感性，电容呈容性，两者在某个频率上会谐振。谐振次数的估算公式：

`h = √(Ssc ÷ Qc)`，其中 Ssc 是母线短路容量，Qc 是投入的电容量。

```python
Ssc = 20_000                                  # 低压母线短路容量 20 MVA
for Qc in (100, 200, 400, 800):
    print(Qc, "kvar →", round(sqrt(Ssc / Qc), 1), "次")
```

```output
100 kvar → 14.1 次
200 kvar → 10.0 次
400 kvar → 7.1 次
800 kvar → 5.0 次
```

变频器和整流器主要产生 5、7、11、13 次谐波。投到 400 kvar 时正好落在 7 次，投到 800 kvar 落在 5 次：谐波电流被放大几倍，表现为电容鼓包、熔断器频繁熔断、电容柜一投入总电流反而变大。

办法是给电容串电抗器。电抗率 7% 时，串联支路在 `1/√0.07 ≈ 3.8` 次以上都呈感性，不会再和电网在 5 次、7 次上谐振。如果 3 次谐波为主（大量单相开关电源），则常用约 14% 的电抗率，对应 2.7 次。

## 常见坑

- **照抄别人的补偿容量**：先看自己的负载曲线，尤其是夜间最低负载。
- **功率因数取各时刻平均值**：要用电量计算，否则空载时的低功率因数会被放大。
- **只加电容，不查谐波**：THDi 较高时先测再装。
- **补偿装在总柜，就以为全厂线损都降了**：只减少了补偿点**上游**的电流，下游支路没有变化。
- **电容切除后立刻再投入**：残余电压还在，会产生很大的冲击电流，要等放电完成。

## 自测题

> [!QUESTION] P = 500 kW，从 0.80 补到 0.95，需要多少 kvar？
> tan(arccos0.80) = 0.75，tan(arccos0.95) ≈ 0.329，500 × (0.75 − 0.329) ≈ 211 kvar。

> [!QUESTION] 为什么不把功率因数补到 1.0？
> 0.95 以上减收比例不再增加，多装的电容没有收益；负载一变轻就容易过补偿，倒送的无功按绝对值计入，功率因数反而下降。

> [!QUESTION] 电容柜一投入，进线电流反而变大，最可能的原因是什么？
> 与系统发生谐振，放大了谐波电流；或者当时负载已经不需要补偿，投入后过补偿。看谐波含量和功率因数是超前还是滞后就能区分。

> [!QUESTION] 装光伏后功率因数下降，是光伏逆变器坏了吗？
> 多半不是。光伏承担了部分有功，从电网取的有功减少，而无功没变，电网侧的比例变差。应让逆变器提供无功，或调整补偿方案。

> [!QUESTION] 电网侧月用电 28 万 kWh、无功 9.2 万 kvarh，又倒送 6 万 kvarh，月平均功率因数是多少？
> 无功按绝对值相加为 15.2 万 kvarh，28 ÷ √(28² + 15.2²) ≈ 0.879，低于 0.90，要加收约 1%。
