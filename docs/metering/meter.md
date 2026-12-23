---
level: 基础
tags: [电表, 电量累加, 四象限, 脉冲常数]
summary: 电子式电表怎样从采样得到电量，正反向和四象限怎么定义，为什么同一时刻总功率为正却也有反向电量。
---

# 电表原理：从采样到电量

> [!ABSTRACT] 一句话版本
> - 电表对电压电流**同时采样**，相乘求平均得到有功，再对时间累加得到电量。
> - 正向、反向分开累加；三相合计有「代数和」与「分相累加」两种口径，结果可以差很多。
> - 平台只要能读到表底，就不要自己用功率去积分。

## 一、信号怎么走

<figure class="fig">
<svg viewBox="0 0 760 210" class="dg" role="img" aria-label="图 1：电子式电表的信号链路，从互感器到脉冲与寄存器">
<rect class="b3" x="16" y="40" width="128" height="60" rx="8"/>
<text class="tb" x="80" y="60" text-anchor="middle" dominant-baseline="middle">互感/分压</text>
<text class="ts" x="80" y="81" text-anchor="middle" dominant-baseline="middle">变成小信号</text>
<line class="l" x1="144" y1="70" x2="164" y2="70" marker-end="url(#arr)"/>
<rect class="b1" x="164" y="40" width="128" height="60" rx="8"/>
<text class="tb" x="228" y="60" text-anchor="middle" dominant-baseline="middle">模数转换</text>
<text class="ts" x="228" y="81" text-anchor="middle" dominant-baseline="middle">电压电流同时采样</text>
<line class="l" x1="292" y1="70" x2="312" y2="70" marker-end="url(#arr)"/>
<rect class="b1" x="312" y="40" width="128" height="60" rx="8"/>
<text class="tb" x="376" y="60" text-anchor="middle" dominant-baseline="middle">计量芯片</text>
<text class="ts" x="376" y="81" text-anchor="middle" dominant-baseline="middle">相乘、求平均</text>
<line class="l" x1="440" y1="70" x2="460" y2="70" marker-end="url(#arr)"/>
<rect class="b2" x="460" y="40" width="128" height="60" rx="8"/>
<text class="tb" x="524" y="60" text-anchor="middle" dominant-baseline="middle">电量累加</text>
<text class="ts" x="524" y="81" text-anchor="middle" dominant-baseline="middle">按正反向分开</text>
<line class="l" x1="588" y1="70" x2="608" y2="70" marker-end="url(#arr)"/>
<rect class="b2" x="608" y="40" width="128" height="60" rx="8"/>
<text class="tb" x="672" y="60" text-anchor="middle" dominant-baseline="middle">输出</text>
<text class="ts" x="672" y="81" text-anchor="middle" dominant-baseline="middle">寄存器、脉冲</text>
<text class="ts" x="80" y="136" text-anchor="middle" dominant-baseline="middle">变比、相位误差</text>
<text class="ts" x="228" y="136" text-anchor="middle" dominant-baseline="middle">采样率、同步</text>
<text class="ts" x="376" y="136" text-anchor="middle" dominant-baseline="middle">温漂、校准系数</text>
<text class="ts" x="524" y="136" text-anchor="middle" dominant-baseline="middle">启动与潜动阈值</text>
<text class="ts" x="672" y="136" text-anchor="middle" dominant-baseline="middle">脉冲常数、断电保存</text>
<text class="ta" x="380" y="180" text-anchor="middle" dominant-baseline="middle">下面一行是每个环节影响准确度的因素</text>
</svg>
<figcaption>图 1：从大电流到寄存器里的一个数</figcaption>
</figure>

电压和电流必须在同一时刻采样。如果电流比电压晚采 50 微秒，在 50 Hz 下相当于 0.9° 的相位误差。功率因数为 1 时影响极小，功率因数 0.5 时误差约 2.7%：

```python
from math import cos, radians

shift = 360 * 50 * 50e-6                       # 50 微秒对应的角度
for pf_angle in (0, 60):
    err = cos(radians(pf_angle + shift)) / cos(radians(pf_angle)) - 1
    print(f"φ={pf_angle}°  相位偏差 {shift:.1f}°  误差 {err:.2%}")
```

```output
φ=0°  相位偏差 0.9°  误差 -0.01%
φ=60°  相位偏差 0.9°  误差 -2.73%
```

所以校表一定要在低功率因数下也测一次。只在 PF = 1 下验收，发现不了相位误差。

## 二、从功率到电量

计量芯片每隔很短时间（通常几十到几百毫秒）算出一次平均功率，乘以时间，加进电能寄存器：

```python
def accumulate(powers_kw, dt_s):
    imp = exp = 0.0
    for p in powers_kw:
        e = p * dt_s / 3600
        if e >= 0: imp += e
        else: exp += -e
    return imp, exp

# 10 分钟用电 60 kW，然后 5 分钟反送 24 kW
imp, exp = accumulate([60] * 600 + [-24] * 300, dt_s=1)
print(f"正向 {imp:.1f} kWh  反向 {exp:.1f} kWh  净 {imp - exp:.1f} kWh")
```

```output
正向 10.0 kWh  反向 2.0 kWh  净 8.0 kWh
```

两个阈值值得知道：**启动电流**，低于它电表可能不计量；**潜动**，没有电流时表也不应该走字。大量待机小负载接在大量程的表后面，会因为低于启动电流而漏计。

## 三、四象限

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 2：四象限定义，横轴为有功方向，纵轴为无功方向">
<line class="l" x1="380" y1="206" x2="380" y2="20" marker-end="url(#arr)"/>
<line class="l" x1="150" y1="115" x2="610" y2="115" marker-end="url(#arr)"/>
<text class="t" x="640" y="115" text-anchor="middle" dominant-baseline="middle">有功 P</text>
<text class="t" x="420" y="20" text-anchor="middle" dominant-baseline="middle">无功 Q</text>
<rect class="b2" x="400" y="40" width="200" height="62" rx="8"/>
<text class="tb" x="500" y="61" text-anchor="middle" dominant-baseline="middle">Ⅰ  P&gt;0  Q&gt;0</text>
<text class="ts" x="500" y="82" text-anchor="middle" dominant-baseline="middle">用电，感性负载（最常见）</text>
<rect class="b3" x="160" y="40" width="200" height="62" rx="8"/>
<text class="tb" x="260" y="61" text-anchor="middle" dominant-baseline="middle">Ⅱ  P&lt;0  Q&gt;0</text>
<text class="ts" x="260" y="82" text-anchor="middle" dominant-baseline="middle">发电，吸收无功</text>
<rect class="b5" x="160" y="132" width="200" height="62" rx="8"/>
<text class="tb" x="260" y="153" text-anchor="middle" dominant-baseline="middle">Ⅲ  P&lt;0  Q&lt;0</text>
<text class="ts" x="260" y="174" text-anchor="middle" dominant-baseline="middle">发电，发出无功</text>
<rect class="b1" x="400" y="132" width="200" height="62" rx="8"/>
<text class="tb" x="500" y="153" text-anchor="middle" dominant-baseline="middle">Ⅳ  P&gt;0  Q&lt;0</text>
<text class="ts" x="500" y="174" text-anchor="middle" dominant-baseline="middle">用电，容性（过补偿）</text>
</svg>
<figcaption>图 2：四个象限。装了光伏或电容过补偿，工作点就会离开第一象限</figcaption>
</figure>

双向计量表会给出一组寄存器：正向有功、反向有功、感性无功、容性无功，或四个象限各自的无功。命名各家不同，接入前要确认三件事：

1. 「正向」指从电网**取电**还是**送电**。同一块表装在光伏并网点，习惯可能相反。
2. 无功的正负是按感性/容性，还是按输入/输出。
3. 组合有功是正向加反向，还是正向减反向（有的表可以设置）。

## 四、脉冲：校表和老设备的接口

电表面板上闪的灯，每闪一次代表固定的电量，常数标在铭牌上，例如 1600 imp/kWh。用秒表就能粗测功率：

```python
def power_from_pulses(n, seconds, constant=1600):
    return n / constant * 3600 / seconds       # kW

print(power_from_pulses(10, 20))
```

```output
1.125
```

20 秒闪 10 次，就是 1.125 kW。如果表经过互感器，还要再乘变比。这是现场判断「表准不准」最快的办法：用钳形表估算功率，和脉冲算出的结果对一下。

脉冲也常接到采集器上计数。它的弱点是**只能数，不能补**：采集器断电期间漏掉的脉冲，永远找不回来。能读通信口就读表底。

## 例子：总功率为正，为什么也有反向电量

某一刻，三相功率分别是 A = −3 kW（接了单相光伏）、B = +2 kW、C = +2 kW，持续 1 小时。

```python
phases = [-3, 2, 2]
total = sum(phases)
algebraic = (max(total, 0), max(-total, 0))                       # 先求和，再分正反向
per_phase = (sum(p for p in phases if p > 0), sum(-p for p in phases if p < 0))
print("代数和口径：正向 %s 反向 %s" % algebraic)
print("分相口径：　正向 %s 反向 %s" % per_phase)
```

```output
代数和口径：正向 1 反向 0
分相口径：　正向 4 反向 3
```

| 口径 | 正向 | 反向 | 净值 |
| --- | --- | --- | --- |
| 三相先求和，再分方向 | 1 kWh | 0 | 1 kWh |
| 每相单独分方向，再累加 | 4 kWh | 3 kWh | 1 kWh |

净值相同，但正向电量差了 4 倍。上网和用电单价不同时，两种口径的电费差别很大。**两块表对不上数时，先确认口径，再怀疑精度。** 采用哪种由结算规则决定，不是技术上谁更对。

## 深化：为什么不要自己积分

假设平台每分钟读一次瞬时功率，用「功率 × 1 分钟」累加电量。负载是一台每 120 秒启停一次的设备，运行时 30 kW：

```python
def load(t):                                   # 前 80 秒运行，后 40 秒停
    return 30 if t % 120 < 80 else 0

true = sum(load(t) for t in range(3600)) / 3600
for offset in (0, 20, 45):
    est = sum(load(t) for t in range(offset, 3600, 60)) * 60 / 3600
    print(f"从第 {offset:>2} 秒开始采样：估算 {est:.1f} kWh，真值 {true:.1f} kWh，误差 {est / true - 1:+.0%}")
```

```output
从第  0 秒开始采样：估算 30.0 kWh，真值 20.0 kWh，误差 +50%
从第 20 秒开始采样：估算 15.0 kWh，真值 20.0 kWh，误差 -25%
从第 45 秒开始采样：估算 15.0 kWh，真值 20.0 kWh，误差 -25%
```

采样周期和负载周期有固定关系时，误差不会随时间平均掉，而是一直偏向同一边。电表内部每秒算很多次，不存在这个问题。所以：

- 电量：读表底，前后相减。
- 需量：优先读电表自己算的需量；或者用 15 分钟表底差除以 0.25。
- 瞬时功率：只用于展示和告警。

## 常见坑

- **把二次侧电量当一次侧**：有的寄存器已经乘过变比，有的没有。看说明书写的是 primary 还是 secondary。
- **反向电量被当成异常过滤掉**：装了光伏的用户，反向是正常数据。
- **表底归零没处理**：寄存器有上限，满了回到 0，见[数据质量](#/data/quality)。
- **读电量时高低字来自不同时刻**：32 位数据要在一次请求里读完，否则进位瞬间会读到错误的数，见 [Modbus 实战](#/comm/modbus)。

## 自测题

> [!QUESTION] 脉冲常数 3200 imp/kWh，36 秒闪了 8 次，功率是多少？
> 8 ÷ 3200 × 3600 ÷ 36 = 0.25 kW。经过互感器时还要乘变比。

> [!QUESTION] 为什么校表要测功率因数 0.5 的点？
> 相位误差在功率因数为 1 时几乎看不出来，功率因数越低，同样的角度误差造成的功率误差越大。50 微秒的采样错位，在 0.5 时约有 2.7% 的误差。

> [!QUESTION] 三相功率为 −3、2、2 kW，两块表显示的正向电量不同，谁错了？
> 可能都没错。一块先求和再分方向，一块每相单独累计，净值一致。应按结算约定选用口径，并在平台里标明。

> [!QUESTION] 采集中断两小时，用表底相减和用脉冲计数，结果有什么不同？
> 表底保存在电表里，恢复后相减仍能得到两小时总量。脉冲由采集器计数，中断期间的脉冲丢失，电量会永久少一截。
