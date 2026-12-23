---
level: 进阶
tags: [能耗基线, 回归, 变点模型, CV(RMSE)]
summary: 用产量和气温建立「本来应该用多少电」的模型，学会检验模型好坏，并识别看似很准其实没用的基线。
---

# 能耗基线与回归模型

> [!ABSTRACT] 一句话版本
> - 基线回答的是：**在同样的产量和天气下，本来应该用多少**。它是一个公式，不是一个固定数。
> - 变量越少越好，每个变量都要有物理含义；先用产量和气温，通常就够了。
> - 判断模型看 CV(RMSE) 和残差，不能只看 R²。

## 一、为什么不能用去年的数字

去年 7 月用 50 万度，今年 7 月用 48 万度，节能 4%？如果今年 7 月凉快、又少开了三天工，本来就该少用。基线把这些影响算进去，剩下的差才归功于节能。

<figure class="fig">
<svg viewBox="0 0 760 190" class="dg" role="img" aria-label="图 1：建立基线的步骤">
<rect class="b1" x="16" y="50" width="130" height="60" rx="8"/>
<text class="tb" x="81" y="70" text-anchor="middle" dominant-baseline="middle">选变量</text>
<text class="ts" x="81" y="91" text-anchor="middle" dominant-baseline="middle">产量、气温、工作日</text>
<line class="l" x1="146" y1="80" x2="164" y2="80" marker-end="url(#arr)"/>
<rect class="b3" x="164" y="50" width="130" height="60" rx="8"/>
<text class="tb" x="229" y="70" text-anchor="middle" dominant-baseline="middle">收数据</text>
<text class="ts" x="229" y="91" text-anchor="middle" dominant-baseline="middle">覆盖完整周期</text>
<line class="l" x1="294" y1="80" x2="312" y2="80" marker-end="url(#arr)"/>
<rect class="b2" x="312" y="50" width="130" height="60" rx="8"/>
<text class="tb" x="377" y="70" text-anchor="middle" dominant-baseline="middle">拟合</text>
<text class="ts" x="377" y="91" text-anchor="middle" dominant-baseline="middle">从最简单的开始</text>
<line class="l" x1="442" y1="80" x2="460" y2="80" marker-end="url(#arr)"/>
<rect class="b1" x="460" y="50" width="130" height="60" rx="8"/>
<text class="tb" x="525" y="70" text-anchor="middle" dominant-baseline="middle">检验</text>
<text class="ts" x="525" y="91" text-anchor="middle" dominant-baseline="middle">R²、CV、残差</text>
<line class="l" x1="590" y1="80" x2="608" y2="80" marker-end="url(#arr)"/>
<rect class="b5" x="608" y="50" width="130" height="60" rx="8"/>
<text class="tb" x="673" y="70" text-anchor="middle" dominant-baseline="middle">冻结</text>
<text class="ts" x="673" y="91" text-anchor="middle" dominant-baseline="middle">写进方案不再改</text>
<line class="ld" x1="527" y1="110" x2="527" y2="146"/>
<line class="ld" x1="527" y1="146" x2="81" y2="146"/>
<line class="ld" x1="81" y1="146" x2="81" y2="110" marker-end="url(#arr)"/>
<text class="ta" x="304" y="164" text-anchor="middle" dominant-baseline="middle">检验不过就回去换变量，不是去删数据</text>
</svg>
<figcaption>图 1：流程不复杂，难在检验和坚持不改</figcaption>
</figure>

常见变量：

| 变量 | 适用 | 注意 |
| --- | --- | --- |
| 产量（吨、件） | 工厂 | 多种产品要按能耗强度折算，不能直接相加 |
| 度日数（CDD、HDD） | 空调、采暖为主的建筑 | 基准温度要根据数据选 |
| 工作日 / 休息日 | 办公、商场 | 用 0/1 变量，或分开建模 |
| 营业时间、客流 | 商业 | 数据要能长期取得，否则后面没法用 |

## 二、度日数

日平均气温超过某个基准温度的部分，累加起来就是制冷度日数（CDD）。基准 18 ℃ 时，26 ℃ 的一天贡献 8 度日，15 ℃ 的一天贡献 0。

<figure class="fig">
<svg viewBox="0 0 760 250" class="dg" role="img" aria-label="图 2：日用电量与平均气温的散点和三参数变点模型">
<line class="l" x1="60" y1="210" x2="720" y2="210" marker-end="url(#arr)"/>
<line class="l" x1="60" y1="210" x2="60" y2="20" marker-end="url(#arr)"/>
<circle class="b1" cx="155" cy="161.4" r="3.5"/>
<circle class="b1" cx="166.8" cy="163.5" r="3.5"/>
<circle class="b1" cx="178.6" cy="158.8" r="3.5"/>
<circle class="b1" cx="190.3" cy="162.7" r="3.5"/>
<circle class="b1" cx="202.1" cy="164.1" r="3.5"/>
<circle class="b1" cx="213.9" cy="158.8" r="3.5"/>
<circle class="b1" cx="225.7" cy="150.6" r="3.5"/>
<circle class="b1" cx="237.5" cy="152.4" r="3.5"/>
<circle class="b1" cx="249.2" cy="153" r="3.5"/>
<circle class="b1" cx="261" cy="161.6" r="3.5"/>
<circle class="b1" cx="272.8" cy="156.6" r="3.5"/>
<circle class="b1" cx="284.6" cy="160.7" r="3.5"/>
<circle class="b1" cx="296.4" cy="162.4" r="3.5"/>
<circle class="b1" cx="308.1" cy="163.4" r="3.5"/>
<circle class="b1" cx="319.9" cy="161.7" r="3.5"/>
<circle class="b1" cx="331.7" cy="150.4" r="3.5"/>
<circle class="b1" cx="343.5" cy="152" r="3.5"/>
<circle class="b1" cx="355.3" cy="152.3" r="3.5"/>
<circle class="b1" cx="367" cy="152.4" r="3.5"/>
<circle class="b1" cx="378.8" cy="162.1" r="3.5"/>
<circle class="b1" cx="390.6" cy="160.2" r="3.5"/>
<circle class="b1" cx="402.4" cy="155" r="3.5"/>
<circle class="b1" cx="414.2" cy="149" r="3.5"/>
<circle class="b1" cx="425.9" cy="142.7" r="3.5"/>
<circle class="b1" cx="437.7" cy="137.9" r="3.5"/>
<circle class="b1" cx="449.5" cy="146.1" r="3.5"/>
<circle class="b1" cx="461.3" cy="133.6" r="3.5"/>
<circle class="b1" cx="473.1" cy="128.2" r="3.5"/>
<circle class="b1" cx="484.8" cy="126.4" r="3.5"/>
<circle class="b1" cx="496.6" cy="127.2" r="3.5"/>
<circle class="b1" cx="508.4" cy="118.2" r="3.5"/>
<circle class="b1" cx="520.2" cy="119.9" r="3.5"/>
<circle class="b1" cx="532" cy="102.2" r="3.5"/>
<circle class="b1" cx="543.7" cy="98.9" r="3.5"/>
<circle class="b1" cx="555.5" cy="99.6" r="3.5"/>
<circle class="b1" cx="567.3" cy="99.1" r="3.5"/>
<circle class="b1" cx="579.1" cy="85.1" r="3.5"/>
<circle class="b1" cx="590.9" cy="86.1" r="3.5"/>
<circle class="b1" cx="602.6" cy="76.8" r="3.5"/>
<circle class="b1" cx="614.4" cy="73" r="3.5"/>
<circle class="b1" cx="626.2" cy="74" r="3.5"/>
<circle class="b1" cx="638" cy="71.1" r="3.5"/>
<circle class="b1" cx="649.8" cy="63.8" r="3.5"/>
<circle class="b1" cx="661.5" cy="62.1" r="3.5"/>
<circle class="b1" cx="673.3" cy="62" r="3.5"/>
<circle class="b1" cx="685.1" cy="55.4" r="3.5"/>
<polyline class="la" points="155,157.2 402,157.2 696.5,48.1"/>
<line class="ld" x1="402" y1="210" x2="402" y2="60"/>
<text class="ts" x="155" y="226" text-anchor="middle" dominant-baseline="middle">5 ℃</text>
<text class="ts" x="250" y="226" text-anchor="middle" dominant-baseline="middle">10 ℃</text>
<text class="ts" x="402" y="226" text-anchor="middle" dominant-baseline="middle">18 ℃</text>
<text class="ts" x="535" y="226" text-anchor="middle" dominant-baseline="middle">25 ℃</text>
<text class="ts" x="630" y="226" text-anchor="middle" dominant-baseline="middle">30 ℃</text>
<text class="t" x="230" y="128" text-anchor="middle" dominant-baseline="middle">基础负荷：与气温无关</text>
<text class="ta" x="470" y="46" text-anchor="middle" dominant-baseline="middle">变点 18 ℃，之后每升 1 ℃ 多用一份</text>
<text class="ts" x="110" y="30" text-anchor="middle" dominant-baseline="middle">日用电量</text>
</svg>
<figcaption>图 2：低于变点是平的，高于变点才随气温上升</figcaption>
</figure>

气温低于变点时，用电与气温无关；高于变点后近似线性上升。这叫三参数变点模型，大多数以空调为主的建筑都符合。

## 三、拟合一个工厂的基线

用一年的日数据：用电 = 固定 + 每吨 × 产量 + 每度日 × CDD：

```python
import numpy as np
rng = np.random.default_rng(11)

days = np.arange(365)
temp = 17 - 11 * np.cos((days - 15) / 365 * 2 * np.pi) + rng.normal(0, 2, 365)      # 模拟一年气温
prod = np.where(days % 7 < 6, rng.normal(40, 6, 365), rng.normal(8, 2, 365)).clip(0)   # 每周停一天
cdd = np.clip(temp - 18, 0, None)
kwh = 4000 + 210 * prod + 330 * cdd + rng.normal(0, 700, 365)                       # 「真实」规律加噪声

def fit(X, y):
    A = np.column_stack([np.ones(len(y)), X])
    coef, *_ = np.linalg.lstsq(A, y, rcond=None)
    pred = A @ coef
    res = y - pred
    dof = len(y) - A.shape[1]
    s = np.sqrt((res ** 2).sum() / dof)
    t = coef / np.sqrt(np.diag(np.linalg.inv(A.T @ A)) * s ** 2)
    return {"coef": coef, "pred": pred, "t": t,
            "R2": 1 - (res ** 2).sum() / ((y - y.mean()) ** 2).sum(),
            "CV": s / y.mean(), "NMBE": res.sum() / dof / y.mean()}

m = fit(np.column_stack([prod, cdd]), kwh)
print("系数", m["coef"].round(0), " t 值", m["t"].round(0))
print(f"R²={m['R2']:.3f}  CV(RMSE)={m['CV']:.1%}  NMBE={abs(m['NMBE']):.2%}")
```

```output
系数 [3824.  214.  327.]  t 值 [34. 75. 35.]
R²=0.948  CV(RMSE)=5.7%  NMBE=0.00%
```

系数很接近造数据时用的 4000、210、330。真实项目里不知道「标准答案」，所以要检查系数**合不合物理常识**：每吨用电是正的，量级和工艺相符；固定用电和停产日的实际用电接近。

## 四、怎么判断模型能不能用

| 指标 | 含义 | 常见参考 |
| --- | --- | --- |
| R² | 变化中能被解释的比例 | IPMVP 建议不低于 0.75 |
| CV(RMSE) | 典型误差占平均值的比例 | ASHRAE Guideline 14：月数据 15% 以内，小时数据 30% 以内 |
| NMBE | 整体偏高还是偏低 | 月数据 ±5%，小时数据 ±10% |
| t 值 | 变量是否真的有用 | 绝对值大于 2 |

R² 的局限是：如果能耗本来就很稳定，R² 会很低，但模型可能非常准：

```python
flat = 10_000 + rng.normal(0, 150, 365)                       # 几乎恒定的负载，比如机房
bad = fit(prod.reshape(-1, 1), flat)
print(f"R²={bad['R2']:.3f}  CV(RMSE)={bad['CV']:.1%}  产量的 t 值 {bad['t'][1]:.1f}")
```

```output
R²=0.002  CV(RMSE)=1.4%  产量的 t 值 0.8
```

R² 接近 0，但误差只有 1.4%。正确的理解是：产量对它没有影响，用平均值当基线就行。所以 **CV(RMSE) 比 R² 更能说明精度**。

## 例子：漏掉变量会怎样

只用产量，不用气温：

```python
m1 = fit(prod.reshape(-1, 1), kwh)
summer, winter = (temp > 25), (temp < 10)
r1, r2 = kwh - m1["pred"], kwh - m["pred"]
print(f"只用产量：R²={m1['R2']:.2f}  CV={m1['CV']:.1%}  夏季平均残差 {r1[summer].mean():+.0f}  冬季 {r1[winter].mean():+.0f}")
print(f"加上气温：R²={m['R2']:.2f}  CV={m['CV']:.1%}  夏季平均残差 {r2[summer].mean():+.0f}  冬季 {r2[winter].mean():+.0f}")
```

```output
只用产量：R²=0.77  CV=11.9%  夏季平均残差 +2002  冬季 -937
加上气温：R²=0.95  CV=5.7%  夏季平均残差 -38  冬季 +78
```

| 模型 | CV | 夏季 | 冬季 | 判断 |
| --- | --- | --- | --- | --- |
| 只用产量 | 11.9%，看起来可以接受 | 每天低估约两千度 | 每天高估近千度 | **不能用** |
| 加上气温 | 5.7% | 接近 0 | 接近 0 | 可以用 |

只看 R² 和 CV，第一个模型也勉强合格。但残差有明显的季节规律。如果改造后的验证期恰好是冬天，它会凭空算出每天近千度的「节能量」。**一定要把残差按时间、按变量画出来看**，好模型的残差应该杂乱无章。

## 深化：基准温度怎么选

不要默认 18 ℃，让数据来选：逐个尝试，取误差最小的。

```python
def cv_at(base):
    return fit(np.column_stack([prod, np.clip(temp - base, 0, None)]), kwh)["CV"]

bases = np.arange(12, 25)
best = min(bases, key=cv_at)
print("最佳基准", int(best), "℃；", {int(b): f"{cv_at(b):.2%}" for b in (12, 15, 18, 21, 24)})
```

```output
最佳基准 18 ℃； {12: '6.70%', 15: '6.07%', 18: '5.66%', 21: '6.24%', 24: '7.80%'}
```

基准温度取决于建筑本身：内部发热大的厂房，外面 14 ℃ 就要开始制冷。选错基准会把模型弄歪。

时间粒度也要选。月数据只有 12 个点，最多支撑一两个变量；日数据通常是较好的平衡；小时数据波动大，还存在前后时刻相关的问题，会让误差估计过于乐观。

## 常见坑

- **变量越多 R² 越高，于是全加上**：加入随机数 R² 也会上升。每个变量都要能说出物理原因，t 值不够就去掉。
- **外推**：基线期产量是 30～50 吨，用它预测 80 吨的用电没有依据。
- **为了好看删掉「异常点」**：只能删除有明确原因的，例如停电、表计故障，并留下记录。
- **基线期包含了改造施工期**：那段时间既不是改造前也不是改造后，应排除。
- **气象数据来源换了**：前后用不同的气象站，相当于换了尺子。

## 自测题

> [!QUESTION] 模型 R² = 0.40，CV(RMSE) = 3%，能不能用？
> 可能可以。能耗本身波动小，变量解释不了多少变化，所以 R² 低，但预测误差只有 3%。再检查残差有没有规律，变量的 t 值是否显著。

> [!QUESTION] 日均气温 30 ℃、基准 18 ℃，一天的 CDD 是多少？连续 10 天呢？
> 一天 12 度日，10 天 120 度日。

> [!QUESTION] 残差在每年夏天都是正的，说明什么？
> 模型系统性低估夏季用电，漏掉了与气温有关的变量，或者基准温度选得太高。应加入或调整 CDD。

> [!QUESTION] 月数据 12 个点，能放 5 个变量吗？
> 不应该。变量接近数据点数时，模型会把噪声也拟合进去，R² 很高但没有预测能力。12 个点一般最多用一到两个变量。

> [!QUESTION] 工厂新增了一条生产线，原来的基线还能直接用吗？
> 不能直接用。这是静态因素变化，需要做非常规调整，例如单独计量新产线并扣除，见 [M&V](#/saving/mv)。
