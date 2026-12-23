---
level: 进阶
tags: [数据建模, 计量点, 变比, 生效时间]
summary: 设备、计量点、测点三者怎么分开，变比和电价为什么都要带生效时间，单位和命名怎么统一。
---

# 数据模型：设备、测点与量纲

> [!ABSTRACT] 一句话版本
> - 把**计量点**（量哪里）和**电表**（用什么量）分开，换表时历史才不会断。
> - 变比、归属、电价都会变，一律带**生效起止时间**，不能直接覆盖。
> - 所有测点用同一套标准编码和单位，转换只在接入层做一次。

## 一、三个概念

<figure class="fig">
<svg viewBox="0 0 760 250" class="dg" role="img" aria-label="图 1：空间、设备、测点三棵树的关系，电表安装在某个计量点上">
<rect class="b1" x="20" y="16" width="140" height="54" rx="8"/>
<text class="tb" x="90" y="33" text-anchor="middle" dominant-baseline="middle">A 厂</text>
<text class="ts" x="90" y="54" text-anchor="middle" dominant-baseline="middle">园区</text>
<rect class="b1" x="20" y="92" width="140" height="54" rx="8"/>
<text class="tb" x="90" y="109" text-anchor="middle" dominant-baseline="middle">注塑车间</text>
<text class="ts" x="90" y="130" text-anchor="middle" dominant-baseline="middle">车间</text>
<rect class="b1" x="20" y="168" width="140" height="54" rx="8"/>
<text class="tb" x="90" y="185" text-anchor="middle" dominant-baseline="middle">AP-3</text>
<text class="ts" x="90" y="206" text-anchor="middle" dominant-baseline="middle">配电柜</text>
<line class="l" x1="90" y1="70" x2="90" y2="92" marker-end="url(#arr)"/>
<line class="l" x1="90" y1="146" x2="90" y2="168" marker-end="url(#arr)"/>
<rect class="b3" x="260" y="92" width="170" height="62" rx="8"/>
<text class="tb" x="345" y="113" text-anchor="middle" dominant-baseline="middle">计量点 P-017</text>
<text class="ts" x="345" y="134" text-anchor="middle" dominant-baseline="middle">注塑线进线（固定不变）</text>
<line class="l" x1="160" y1="195" x2="260" y2="130" marker-end="url(#arr)"/>
<rect class="b" x="530" y="30" width="200" height="56" rx="8"/>
<text class="tb" x="630" y="48" text-anchor="middle" dominant-baseline="middle">电表 A（旧）</text>
<text class="ts" x="630" y="69" text-anchor="middle" dominant-baseline="middle">2024-01 ～ 2026-06</text>
<rect class="b2" x="530" y="130" width="200" height="56" rx="8"/>
<text class="tb" x="630" y="148" text-anchor="middle" dominant-baseline="middle">电表 B（新）</text>
<text class="ts" x="630" y="169" text-anchor="middle" dominant-baseline="middle">2026-06 ～ 至今</text>
<line class="ld" x1="530" y1="58" x2="430" y2="110" marker-end="url(#arr)"/>
<line class="l" x1="530" y1="158" x2="430" y2="134" marker-end="url(#arr)"/>
<text class="ta" x="480" y="214" text-anchor="middle" dominant-baseline="middle">换表时计量点不变，历史曲线不断</text>
<text class="ts" x="345" y="176" text-anchor="middle" dominant-baseline="middle">报表、分摊都挂在这里</text>
</svg>
<figcaption>图 1：表可以换，计量点不换</figcaption>
</figure>

| 概念 | 是什么 | 会不会变 |
| --- | --- | --- |
| 空间 / 组织 | 园区、车间、部门 | 偶尔调整 |
| **计量点** | 「注塑线进线」这个被测量的位置 | 几乎不变 |
| 设备 | 具体哪一块电表，有序列号 | 会坏、会换 |
| 测点 | 计量点上的一个量，如正向有功电量 | 由模板决定 |

很多系统一开始只有「设备表」，电表坏了换一块，新设备 ID 对应新曲线，去年同比就断了。报表、分摊、基线都应该挂在计量点上。

## 二、测点编码与单位

不同厂家对同一个量的叫法五花八门：`Ptot`、`kW_total`、`有功功率`。接入时统一成一套编码：

```python
POINTS = {                      # 编码: (含义, 标准单位, 聚合方式)
    "ep_imp": ("正向有功电量", "kWh", "diff"),     # 累计量：求差
    "ep_exp": ("反向有功电量", "kWh", "diff"),
    "p":      ("总有功功率",   "kW",  "avg"),      # 瞬时量：平均、最大、最小
    "u_a":    ("A 相电压",     "V",   "avg"),
    "demand": ("最大需量",     "kW",  "max"),
}
UNIT = {"Wh": ("kWh", 1e-3), "MWh": ("kWh", 1e3), "W": ("kW", 1e-3), "MW": ("kW", 1e3), "kV": ("V", 1e3)}

def normalize(code, value, unit):
    std = POINTS[code][1]
    if unit == std: return value
    target, factor = UNIT[unit]
    if target != std:
        raise ValueError(f"{code} 需要 {std}，收到 {unit}，量纲不同")
    return value * factor

print(normalize("ep_imp", 1.25, "MWh"), normalize("p", 360000, "W"))
try:
    normalize("p", 100, "kWh")
except (KeyError, ValueError) as e:
    print("拒绝：", e)
```

```output
1250.0 360.0
拒绝： 'kWh'
```

第三项「聚合方式」要写进模型，而不是留给写报表的人去记。对累计电量求平均值、对电压求和，都是真实发生过的错误。

## 三、会变的东西都带生效时间

<figure class="fig">
<svg viewBox="0 0 760 190" class="dg" role="img" aria-label="图 2：变比在 6 月 10 日更改，按生效时间分段计算电量">
<line class="l" x1="40" y1="130" x2="730" y2="130" marker-end="url(#arr)"/>
<rect class="b1" x="40" y="60" width="320" height="50"/>
<text class="tb" x="200" y="85" text-anchor="middle" dominant-baseline="middle">变比 40（200/5）</text>
<rect class="b3" x="360" y="60" width="340" height="50"/>
<text class="tb" x="530" y="85" text-anchor="middle" dominant-baseline="middle">变比 60（300/5）</text>
<line class="l" x1="40" y1="110" x2="40" y2="138"/>
<text class="ts" x="82" y="152" text-anchor="middle" dominant-baseline="middle">6-01　表底 1000</text>
<line class="l" x1="360" y1="110" x2="360" y2="138"/>
<text class="ts" x="360" y="152" text-anchor="middle" dominant-baseline="middle">6-10　表底 1090</text>
<line class="l" x1="700" y1="110" x2="700" y2="138"/>
<text class="ts" x="660" y="152" text-anchor="middle" dominant-baseline="middle">6-30　表底 1290</text>
<text class="ta" x="200" y="34" text-anchor="middle" dominant-baseline="middle">90 × 40 = 3 600 kWh</text>
<text class="ta" x="530" y="34" text-anchor="middle" dominant-baseline="middle">200 × 60 = 12 000 kWh</text>
</svg>
<figcaption>图 2：一个月内改了变比，要分两段算</figcaption>
</figure>

```python
from datetime import date

ratios = [(date(2024, 1, 1), 40), (date(2026, 6, 10), 60)]        # (生效日期, 变比)
bases = [(date(2026, 6, 1), 1000.0), (date(2026, 6, 10), 1090.0), (date(2026, 6, 30), 1290.0)]

def ratio_at(day):
    return next(r for d, r in reversed(ratios) if d <= day)

def energy(bases):
    return sum((b - a) * ratio_at(d0) for (d0, a), (_, b) in zip(bases, bases[1:]))

print(energy(bases), "| 用当前变比算全月：", (1290 - 1000) * 60)
```

```output
15600.0 | 用当前变比算全月： 17400
```

直接覆盖变比字段，全月多算 1800 kWh；更糟的是，去年的报表重新打开也会跟着变。

要做到分段准确，**更改变比的那一刻必须有一个表底记录**。这是流程要求，不是代码能补救的：改参数前，先抄一次表。

## 四、测点表怎么存

| 方式 | 结构 | 适合 |
| --- | --- | --- |
| 宽表 | 一行一个时刻，每个量一列 | 测点固定、同时采集，查询快，压缩好 |
| 窄表 | `(时间, 测点 ID, 值)` | 测点种类多变，扩展方便，行数多 |
| 混合 | 常用量做列，其余放 JSON | 多数能源平台的折中 |

一块表每次采 20 个量，宽表 1 行，窄表 20 行。1000 块表、每分钟一次，窄表一天 2880 万行，宽表 144 万行。先估算行数，再选结构：

```python
def rows_per_day(meters, points, interval_s, wide):
    return int(86400 / interval_s * meters * (1 if wide else points))

print(f"{rows_per_day(1000, 20, 60, False):,} 对 {rows_per_day(1000, 20, 60, True):,}")
```

```output
28,800,000 对 1,440,000
```

## 例子：换表

2026-06-15 14:00，计量点 P-017 的电表从 A 换成 B。旧表止码 8 420.0，新表起码 12.5（出厂测试走过的字），变比都是 40。

```python
installs = [                       # 计量点上的安装记录
    {"meter": "A", "start": "06-01", "start_base": 8300.0, "end": "06-15", "end_base": 8420.0, "ratio": 40},
    {"meter": "B", "start": "06-15", "start_base": 12.5, "end": "06-30", "end_base": 140.5, "ratio": 40},
]
right = sum((i["end_base"] - i["start_base"]) * i["ratio"] for i in installs)
wrong = (140.5 - 8300.0) * 40
print("按安装记录分段：", right, "| 直接拿表底相减：", wrong)
```

```output
按安装记录分段： 9920.0 | 直接拿表底相减： -326380.0
```

| 段 | 起码 | 止码 | 电量 |
| --- | --- | --- | --- |
| 旧表 | 8300.0 | 8420.0 | 120.0 × 40 = 4800 |
| 新表 | 12.5 | 140.5 | 128.0 × 40 = 5120 |
| 合计 | | | 9920 |

得到负数算运气好，至少能发现。如果新表是从别处拆来的，起码是 9000，相减会得到一个正的、看起来合理的错误数字。所以换表必须在系统里登记四个值：**时间、旧表止码、新表起码、新变比**。

换表操作期间（通常十几分钟到一小时）停电或旁路运行，这段用电没有被计量，要按前后平均功率估算，并标记为估算值。

## 深化：虚拟计量点

有些位置没有装表，但可以算出来，例如「办公区 = 总表 − 各车间」。把它定义成虚拟计量点，用公式表达：

```python
FORMULAS = {"办公区": [("总表", 1), ("空压机", -1), ("注塑", -1), ("空调", -1)]}

def virtual(name, readings):
    missing = [m for m, _ in FORMULAS[name] if m not in readings]
    if missing:
        return None, f"缺少 {missing}"                      # 缺数据时不能当 0 算
    return sum(readings[m] * k for m, k in FORMULAS[name]), "ok"

print(virtual("办公区", {"总表": 1000, "空压机": 360, "注塑": 410, "空调": 130}))
print(virtual("办公区", {"总表": 1000, "空压机": 360, "空调": 130}))
```

```output
(100, 'ok')
(None, "缺少 ['注塑']")
```

三个注意点：缺一个输入就不能出结果，否则办公区会突然多出 410；公式也要带生效时间；差值会**继承所有表的误差**，总表 1000 kWh 误差 1% 就是 10 kWh，对 100 kWh 的办公区来说是 10%。

## 常见坑

- **用设备名称当主键**：现场改个名字，历史就断了。用不变的编号。
- **把层级写死成「园区-楼-层」**：工厂、商场、学校的层级都不同，用通用的父子树。
- **一块表只能属于一个部门**：现实里需要按比例分摊，归属关系也要带比例和生效时间。
- **删除设备时级联删除历史数据**：设备停用只改状态，历史必须保留。

## 自测题

> [!QUESTION] 为什么报表要挂在计量点，而不是电表上？
> 电表会更换、送检、挪用，计量点代表被测量的位置，长期不变。挂在计量点上，换表后历史曲线和同比仍然连续。

> [!QUESTION] 变比从 40 改成 60，不带生效时间直接覆盖，会有什么后果？
> 改之前的电量也会用 60 去算，整体多出一半；而且任何历史报表重算时结果都会变，无法和当时出具的报表对上。

> [!QUESTION] 瞬时功率和累计电量在按小时汇总时有什么不同？
> 功率取平均、最大、最小；累计电量取小时末减小时初。对累计值求平均没有意义，对功率求和也没有意义。

> [!QUESTION] 虚拟计量点的一个输入缺数据，应该当 0 吗？
> 不应该。当 0 会让差值突然变大，被误认为用电异常。应返回空值并标明缺哪一路，或用估算值代入并打上标记。
