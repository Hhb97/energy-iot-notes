---
level: 进阶
tags: [碳核算, 排放因子, 范围二, 绿电]
summary: 用电量怎么换成二氧化碳，2023 年官方公布的三个因子各用在哪，光伏和绿电怎么算，以及标准煤折算。
---

# 碳排放核算：从电量到二氧化碳

> [!ABSTRACT] 一句话版本
> - 排放 = 活动数据 × 排放因子；活动数据来自电表，因子来自**官方发布的最新版本**。
> - 外购电有「基于位置」和「基于市场」两种算法，结果不同，报告要写明用了哪种。
> - 因子必须带年份、适用范围和来源存进系统，换因子时历史结果不能跟着变。

## 一、三个范围

<figure class="fig">
<svg viewBox="0 0 760 220" class="dg" role="img" aria-label="图 1：企业排放的三个范围">
<rect class="b4" x="20" y="24" width="228" height="56" rx="8"/>
<text class="tb" x="134" y="42" text-anchor="middle" dominant-baseline="middle">范围一</text>
<text class="ts" x="134" y="63" text-anchor="middle" dominant-baseline="middle">自己直接排放</text>
<text class="t" x="134" y="104" text-anchor="middle" dominant-baseline="middle">锅炉烧天然气</text>
<text class="t" x="134" y="130" text-anchor="middle" dominant-baseline="middle">公司车辆加油</text>
<text class="t" x="134" y="156" text-anchor="middle" dominant-baseline="middle">制冷剂泄漏</text>
<rect class="b3" x="266" y="24" width="228" height="56" rx="8"/>
<text class="tb" x="380" y="42" text-anchor="middle" dominant-baseline="middle">范围二</text>
<text class="ts" x="380" y="63" text-anchor="middle" dominant-baseline="middle">外购的电和热</text>
<text class="t" x="380" y="104" text-anchor="middle" dominant-baseline="middle">电网购电</text>
<text class="t" x="380" y="130" text-anchor="middle" dominant-baseline="middle">外购蒸汽、热水</text>
<text class="t" x="380" y="156" text-anchor="middle" dominant-baseline="middle">排放发生在电厂</text>
<rect class="b1" x="512" y="24" width="228" height="56" rx="8"/>
<text class="tb" x="626" y="42" text-anchor="middle" dominant-baseline="middle">范围三</text>
<text class="ts" x="626" y="63" text-anchor="middle" dominant-baseline="middle">上下游的其他排放</text>
<text class="t" x="626" y="104" text-anchor="middle" dominant-baseline="middle">原材料、运输</text>
<text class="t" x="626" y="130" text-anchor="middle" dominant-baseline="middle">员工差旅</text>
<text class="t" x="626" y="156" text-anchor="middle" dominant-baseline="middle">产品使用与报废</text>
<text class="ta" x="380" y="200" text-anchor="middle" dominant-baseline="middle">能源管理平台主要覆盖范围一的燃料和范围二</text>
</svg>
<figcaption>图 1：先分清范围，再找数据</figcaption>
</figure>

## 二、电力排放因子

生态环境部与国家统计局 2025 年 12 月联合发布了 2023 年的电力二氧化碳排放因子（公告 2025 年第 47 号），全国层面有三个数：

| 因子 | 数值（kgCO₂/kWh） | 用在哪 |
| --- | --- | --- |
| 全国电力平均 | **0.5306** | 基于位置的核算 |
| 全国电力平均（不包括市场化交易的非化石能源电量） | **0.6096** | 基于市场的核算中，没有绿电凭证的那部分 |
| 全国化石能源电力 | **0.8273** | 特定场景，如测算可再生能源替代化石电力 |

公告里还有区域和省级因子，差别很大，水电多的省份明显低于平均值。用哪一级，由所遵循的核算指南或报告要求决定。

> [!WARNING] 两组名字很像的数据
> 还有一套「电力**碳足迹**因子」，2024 年全国平均为 0.5777 kgCO₂e/kWh，包含燃料开采、输配损耗等全生命周期环节，用于**产品碳足迹**。企业组织层面核算范围二，用的是上面的排放因子。两者不能混用。

```python
FACTORS = [   # (名称, 年份, 数值, 单位, 来源)
    ("grid_avg", 2023, 0.5306, "kgCO2/kWh", "生态环境部、国家统计局公告 2025 年第 47 号"),
    ("grid_residual", 2023, 0.6096, "kgCO2/kWh", "同上"),
]
def factor(name, year):
    """取不晚于核算年份的最近一版，并返回来源，方便写进报告"""
    hit = max((f for f in FACTORS if f[0] == name and f[1] <= year), key=lambda f: f[1])
    return hit[2], f"{hit[1]} 年数据，{hit[4]}"

print(factor("grid_avg", 2025))
```

```output
(0.5306, '2023 年数据，生态环境部、国家统计局公告 2025 年第 47 号')
```

因子的发布总是滞后的：核算 2025 年的排放时，能用的可能是 2023 年的因子。所以记录里要同时存「核算年份」和「因子年份」。

## 三、位置法与市场法

<figure class="fig">
<svg viewBox="0 0 760 210" class="dg" role="img" aria-label="图 2：同一份用电数据按两种方法核算范围二排放">
<rect class="b" x="20" y="76" width="170" height="60" rx="8"/>
<text class="tb" x="105" y="96" text-anchor="middle" dominant-baseline="middle">从电网购电</text>
<text class="ts" x="105" y="117" text-anchor="middle" dominant-baseline="middle">1000 MWh，含绿电 300</text>
<rect class="b1" x="290" y="24" width="200" height="60" rx="8"/>
<text class="tb" x="390" y="44" text-anchor="middle" dominant-baseline="middle">基于位置</text>
<text class="ts" x="390" y="65" text-anchor="middle" dominant-baseline="middle">× 全国平均 0.5306</text>
<rect class="b2" x="290" y="126" width="200" height="60" rx="8"/>
<text class="tb" x="390" y="146" text-anchor="middle" dominant-baseline="middle">基于市场</text>
<text class="ts" x="390" y="167" text-anchor="middle" dominant-baseline="middle">绿电按 0，其余 × 0.6096</text>
<rect class="b1" x="580" y="24" width="160" height="60" rx="8"/>
<text class="tb" x="660" y="44" text-anchor="middle" dominant-baseline="middle">530.6 吨</text>
<text class="ts" x="660" y="65" text-anchor="middle" dominant-baseline="middle">反映电网实际</text>
<rect class="b2" x="580" y="126" width="160" height="60" rx="8"/>
<text class="tb" x="660" y="146" text-anchor="middle" dominant-baseline="middle">426.7 吨</text>
<text class="ts" x="660" y="167" text-anchor="middle" dominant-baseline="middle">反映采购选择</text>
<line class="l" x1="190" y1="96" x2="290" y2="58" marker-end="url(#arr)"/>
<line class="l" x1="190" y1="116" x2="290" y2="152" marker-end="url(#arr)"/>
<line class="l" x1="490" y1="54" x2="580" y2="54" marker-end="url(#arr)"/>
<line class="l" x1="490" y1="156" x2="580" y2="156" marker-end="url(#arr)"/>
</svg>
<figcaption>图 2：两种方法回答两个问题，通常都要报告</figcaption>
</figure>

一家企业全年从电网购电 1000 MWh，其中 300 MWh 有绿色电力证书：

```python
grid_mwh, green_mwh = 1000, 300
location = grid_mwh * 0.5306
market = green_mwh * 0 + (grid_mwh - green_mwh) * 0.6096
print(f"位置法 {location:.1f} t，市场法 {market:.1f} t")
print(f"没买绿电时的市场法 {grid_mwh * 0.6096:.1f} t")
```

```output
位置法 530.6 t，市场法 426.7 t
没买绿电时的市场法 609.6 t
```

没买绿电时，市场法**高于**位置法，因为别人买走的绿电已经从平均值里扣掉了。这样设计是为了避免同一度绿电被算两次。

绿证要核对三件事：电量、所属年份、是否已核销到本企业名下。同一张证书不能既自己用，又转让给别人。

## 四、光伏怎么算

| 电量去向 | 范围二怎么算 |
| --- | --- |
| 自发自用 | 没有从电网买，不产生范围二排放（前提是没有把绿证卖掉） |
| 余电上网 | 不能从自己的排放里扣除；避免的排放属于电网侧，要单独披露 |

```python
def scope2_location(grid_import, pv_self_use, factor=0.5306):
    return grid_import * factor                      # 自用光伏不参与计算

before = scope2_location(1300, 0)
after = scope2_location(1000, 300)
print(f"{before:.0f} t → {after:.0f} t，减少 {before - after:.0f} t")
```

```output
690 t → 531 t，减少 159 t
```

常见错误是把「光伏总发电量 × 因子」整个当作减排量，再从总排放里减掉。自用部分已经通过减少购电体现了，再减一次就重复了。

## 例子：一个工厂的年度核算

购电 3 360 MWh，光伏自用 360 MWh，天然气 12 万立方米，本年没有绿证。

```python
gas_m3 = 120_000
gas_factor = 35.6e-6 * 56.1 * 1000        # 热值 35.6 MJ/m³（示例） × 56.1 tCO2/TJ（IPCC 缺省值）→ kg/m³
rows = {
    "范围一：天然气": gas_m3 * gas_factor / 1000,
    "范围二：外购电（位置法）": 3360 * 0.5306,
}
for k, v in rows.items():
    print(f"{k} {v:,.1f} t")
print(f"合计 {sum(rows.values()):,.1f} t；天然气因子约 {gas_factor:.2f} kg/m³")
```

```output
范围一：天然气 239.7 t
范围二：外购电（位置法） 1,782.8 t
合计 2,022.5 t；天然气因子约 2.00 kg/m³
```

| 项 | 数据来源 | 主要不确定性 |
| --- | --- | --- |
| 购电 | 供电局计费表 | 很小，±0.5% 左右 |
| 天然气 | 燃气公司账单 | 热值随气源变化，几个百分点 |
| 因子 | 官方公告 | 年份滞后，电网结构在变 |

用电占 88%，所以减排重点在电。天然气热值应优先使用供应商的检测值，没有时才用缺省值。

## 深化：标准煤折算

国内能源统计还常用「吨标准煤」。电力有两种折算方式：

- **当量值**：按电本身的热量，1 kWh = **0.1229 kgce**，由 3.6 MJ ÷ 29.27 MJ/kgce 得到，是固定值；
- **等价值**：按发一度电平均消耗的燃料，约 0.3 kgce/kWh，随电网效率每年变化。

```python
print(round(3.6 / 29.2712, 4), "kgce/kWh")
print(f"3360 MWh：当量值 {3360 * 0.1229:.0f} tce，按 0.3 的等价值 {3360 * 0.30:.0f} tce")
```

```output
0.123 kgce/kWh
3360 MWh：当量值 413 tce，按 0.3 的等价值 1008 tce
```

两者差两倍多。看到「年耗能 1000 吨标煤」，先问是哪种口径。企业能源消费统计中，电力采用当量值，具体按报表制度的要求执行。

系统设计上的结论：平台**只存物理量**（kWh、m³、t），折标煤和折碳都在展示或出报告时计算，并记录所用系数的版本。直接存「吨 CO₂」，因子更新后就再也说不清了。

## 常见坑

- **用了好几年前的因子**：0.5810、0.5703 都是过去年份的数值，网上到处都是。以官方最新公告为准。
- **单位混乱**：kgCO₂/kWh 与 tCO₂/MWh 数值相同，和 gCO₂/kWh 差 1000 倍。
- **所有温室气体都叫 CO₂**：制冷剂泄漏要乘全球变暖潜势，折成 CO₂ 当量，几公斤就可能相当于几吨。
- **因子更新后历史数据自动变化**：同比突然下降，其实只是换了因子。
- **节能量和减排量用不同的数据**：两份报告对不上，先统一电量来源。

> [!NOTE] 来源
> - [生态环境部就 2023 年电力二氧化碳排放因子答记者问](https://www.mee.gov.cn/ywdt/zbft/202601/t20260105_1139911.shtml)
> - [生态环境部就 2024 年电力碳足迹因子答记者问](https://www.mee.gov.cn/ywdt/zbft/202510/t20251024_1130763.shtml)
> - [国家统计局答复：电力折标系数取当量值 0.1229](https://www.stats.gov.cn/hd/lyzx/zxgk/202601/t20260109_1962280.html)

## 自测题

> [!QUESTION] 购电 500 万 kWh，按 0.5306 计算，排放多少吨？
> 5 000 000 × 0.5306 ÷ 1000 = 2 653 吨。

> [!QUESTION] 企业没有买绿电，为什么市场法比位置法高？
> 市场法对没有凭证的电量，使用扣除了已交易非化石电量后的因子 0.6096，高于全国平均 0.5306。

> [!QUESTION] 屋顶光伏发 100 万度，自用 80 万，能从排放里减 100 万度对应的量吗？
> 不能。自用的 80 万度已经通过减少购电体现；上网的 20 万度不能抵扣自己的排放，应单独披露。

> [!QUESTION] 碳足迹因子 0.5777 和排放因子 0.5306，算企业范围二用哪个？
> 用排放因子。碳足迹因子包含全生命周期环节，用于产品碳足迹核算。

> [!QUESTION] 为什么平台应存 kWh 而不是直接存吨 CO₂？
> 因子会更新、口径会变化。存物理量可以按任意版本重算；只存结果，既不能追溯，也无法比较不同年份。
