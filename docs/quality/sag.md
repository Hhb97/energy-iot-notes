---
level: 进阶
tags: [电压暂降, 事件记录, ITIC, 敏感设备]
summary: 几十毫秒的电压下跌怎么检测、怎么描述、怎么判断会不会停机，以及从最便宜的地方开始治理。
---

# 电压暂降：记录、曲线与治理

> [!ABSTRACT] 一句话版本
> - 暂降用两个数描述：**剩余电压**和**持续时间**，比如「剩 52%，持续 220 毫秒」。
> - 把事件点画到耐受曲线上，就能判断设备该不该停机。
> - 停机往往是控制回路里一个小小的继电器先断开，治理先从那里下手，不是先买大 UPS。

## 一、它是怎么来的

电网某处发生短路，在保护动作切除故障之前（通常几十到几百毫秒），附近所有用户的电压都会下跌。离故障点越近，跌得越深。用户自己的大电机直接启动也会造成暂降，深度较浅但持续数秒。

概念上有三个相近的词：剩余电压在 10%～90% 之间、持续 10 毫秒到 1 分钟的叫暂降；低于 10% 的叫短时中断；电压持续偏低超过 1 分钟的属于电压偏差。国内对应标准是 GB/T 30137-2013。

> [!WARNING] 「暂降到 70%」和「暂降了 70%」
> 前者剩 70%，后者只剩 30%，差别巨大。书面沟通一律写「剩余电压 70%」。

## 二、怎么检测

<figure class="fig">
<svg viewBox="0 0 760 220" class="dg" role="img" aria-label="图 1：用半周期刷新的有效值检测暂降，带 2% 回差">
<line class="l" x1="50" y1="180" x2="730" y2="180"/>
<polyline class="la" points="60,40 178.8,40 218.4,56.8 244.8,103 390,107.2 429.6,82 469.2,55.4 495.6,52.6 535.2,44.2 720,40"/>
<line class="ld" x1="60" y1="54" x2="720" y2="54"/>
<line class="ld" x1="60" y1="51.2" x2="720" y2="51.2"/>
<text class="ts" x="360" y="68" text-anchor="middle" dominant-baseline="middle">低于 90%：开始</text>
<text class="ts" x="360" y="38" text-anchor="middle" dominant-baseline="middle">高于 92%：结束</text>
<line class="l" x1="214" y1="54" x2="214" y2="196"/>
<line class="l" x1="503" y1="51" x2="503" y2="196"/>
<text class="tb" x="358" y="196" text-anchor="middle" dominant-baseline="middle">持续时间</text>
<text class="ta" x="390" y="126" text-anchor="middle" dominant-baseline="middle">剩余电压 52%</text>
</svg>
<figcaption>图 1：低于 90% 开始，回到 92% 以上才结束</figcaption>
</figure>

用一个周期的有效值，**每半个周期刷新一次**，低于 90% 开始计时，恢复到 92% 以上结束。两个阈值之间的 2% 叫回差，没有它，电压在 90% 附近抖动时会产生一大串假事件。

```python
import numpy as np
fs, N = 6400, 128                                      # 每周期 128 点

def half_cycle_rms(u):
    return np.array([np.sqrt(np.mean(u[i:i + N] ** 2)) for i in range(0, len(u) - N + 1, N // 2)])

def find_sags(rms, nominal=220, start=0.90, hyst=0.02):
    events, begin = [], None
    for k, v in enumerate(rms / nominal):
        if begin is None and v < start:
            begin, low = k, v
        elif begin is not None:
            low = min(low, v)
            if v >= start + hyst:
                events.append((begin * 0.01, (k - begin) * 0.01, round(float(low), 2)))
                begin = None
    return events                                       # (开始秒, 持续秒, 剩余电压)

t = np.arange(fs * 2) / fs
u = 220 * np.sqrt(2) * np.sin(2 * np.pi * 50 * t)
u[(t >= 0.50) & (t < 0.70)] *= 0.52                     # 0.5 秒起，跌到 52%，持续 200 ms
print([(round(a, 2), round(d, 2), v) for a, d, v in find_sags(half_cycle_rms(u))])
```

```output
[(0.49, 0.21, 0.52)]
```

实际跌落 200 毫秒，检测结果略长，因为窗口是一个周期，进入和离开时都有过渡。这属于方法本身的特性，不同仪器之间有 10～20 毫秒的差异是正常的。

三相系统的约定是：任意一相低于阈值就开始，三相都恢复才结束，剩余电压取最低的那一相。

## 三、会不会停机：耐受曲线

<figure class="fig">
<svg viewBox="0 0 760 260" class="dg" role="img" aria-label="图 2：ITIC 电压耐受曲线下半部分，横轴为持续时间（对数），纵轴为剩余电压">
<line class="l" x1="90" y1="210" x2="720" y2="210" marker-end="url(#arr)"/>
<line class="l" x1="90" y1="210" x2="90" y2="24" marker-end="url(#arr)"/>
<line class="l" x1="90" y1="210" x2="90" y2="215"/>
<text class="ts" x="90" y="226" text-anchor="middle" dominant-baseline="middle">1 ms</text>
<line class="l" x1="230" y1="210" x2="230" y2="215"/>
<text class="ts" x="230" y="226" text-anchor="middle" dominant-baseline="middle">10 ms</text>
<line class="l" x1="370" y1="210" x2="370" y2="215"/>
<text class="ts" x="370" y="226" text-anchor="middle" dominant-baseline="middle">0.1 s</text>
<line class="l" x1="510" y1="210" x2="510" y2="215"/>
<text class="ts" x="510" y="226" text-anchor="middle" dominant-baseline="middle">1 s</text>
<line class="l" x1="650" y1="210" x2="650" y2="215"/>
<text class="ts" x="650" y="226" text-anchor="middle" dominant-baseline="middle">10 s</text>
<text class="ts" x="66" y="210" text-anchor="middle" dominant-baseline="middle">0%</text>
<text class="ts" x="66" y="125" text-anchor="middle" dominant-baseline="middle">50%</text>
<text class="ts" x="66" y="91" text-anchor="middle" dominant-baseline="middle">70%</text>
<text class="ts" x="66" y="74" text-anchor="middle" dominant-baseline="middle">80%</text>
<text class="ts" x="66" y="57" text-anchor="middle" dominant-baseline="middle">90%</text>
<polyline class="la" points="90,210 272.1,210 272.1,91 467.9,91 467.9,74 650,74 650,57 715,57"/>
<circle class="b4" cx="338.9" cy="142" r="11"/>
<text class="tb" x="338.9" y="142" text-anchor="middle" dominant-baseline="middle">①</text>
<circle class="b2" cx="436.8" cy="77.4" r="11"/>
<text class="tb" x="436.8" y="77.4" text-anchor="middle" dominant-baseline="middle">②</text>
<circle class="b4" cx="552.1" cy="87.6" r="11"/>
<text class="tb" x="552.1" y="87.6" text-anchor="middle" dominant-baseline="middle">③</text>
<text class="tb" x="220" y="50" text-anchor="middle" dominant-baseline="middle">线上方：设备应能承受</text>
<text class="ta" x="560" y="170" text-anchor="middle" dominant-baseline="middle">线下方：可能停机</text>
<text class="ts" x="400" y="248" text-anchor="middle" dominant-baseline="middle">持续时间</text>
</svg>
<figcaption>图 2：①③ 落在线下方，② 在线上方</figcaption>
</figure>

常用的两条参考曲线：

| 曲线 | 对象 | 要求设备能承受 |
| --- | --- | --- |
| ITIC | 信息技术设备 | 剩 0% 持续 20 ms；剩 70% 持续 0.5 s；剩 80% 持续 10 s |
| SEMI F47 | 半导体生产设备 | 剩 50% 持续 0.2 s；剩 70% 持续 0.5 s；剩 80% 持续 1 s |

ITIC 曲线是按 120 V、60 Hz 系统制定的，用在国内系统只作参考。它也不是所有设备的保证，继电器、接触器的实际耐受能力往往差得多。

```python
def itic_ok(remain, seconds):
    """剩余电压（0～1）与持续时间，是否在 ITIC 允许范围内"""
    if remain >= 0.9 or seconds <= 0.02: return True
    if remain >= 0.8: return seconds <= 10
    if remain >= 0.7: return seconds <= 0.5
    return False

for name, r, d in (("①", 0.40, 0.06), ("②", 0.78, 0.3), ("③", 0.72, 2.0)):
    print(name, f"剩 {r:.0%}，{d} 秒 →", "应能承受" if itic_ok(r, d) else "可能停机")
```

```output
① 剩 40%，0.06 秒 → 可能停机
② 剩 78%，0.3 秒 → 应能承受
③ 剩 72%，2.0 秒 → 可能停机
```

## 四、治理从哪里开始

| 层级 | 做法 | 相对成本 |
| --- | --- | --- |
| 参数 | 变频器开启「失压再启动」「动能缓冲」，放宽欠压跳闸延时 | 几乎为零 |
| 控制回路 | 给 PLC、继电器、接触器线圈单独配小容量 UPS 或直流保持模块 | 低 |
| 单机 | 动态电压恢复器（DVR）、在线式 UPS | 中 |
| 全厂 | 双电源快速切换、大容量储能 | 高 |

动力回路的惯性大，电机能扛过几百毫秒。先断开的通常是 24 V 电源、交流接触器这类控制元件：接触器线圈电压降到一半左右就会在几十毫秒内释放。所以**先保控制回路**，常常用很少的钱解决大部分停机。

## 例子：把一年的事件变成投资决策

监测一年，记录到 6 次暂降，每次非计划停机损失约 8 万元：

```python
events = [(0.85, 0.10), (0.72, 0.08), (0.45, 0.12), (0.62, 0.25), (0.78, 1.20), (0.30, 0.09)]

def stops(remain, sec, tolerance):                       # tolerance: [(剩余电压下限, 能坚持的秒数)]
    return not any(remain >= v and sec <= s for v, s in tolerance)

now    = [(0.80, 10), (0.70, 0.05)]                      # 现状：接触器很敏感
ctrl   = now + [(0.40, 0.20), (0.60, 0.50)]              # 控制回路加保持模块，并放宽变频器参数
dvr    = [(0.30, 1.50)]                                  # 整线加动态电压恢复器
for name, tol, cost in (("现状", now, 0), ("保控制回路", ctrl, 6), ("整线 DVR", dvr, 120)):
    n = sum(stops(r, d, tol) for r, d in events)
    print(f"{name}：停机 {n} 次，年损失 {n * 8} 万，投资 {cost} 万")
```

```output
现状：停机 5 次，年损失 40 万，投资 0 万
保控制回路：停机 2 次，年损失 16 万，投资 6 万
整线 DVR：停机 0 次，年损失 0 万，投资 120 万
```

6 万元的方案每年减少损失 24 万，三个月回本。DVR 在此基础上再减少 16 万，但多花 114 万，要七年多。没有事件数据，这笔账根本没法算，这正是装监测的价值。

耐受参数和损失金额是示例，实际要通过测试或历史停机记录来确定。

## 深化：为什么深度之外还要看波形

同样「剩 70%，持续 100 毫秒」，影响可能不同：

- **起始相位**：在电压过零时跌落，对接触器更不利；在峰值时跌落，影响较小。
- **相位跳变**：电压跌落时相位可能突变几十度，会让晶闸管整流器触发错误。
- **三相类型**：经过变压器后，单相故障会变成两相电压跌落，每台设备感受到的不同。

所以好的监测装置在触发时会保存波形，通常包含事件前几个周期。平台存这类数据不要塞进时序库，应该把特征值（时间、相别、剩余电压、持续时间）存成一行事件，波形另存为文件并关联。

## 常见坑

- **只配备 15 分钟平均电压**：完全看不到暂降。
- **一次故障被记成十几条事件**：重合闸会造成连续几次暂降，1 分钟内的应当合并成一组再统计。
- **时钟不准**：和电网公司核对时，差几秒就对不上是哪次故障。监测装置要用 NTP 或 GPS 对时。
- **一上来就给整条产线配 UPS**：先查清是哪个元件先断开。

## 自测题

> [!QUESTION] 电压从 220 V 跌到 154 V，持续 0.3 秒，怎么描述？ITIC 下能承受吗？
> 剩余电压 70%，持续 0.3 秒。ITIC 允许剩余 70% 时持续 0.5 秒，处于允许范围的边界上，理论上应能承受。

> [!QUESTION] 为什么检测要设 2% 的回差？
> 电压在阈值附近小幅波动时，没有回差会反复触发开始和结束，把一次事件拆成很多条。回差要求恢复得足够高才算结束。

> [!QUESTION] 电机没停，产线却停了，最先怀疑什么？
> 控制回路。24 V 电源、PLC、交流接触器线圈对暂降比电机敏感得多，它们一断开，整条线就按急停处理。

> [!QUESTION] 例子里只看投资回收，为什么不选 DVR？
> 相对于保控制回路，DVR 每年多减少 16 万元损失，却多投入 114 万元，增量回收期约 7 年。如果单次停机损失更大，或事件更频繁，结论会改变。
