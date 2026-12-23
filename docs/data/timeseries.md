---
level: 进阶
tags: [时序数据库, 分区, 降采样, 迟到数据]
summary: 电表数据量有多大、怎么分区、降采样时该保留哪些字段，迟到数据来了怎么只重算受影响的部分。
---

# 时序存储：写入、分区与降采样

> [!ABSTRACT] 一句话版本
> - 先估算数据量，多数能源项目用 PostgreSQL 加分区就够，不必一上来就用集群。
> - 降采样要保留**可再聚合**的字段：累计量存首尾，瞬时量存平均、最大、最小、条数。
> - 数据会迟到、会修正，汇总任务必须能按时间段**重算**，结果可重复。

InfluxDB 的存储引擎、基数和 Java 写入方式见 [Java 笔记的时序数据库部分](https://hhb97.github.io/java-notes/#/db/influx-practice)，这里讲计量数据特有的问题。

## 一、先算数据量

```python
def estimate(meters, interval_s, bytes_per_row=120, years=3):
    per_day = meters * 86400 / interval_s
    return per_day, meters / interval_s, per_day * 365 * years * bytes_per_row / 1e9

for meters, interval in ((500, 60), (5000, 60), (5000, 1)):
    d, tps, gb = estimate(meters, interval)
    print(f"{meters} 块表 / {interval:>2}s：{d / 1e6:.2f} 百万行/天，平均 {tps:.0f} 行/秒，3 年约 {gb:,.0f} GB")
```

```output
500 块表 / 60s：0.72 百万行/天，平均 8 行/秒，3 年约 95 GB
5000 块表 / 60s：7.20 百万行/天，平均 83 行/秒，3 年约 946 GB
5000 块表 /  1s：432.00 百万行/天，平均 5000 行/秒，3 年约 56,765 GB
```

（按宽表估算，未压缩。）前两种规模，普通关系库加分区完全能应付。第三种才需要专门的时序库，而且应该先问：**真的需要每秒的数据存三年吗？**

| 选择 | 适合 |
| --- | --- |
| PostgreSQL 分区表 | 几千块表以内，业务数据和时序数据想放一起 |
| TimescaleDB | 同上，另外需要自动分区、压缩、连续聚合 |
| InfluxDB、TDengine、IoTDB | 写入量大、以时间范围查询为主 |
| ClickHouse | 大范围统计分析、宽表扫描 |

## 二、分区与主键

按时间分区，查询近一天只扫一个分区，删旧数据直接丢掉整个分区，不产生大量删除操作：

```sql
CREATE TABLE reading (
  point_id  bigint      NOT NULL,          -- 计量点，不是电表
  ts        timestamptz NOT NULL,          -- 采集时刻，带时区
  ep_imp    double precision,              -- 正向有功表底（一次侧，kWh）
  p         real,                          -- 有功功率 kW
  quality   smallint    NOT NULL DEFAULT 0,
  PRIMARY KEY (point_id, ts)               -- 既去重，又服务最常见的查询
) PARTITION BY RANGE (ts);
```

主键顺序是 `(point_id, ts)`：最常见的查询是「某块表一段时间」。如果写成 `(ts, point_id)`，查一块表一个月的数据，要扫过所有表的数据。

表底用 `double` 而不用 `float`：单精度只有约 7 位有效数字，表底到 1 000 万时，最小分辨率已经是 1 kWh，差分出来全是 0 或 1。

```python
import numpy as np
base = 12_345_678.0
print(np.float32(base + 0.4) - np.float32(base), round((base + 0.4) - base, 3))
```

```output
0.0 0.4
```

## 三、降采样保留什么

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：原始数据逐级降采样并设置不同保留期">
<rect class="b1" x="20" y="40" width="156" height="62" rx="8"/>
<text class="tb" x="98" y="61" text-anchor="middle" dominant-baseline="middle">原始数据</text>
<text class="ts" x="98" y="82" text-anchor="middle" dominant-baseline="middle">每分钟，保留 90 天</text>
<text class="ts" x="98" y="124" text-anchor="middle" dominant-baseline="middle">排查故障</text>
<line class="l" x1="176" y1="71" x2="208" y2="71" marker-end="url(#arr)"/>
<rect class="b2" x="208" y="40" width="156" height="62" rx="8"/>
<text class="tb" x="286" y="61" text-anchor="middle" dominant-baseline="middle">15 分钟</text>
<text class="ts" x="286" y="82" text-anchor="middle" dominant-baseline="middle">保留 3 年</text>
<text class="ts" x="286" y="124" text-anchor="middle" dominant-baseline="middle">需量、分时电费</text>
<line class="l" x1="364" y1="71" x2="396" y2="71" marker-end="url(#arr)"/>
<rect class="b3" x="396" y="40" width="156" height="62" rx="8"/>
<text class="tb" x="474" y="61" text-anchor="middle" dominant-baseline="middle">日</text>
<text class="ts" x="474" y="82" text-anchor="middle" dominant-baseline="middle">永久</text>
<text class="ts" x="474" y="124" text-anchor="middle" dominant-baseline="middle">同比、节能分析</text>
<line class="l" x1="552" y1="71" x2="584" y2="71" marker-end="url(#arr)"/>
<rect class="b5" x="584" y="40" width="156" height="62" rx="8"/>
<text class="tb" x="662" y="61" text-anchor="middle" dominant-baseline="middle">月</text>
<text class="ts" x="662" y="82" text-anchor="middle" dominant-baseline="middle">永久</text>
<text class="ts" x="662" y="124" text-anchor="middle" dominant-baseline="middle">账单、报告</text>
<text class="ta" x="380" y="166" text-anchor="middle" dominant-baseline="middle">累计量存「期初、期末表底」，瞬时量存「平均、最大、最小、条数」</text>
<text class="ts" x="380" y="196" text-anchor="middle" dominant-baseline="middle">这样上一级可以直接由下一级算出，不用回头扫原始数据</text>
</svg>
<figcaption>图 1：越往右越粗、存得越久</figcaption>
</figure>

判断标准是：**由细到粗能不能再算一次**。

| 字段 | 能否由 15 分钟汇总得到小时值 |
| --- | --- |
| 期初、期末表底 | 能：取第一个期初、最后一个期末 |
| 最大、最小 | 能：再取最大、最小 |
| 和 + 条数 | 能：分别相加，再相除得平均 |
| **只存平均值** | 不能：各段条数不同，平均的平均是错的 |
| 95% 分位数 | 不能：要保留原始数据或近似结构 |

```python
import pandas as pd
a = pd.Series([100.0] * 15)             # 第一段 15 条
b = pd.Series([400.0] * 3)              # 第二段只收到 3 条
print("平均的平均", (a.mean() + b.mean()) / 2, "| 按条数加权", (a.sum() + b.sum()) / (len(a) + len(b)))
```

```output
平均的平均 250.0 | 按条数加权 150.0
```

哪个对？两个都不完全对。第二段缺了 12 条数据，真实平均多半接近 250。所以平均功率最好用**电量差除以时间**，它不受采样条数影响：表底才是可靠的依据。

## 四、汇总要可重算

<figure class="fig">
<svg viewBox="0 0 760 190" class="dg" role="img" aria-label="图 2：迟到两小时的数据到达后，只重算受影响的小时和日汇总">
<rect class="b2" x="40" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="65" y="70" text-anchor="middle" dominant-baseline="middle">6:00</text>
<rect class="b2" x="96" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="121" y="70" text-anchor="middle" dominant-baseline="middle">7:00</text>
<rect class="b2" x="152" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="177" y="70" text-anchor="middle" dominant-baseline="middle">8:00</text>
<rect class="b2" x="208" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="233" y="70" text-anchor="middle" dominant-baseline="middle">9:00</text>
<rect class="b4" x="264" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="289" y="70" text-anchor="middle" dominant-baseline="middle">10:00</text>
<rect class="b4" x="320" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="345" y="70" text-anchor="middle" dominant-baseline="middle">11:00</text>
<rect class="b2" x="376" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="401" y="70" text-anchor="middle" dominant-baseline="middle">12:00</text>
<rect class="b2" x="432" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="457" y="70" text-anchor="middle" dominant-baseline="middle">13:00</text>
<rect class="b2" x="488" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="513" y="70" text-anchor="middle" dominant-baseline="middle">14:00</text>
<rect class="b2" x="544" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="569" y="70" text-anchor="middle" dominant-baseline="middle">15:00</text>
<rect class="b2" x="600" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="625" y="70" text-anchor="middle" dominant-baseline="middle">16:00</text>
<rect class="b2" x="656" y="50" width="50" height="40" rx="4"/>
<text class="ts" x="681" y="70" text-anchor="middle" dominant-baseline="middle">17:00</text>
<text class="ta" x="289" y="32" text-anchor="middle" dominant-baseline="middle">10:00～12:00 的数据 14:00 才补到</text>
<rect class="b3" x="40" y="124" width="666" height="36" rx="6"/>
<text class="t" x="373" y="142" text-anchor="middle" dominant-baseline="middle">当日汇总：标记为「待重算」</text>
<line class="l" x1="289" y1="90" x2="289" y2="124" marker-end="url(#arr)"/>
<line class="l" x1="345" y1="90" x2="345" y2="124" marker-end="url(#arr)"/>
<text class="ts" x="380" y="178" text-anchor="middle" dominant-baseline="middle">其他小时不动</text>
</svg>
<figcaption>图 2：迟到数据只弄脏它碰到的时段</figcaption>
</figure>

汇总任务的写法决定了它能不能重复执行：

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE reading (pid INT, ts INT, ep REAL, PRIMARY KEY (pid, ts));
CREATE TABLE hourly (pid INT, hour INT, ep_first REAL, ep_last REAL, cnt INT, PRIMARY KEY (pid, hour));
""")

def rebuild(pid, hour):
    """由明细重算某一小时：取整点表底，跑多少次结果都一样"""
    lo, hi = hour * 3600, (hour + 1) * 3600
    first, last, cnt = db.execute(
        "SELECT MIN(ep), MAX(ep), COUNT(*) FROM reading WHERE pid=? AND ts BETWEEN ? AND ?", (pid, lo, hi)).fetchone()
    if cnt:
        db.execute("INSERT INTO hourly VALUES (?,?,?,?,?) ON CONFLICT DO UPDATE SET "
                   "ep_first=excluded.ep_first, ep_last=excluded.ep_last, cnt=excluded.cnt", (pid, hour, first, last, cnt))

def ingest(rows):
    db.executemany("INSERT INTO reading VALUES (1,?,?) ON CONFLICT DO UPDATE SET ep=excluded.ep", rows)
    dirty = {h for ts, _ in rows for h in (ts // 3600, (ts - 1) // 3600) if h >= 0}   # 整点数据影响前后两小时
    for h in sorted(dirty):
        rebuild(1, h)
    return sorted(dirty)

ingest([(0, 100.0), (1800, 110.0)])
print(db.execute("SELECT hour, ep_last - ep_first, cnt FROM hourly").fetchall())
print("迟到数据影响", ingest([(3600, 125.0), (5400, 140.0), (7200, 150.0)]))
print(db.execute("SELECT hour, ep_last - ep_first, cnt FROM hourly WHERE hour < 2").fetchall())
```

```output
[(0, 10.0, 2)]
迟到数据影响 [0, 1, 2]
[(0, 25.0, 3), (1, 25.0, 3)]
```

关键设计：

- 每条数据到达时，记下它影响了哪些小时（「脏」时段），由任务去重算；
- **整点那条数据同时属于两个小时**：上一小时的期末，下一小时的期初，两边都要重算；
- 用「重算并覆盖」，不用「在原来基础上累加」。累加一旦重复执行就错，而且永远查不出来。

## 例子：为什么日电量不等于 24 个小时电量之和

有人用「小时内最后一条 − 第一条」计算小时电量：

```python
ts = list(range(0, 7201, 900))                             # 每 15 分钟一条，共 2 小时
ep = [100 + 5 * i for i in range(len(ts))]                 # 每 15 分钟用 5 kWh

def hour_wrong(h):
    v = [e for t, e in zip(ts, ep) if h * 3600 <= t < (h + 1) * 3600]
    return v[-1] - v[0]

def hour_right(h):
    at = dict(zip(ts, ep))
    return at[(h + 1) * 3600] - at[h * 3600]

print("每小时", [hour_wrong(h) for h in (0, 1)], "合计", sum(hour_wrong(h) for h in (0, 1)))
print("每小时", [hour_right(h) for h in (0, 1)], "合计", sum(hour_right(h) for h in (0, 1)), "总差", ep[-1] - ep[0])
```

```output
每小时 [15, 15] 合计 30
每小时 [20, 20] 合计 40 总差 40
```

| 小时 | 用到的表底 | 结果 |
| --- | --- | --- |
| 错误算法 | 00:00、00:15、00:30、00:45 | 只覆盖 45 分钟，少了 15 分钟 |
| 正确算法 | 00:00 与 **01:00** | 完整 60 分钟 |

少掉的比例等于「采样间隔 ÷ 统计周期」：每 15 分钟采一次，小时电量系统性地少 25%；每分钟采一次，少 1.7%，不明显，但一年下来就是 6 天的用电量。**相邻两段必须共用同一个边界表底。**

## 深化：连续聚合与实时查询

TimescaleDB 的连续聚合、ClickHouse 的物化视图可以自动维护汇总表。使用前确认两件事：迟到数据进来后，多久以内的历史会被刷新；当前这个还没结束的小时怎么展示。

常见的展示方式是「已完成时段读汇总表，当前时段读明细」，两者拼接。页面要标明当前时段未结束，否则用户会以为用电量突然下降。

冷数据的处理顺序：先压缩（时序数据通常能压到原来的十分之一左右），再转存到对象存储的 Parquet 文件，最后才考虑删除。原始数据删除前，要确认没有未决的结算争议，结算相关数据的保存年限以合同和当地要求为准。

## 常见坑

- **时间存成本地时间且不带时区**：跨时区项目无法合并，有夏令时的地区每年会重复或缺少一小时。
- **日汇总按 UTC 切天**：北京时间的一天从 UTC 16:00 开始，切错会把 8 小时算到前一天。
- **每收到一条就更新所有汇总**：写入放大严重，用脏时段批量处理。
- **标签里放数值或时间**：时序库的基数会爆炸。

## 自测题

> [!QUESTION] 2000 块表、每 30 秒一条，平均每秒写多少行？需要时序数据库集群吗？
> 2000 ÷ 30 ≈ 67 行/秒，一天约 576 万行。单机关系库加分区就能应付，不需要集群。

> [!QUESTION] 只存每 15 分钟的平均功率，能准确算出每小时最大功率吗？
> 不能。平均掉的峰值找不回来，必须另外保存最大值。

> [!QUESTION] 整点的一条数据迟到了，要重算哪几个小时？
> 两个。它既是上一小时的期末表底，也是下一小时的期初表底。

> [!QUESTION] 为什么汇总不能用「旧值 + 新增量」的方式更新？
> 任务重试、数据重发都会让同一增量加两次，结果偏大且无法发现。由明细重算并覆盖，执行多少次结果都一样。

> [!QUESTION] 小时电量之和总是比日电量少约 1.7%，可能是什么原因？
> 每分钟采一次，用小时内末条减首条，漏掉了每小时最后一分钟，1 ÷ 60 ≈ 1.7%。应使用相邻两个整点的表底相减。
