---
level: 进阶
tags: [Modbus, 寄存器, 字节序, 轮询]
summary: 拿到一份寄存器表之后怎么读对：地址偏移、四种字节序、缩放系数、批量读取和轮询时间估算。
---

# 读懂电表寄存器：Modbus 实战

> [!ABSTRACT] 一句话版本
> - Modbus 只负责搬运 16 位寄存器，**数值怎么解释全靠说明书**：地址、类型、字节序、系数。
> - 读到的数离谱，先换字节序，再查地址是否差 1。
> - 一个 32 位数必须在**同一次请求**里读完；相邻测点要合并读取。

帧格式、CRC 和从站实现见[嵌入式笔记的 Modbus RTU](https://hhb97.github.io/embedded-notes/#/periph/modbus)，这里只讲接电表时怎么用。

## 一、一份寄存器表怎么看

| 名称 | 地址 | 类型 | 系数 | 单位 | 功能码 |
| --- | --- | --- | --- | --- | --- |
| A 相电压 | 40001 | FLOAT32 | 1 | V | 03 |
| 功率因数 | 40021 | INT16 | 0.001 | | 03 |
| 正向有功电量 | 40061 | UINT32 | 0.1 | kWh | 03 |

三个必须先确认的问题：

1. **地址从 0 还是从 1 开始**。`40001` 是传统写法，4 表示保持寄存器，`0001` 是第一个，实际发送的地址是 **0**。有的说明书直接给十六进制的协议地址，那就不用减 1。
2. **一次侧还是二次侧**。电量有没有乘过变比，见[互感器](#/metering/ct)。
3. **系数是乘还是除**。「系数 10」有的表示乘 10，有的表示放大了 10 倍，要除回来。

## 二、字节序：同样四个字节，四种读法

<figure class="fig">
<svg viewBox="0 0 760 230" class="dg" role="img" aria-label="图 1：同样四个字节按四种字节序解释得到的浮点数">
<text class="t" x="20" y="40" dominant-baseline="middle">线上收到</text>
<rect class="b1" x="110" y="24" width="54" height="32"/>
<text class="tm" x="137" y="40" text-anchor="middle" dominant-baseline="middle">43</text>
<rect class="b1" x="164" y="24" width="54" height="32"/>
<text class="tm" x="191" y="40" text-anchor="middle" dominant-baseline="middle">66</text>
<rect class="b3" x="218" y="24" width="54" height="32"/>
<text class="tm" x="245" y="40" text-anchor="middle" dominant-baseline="middle">80</text>
<rect class="b3" x="272" y="24" width="54" height="32"/>
<text class="tm" x="299" y="40" text-anchor="middle" dominant-baseline="middle">00</text>
<text class="ts" x="164" y="68" text-anchor="middle" dominant-baseline="middle">寄存器 1</text>
<text class="ts" x="272" y="68" text-anchor="middle" dominant-baseline="middle">寄存器 2</text>
<text class="tb" x="60" y="105" text-anchor="middle" dominant-baseline="middle">ABCD</text>
<rect class="b" x="110" y="92" width="54" height="26"/>
<text class="tm" x="137" y="105" text-anchor="middle" dominant-baseline="middle">43</text>
<rect class="b" x="164" y="92" width="54" height="26"/>
<text class="tm" x="191" y="105" text-anchor="middle" dominant-baseline="middle">66</text>
<rect class="b" x="218" y="92" width="54" height="26"/>
<text class="tm" x="245" y="105" text-anchor="middle" dominant-baseline="middle">80</text>
<rect class="b" x="272" y="92" width="54" height="26"/>
<text class="tm" x="299" y="105" text-anchor="middle" dominant-baseline="middle">00</text>
<line class="l" x1="326" y1="105" x2="400" y2="105" marker-end="url(#arr)"/>
<rect class="b2" x="400" y="92" width="190" height="26" rx="5"/>
<text class="t" x="495" y="105" text-anchor="middle" dominant-baseline="middle">230.5</text>
<text class="tb" x="60" y="138" text-anchor="middle" dominant-baseline="middle">CDAB</text>
<rect class="b" x="110" y="125" width="54" height="26"/>
<text class="tm" x="137" y="138" text-anchor="middle" dominant-baseline="middle">80</text>
<rect class="b" x="164" y="125" width="54" height="26"/>
<text class="tm" x="191" y="138" text-anchor="middle" dominant-baseline="middle">00</text>
<rect class="b" x="218" y="125" width="54" height="26"/>
<text class="tm" x="245" y="138" text-anchor="middle" dominant-baseline="middle">43</text>
<rect class="b" x="272" y="125" width="54" height="26"/>
<text class="tm" x="299" y="138" text-anchor="middle" dominant-baseline="middle">66</text>
<line class="l" x1="326" y1="138" x2="400" y2="138" marker-end="url(#arr)"/>
<rect class="b4" x="400" y="125" width="190" height="26" rx="5"/>
<text class="t" x="495" y="138" text-anchor="middle" dominant-baseline="middle">接近 0 的负数</text>
<text class="tb" x="60" y="171" text-anchor="middle" dominant-baseline="middle">BADC</text>
<rect class="b" x="110" y="158" width="54" height="26"/>
<text class="tm" x="137" y="171" text-anchor="middle" dominant-baseline="middle">66</text>
<rect class="b" x="164" y="158" width="54" height="26"/>
<text class="tm" x="191" y="171" text-anchor="middle" dominant-baseline="middle">43</text>
<rect class="b" x="218" y="158" width="54" height="26"/>
<text class="tm" x="245" y="171" text-anchor="middle" dominant-baseline="middle">00</text>
<rect class="b" x="272" y="158" width="54" height="26"/>
<text class="tm" x="299" y="171" text-anchor="middle" dominant-baseline="middle">80</text>
<line class="l" x1="326" y1="171" x2="400" y2="171" marker-end="url(#arr)"/>
<rect class="b4" x="400" y="158" width="190" height="26" rx="5"/>
<text class="t" x="495" y="171" text-anchor="middle" dominant-baseline="middle">2.3 × 10²³</text>
<text class="tb" x="60" y="204" text-anchor="middle" dominant-baseline="middle">DCBA</text>
<rect class="b" x="110" y="191" width="54" height="26"/>
<text class="tm" x="137" y="204" text-anchor="middle" dominant-baseline="middle">00</text>
<rect class="b" x="164" y="191" width="54" height="26"/>
<text class="tm" x="191" y="204" text-anchor="middle" dominant-baseline="middle">80</text>
<rect class="b" x="218" y="191" width="54" height="26"/>
<text class="tm" x="245" y="204" text-anchor="middle" dominant-baseline="middle">66</text>
<rect class="b" x="272" y="191" width="54" height="26"/>
<text class="tm" x="299" y="204" text-anchor="middle" dominant-baseline="middle">43</text>
<line class="l" x1="326" y1="204" x2="400" y2="204" marker-end="url(#arr)"/>
<rect class="b4" x="400" y="191" width="190" height="26" rx="5"/>
<text class="t" x="495" y="204" text-anchor="middle" dominant-baseline="middle">接近 0</text>
<text class="ta" x="660" y="40" text-anchor="middle" dominant-baseline="middle">电压应为 230 V 左右</text>
<text class="ts" x="670" y="105" text-anchor="middle" dominant-baseline="middle">只有它合理</text>
</svg>
<figcaption>图 1：先用一个已知的量确定字节序</figcaption>
</figure>

Modbus 规定单个寄存器内高字节在前，但 32 位数的两个寄存器谁在前，**协议没有规定**，各家不同。

```python
import struct

def decode_float(raw: bytes) -> dict:
    a, b, c, d = raw
    orders = {"ABCD": (a, b, c, d), "CDAB": (c, d, a, b), "BADC": (b, a, d, c), "DCBA": (d, c, b, a)}
    return {name: struct.unpack(">f", bytes(o))[0] for name, o in orders.items()}

def guess_order(raw, low, high):
    """用已知的合理范围反推字节序"""
    return [k for k, v in decode_float(raw).items() if low <= v <= high]

raw = bytes.fromhex("43 66 80 00")
print({k: f"{v:.4g}" for k, v in decode_float(raw).items()})
print("电压应在 180～260 V：", guess_order(raw, 180, 260))
```

```output
{'ABCD': '230.5', 'CDAB': '-2.418e-41', 'BADC': '2.302e+23', 'DCBA': '1.179e-38'}
电压应在 180～260 V： ['ABCD']
```

新设备接入时，用一个**已知大概数值**的测点（电压最合适）确定字节序，然后全表沿用。不要用电流或功率去试，它们可能本来就是 0，四种读法都等于 0。

整数的字节序错误更隐蔽。电量 `0x0001 86A0` 是 100000，两个寄存器颠倒后变成 `0x86A0 0001`，一个二十多亿的数；如果高位寄存器恰好是 0，小电量时颠倒后会放大 65536 倍，也容易发现。

## 三、合并读取

<figure class="fig">
<svg viewBox="0 0 760 200" class="dg" role="img" aria-label="图 2：分散的测点合并成两次批量读取">
<line class="l" x1="40" y1="90" x2="720" y2="90"/>
<rect class="b1" x="40" y="70" width="19.2" height="40"/>
<rect class="b1" x="59.2" y="70" width="19.2" height="40"/>
<rect class="b1" x="78.4" y="70" width="19.2" height="40"/>
<rect class="b1" x="136" y="70" width="19.2" height="40"/>
<rect class="b1" x="155.2" y="70" width="19.2" height="40"/>
<rect class="b1" x="616" y="70" width="38.4" height="40"/>
<rect class="b1" x="654.4" y="70" width="19.2" height="40"/>
<rect class="bg" x="36" y="56" width="142.4" height="68" rx="6"/>
<rect class="bg" x="612" y="56" width="65.6" height="68" rx="6"/>
<text class="tb" x="107" y="40" text-anchor="middle" dominant-baseline="middle">第 1 次：0～13，共 14 个</text>
<text class="tb" x="645" y="40" text-anchor="middle" dominant-baseline="middle">第 2 次：60～65，共 6 个</text>
<text class="ts" x="107" y="142" text-anchor="middle" dominant-baseline="middle">6～9 空洞很小，一起读</text>
<text class="ts" x="400" y="142" text-anchor="middle" dominant-baseline="middle">中间空洞太大，分开读</text>
<text class="ta" x="380" y="180" text-anchor="middle" dominant-baseline="middle">7 次请求变成 2 次；每次最多 125 个寄存器</text>
</svg>
<figcaption>图 2：小空洞一起读，大空洞分开读</figcaption>
</figure>

RS-485 是半双工，一问一答，请求次数决定了轮询速度。合并规则：地址相近的合在一起读，中间的空洞读回来扔掉；一次最多 125 个寄存器；不要跨过说明书标注「非法」的地址，否则整次请求返回异常码 02。

```python
def merge(points, max_gap=8, max_len=125):
    """points: [(起始地址, 寄存器数)]，返回合并后的 [(起始地址, 数量)]"""
    blocks = []
    for addr, n in sorted(points):
        if blocks:
            start, size = blocks[-1]
            end = start + size
            if addr - end <= max_gap and addr + n - start <= max_len:
                blocks[-1] = (start, max(size, addr + n - start))
                continue
        blocks.append((addr, n))
    return blocks

points = [(0, 2), (2, 2), (4, 2), (10, 2), (12, 2), (60, 4), (64, 2)]
print(merge(points))
```

```output
[(0, 14), (60, 6)]
```

## 四、一条总线能挂多少块表

```python
def request_ms(regs, baud=9600, turnaround_ms=50):
    """一次读取耗时：请求 8 字节 + 应答 5+2n 字节 + 两次帧间隔 + 从站处理时间"""
    char_ms = 11 / baud * 1000                        # RTU 每个字符 11 位
    return (8 + 5 + 2 * regs + 7) * char_ms + turnaround_ms

one_by_one = 7 * request_ms(3)
merged = request_ms(14) + request_ms(6)
print(f"逐点读 {one_by_one:.0f} ms/表，合并后 {merged:.0f} ms/表")
print(f"32 块表一轮：{one_by_one * 32 / 1000:.1f} s → {merged * 32 / 1000:.1f} s")
print(f"其中 1 块离线，超时 1 s 重试 2 次，每轮多花 {3 * 1.0:.0f} s")
```

```output
逐点读 559 ms/表，合并后 192 ms/表
32 块表一轮：17.9 s → 6.1 s
其中 1 块离线，超时 1 s 重试 2 次，每轮多花 3 s
```

最后一行最容易被忽视：一块离线的表，会拖慢整条总线上的所有表。做法是连续失败几次后**降低它的轮询频率**，比如 1 分钟才试一次，恢复后再回到正常节奏。

总线能挂的数量还受电气限制，标准收发器是 32 个单位负载。

## 例子：读到的功率忽大忽小

现场反映：某块表的累计电量偶尔会跳一下，一分钟后又恢复正常。查代码，发现 32 位电量是分两次读的：

```python
class Meter:
    """电量用两个寄存器保存：高 16 位在前"""
    def __init__(self, value): self.value = value
    def read(self, addr, n):
        regs = [self.value >> 16, self.value & 0xFFFF]
        return regs[addr:addr + n]

m = Meter(65535)
hi = m.read(0, 1)[0]                                  # 第一次请求：高位 = 0
m.value += 1                                          # 恰好在两次请求之间走了一个字：65536
lo = m.read(1, 1)[0]                                  # 第二次请求：低位 = 0
print("分两次读：", hi * 65536 + lo)

hi, lo = m.read(0, 2)                                 # 一次读完
print("一次读完：", hi * 65536 + lo)
```

```output
分两次读： 0
一次读完： 65536
```

| 时刻 | 表内实际值 | 读到 | 拼起来 |
| --- | --- | --- | --- |
| 第一次请求 | 65535 = `0000 FFFF` | 高位 `0000` | |
| 两次之间 | 变成 65536 = `0001 0000` | | |
| 第二次请求 | 65536 | 低位 `0000` | `0000 0000` = 0 |

平台看到表底从 65535 掉到 0，又回到 65537。如果求差逻辑把下降当成「归零」处理，会凭空加出一个满量程的电量。**32 位、64 位数据必须在一次请求里读完**，合并逻辑里也不能把一个测点切成两半。

## 深化：Modbus TCP 与透传网关

Modbus TCP 去掉了 CRC，换成 7 字节的报文头，其中「事务号」用于配对请求和应答。经过串口服务器时有两种模式，不能混用：

- **协议转换**：网关收 Modbus TCP，转成 RTU 发到串口。软件用 TCP 客户端。
- **透明传输**：网关原样转发字节。软件要在 TCP 连接里发送 **RTU 帧**（带 CRC）。

选错的现象是：能连上端口，但永远收不到应答。

多个上位机同时连一个串口网关时，请求可能在总线上撞车，应答也会串给别人。最好由一个采集程序独占总线，其他系统从它那里取数据。

Modbus 没有任何身份认证和加密。绝不能把 502 端口直接暴露到公网，远程访问必须走 VPN 或专用网关；写寄存器的权限要单独控制。

## 常见坑

- **异常码 02 就反复重试**：地址非法，重试没有意义，先改点表。
- **从站地址重复**：两块表同时应答，表现为随机 CRC 错误。逐块断开排查。
- **响应慢的表超时设得太短**：上一个应答还没到就发下一个请求，应答错位，数据张冠李戴。收到应答后要核对从站地址和功能码。
- **把 INT16 当 UINT16**：反向功率 −5 kW 变成 65531。
- **485 总线用星形接法**：反射造成通信不稳，应手拉手连接，两端各加 120 Ω 终端电阻。

## 自测题

> [!QUESTION] 说明书写 40061，程序里应该请求哪个地址？
> 如果是传统写法，请求地址是 60，也就是 40061 − 40001。先用电压这类已知测点验证说明书的约定。

> [!QUESTION] 读出来的电压是 4.6 × 10⁻⁴¹，最可能是什么问题？
> 字节序不对。把两个寄存器或寄存器内的字节调换后再解释，看哪种得到 220 左右。

> [!QUESTION] 9600 波特率，读 50 个寄存器，光传输要多久？
> 请求 8 字节、应答 5 + 100 = 105 字节，加上约 7 个字符的帧间隔，共 120 个字符 × 11 位 ÷ 9600 ≈ 138 毫秒，另加从站处理时间。

> [!QUESTION] 为什么不能把 32 位电量分两次读？
> 两次请求之间表底可能进位，高位来自旧值、低位来自新值，拼出一个错误的数。它很少发生，也很难复现，但会造成巨大的跳变。

> [!QUESTION] 一条总线上有一块表断电，为什么其他表的数据也变慢了？
> 轮询是串行的，每轮都要等它超时，还可能重试几次。应对离线设备降低轮询频率，并缩短它的超时。
