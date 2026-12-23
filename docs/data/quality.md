---
level: 进阶
tags: [数据清洗, 归零, 补数, 数据完整率]
summary: 电表数据的典型异常怎么识别、怎么处理，缺失一段时怎样补才既合理又不破坏总量。
---

# 数据质量：缺失、跳变与补数

> [!ABSTRACT] 一句话版本
> - 先分清是**通信问题**（数据没到）还是**计量问题**（数据到了但是错的），处理方法不同。
> - 补数的铁律：总量等于前后表底之差，只估算**分布**，不编造总量。
> - 原始值永远保留，修正值另存，并记录谁、什么时候、为什么改。

## 一、四类异常

<figure class="fig">
<svg viewBox="0 0 760 240" class="dg" role="img" aria-label="图 1：表底曲线上四类异常的样子：缺失、归零、换表与突跳">
<line class="l" x1="40" y1="200" x2="730" y2="200" marker-end="url(#arr)"/>
<polyline class="la" points="40,170 150,120"/>
<line class="ld" x1="150" y1="120" x2="230" y2="84"/>
<polyline class="la" points="230,84 300,52"/>
<polyline class="la" points="300,190 400,150"/>
<polyline class="la" points="480,110 560,84 566,24 572,80 720,40"/>
<polyline class="ld" points="400,150 404,130"/>
<polyline class="la" points="404,130 480,110"/>
<line class="ld" x1="300" y1="52" x2="300" y2="190"/>
<text class="tb" x="190" y="72" text-anchor="middle" dominant-baseline="middle">① 缺失</text>
<text class="ts" x="190" y="56" text-anchor="middle" dominant-baseline="middle">总量还在</text>
<text class="tb" x="330" y="100" dominant-baseline="middle">② 归零</text>
<text class="ts" x="330" y="118" dominant-baseline="middle">满量程后回到 0</text>
<text class="tb" x="430" y="162" dominant-baseline="middle">③ 换表</text>
<text class="ts" x="430" y="180" dominant-baseline="middle">要看换表记录</text>
<text class="tb" x="600" y="24" dominant-baseline="middle">④ 突跳又回来</text>
<text class="ts" x="600" y="42" dominant-baseline="middle">读数错误，剔除</text>
</svg>
<figcaption>图 1：长得都像「数据不对」，处理方法完全不同</figcaption>
</figure>

| 异常 | 特征 | 处理 |
| --- | --- | --- |
| 缺失 | 时间不连续，前后表底正常 | 总量已知，按曲线分摊 |
| 归零 | 下降，之前接近满量程 | 加上满量程 |
| 换表 | 下降或突变，之后稳定在新水平 | 按换表记录分段 |
| 突跳 | 单点异常，下一点恢复 | 剔除该点 |
| 卡死 | 表底不变，但功率不为 0 | 查电表或通信缓存 |

## 二、按顺序判断

<figure class="fig">
<svg viewBox="0 0 760 200" class="dg" role="img" aria-label="图 2：表底下降时的判断流程">
<rect class="b1" x="16" y="76" width="120" height="44" rx="8"/>
<text class="tb" x="76" y="98" text-anchor="middle" dominant-baseline="middle">表底变小了</text>
<rect class="b" x="180" y="76" width="150" height="44" rx="8"/>
<text class="t" x="255" y="98" text-anchor="middle" dominant-baseline="middle">有换表记录？</text>
<rect class="b" x="380" y="76" width="160" height="44" rx="8"/>
<text class="t" x="460" y="98" text-anchor="middle" dominant-baseline="middle">接近满量程？</text>
<rect class="b4" x="590" y="76" width="154" height="44" rx="8"/>
<text class="t" x="667" y="98" text-anchor="middle" dominant-baseline="middle">标记异常，人工查</text>
<rect class="b2" x="180" y="16" width="150" height="36" rx="8"/>
<text class="t" x="255" y="34" text-anchor="middle" dominant-baseline="middle">按起止码分段</text>
<rect class="b2" x="380" y="16" width="160" height="36" rx="8"/>
<text class="t" x="460" y="34" text-anchor="middle" dominant-baseline="middle">加上满量程</text>
<rect class="b3" x="380" y="150" width="160" height="36" rx="8"/>
<text class="ts" x="460" y="168" text-anchor="middle" dominant-baseline="middle">下一条又回来了：剔除</text>
<line class="l" x1="136" y1="98" x2="180" y2="98" marker-end="url(#arr)"/>
<line class="l" x1="330" y1="98" x2="380" y2="98" marker-end="url(#arr)"/>
<line class="l" x1="540" y1="98" x2="590" y2="98" marker-end="url(#arr)"/>
<line class="l" x1="255" y1="76" x2="255" y2="52" marker-end="url(#arr)"/>
<line class="l" x1="460" y1="76" x2="460" y2="52" marker-end="url(#arr)"/>
<line class="l" x1="460" y1="120" x2="460" y2="150" marker-end="url(#arr)"/>
<text class="ts" x="355" y="88" text-anchor="middle" dominant-baseline="middle">否</text>
<text class="ts" x="565" y="88" text-anchor="middle" dominant-baseline="middle">否</text>
<text class="ts" x="270" y="64" text-anchor="middle" dominant-baseline="middle">是</text>
<text class="ts" x="475" y="64" text-anchor="middle" dominant-baseline="middle">是</text>
</svg>
<figcaption>图 2：先查记录，再看量程，最后看后一个点</figcaption>
</figure>

```python
def clean(points, full_scale=100_000, rated_kw=1000, swaps=None):
    """points: [(小时, 表底)]；swaps: {小时: (旧表止码, 新表起码)}。返回 [(起, 止, 电量, 说明)]"""
    swaps, out, i = swaps or {}, [], 0
    while i < len(points) - 1:
        (t0, v0), (t1, v1) = points[i], points[i + 1]
        limit = rated_kw * (t1 - t0) * 1.2                       # 这段时间物理上最多能用多少
        if t1 in swaps:
            old_end, new_start = swaps[t1]
            out.append((t0, t1, old_end - v0 + v1 - new_start, "换表"))
        elif 0 <= v1 - v0 <= limit:
            out.append((t0, t1, v1 - v0, "正常" if t1 - t0 == 1 else "缺失合并"))
        elif v1 < v0 and v0 > full_scale * 0.95 and v1 + full_scale - v0 <= limit:
            out.append((t0, t1, v1 + full_scale - v0, "归零"))
        elif i + 2 < len(points) and 0 <= points[i + 2][1] - v0 <= rated_kw * (points[i + 2][0] - t0) * 1.2:
            points = points[:i + 1] + points[i + 2:]             # 突跳：去掉中间这一点，重新判断
            continue
        else:
            out.append((t0, t1, None, "待人工核实"))
        i += 1
    return out

data = [(0, 99_300), (1, 99_700), (2, 150), (3, 560), (4, 5), (5, 1_380), (8, 2_500), (9, 60), (10, 400)]
for row in clean(data, swaps={9: (2_800, 20)}):
    print(row)
```

```output
(0, 1, 400, '正常')
(1, 2, 450, '归零')
(2, 3, 410, '正常')
(3, 5, 820, '缺失合并')
(5, 8, 1120, '缺失合并')
(8, 9, 340, '换表')
(9, 10, 340, '正常')
```

逐行核对：

| 时段 | 表底 | 判断 |
| --- | --- | --- |
| 1→2 | 99 700 → 150 | 接近 10 万满量程，归零：150 + 100 000 − 99 700 = 450 |
| 3→5 | 560 → **5** → 1 380 | 第 4 小时是坏点，剔除后 2 小时共 820 |
| 5→8 | 1 380 → 2 500 | 缺了两条，3 小时共 1 120 |
| 8→9 | 2 500 → 60 | 有换表记录：(2 800 − 2 500) + (60 − 20) = 340 |

`rated_kw` 这个物理上限非常有用：1000 kVA 的变压器，一小时不可能用掉 5 万度。任何超过上限的差值，不管什么原因，都不能直接入账。

## 三、怎么补缺失

缺失三小时，总量 1 120 kWh 是**已知**的，未知的只是每小时各多少。办法是找一个参考形状，按比例分摊：

```python
def fill(total, shape):
    """按参考日同时段的形状分摊，保证合计等于已知总量"""
    s = sum(shape)
    if s == 0:
        return [total / len(shape)] * len(shape)
    parts = [round(total * x / s, 1) for x in shape]
    parts[-1] = round(total - sum(parts[:-1]), 1)               # 尾差放到最后一段
    return parts

last_week = [300, 420, 380]                                     # 上周同一天的同时段
result = fill(1120, last_week)
print(result, sum(result))
```

```output
[305.5, 427.6, 386.9] 1120.0
```

| 方法 | 适合 | 问题 |
| --- | --- | --- |
| 平均分摊 | 缺一两个点 | 抹平峰谷，影响分时电费 |
| 上周同日形状 | 有规律的生产 | 遇到节假日、停产就不准 |
| 上级表的形状 | 总表有数据、分表缺 | 最可靠，优先用 |
| 线性外推 | 后面还没有数据 | 总量是猜的，恢复后必须重算 |

最后一种要特别小心：没有后续表底时，补出来的总量也是假的。等通信恢复，必须用真实表底**重新计算**，不能在错误的基础上继续。

## 四、用数字衡量数据质量

```python
def quality_report(expected, received, estimated, abnormal):
    return {"完整率": f"{received / expected:.1%}",
            "估算占比": f"{estimated / expected:.1%}",
            "异常占比": f"{abnormal / expected:.1%}"}

print(quality_report(expected=96 * 30, received=2822, estimated=58, abnormal=6))
```

```output
{'完整率': '98.0%', '估算占比': '2.0%', '异常占比': '0.2%'}
```

报表上要带着这些数字。「本月节能 5%」和「本月节能 5%，其中 18% 的数据为估算」，可信程度完全不同。

也可以用物理关系自动检查，不需要设阈值：

- 总表 ≥ 各分表之和（误差范围内）；
- 电量差 ÷ 时间 ≈ 平均功率；
- 有功² + 无功² ≈ 视在²（谐波不大时）；
- 三相电流不全为零时，总功率不应长期为零。

## 例子：没有归零处理，一次就毁掉一年的报表

表底满量程 100 000，乘变比 40。某天从 99 980 走到 30：

| 处理 | 差值 | 乘变比 40 | 后果 |
| --- | --- | --- | --- |
| 直接相减 | −99 950 | −3 998 000 kWh | 年度合计变成负数，马上会发现 |
| 负数当 0 | 0 | 0 | 悄悄少 2 000 kWh |
| 负数取绝对值 | 99 950 | +3 998 000 kWh | 多出 400 万度 |
| 加满量程 | 50 | 2 000 kWh | 正确 |

```python
v0, v1, full, ratio = 99_980, 30, 100_000, 40
print([(name, d * ratio) for name, d in
       (("相减", v1 - v0), ("当 0", max(0, v1 - v0)), ("绝对值", abs(v1 - v0)), ("加满量程", v1 - v0 + full))])
```

```output
[('相减', -3998000), ('当 0', 0), ('绝对值', 3998000), ('加满量程', 2000)]
```

「当 0」最危险，因为没人会发现。满量程取决于表：6 位整数是 1 000 000，UINT32 加 0.1 系数是 429 496 729.6，**必须从说明书确认，写进测点模型**，不能猜。

## 深化：修正必须可追溯

结算、节能量、碳排放都可能被审计。一条被改过的数据，要能回答：原来是多少，改成多少，谁改的，依据是什么。

```sql
CREATE TABLE correction (
  point_id   bigint, period_start timestamptz, period_end timestamptz,
  raw_kwh    double precision,           -- 原始计算值
  fixed_kwh  double precision NOT NULL,  -- 修正值
  reason     text NOT NULL,              -- 归零 / 换表 / 坏点 / 估算
  operator   text NOT NULL, created_at timestamptz DEFAULT now()
);
```

原则是**原始表只追加，不修改**；汇总时用「有修正取修正，没有取原始」。这样算法改进后可以全部重算，也能比较修正前后的差别。直接在原始表上 `UPDATE`，三个月后就没人说得清了。

## 常见坑

- **用固定阈值识别突跳**：500 对大车间正常，对照明就是异常。阈值按每个计量点的额定容量或历史分布定。
- **数据卡死当成停机**：网关一直重复上报缓存的旧值。看采集时刻是否更新，并比对功率和电量。
- **补数后没有标记**：估算值混进基线模型，模型学到的是自己编的数据。
- **只在展示时修正**：导出、接口、报表各用各的逻辑，三个地方三个数。修正应该在数据层做一次。

## 自测题

> [!QUESTION] 表底从 5 200 变成 40，满量程是 1 000 000，是归零吗？
> 不是。离满量程很远，不可能走完剩下的 99 万。应查换表记录或电表复位，不能加满量程。

> [!QUESTION] 缺了 4 小时数据，前后表底差 800 kWh，能不能每小时补 200？
> 总量是对的，但平均分摊会抹掉峰谷差别，影响分时电费和需量分析。有总表或历史同时段形状时，应按形状分摊，并标记为估算。

> [!QUESTION] 数据中断还没有恢复，报表今天就要出，怎么办？
> 用历史形状估算，明确标注估算部分和占比。恢复后用真实表底重算，并更新报表版本。

> [!QUESTION] 为什么不直接在原始数据上改？
> 改了就失去依据，无法审计，也无法在算法改进后重算。应保留原始值，修正另存一份，并写明原因和操作人。

> [!QUESTION] 功率显示 300 kW，表底却三小时没变，可能是什么问题？
> 电量寄存器地址或字节序读错；网关上报的是缓存值；或者表底单位太大，比如以 MWh 为单位且没有小数，走一个字要好几个小时。
