---
level: 深入
tags: [三相不平衡, 对称分量, 负序, 电机发热]
summary: 用对称分量法拆开不平衡的三相，算出负序不平衡度，理解 2% 的电压不平衡为什么能让电机过热。
---

# 三相不平衡：对称分量与负序

> [!ABSTRACT] 一句话版本
> - 任何不平衡的三相量都能拆成**正序、负序、零序**三组；不平衡度 = 负序 ÷ 正序。
> - 负序电压在电机里产生反向转矩和额外发热，放大倍数约等于启动电流倍数。
> - 只看三个电压的大小会低估不平衡，因为角度偏差也算在内。

## 一、拆成三组

<figure class="fig">
<svg viewBox="0 0 760 250" class="dg" role="img" aria-label="图 1：不平衡的三相电压可以分解为正序、负序和零序三组对称分量">
<line class="la" x1="95" y1="115" x2="95" y2="43" marker-end="url(#arr-a)"/>
<text class="ts" x="95" y="30" text-anchor="middle" dominant-baseline="middle">A</text>
<line class="la" x1="95" y1="115" x2="140.7" y2="150.7" marker-end="url(#arr-a)"/>
<text class="ts" x="150.9" y="158.7" text-anchor="middle" dominant-baseline="middle">B</text>
<line class="la" x1="95" y1="115" x2="47.7" y2="151.9" marker-end="url(#arr-a)"/>
<text class="ts" x="37.5" y="159.9" text-anchor="middle" dominant-baseline="middle">C</text>
<text class="th" x="190" y="115" text-anchor="middle" dominant-baseline="middle">=</text>
<line class="la" x1="285" y1="115" x2="285" y2="55" marker-end="url(#arr-a)"/>
<text class="ts" x="285" y="42" text-anchor="middle" dominant-baseline="middle">A</text>
<line class="la" x1="285" y1="115" x2="337" y2="145" marker-end="url(#arr-a)"/>
<text class="ts" x="348.2" y="151.5" text-anchor="middle" dominant-baseline="middle">B</text>
<line class="la" x1="285" y1="115" x2="233" y2="145" marker-end="url(#arr-a)"/>
<text class="ts" x="221.8" y="151.5" text-anchor="middle" dominant-baseline="middle">C</text>
<text class="th" x="380" y="115" text-anchor="middle" dominant-baseline="middle">+</text>
<line class="l" x1="470" y1="115" x2="470" y2="81" marker-end="url(#arr)"/>
<text class="ts" x="470" y="68" text-anchor="middle" dominant-baseline="middle">A</text>
<line class="l" x1="470" y1="115" x2="440.6" y2="132" marker-end="url(#arr)"/>
<text class="ts" x="429.3" y="138.5" text-anchor="middle" dominant-baseline="middle">B</text>
<line class="l" x1="470" y1="115" x2="499.4" y2="132" marker-end="url(#arr)"/>
<text class="ts" x="510.7" y="138.5" text-anchor="middle" dominant-baseline="middle">C</text>
<text class="th" x="550" y="115" text-anchor="middle" dominant-baseline="middle">+</text>
<line class="ld" x1="610" y1="135" x2="610" y2="95" marker-end="url(#arr)"/>
<text class="ts" x="610" y="84" text-anchor="middle" dominant-baseline="middle">A</text>
<line class="ld" x1="646" y1="135" x2="646" y2="95" marker-end="url(#arr)"/>
<text class="ts" x="646" y="84" text-anchor="middle" dominant-baseline="middle">B</text>
<line class="ld" x1="682" y1="135" x2="682" y2="95" marker-end="url(#arr)"/>
<text class="ts" x="682" y="84" text-anchor="middle" dominant-baseline="middle">C</text>
<text class="tb" x="95" y="212" text-anchor="middle" dominant-baseline="middle">实际</text>
<text class="ts" x="95" y="234" text-anchor="middle" dominant-baseline="middle">大小、角度都不齐</text>
<text class="tb" x="285" y="212" text-anchor="middle" dominant-baseline="middle">正序</text>
<text class="ts" x="285" y="234" text-anchor="middle" dominant-baseline="middle">A→B→C，推动电机</text>
<text class="tb" x="470" y="212" text-anchor="middle" dominant-baseline="middle">负序</text>
<text class="ts" x="470" y="234" text-anchor="middle" dominant-baseline="middle">A→C→B，反向拖</text>
<text class="tb" x="646" y="212" text-anchor="middle" dominant-baseline="middle">零序</text>
<text class="ts" x="646" y="234" text-anchor="middle" dominant-baseline="middle">三相同向，走中性线</text>
</svg>
<figcaption>图 1：一组不对称的量 = 三组对称的量相加</figcaption>
</figure>

用旋转算子 `a = 1∠120°`：

- 零序 U₀ = (Ua + Ub + Uc) / 3
- 正序 U₁ = (Ua + a·Ub + a²·Uc) / 3
- 负序 U₂ = (Ua + a²·Ub + a·Uc) / 3

```python
import numpy as np
a = np.exp(1j * np.radians(120))

def ph(mag, deg): return mag * np.exp(1j * np.radians(deg))

def sequence(A, B, C):
    zero, pos, neg = (A + B + C) / 3, (A + a * B + a**2 * C) / 3, (A + a**2 * B + a * C) / 3
    return abs(zero), abs(pos), abs(neg)

def unbalance(A, B, C):
    _, pos, neg = sequence(A, B, C)
    return neg / pos

balanced = ph(220, 0), ph(220, -120), ph(220, 120)
uneven = ph(230, 0), ph(218, -121), ph(212, 119)
print(f"{unbalance(*balanced):.2%}  {unbalance(*uneven):.2%}")
print([round(float(x), 2) for x in sequence(*uneven)])
```

```output
0.00%  2.66%
[5.0, 219.99, 5.86]
```

国标 GB/T 15543-2008 的限值针对公共连接点的负序电压不平衡度：正常运行 2%，短时不超过 4%；单个用户引起的一般不超过 1.3%。

## 二、为什么负序对电机特别有害

<figure class="fig">
<svg viewBox="0 0 760 170" class="dg" role="img" aria-label="图 2：电压不平衡度 2% 时异步电机的电流不平衡放大到十几个百分点">
<rect class="b1" x="30" y="50" width="180" height="60" rx="8"/>
<text class="tb" x="120" y="70" text-anchor="middle" dominant-baseline="middle">负序电压 2%</text>
<text class="ts" x="120" y="91" text-anchor="middle" dominant-baseline="middle">看起来很小</text>
<rect class="b3" x="290" y="50" width="190" height="60" rx="8"/>
<text class="tb" x="385" y="70" text-anchor="middle" dominant-baseline="middle">电机负序阻抗很小</text>
<text class="ts" x="385" y="91" text-anchor="middle" dominant-baseline="middle">约为启动阻抗</text>
<rect class="b4" x="560" y="50" width="170" height="60" rx="8"/>
<text class="tb" x="645" y="70" text-anchor="middle" dominant-baseline="middle">负序电流约 12%</text>
<text class="ts" x="645" y="91" text-anchor="middle" dominant-baseline="middle">额外发热、振动</text>
<line class="l" x1="210" y1="80" x2="290" y2="80" marker-end="url(#arr)"/>
<line class="l" x1="480" y1="80" x2="560" y2="80" marker-end="url(#arr)"/>
<text class="ta" x="380" y="142" text-anchor="middle" dominant-baseline="middle">放大倍数约等于启动电流倍数（常见 5～7 倍）</text>
</svg>
<figcaption>图 2：电压上的小问题，在电机里被放大</figcaption>
</figure>

负序电压产生的磁场**反着转**。对转子来说，它的相对转速接近两倍同步速，等效阻抗很低，和刚启动时差不多。于是很小的负序电压就产生可观的负序电流：

```python
def motor_negative_current(u2_percent, start_ratio=6.0):
    return u2_percent * start_ratio

for u2 in (1, 2, 3.5):
    i2 = motor_negative_current(u2)
    print(f"电压不平衡 {u2}% → 负序电流约 {i2:.0f}% 额定，单相最大电流可达约 {100 + i2:.0f}%")
```

```output
电压不平衡 1% → 负序电流约 6% 额定，单相最大电流可达约 106%
电压不平衡 2% → 负序电流约 12% 额定，单相最大电流可达约 112%
电压不平衡 3.5% → 负序电流约 21% 额定，单相最大电流可达约 121%
```

某一相长期过流，绕组局部过热，绝缘寿命缩短。工程上的经验是绕组温度每高 10 ℃，绝缘寿命约减半。所以电压不平衡超过一定程度时，电机要降容使用。

## 三、从哪来

| 原因 | 特征 |
| --- | --- |
| 单相负载分配不均 | 随作息变化，电流不平衡远大于电压不平衡 |
| 大容量单相设备（电焊机、单相充电桩） | 随设备启停跳变 |
| 电容柜某一相熔断 | 突然出现，持续存在，无功也不对称 |
| 一相接触不良、断相 | 电压某相明显偏低，伴随发热 |
| 电网侧带来的 | 轻载、停产时仍然存在 |

区分是自己造成的还是电网带来的：停产时测一次。负载停了，不平衡还在，就是上游的问题。

## 四、只有电压有效值时怎么算

电表往往只给三个**线电压**的有效值，没有角度。线电压组成一个闭合三角形，三条边长就能确定形状，所以可以精确算出负序不平衡度：

```python
def unbalance_from_line(ab, bc, ca):
    L = (ab**4 + bc**4 + ca**4) / (ab**2 + bc**2 + ca**2) ** 2
    r = np.sqrt(3 - 6 * L)
    return np.sqrt((1 - r) / (1 + r))

A, B, C = uneven
lines = abs(A - B), abs(B - C), abs(C - A)
print([round(float(x), 1) for x in lines])
print(f"由线电压算 {unbalance_from_line(*lines):.2%}，由相量算 {unbalance(*uneven):.2%}")
```

```output
[390.0, 372.4, 380.9]
由线电压算 2.66%，由相量算 2.66%
```

两种算法结果一致。注意输入必须是**线电压**；三个相电压的有效值不能这样用，因为里面混有零序分量。

另一种常见定义（NEMA）是「线电压与平均值的最大偏差 ÷ 平均值」，计算简单，数值和负序不平衡度接近但不相等。报告里要写明用的是哪一种。

## 例子：调整单相负载

某楼层配电箱三相电流为 A = 120、B = 60、C = 45 A（功率因数相近）。有两组可移动的回路，各 20 A 和 15 A，现在都接在 A 相：

```python
def current_state(Ia, Ib, Ic):
    I = ph(Ia, 0), ph(Ib, -120), ph(Ic, 120)
    zero, pos, neg = sequence(*I)
    return f"负序 {neg / pos:.0%}，中性线 {3 * zero:.0f} A"

print("调整前", current_state(120, 60, 45))
print("20 A 移到 C", current_state(100, 60, 65))
print("再把 15 A 移到 B", current_state(85, 75, 65))
```

```output
调整前 负序 31%，中性线 69 A
20 A 移到 C 负序 17%，中性线 38 A
再把 15 A 移到 B 负序 8%，中性线 17 A
```

| 步骤 | A | B | C | 效果 |
| --- | --- | --- | --- | --- |
| 原状 | 120 | 60 | 45 | 中性线电流最大 |
| 移 20 A | 100 | 60 | 65 | 明显改善 |
| 再移 15 A | 85 | 75 | 65 | 中性线电流只剩原来的四分之一左右 |

总负载没有变，变压器和线路的损耗却下降了，因为损耗与电流平方成正比，集中在一相最不划算：

```python
sq = lambda xs: sum(x * x for x in xs)
print(f"三相 I² 之和：{sq((120, 60, 45))} → {sq((85, 75, 65))}，下降 {1 - sq((85, 75, 65)) / sq((120, 60, 45)):.0%}")
```

```output
三相 I² 之和：20025 → 17075，下降 15%
```

不花设备钱，调几根线就降低 15% 的相线损耗，中性线损耗降得更多。

## 深化：电流不平衡与电压不平衡是两回事

电流不平衡 70% 听起来吓人，但它引起多大的电压不平衡，取决于系统强弱：近似等于 `负序电流（A） ÷ 三相短路电流（A）`。短路电流 15 kA 的母线上，流过 100 A 负序电流，只会产生约 0.7% 的电压不平衡。

因此考核电网影响用**电压**不平衡度；判断配电箱是否需要调相、变压器是否某相过载，用**电流**。平台上两个都要有，并写清楚名称。变压器还要看各相负载率，三相平均 60% 而 A 相已经 95%，再加一台单相设备就会过载。

## 常见坑

- **电流很小时报不平衡告警**：夜间只剩几安培，算出来 100% 也没有意义。告警要加最小电流条件。
- **用三个电压的最大差值当不平衡度**：忽略了角度，而且不同公式不可比。
- **以为换大变压器能解决**：不平衡不会消失，只是比例变小；调相才是根本办法。
- **调完一次就不管**：负载会变，应看一周内不同时段的数据再决定怎么调。

## 自测题

> [!QUESTION] 三相电压大小都是 220 V，但 B 相角度偏了 5°，平衡吗？
> 不平衡。大小相等不代表对称，角度偏差同样会产生负序分量。用相量或线电压来算才能反映出来。

> [!QUESTION] 电压不平衡 2%，启动电流 6 倍的电机，负序电流大约多大？
> 约 12% 额定电流。负序阻抗接近启动时的阻抗，所以放大倍数约等于启动电流倍数。

> [!QUESTION] 停产时三相电流接近零，电压不平衡仍有 1.8%，说明什么？
> 不平衡来自上游电网，不是本厂负载造成的，应与供电部门沟通，并提供监测数据。

> [!QUESTION] 零序分量会影响三相电机吗？
> 三相电机一般不接中性线，零序电流没有通路，影响很小。零序主要体现在中性线电流上，影响配电线路和变压器。
