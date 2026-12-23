---
level: 进阶
tags: [MQTT, 主题设计, 幂等, 报文格式]
summary: 计量数据用 MQTT 上云时，主题怎么分层、报文放哪些字段、QoS 选几，以及怎样让重复和乱序都不影响结果。
---

# 计量数据上云：主题、报文与幂等

> [!ABSTRACT] 一句话版本
> - 主题里放**路由信息**（哪个厂、哪个网关、什么类型），数值放报文里。
> - 周期数据用 QoS 1 加业务主键去重；不要指望 QoS 2 解决业务重复。
> - 每条数据必须带**采集时刻**，平台不能用收到的时间代替。

MQTT 协议本身（报文、QoS 状态机、会话、5.0 特性）在 [Java 笔记的物联网部分](https://hhb97.github.io/java-notes/#/iot/mqtt)有完整讲解，这里只讲计量场景的取舍。

## 一、主题怎么分

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：按「地点、设备、数据类型」设计的主题树">
<rect class="b1" x="20" y="96" width="110" height="40" rx="6"/>
<text class="tm" x="75" y="116" text-anchor="middle" dominant-baseline="middle">energy/v1</text>
<rect class="b2" x="180" y="50" width="110" height="36" rx="6"/>
<text class="tm" x="235" y="68" text-anchor="middle" dominant-baseline="middle">plant-a</text>
<line class="l" x1="130" y1="116" x2="180" y2="68" marker-end="url(#arr)"/>
<rect class="b3" x="340" y="24" width="90" height="32" rx="6"/>
<text class="tm" x="385" y="40" text-anchor="middle" dominant-baseline="middle">gw01</text>
<line class="l" x1="290" y1="68" x2="340" y2="40" marker-end="url(#arr)"/>
<rect class="b3" x="340" y="82" width="90" height="32" rx="6"/>
<text class="tm" x="385" y="98" text-anchor="middle" dominant-baseline="middle">gw02</text>
<line class="l" x1="290" y1="68" x2="340" y2="98" marker-end="url(#arr)"/>
<rect class="b2" x="180" y="160" width="110" height="36" rx="6"/>
<text class="tm" x="235" y="178" text-anchor="middle" dominant-baseline="middle">plant-b</text>
<line class="l" x1="130" y1="116" x2="180" y2="178" marker-end="url(#arr)"/>
<rect class="b3" x="340" y="160" width="90" height="32" rx="6"/>
<text class="tm" x="385" y="176" text-anchor="middle" dominant-baseline="middle">gw07</text>
<line class="l" x1="290" y1="178" x2="340" y2="176" marker-end="url(#arr)"/>
<rect class="b" x="500" y="20" width="240" height="36" rx="6"/>
<text class="t" x="620" y="38" text-anchor="middle" dominant-baseline="middle">telemetry　周期数据</text>
<line class="ld" x1="430" y1="40" x2="500" y2="38" marker-end="url(#arr)"/>
<rect class="b" x="500" y="68" width="240" height="36" rx="6"/>
<text class="t" x="620" y="86" text-anchor="middle" dominant-baseline="middle">event　告警与暂降</text>
<line class="ld" x1="430" y1="40" x2="500" y2="86" marker-end="url(#arr)"/>
<rect class="b" x="500" y="116" width="240" height="36" rx="6"/>
<text class="t" x="620" y="134" text-anchor="middle" dominant-baseline="middle">status　在线状态（保留）</text>
<line class="ld" x1="430" y1="40" x2="500" y2="134" marker-end="url(#arr)"/>
<rect class="b" x="500" y="164" width="240" height="36" rx="6"/>
<text class="t" x="620" y="182" text-anchor="middle" dominant-baseline="middle">cmd / ack　下行与回执</text>
<line class="ld" x1="430" y1="40" x2="500" y2="182" marker-end="url(#arr)"/>
<text class="ta" x="215" y="216" text-anchor="middle" dominant-baseline="middle">订阅某厂全部数据：energy/v1/plant-a/#</text>
</svg>
<figcaption>图 1：按「谁需要订阅什么」来分层</figcaption>
</figure>

| 设计 | 评价 |
| --- | --- |
| `energy/v1/plant-a/gw01/telemetry` | 推荐。能按厂、按网关订阅和授权 |
| `gw01/M1/voltage/A` | 每个测点一个主题，数量爆炸，一次采集拆成几十条消息 |
| `data` | 所有数据一个主题，无法按厂授权，谁都能看到全部 |

带上 `v1`：以后报文格式变了，新旧网关可以并存一段时间。

权限要按主题收紧：网关只能发布自己的 `…/gw01/telemetry`，只能订阅自己的 `…/gw01/cmd`。所有网关共用一个账号，等于任何一台被攻破，就能给全部设备下命令。

## 二、报文放什么

```python
import json

message = {
    "v": 1,
    "seq": 81,                                  # 网关自增序号，用来发现丢失
    "ts": 1796090400,                           # 采集时刻，UTC 秒
    "data": [
        {"m": "M1", "ep": 52420.0, "p": 960.0, "q": 0},
        {"m": "M2", "ep": 18300.5, "p": 210.2, "q": 0},
    ],
}
text = json.dumps(message, separators=(",", ":"))
print(len(text), "字节")
```

```output
121 字节
```

几条经验：

- **上传表底，不上传用电量**。表底丢一条，下一条还能算出总量；用电量丢一条就永远少一段。
- 时间用 UTC 时间戳，或带时区的 ISO 字符串，不要传 `2026-12-01 10:00` 这种没有时区的。
- 每个值带质量标记 `q`。
- **变比不要由平台猜**：约定上传一次侧值，或者把变比随配置上报。
- 一条消息放同一时刻的多块表，比每块表一条省很多。

```python
def daily_mb(meters, interval_s, per_meter=45, header=60, batch=1, overhead=60):
    """粗算每天流量：batch 块表合成一条，overhead 是 TCP/TLS/MQTT 开销"""
    msgs = 86400 / interval_s * meters / batch
    return msgs * (header + per_meter * batch + overhead) / 1e6

print(f"200 块表、每分钟：单表一条 {daily_mb(200, 60):.0f} MB/天，50 块一批 {daily_mb(200, 60, batch=50):.0f} MB/天")
```

```output
200 块表、每分钟：单表一条 48 MB/天，50 块一批 14 MB/天
```

用 4G 流量卡时，这就是每月 1.4 GB 与 0.4 GB 的差别。

## 三、QoS 怎么选

| 数据 | QoS | 理由 |
| --- | --- | --- |
| 秒级实时功率（只用于展示） | 0 | 丢一个点无所谓，下一秒就来 |
| 表底、需量、告警 | 1 | 不能丢，重复由平台处理 |
| 控制命令 | 1 + 命令号 + 有效期 | 设备按命令号去重，过期命令不执行 |

不推荐用 QoS 2 来「避免重复」。它只保证**一段连接**内不重复（网关到 Broker，或 Broker 到平台），网关断电重启后重发、平台消费到一半崩溃重来，仍然会重复。业务去重无论如何都要做，做了之后 QoS 1 就够了。

## 四、平台侧：幂等与乱序

<figure class="fig">
<svg viewBox="0 0 760 200" class="dg" role="img" aria-label="图 2：QoS 1 重发造成重复，由平台按业务主键去重">
<rect class="b1" x="60" y="14" width="120" height="34" rx="6"/>
<text class="tb" x="120" y="31" text-anchor="middle" dominant-baseline="middle">网关</text>
<line class="ld" x1="120" y1="48" x2="120" y2="190"/>
<rect class="b1" x="300" y="14" width="120" height="34" rx="6"/>
<text class="tb" x="360" y="31" text-anchor="middle" dominant-baseline="middle">Broker</text>
<line class="ld" x1="360" y1="48" x2="360" y2="190"/>
<rect class="b1" x="540" y="14" width="120" height="34" rx="6"/>
<text class="tb" x="600" y="31" text-anchor="middle" dominant-baseline="middle">平台</text>
<line class="ld" x1="600" y1="48" x2="600" y2="190"/>
<line class="l" x1="120" y1="70" x2="360" y2="70" marker-end="url(#arr)"/>
<text class="ts" x="240" y="61" text-anchor="middle" dominant-baseline="middle">第 1 次：seq=81</text>
<line class="ld" x1="360" y1="96" x2="120" y2="96" marker-end="url(#arr)"/>
<text class="ts" x="240" y="87" text-anchor="middle" dominant-baseline="middle">确认丢失 ✕</text>
<line class="l" x1="120" y1="128" x2="360" y2="128" marker-end="url(#arr)"/>
<text class="ts" x="240" y="119" text-anchor="middle" dominant-baseline="middle">重发：seq=81</text>
<line class="l" x1="360" y1="82" x2="600" y2="82" marker-end="url(#arr)"/>
<text class="ts" x="480" y="73" text-anchor="middle" dominant-baseline="middle">写入</text>
<line class="l" x1="360" y1="140" x2="600" y2="140" marker-end="url(#arr)"/>
<text class="ts" x="480" y="131" text-anchor="middle" dominant-baseline="middle">再写一次，主键相同，覆盖</text>
<text class="ta" x="690" y="140" text-anchor="middle" dominant-baseline="middle">结果仍是一行</text>
</svg>
<figcaption>图 2：重复发生在任何一段，最后由主键兜底</figcaption>
</figure>

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE reading (meter TEXT, ts INT, ep REAL, PRIMARY KEY (meter, ts))")
db.execute("CREATE TABLE latest (meter TEXT PRIMARY KEY, ts INT, ep REAL)")

def consume(msg):
    with db:                                                 # 明细和最新值在同一个事务里
        for d in msg["data"]:
            row = (d["m"], msg["ts"], d["ep"])
            db.execute("INSERT INTO reading VALUES (?,?,?) ON CONFLICT DO UPDATE SET ep = excluded.ep", row)
            db.execute("""INSERT INTO latest VALUES (?,?,?)
                          ON CONFLICT (meter) DO UPDATE SET ts = excluded.ts, ep = excluded.ep
                          WHERE excluded.ts > latest.ts""", row)    # 旧数据不能覆盖新数据

def msg(seq, ts, ep): return {"seq": seq, "ts": ts, "data": [{"m": "M1", "ep": ep}]}
for m in (msg(1, 100, 10.0), msg(3, 300, 30.0), msg(2, 200, 20.0), msg(3, 300, 30.0)):  # 乱序 + 重复
    consume(m)
print(db.execute("SELECT ts, ep FROM reading ORDER BY ts").fetchall())
print(db.execute("SELECT * FROM latest").fetchall())
```

```output
[(100, 10.0), (200, 20.0), (300, 30.0)]
[('M1', 300, 30.0)]
```

`WHERE excluded.ts > latest.ts` 这一句很容易漏。没有它，断网补传时，页面上的「当前功率」会变成两小时前的值，还会一条条往前滚。

## 例子：用序号发现丢数据

QoS 1 也可能丢：网关队列溢出、Broker 的离线队列有上限、平台消费失败后跳过。靠序号能发现：

```python
def check_gaps(seqs):
    seen, gaps, last = set(), [], None
    for s in seqs:
        if s in seen: continue                               # 重复
        seen.add(s)
    ordered = sorted(seen)
    for a, b in zip(ordered, ordered[1:]):
        if b - a > 1: gaps.append((a + 1, b - 1))
    return gaps

print(check_gaps([1, 2, 3, 3, 5, 4, 9, 10]))
```

```output
[(6, 8)]
```

| 收到 | 判断 |
| --- | --- |
| 3 出现两次 | 重复，忽略 |
| 5 先于 4 | 乱序，不算丢失 |
| 6～8 没出现 | 真正缺失，需要向网关请求重传 |

判断缺失要留等待时间：刚收到 5 时就断定 4 丢了是错的。一般等几分钟，仍未到才认定缺失，并下发「重传 6～8」的命令。

网关重启后序号可能从 1 重新开始，所以序号要持久化，或者报文里再加一个「启动次数」。

## 深化：在线状态不要只靠遗嘱

用遗嘱消息加保留消息，可以让平台知道网关是否在线：连接时发布保留的 `online`，遗嘱设为保留的 `offline`。但有两个盲区：

1. 遗嘱要等 Broker 发现连接断了才发布，默认要 1.5 倍心跳时间，心跳 60 秒就是 90 秒后。
2. 网关在线，不代表电表在线，也不代表采集程序在工作。

所以真正的健康判断应该看**数据新鲜度**：当前时间减去每块表最近一条数据的采集时刻，超过 3 个采集周期就告警。它同时覆盖了断网、死机、总线故障、表断电等所有情况，一条规则就够。

## 常见坑

- **用收到的时间当采集时间**：断网补传的两小时数据全部挤在恢复那一刻，曲线出现一根尖峰。
- **clientId 重复**：两台网关用同一个 ID，会互相把对方踢下线，表现为反复上下线。
- **控制命令设成保留消息**：设备每次重连都会再执行一遍。
- **一个平台消费者处理所有数据**：用共享订阅水平扩展；同一网关的数据可能分到不同消费者，所以前面的乱序处理是必需的。
- **没有限制报文大小**：网关把整天数据拼成一条发送，超过 Broker 上限后连接直接被断开，然后无限重连。

## 自测题

> [!QUESTION] 为什么上传表底而不是每分钟用电量？
> 表底是累计值，丢失几条不影响总量，重复几条也无害。用电量是增量，丢一条就少一段，重复一条就多一段。

> [!QUESTION] 用了 QoS 2，平台还需要去重吗？
> 需要。QoS 2 只保证一段连接上的一次交付。网关重启后从本地队列重发、平台处理完但没提交消费进度，都会在业务层产生重复。

> [!QUESTION] 补传数据导致「当前功率」倒退，怎么改？
> 更新最新值时加条件：只有新数据的采集时刻晚于已存的才覆盖。历史明细照常写入。

> [!QUESTION] 序号收到 1、2、5，应该立刻报警缺失 3 和 4 吗？
> 不应该，可能只是乱序。等一段时间，或者等到补传窗口过去仍未收到，再认定缺失并请求重传。

> [!QUESTION] 网关显示在线，但某块表一小时没数据，监控应该怎么设计？
> 按每块表的数据新鲜度告警，而不是只看网关连接状态。表断电、总线断线、地址冲突都会造成网关在线但表无数据。
