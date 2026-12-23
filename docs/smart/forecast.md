---
level: 进阶
tags: [负荷预测, 异常检测, 误差指标, 告警]
summary: 先用上周同时刻当参照，再决定要不要上模型；用预测残差找异常，并把告警数量控制在有人看的范围。
---

# 负荷预测与异常检测

> [!ABSTRACT] 一句话版本
> - 任何模型都要先和「上周同一时刻」比，比不过就别上线。
> - 异常检测的核心是**有一个靠谱的预期值**，再看偏离多少、持续多久。
> - 告警的目标不是抓全，而是每条都值得有人去看。

## 一、先立一个参照

<figure class="fig">
<svg viewBox="0 0 760 180" class="dg" role="img" aria-label="图 1：从最简单的方法开始，每一步都要证明比上一步好">
<rect class="b" x="20" y="50" width="156" height="60" rx="8"/>
<text class="tb" x="98" y="70" text-anchor="middle" dominant-baseline="middle">上周同时刻</text>
<text class="ts" x="98" y="91" text-anchor="middle" dominant-baseline="middle">零成本的参照</text>
<line class="l" x1="176" y1="80" x2="208" y2="80" marker-end="url(#arr)"/>
<rect class="b1" x="208" y="50" width="156" height="60" rx="8"/>
<text class="tb" x="286" y="70" text-anchor="middle" dominant-baseline="middle">线性回归</text>
<text class="ts" x="286" y="91" text-anchor="middle" dominant-baseline="middle">产量、气温、星期</text>
<line class="l" x1="364" y1="80" x2="396" y2="80" marker-end="url(#arr)"/>
<rect class="b2" x="396" y="50" width="156" height="60" rx="8"/>
<text class="tb" x="474" y="70" text-anchor="middle" dominant-baseline="middle">梯度提升树</text>
<text class="ts" x="474" y="91" text-anchor="middle" dominant-baseline="middle">能学非线性关系</text>
<line class="l" x1="552" y1="80" x2="584" y2="80" marker-end="url(#arr)"/>
<rect class="b5" x="584" y="50" width="156" height="60" rx="8"/>
<text class="tb" x="662" y="70" text-anchor="middle" dominant-baseline="middle">深度学习</text>
<text class="ts" x="662" y="91" text-anchor="middle" dominant-baseline="middle">数据多、点多时</text>
<text class="ta" x="380" y="146" text-anchor="middle" dominant-baseline="middle">误差没有明显下降，就停在前一步</text>
</svg>
<figcaption>图 1：复杂度要用误差的下降来换</figcaption>
</figure>

负荷的规律性很强，「上周同一时刻」往往已经不错：

```python
import numpy as np, pandas as pd
rng = np.random.default_rng(8)

idx = pd.date_range("2026-09-01", periods=24 * 7 * 10, freq="1h")            # 10 周小时数据
hour, dow = idx.hour.to_numpy(), idx.dayofweek.to_numpy()
temp = 24 - np.arange(len(idx)) / len(idx) * 14 + 4 * np.sin((hour - 9) / 24 * 2 * np.pi) + rng.normal(0, 1, len(idx))
work = ((hour >= 8) & (hour < 20) & (dow < 6)).astype(float)
load = 120 + 260 * work + 9 * np.clip(temp - 18, 0, None) * (0.4 + work) + rng.normal(0, 10, len(idx))
s = pd.Series(load, index=idx)

def wape(y, p):                                                              # 总绝对误差 ÷ 总量
    return float(np.abs(y - p).sum() / np.abs(y).sum())

test = s.index[-24 * 14:]                                                    # 最后两周做测试
naive = s.shift(24 * 7)
print(f"上周同时刻：WAPE = {wape(s[test], naive[test]):.1%}")
```

```output
上周同时刻：WAPE = 4.8%
```

## 二、再看模型值不值得

加入气温和工作时段，用线性回归。训练只能用测试期之前的数据：

```python
X = np.column_stack([np.ones(len(s)), work, np.clip(temp - 18, 0, None), np.clip(temp - 18, 0, None) * work])
train = ~s.index.isin(test)
coef, *_ = np.linalg.lstsq(X[train], s[train].to_numpy(), rcond=None)
pred = pd.Series(X @ coef, index=s.index)
print(f"线性回归：WAPE = {wape(s[test], pred[test]):.1%}，系数 {coef.round(0)}")
```

```output
线性回归：WAPE = 3.3%，系数 [120. 260.   3.   9.]
```

模型比参照好，有两个原因：天气在转凉，上周的数据略微偏高，而模型知道气温的影响；另外「上周同时刻」本身带着一份随机波动，等于拿一个有噪声的数去比另一个有噪声的数。即便如此，差距也只有 1.5 个百分点，值不值得维护一个模型，要看用途。

注意：这里用的是**实际气温**。真正预测明天时只有天气预报，预报的误差会传到负荷预测里。评估时必须用当时能拿到的预报数据，否则成绩是假的。

误差指标的选择：

| 指标 | 问题 |
| --- | --- |
| MAPE（逐点百分比平均） | 夜间负载很小时，差 5 kW 就是 50%，被放大 |
| WAPE（总误差 ÷ 总量） | 稳健，推荐作为主指标 |
| 最大误差 | 做需量控制时更关心它 |

## 三、异常检测：看残差

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 2：实际负载偏离预测区间的点被标为异常">
<line class="l" x1="40" y1="200" x2="730" y2="200" marker-end="url(#arr)"/>
<polyline class="ld" points="40,130 54,127.4 68,125.3 82,124 96,123.7 110,124.4 124,125.9 138,127.9 152,129.6 166,130.8 180,130.7 194,129.2 208,126 222,121.2 236,115.2 250,108.3 264,101.3 278,94.6 292,88.7 306,84.1 320,80.9 334,79 348,78.5 362,78.9 376,80.1 390,81.6 404,83.4 418,85.2 432,87.2 446,89.4 460,92 474,95.2 488,99.2 502,103.9 516,109.2 530,114.8 544,120.4 558,125.4 572,129.5 586,132.3 600,133.6 614,133.6 628,132.3 642,130.3 656,127.9 670,125.8 684,124.4 698,123.9"/>
<polyline class="ld" points="40,170 54,167.4 68,165.3 82,164 96,163.7 110,164.4 124,165.9 138,167.9 152,169.6 166,170.8 180,170.7 194,169.2 208,166 222,161.2 236,155.2 250,148.3 264,141.3 278,134.6 292,128.7 306,124.1 320,120.9 334,119 348,118.5 362,118.9 376,120.1 390,121.6 404,123.4 418,125.2 432,127.2 446,129.4 460,132 474,135.2 488,139.2 502,143.9 516,149.2 530,154.8 544,160.4 558,165.4 572,169.5 586,172.3 600,173.6 614,173.6 628,172.3 642,170.3 656,167.9 670,165.8 684,164.4 698,163.9"/>
<polyline class="la" points="40,146 54,151.4 68,141.3 82,148 96,139.7 110,148.4 124,141.9 138,151.9 152,145.6 166,154.8 180,146.7 194,153.2 208,142 222,145.2 236,131.2 250,132.3 264,117.3 278,118.6 292,104.7 306,108.1 320,96.9 334,103 348,94.5 362,102.9 376,96.1 390,105.6 404,99.4 418,109.2 432,103.2 446,113.4 460,108 474,119.2 488,115.2 502,127.9 516,125.2 530,138.8 544,90.4 558,103.4 572,99.5 586,110.3 600,103.6 614,111.6 628,148.3 642,154.3 656,143.9 670,149.8 684,140.4 698,147.9"/>
<rect class="nf" x="536" y="54" width="92" height="60"/>
<text class="ta" x="588" y="30" text-anchor="middle" dominant-baseline="middle">夜间没降下来</text>
<text class="ts" x="588" y="46" text-anchor="middle" dominant-baseline="middle">连续 6 个点超出区间</text>
<text class="t" x="150" y="60" text-anchor="middle" dominant-baseline="middle">虚线：正常范围</text>
<text class="t" x="150" y="82" text-anchor="middle" dominant-baseline="middle">粗线：实际</text>
<text class="ts" x="390" y="218" text-anchor="middle" dominant-baseline="middle">一天</text>
</svg>
<figcaption>图 2：不是看绝对值高低，而是看偏离预期多少</figcaption>
</figure>

用预测残差比直接看负载有效得多：晚上 11 点 300 kW 不算大，但如果这个时刻平常只有 120 kW，就是异常。

```python
res = (s - pred)[train]
med = res.median()
mad = 1.4826 * (res - med).abs().median()                # 稳健的标准差，不受少数异常影响
print(f"残差尺度 {mad:.1f} kW")

today = s[test].iloc[:24].copy()
today.iloc[21:24] += 150                                 # 21 点起有设备没关
today.iloc[10] += 60                                     # 10 点的一次短时冲高

def detect(actual, expected, scale, k=4, min_len=2):
    """连续 min_len 个点超过 k 倍尺度才算一次异常，返回 (起始小时, 持续点数, 多用电量)"""
    over, events, start = ((actual - expected) > k * scale).to_numpy(), [], None
    for i, flag in enumerate(list(over) + [False]):
        if flag and start is None: start = i
        if not flag and start is not None:
            if i - start >= min_len:
                extra = float((actual - expected).iloc[start:i].sum())
                events.append((start, i - start, round(extra, -1)))
            start = None
    return events

print("持续 2 点以上：", detect(today, pred[today.index], mad))
print("只要 1 点就报：", detect(today, pred[today.index], mad, min_len=1))
```

```output
残差尺度 10.5 kW
持续 2 点以上： [(21, 3, 450.0)]
只要 1 点就报： [(10, 1, 60.0), (21, 3, 450.0)]
```

「多用电量」比「超出几倍」更适合用来排序：它直接对应损失，运维人员知道先处理哪个。

## 四、哪些异常值得单独写规则

有明确物理含义的，用规则比模型更好解释：

| 规则 | 含义 | 常见原因 |
| --- | --- | --- |
| 非工作时段负载 > 工作时段的 40% | 夜间基荷偏高 | 空压机泄漏、设备不关 |
| 功率因数突然下降 | 无功补偿失效 | 电容柜跳闸 |
| 某相电流为 0，其他相正常 | 断相或接触不良 | 熔断器、接线端子 |
| 空压机卸载时间占比高 | 空转 | 台数配置不合理 |
| 总分差突然变大 | 新增回路或计量故障 | 见[精度与误差](#/metering/accuracy) |

夜间基荷是性价比最高的一项。它每天出现 12 小时，而且多数是「忘了关」：

```python
night_kw, needed_kw = 120, 70
print(f"夜间多耗 {night_kw - needed_kw} kW，一年约 {(night_kw - needed_kw) * 12 * 365:,} kWh")
```

```output
夜间多耗 50 kW，一年约 219,000 kWh
```

## 例子：阈值怎么定

同一套方法，倍数 k 不同，在 200 块表、每小时检测一次的情况下，纯粹由随机波动造成的误报数量：

```python
from math import erf, sqrt
def false_alarms(k, meters=200, points_per_day=24, min_len=1):
    p = 0.5 * (1 - erf(k / sqrt(2)))                     # 单点超过 k 倍的概率（正态假设）
    return meters * points_per_day * p ** min_len

for k, m in ((2, 1), (3, 1), (4, 1), (3, 2)):
    print(f"k={k}，连续 {m} 点：每天约 {false_alarms(k, min_len=m):.2f} 条误报")
```

```output
k=2，连续 1 点：每天约 109.20 条误报
k=3，连续 1 点：每天约 6.48 条误报
k=4，连续 1 点：每天约 0.15 条误报
k=3，连续 2 点：每天约 0.01 条误报
```

| 设置 | 结果 |
| --- | --- |
| 2 倍 | 每天上百条，一周后没人再看 |
| 3 倍单点 | 每天 6 条，勉强可以 |
| 3 倍且连续 2 点 | 几乎没有误报，代价是晚一小时发现 |

真实残差的尾巴比正态分布厚，相邻点也相关，实际误报会多于这个估算。所以上线后要统计**处理结果**：每条告警标记「有效 / 无效 / 已知」，用真实比例调整阈值。

## 深化：特殊日子

节假日、停产、检修、调休，会让所有方法失灵。处理方式：

1. 维护一张**工厂日历**，把特殊日标出来，这比换更复杂的模型有效；
2. 春节这类每年日期都变的，用「节前第几天」对齐，不用公历日期；
3. 训练数据要剔除已知的异常时段，否则模型会把「设备忘了关」学成正常。

第 3 点是持续的过程：确认为异常的时段，要回写标记，下次训练时排除。

模型上线后还会逐渐失准，因为设备、排班、产品都在变。每月检查一次 WAPE 与参照方法的差距，差距消失就重新训练。

## 常见坑

- **随机划分训练集和测试集**：相邻时刻高度相关，等于泄题。必须按时间切分。
- **只报「准确率 95%」**：先问对照方法是多少。上周同时刻就有 94%，那模型的价值只有 1 个点。
- **用平均绝对误差比较大小不同的表**：大表误差当然大，要用相对值。
- **告警只推送、不闭环**：没有人反馈，阈值永远调不好。
- **把预测值当成基线用于节能量计算**：[基线](#/saving/baseline)必须冻结，预测模型要不断更新，两者目的不同。

## 自测题

> [!QUESTION] 模型 WAPE 4.0%，上周同时刻 4.2%，要不要上线？
> 收益很小，却要承担维护和失效风险，一般不值得。除非它在关键时段（如尖峰）明显更好。

> [!QUESTION] 为什么用 MAD 而不用标准差来衡量残差？
> 标准差会被少数大异常拉大，导致阈值变宽，反而检测不到异常。MAD 基于中位数，几乎不受影响。

> [!QUESTION] 夜间 11 点负载 300 kW，算不算异常？
> 要看这个时刻的预期值。平常 120 kW，就是严重异常；如果是三班倒的工厂，可能完全正常。

> [!QUESTION] 评估明日负荷预测时使用了实际气温，有什么问题？
> 实际使用时只有天气预报，用实际气温相当于提前知道答案，会高估模型水平。应使用当时发布的预报数据。

> [!QUESTION] 200 块表按 2 倍标准差单点告警，会发生什么？
> 每天约一百条误报，运维人员很快会忽略所有告警，真正的问题也被淹没。应提高倍数并要求连续多点超限。
