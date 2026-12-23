---
level: 基础
tags: [公式速查, 易混概念, 限值, 复习]
summary: 全站常用公式、限值和换算集中在一页，附十组最容易混淆的概念和一组综合自测题。
---

# 公式速查与易混概念

> [!ABSTRACT] 一句话版本
> - 公式先看**单位**，单位对了，公式多半就对了。
> - 数据可疑时按「量纲 → 比例 → 符号 → 上下级 → 时间」的顺序查。
> - 限值和因子会更新，这里标了出处，使用前核对现行版本。

## 一、电学公式

<figure class="fig">
<svg viewBox="0 0 760 210" class="dg" role="img" aria-label="图 1：几个核心量之间的换算关系">
<rect class="b1" x="300" y="16" width="160" height="56" rx="8"/>
<text class="tb" x="380" y="34" text-anchor="middle" dominant-baseline="middle">视在 S</text>
<text class="ts" x="380" y="55" text-anchor="middle" dominant-baseline="middle">kVA</text>
<rect class="b2" x="60" y="130" width="160" height="56" rx="8"/>
<text class="tb" x="140" y="148" text-anchor="middle" dominant-baseline="middle">有功 P</text>
<text class="ts" x="140" y="169" text-anchor="middle" dominant-baseline="middle">kW</text>
<rect class="b3" x="300" y="130" width="160" height="56" rx="8"/>
<text class="tb" x="380" y="148" text-anchor="middle" dominant-baseline="middle">电量 E</text>
<text class="ts" x="380" y="169" text-anchor="middle" dominant-baseline="middle">kWh</text>
<rect class="b5" x="540" y="130" width="160" height="56" rx="8"/>
<text class="tb" x="620" y="148" text-anchor="middle" dominant-baseline="middle">费用 / 排放</text>
<text class="ts" x="620" y="169" text-anchor="middle" dominant-baseline="middle">元、kgCO₂</text>
<line class="l" x1="300" y1="60" x2="190" y2="130" marker-end="url(#arr)"/>
<text class="ta" x="218" y="84" text-anchor="middle" dominant-baseline="middle">× PF</text>
<line class="l" x1="220" y1="158" x2="300" y2="158" marker-end="url(#arr)"/>
<text class="ta" x="260" y="146" text-anchor="middle" dominant-baseline="middle">× 小时</text>
<line class="l" x1="460" y1="158" x2="540" y2="158" marker-end="url(#arr)"/>
<text class="ta" x="500" y="146" text-anchor="middle" dominant-baseline="middle">× 单价</text>
<text class="ta" x="500" y="176" text-anchor="middle" dominant-baseline="middle">× 因子</text>
<text class="tm" x="560" y="44" text-anchor="middle" dominant-baseline="middle">S = √3 × U线 × I</text>
</svg>
<figcaption>图 1：从电流到费用，一步乘一个系数</figcaption>
</figure>

| 量 | 公式 | 说明 |
| --- | --- | --- |
| 三相视在功率 | S = √3 × U线 × I | 平衡时 |
| 有功 | P = S × PF | |
| 无功 | Q = √(S² − P²) | 仅正弦波 |
| 线电压 | U线 = √3 × U相 | 380 与 220 |
| 补偿容量 | Qc = P(tanφ₁ − tanφ₂) | |
| 谐振次数 | h = √(Ssc / Qc) | 估算 |
| 总畸变率 | THD = √(ΣUₕ²) / U₁ | h ≥ 2 |
| 不平衡度 | ε = U₂ / U₁ | 负序比正序 |
| 角差影响 | 误差% ≈ 0.029 × δ(分) × tanφ | |

常用估算：380 V 三相、功率因数 0.85 左右时，**每千瓦约 1.8 A**；电机习惯按每千瓦 2 A 估。

```python
from math import sqrt
for pf in (1.0, 0.85, 0.75):
    print(pf, round(1000 / (sqrt(3) * 380 * pf), 2), "A/kW")
```

```output
1.0 1.52 A/kW
0.85 1.79 A/kW
0.75 2.03 A/kW
```

## 二、计量与电费

| 量 | 公式 |
| --- | --- |
| 实际电量 | 表底差 × CT 变比 × PT 变比 |
| 归零 | 新值 + 满量程 − 旧值 |
| 换表 | (旧止码 − 旧起) + (新止 − 新起码)，各乘自己的变比 |
| 需量 | 15 分钟电量 ÷ 0.25 |
| 月平均功率因数 | 有功电量 ÷ √(有功² + (｜正向无功｜+｜反向无功｜)²) |
| 需量超限 | (合同值 + (实际 − 合同值 × 1.05) × 2) × 单价 |

功率因数 0.90 标准的调整比例（水电财字第 215 号）：

| PF | ≥ 0.95 | 0.92 | 0.90 | 0.85 | 0.80 | 0.70 | 0.65 | 0.60 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 增减 | −0.75% | −0.30% | 0 | +2.5% | +5% | +10% | +15% | +25% |

## 三、限值与系数

| 项目 | 数值 | 出处 |
| --- | --- | --- |
| 380 V 谐波电压 | THD 5%，奇次 4%，偶次 2% | GB/T 14549-1993 |
| 10 kV 谐波电压 | THD 4%，奇次 3.2%，偶次 1.6% | 同上 |
| 电压偏差 | 三相 ±7%；220 V +7% / −10% | GB/T 12325-2008 |
| 三相不平衡 | 2%，短时 4% | GB/T 15543-2008 |
| 频率 | ±0.2 Hz（小系统 ±0.5 Hz） | GB/T 15945-2008 |
| 基线模型（月数据） | CV(RMSE) ≤ 15%，NMBE ±5% | ASHRAE Guideline 14 |
| 电力排放因子（2023 年全国平均） | 0.5306 kgCO₂/kWh | 生态环境部、国家统计局 2025 年第 47 号公告 |
| 电力折标煤（当量值） | 0.1229 kgce/kWh | 能源统计制度 |

## 四、易混概念

| 容易混 | 区别 |
| --- | --- |
| kW 与 kWh | 快慢与多少 |
| 功率因数与 cosφ | 前者含谐波，后者只看基波相位 |
| 需量与瞬时最大功率 | 前者是 15 分钟平均 |
| THDu 与 THDi | 国标限的是电压畸变率；电流看谐波电流大小 |
| 暂降「到」与「了」 | 剩余 70% 与跌去 70% |
| 0.5 级与 0.5S 级 | S 级从 1% 额定电流起就有保证 |
| 电压等级误差 %F.S. 与 %读数 | 前者轻载时相对误差大 |
| 中性线与地线 | 前者正常时可以有电流，后者不应该有 |
| 位置法与市场法 | 看电网平均与看采购凭证 |
| 排放因子与碳足迹因子 | 组织核算与产品全生命周期 |

## 例子：用速查表诊断一条数据

平台显示某车间：三相总功率 86 kW，线电压 381 V，三相电流各约 232 A，功率因数 0.94。

```python
U, I, PF, P_show = 381, 232, 0.94, 86
S = sqrt(3) * U * I / 1000
P = S * PF
print(f"按电压电流算 S={S:.0f} kVA，P={P:.0f} kW；显示 {P_show} kW，比例 {P_show / P:.2f}")
```

```output
按电压电流算 S=153 kVA，P=144 kW；显示 86 kW，比例 0.60
```

<figure class="fig">
<svg viewBox="0 0 760 220" class="dg" role="img" aria-label="图 2：拿到一个可疑数据时的排查顺序">
<rect class="b1" x="16" y="50" width="132" height="62" rx="8"/>
<text class="tb" x="82" y="71" text-anchor="middle" dominant-baseline="middle">量纲对吗</text>
<text class="ts" x="82" y="92" text-anchor="middle" dominant-baseline="middle">kW / kWh、一次 / 二次</text>
<line class="l" x1="148" y1="81" x2="164" y2="81" marker-end="url(#arr)"/>
<rect class="b3" x="164" y="50" width="132" height="62" rx="8"/>
<text class="tb" x="230" y="71" text-anchor="middle" dominant-baseline="middle">比例对吗</text>
<text class="ts" x="230" y="92" text-anchor="middle" dominant-baseline="middle">差固定倍数 → 变比</text>
<line class="l" x1="296" y1="81" x2="312" y2="81" marker-end="url(#arr)"/>
<rect class="b4" x="312" y="50" width="132" height="62" rx="8"/>
<text class="tb" x="378" y="71" text-anchor="middle" dominant-baseline="middle">符号对吗</text>
<text class="ts" x="378" y="92" text-anchor="middle" dominant-baseline="middle">负的 → 方向、光伏</text>
<line class="l" x1="444" y1="81" x2="460" y2="81" marker-end="url(#arr)"/>
<rect class="b2" x="460" y="50" width="132" height="62" rx="8"/>
<text class="tb" x="526" y="71" text-anchor="middle" dominant-baseline="middle">上下级对吗</text>
<text class="ts" x="526" y="92" text-anchor="middle" dominant-baseline="middle">总表 ≥ 分表之和</text>
<line class="l" x1="592" y1="81" x2="608" y2="81" marker-end="url(#arr)"/>
<rect class="b5" x="608" y="50" width="132" height="62" rx="8"/>
<text class="tb" x="674" y="71" text-anchor="middle" dominant-baseline="middle">时间对吗</text>
<text class="ts" x="674" y="92" text-anchor="middle" dominant-baseline="middle">时区、对齐、迟到</text>
<text class="ta" x="380" y="152" text-anchor="middle" dominant-baseline="middle">从左到右查，多数问题出在前两步</text>
<text class="t" x="380" y="184" text-anchor="middle" dominant-baseline="middle">最后才怀疑电表坏了</text>
</svg>
<figcaption>图 2：先查最便宜、最常见的原因</figcaption>
</figure>

| 检查 | 结论 |
| --- | --- |
| 量纲 | 都是 kW，没问题 |
| 比例 | 0.60，是一个固定倍数。装反一相会是 0.33，且该相为负；0.60 不符合接线错误的特征 |
| 推测 | 功率和电流用了**不同的变比**：例如功率按 300/5 计算，电流按 500/5，60 ÷ 100 = 0.60 |

功率和电流来自同一块表，却差一个整齐的倍数，说明问题在参数，不在接线。去查两个测点的变比配置，而不是派人去现场拆线。

## 深化：几个值得记住的数量级

有了数量级的感觉，很多错误一眼就能看出来：

| 对象 | 大致范围 |
| --- | --- |
| 1000 kVA 变压器低压侧额定电流 | 约 1500 A |
| 1000 kVA 变压器满载一天 | 约 2 万多 kWh |
| 办公楼 | 每年每平方米约几十到一百多 kWh |
| 1 kW 光伏 | 每年发电约 1000～1400 kWh，因地区而异 |
| 家用空调一匹 | 制冷时约 0.7～0.9 kW |
| 空压机房 | 常占工厂用电的一到三成 |

```python
print(f"1000 kVA 额定电流 {1000 / (sqrt(3) * 0.38):.0f} A；PF 0.95 满载一天 {1000 * 0.95 * 24:,.0f} kWh")
```

```output
1000 kVA 额定电流 1519 A；PF 0.95 满载一天 22,800 kWh
```

一块装在 1000 kVA 变压器下的分表，日电量报 5 万 kWh，不用查就知道错了。

## 常见坑

- **记公式不记条件**：√3UI 只用于平衡三相；S² = P² + Q² 只用于正弦波。
- **限值不看电压等级**：10 kV 和 380 V 的谐波限值不同。
- **多个百分比直接相加**：不同分母不能加。
- **把经验值写进合同**：估算只用于发现问题，结算要用标准和实测。

## 自测题

> [!QUESTION] 380 V、100 A、功率因数 0.9，一小时用多少电？
> √3 × 0.38 × 100 × 0.9 ≈ 59.2 kW，一小时 59.2 kWh。

> [!QUESTION] CT 400/5，表底从 1200.0 到 1262.5，用电多少？
> 62.5 × 80 = 5000 kWh。

> [!QUESTION] 平台功率总是实际的三分之一，三相很平衡，先查什么？
> 先看分相功率，如果有一相为负，是互感器装反。如果三相都正常为正，再查变比。

> [!QUESTION] 某月需量 720 kW，合同 700 kW，单价 40 元，需量电费多少？
> 105% 是 735 kW，没有超过，按合同值 700 × 40 = 28 000 元。

> [!QUESTION] 380 V 母线 THDu 3.8%，5 次谐波 4.1%，合格吗？
> 按定义不可能：总畸变率不会小于单次含有率。应检查两个数是否来自不同时段或不同统计方式。

> [!QUESTION] 用电 200 万 kWh，折多少吨标煤（当量值）、多少吨 CO₂（位置法）？
> 2 000 000 × 0.1229 ÷ 1000 ≈ 246 tce；2 000 000 × 0.5306 ÷ 1000 ≈ 1 061 吨。

> [!QUESTION] 改造后用电下降 6%，产量也下降 8%，节能了吗？
> 不能直接判断。工厂有固定能耗，产量降 8% 时用电本来就会下降，但通常小于 8%。应代入基线模型，与该产量下的预期用电比较。

> [!QUESTION] 断网 3 小时后恢复，当天电量和分时电费哪个会受影响？
> 当天电量不受影响，由前后表底相减得到。如果这 3 小时跨越了不同电价时段，分时电费只能按形状估算。
