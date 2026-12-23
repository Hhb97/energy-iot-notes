---
level: 进阶
tags: [边缘网关, 断点续传, 本地缓存, 对时]
summary: 网关怎么安排轮询、怎么在断网时不丢数据、恢复后怎么补传而不冲垮平台，以及时间对齐为什么重要。
---

# 边缘网关：轮询、缓存与补传

> [!ABSTRACT] 一句话版本
> - 采集和上传必须解耦：先写本地磁盘，再上传，**收到确认才删除**。
> - 这样得到的是「至少一次」，重复不可避免，所以平台写入要幂等。
> - 所有表在同一时刻采样、网关时钟准确，数据之间才能相加相减。

## 一、为什么需要网关

电表只会应答，不会主动说话，也不会讲 HTTPS。网关负责四件事：按计划轮询、统一成标准格式、断网时存着、安全地传上去。

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：边缘网关的内部结构：采集、本地缓存、上传三部分互相独立">
<rect class="bg" x="200" y="16" width="400" height="196" rx="10"/>
<text class="tb" x="216" y="34" dominant-baseline="middle">边缘网关</text>
<rect class="b" x="20" y="80" width="120" height="60" rx="8"/>
<text class="tb" x="80" y="100" text-anchor="middle" dominant-baseline="middle">电表 × N</text>
<text class="ts" x="80" y="121" text-anchor="middle" dominant-baseline="middle">485 总线</text>
<rect class="b1" x="220" y="80" width="100" height="60" rx="8"/>
<text class="tb" x="270" y="100" text-anchor="middle" dominant-baseline="middle">采集</text>
<text class="ts" x="270" y="121" text-anchor="middle" dominant-baseline="middle">按计划轮询</text>
<rect class="b3" x="350" y="80" width="110" height="60" rx="8"/>
<text class="tb" x="405" y="100" text-anchor="middle" dominant-baseline="middle">本地队列</text>
<text class="ts" x="405" y="121" text-anchor="middle" dominant-baseline="middle">SQLite 落盘</text>
<rect class="b1" x="490" y="80" width="96" height="60" rx="8"/>
<text class="tb" x="538" y="100" text-anchor="middle" dominant-baseline="middle">上传</text>
<text class="ts" x="538" y="121" text-anchor="middle" dominant-baseline="middle">收到确认再删</text>
<rect class="b2" x="640" y="80" width="104" height="60" rx="8"/>
<text class="tb" x="692" y="100" text-anchor="middle" dominant-baseline="middle">平台</text>
<text class="ts" x="692" y="121" text-anchor="middle" dominant-baseline="middle">幂等写入</text>
<line class="l" x1="140" y1="102" x2="220" y2="102" marker-end="url(#arr)"/>
<line class="l" x1="320" y1="102" x2="350" y2="102" marker-end="url(#arr)"/>
<line class="l" x1="460" y1="102" x2="490" y2="102" marker-end="url(#arr)"/>
<line class="l" x1="586" y1="102" x2="640" y2="102" marker-end="url(#arr)"/>
<line class="ld" x1="640" y1="124" x2="586" y2="124" marker-end="url(#arr)"/>
<text class="ts" x="613" y="142" text-anchor="middle" dominant-baseline="middle">确认</text>
<text class="ta" x="400" y="180" text-anchor="middle" dominant-baseline="middle">断网时：采集照常写队列，上传暂停；恢复后先补旧的</text>
</svg>
<figcaption>图 1：中间那块落盘的队列，是不丢数据的关键</figcaption>
</figure>

三部分要能独立失败：平台挂了，采集不能停；一条总线卡住，其他总线照常。

## 二、本地队列

用 SQLite 就够，一个文件，掉电安全：

```python
import json, sqlite3

class Outbox:
    def __init__(self, path=":memory:", limit=100_000):
        self.db = sqlite3.connect(path)
        self.limit = limit
        self.db.execute("CREATE TABLE IF NOT EXISTS q (id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL)")

    def put(self, record: dict):
        with self.db:                                    # 一个事务：要么全成，要么全不成
            self.db.execute("INSERT INTO q (body) VALUES (?)", (json.dumps(record),))
            self.db.execute("DELETE FROM q WHERE id <= (SELECT MAX(id) FROM q) - ?", (self.limit,))

    def flush(self, send, batch=50) -> int:
        """按批上传，成功才删除；失败就停，下次再来"""
        done = 0
        while rows := self.db.execute("SELECT id, body FROM q ORDER BY id LIMIT ?", (batch,)).fetchall():
            if not send([json.loads(b) for _, b in rows]):
                break
            with self.db:
                self.db.execute("DELETE FROM q WHERE id <= ?", (rows[-1][0],))
            done += len(rows)
        return done

    def __len__(self): return self.db.execute("SELECT COUNT(*) FROM q").fetchone()[0]

box = Outbox()
for i in range(120):
    box.put({"meter": "M1", "ts": i * 60, "total": 1000 + i})
print("断网：", box.flush(lambda rows: False), "条已传，积压", len(box))

received = []
print("恢复：", box.flush(lambda rows: received.extend(rows) or True), "条已传，积压", len(box))
```

```output
断网： 0 条已传，积压 120
恢复： 120 条已传，积压 0
```

`limit` 是必须的：断网一个月，不能把磁盘写满让整个网关死机。满了丢最旧的，并且要告警。因为存的是**表底**，丢掉中间一段只损失分布细节，总电量仍然正确。

## 三、补传要限速

<figure class="fig">
<svg viewBox="0 0 760 210" class="dg" role="img" aria-label="图 2：断网两小时后的补传过程，实时数据优先，历史数据限速补齐">
<line class="l" x1="50" y1="170" x2="730" y2="170" marker-end="url(#arr)"/>
<rect class="b2" x="50" y="120" width="200" height="40"/>
<text class="t" x="150" y="140" text-anchor="middle" dominant-baseline="middle">正常：每分钟 1 批</text>
<rect class="b4" x="250" y="120" width="180" height="40"/>
<text class="t" x="340" y="140" text-anchor="middle" dominant-baseline="middle">断网：积压 120 批</text>
<rect class="b3" x="430" y="120" width="130" height="40"/>
<text class="t" x="495" y="140" text-anchor="middle" dominant-baseline="middle">补传：每分钟 11 批</text>
<rect class="b2" x="560" y="120" width="160" height="40"/>
<text class="t" x="640" y="140" text-anchor="middle" dominant-baseline="middle">恢复正常</text>
<polyline class="la" points="50,100 250,100 430,30 560,100 720,100"/>
<text class="ts" x="440" y="20" dominant-baseline="middle">积压最多 120 批</text>
<text class="ts" x="250" y="186" text-anchor="middle" dominant-baseline="middle">10:00</text>
<text class="ts" x="430" y="186" text-anchor="middle" dominant-baseline="middle">12:00</text>
<text class="ts" x="560" y="186" text-anchor="middle" dominant-baseline="middle">12:12</text>
<text class="ta" x="100" y="86" text-anchor="middle" dominant-baseline="middle">队列长度</text>
</svg>
<figcaption>图 2：恢复后实时数据照常，积压部分限速补齐</figcaption>
</figure>

断网恢复后，积压数据一口气发出去，可能冲垮平台；几百个网关同时恢复，情况更糟。规则：

1. **实时数据优先**，历史数据用剩余的带宽补；
2. 补传速率设上限，例如正常速率的 10 倍；
3. 恢复后随机等几秒到几分钟再开始，避免所有网关一起冲。

```python
def backfill_minutes(outage_min, live_rate=1, extra_rate=10):
    """断网 outage_min 分钟，除实时外每分钟额外补 extra_rate 批，多久补完"""
    return outage_min * live_rate / extra_rate

print(backfill_minutes(120), "分钟；断网 3 天：", backfill_minutes(3 * 1440) / 60, "小时")
```

```output
12.0 分钟；断网 3 天： 7.2 小时
```

平台侧要能接受**迟到数据**：按采集时刻入库，并重新计算受影响时段的汇总，见[时序存储](#/data/timeseries)。

## 四、时间对齐

总表 10:00:00 采，分表因为轮询排队，10:00:40 才采到。负载 600 kW 时，40 秒就是 6.7 kWh 的差别，15 分钟总分差凭空多出 4%。

做法有三种，从好到差：

1. 使用电表自身的**定时冻结**功能，整点由表内部存下来，网关什么时候读都行；
2. 发广播冻结命令，所有表同一瞬间锁存，再逐个读取；
3. 尽量缩短一轮的时间，并记录每个值的真实采集时刻，由平台插值到整点。

```python
def align(points, target):
    """points: [(时刻秒, 表底)]，线性插值到目标时刻"""
    for (t0, v0), (t1, v1) in zip(points, points[1:]):
        if t0 <= target <= t1:
            return v0 + (v1 - v0) * (target - t0) / (t1 - t0)
    raise ValueError("目标时刻不在数据范围内")

meter = [(40, 500.0), (940, 650.0), (1840, 806.0)]        # 每次都晚 40 秒
print(round(align(meter, 900), 2))
```

```output
643.33
```

网关时钟用 NTP 校准。没有网络的现场要用带电池的硬件时钟，重启后时间跳回 1970 年是真实发生过的事故：数据全部写到了几十年前，页面上看就是「没有数据」。上传前应校验时间，早于出厂日期或晚于当前时间的，先不发，等对时成功。

## 例子：发送成功、确认丢失

网关发出一批数据，平台写入成功，但确认消息在回程中丢了。网关以为失败，下次重发：

```python
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE naive (meter TEXT, ts INT, total REAL)")
db.execute("CREATE TABLE safe (meter TEXT, ts INT, total REAL, PRIMARY KEY (meter, ts))")

def platform(rows, ack_lost):
    db.executemany("INSERT INTO naive VALUES (:meter, :ts, :total)", rows)
    db.executemany("INSERT INTO safe VALUES (:meter, :ts, :total) "
                   "ON CONFLICT (meter, ts) DO UPDATE SET total = excluded.total", rows)
    return not ack_lost

box = Outbox()
for i in range(3):
    box.put({"meter": "M1", "ts": i, "total": 100 + i})
box.flush(lambda rows: platform(rows, ack_lost=True))       # 平台已写入，网关不知道
box.flush(lambda rows: platform(rows, ack_lost=False))      # 重发
print("普通插入", db.execute("SELECT COUNT(*) FROM naive").fetchone()[0], "行；",
      "主键去重", db.execute("SELECT COUNT(*) FROM safe").fetchone()[0], "行")
```

```output
普通插入 6 行； 主键去重 3 行
```

| 步骤 | 网关队列 | naive 表 | safe 表 |
| --- | --- | --- | --- |
| 第一次发送，平台写入 | 3 条（未收到确认，不删） | 3 | 3 |
| 确认丢失 | 3 条 | 3 | 3 |
| 重发 | 收到确认，清空 | **6** | 3 |

反过来，如果网关「发出就删」，确认丢失没事，但请求丢失就永远丢数据。**至少一次加幂等写入**，是最简单可靠的组合。主键是「表号 + 采集时刻」，不是自增 ID，也不是到达时间。

## 深化：远程运维

网关部署出去就是几百上千台，之后的成本主要在运维：

- **看门狗**：程序卡死时自动重启。只检测进程存在不够，要检测「最近一分钟有没有成功采集」。
- **配置远程下发**：点表、周期、变比由平台下发并带版本号；应用失败要能回退到上一版。
- **升级要灰度**：先升 1%，观察一天。固件要校验签名，升级中断电不能变砖。
- **网关只主动向外连接**，不开放入站端口；每台使用独立的凭证，丢失一台可以单独吊销。
- **自身状态也上报**：磁盘剩余、队列长度、每块表的通信成功率。队列持续增长是断网或平台变慢的最早信号。

## 常见坑

- **队列放在内存里**：断电就没了，而断网往往就是因为断电。
- **SD 卡频繁写入**：几个月就写坏。用工业级存储，批量提交，减少写入次数。
- **采集和上传写在一个循环里**：上传超时 30 秒，这 30 秒就漏采。
- **补传数据触发告警**：恢复后补上来的历史越限数据，不应该在半夜发短信。按采集时刻判断是否过期。

## 自测题

> [!QUESTION] 为什么上传成功后才能删本地数据，这样会带来什么问题？
> 先删后发，发送失败就丢数据。先发后删，确认丢失时会重发，造成重复。重复可以靠平台主键去重解决，丢失无法补救，所以选后者。

> [!QUESTION] 队列满了，应该丢新的还是丢旧的？
> 对表底数据，一般丢最旧的，保留最新状态，总电量仍可由表底差得到。对告警和事件则相反，应单独存放并保留更久。

> [!QUESTION] 负载 900 kW，总表和分表采样差 30 秒，15 分钟电量会差多少？
> 900 × 30 ÷ 3600 = 7.5 kWh，占 15 分钟 225 kWh 的 3.3%。如果每次都差同样的时间，且负载稳定，误差会抵消；负载变化时就会显现。

> [!QUESTION] 500 个网关同时断网 1 小时后恢复，平台要注意什么？
> 同时补传会形成流量高峰。要让网关随机延迟开始、限制补传速率，平台侧用消息队列缓冲，并优先处理实时数据。
