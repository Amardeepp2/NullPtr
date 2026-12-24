# The OSI & TCP/IP Reference Models & Transport Layer

## 1. OSI 7-Layer vs. TCP/IP 4-Layer Model

| OSI Layer | TCP/IP Layer | PDU Name | Key Protocols | Devices | Core Responsibility |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **7. Application** | Application | Data | HTTP/S, DNS, SMTP, FTP, SSH, WebSocket | L7 Proxy, WAF | App-facing protocols & APIs |
| **6. Presentation** | Application | Data | TLS/SSL, JSON, JPEG, gzip, UTF-8 | — | Encryption, compression, encoding |
| **5. Session** | Application | Data | RPC, NetBIOS, SIP | — | Dialog control & session checkpoints |
| **4. Transport** | Transport | **Segment** (TCP) / **Datagram** (UDP) | TCP, UDP, QUIC | L4 Load Balancer | Process-to-process delivery (ports), reliability, flow & congestion control |
| **3. Network** | Internet | **Packet** | IPv4, IPv6, ICMP, OSPF, BGP | **Router**, L3 Switch | Logical IP addressing & global routing |
| **2. Data Link** | Network Access | **Frame** | Ethernet (802.3), Wi-Fi (802.11), ARP | **Switch**, Bridge, NIC | Hop-to-hop delivery (MAC), framing, CRC error detection |
| **1. Physical** | Network Access | **Bit** | Copper, Fiber, RF | Hub, Repeater, Modem | Raw bit transmission over physical medium |

### Encapsulation & Decapsulation
As data moves **down** the sender stack, each layer wraps the payload with its own **header** (and L2 adds a **trailer** / CRC checksum):
```text
[ Data ]                                    (Application)
[ TCP Header | Data ]                       (Transport - Segment)
[ IP Header  | TCP Header | Data ]          (Network   - Packet)
[ ETH Header | IP | TCP | Data | CRC ]      (Data Link - Frame)
  01011010111010010101011101010...          (Physical  - Bits)
```
At the receiver, each layer strips off its matching header (**decapsulation**).

---

## 2. TCP vs. UDP

| Feature | TCP | UDP |
| :--- | :--- | :--- |
| Connection | Connection-oriented (3-way handshake) | Connectionless |
| Reliability | Guaranteed, ordered, lossless (ACK + retransmit) | Best-effort (may drop or reorder) |
| Boundary | Byte stream (no message boundaries — app frames messages) | Message-oriented (each datagram preserved) |
| Header Size | 20–60 bytes | **8 bytes** |
| Flow & Congestion Control | Yes (sliding window, AIMD/CUBIC/BBR) | No |
| Broadcast / Multicast | No (point-to-point only) | Yes |
| Latency / Overhead | Higher | Minimal |
| Common Use Cases | HTTP/1.1, HTTP/2, SSH, SMTP, PostgreSQL | DNS, VoIP, live video, online gaming, DHCP, HTTP/3 (QUIC) |

---

## 3. TCP 3-Way Handshake (Connection Setup)

```text
   Client                                Server
     |                                     |
     |------- SYN (seq = x) -------------->|   Client: SYN_SENT
     |                                     |   Server: SYN_RECEIVED
     |<-- SYN-ACK (seq = y, ack = x+1) ----|
     |                                     |
     |------- ACK (ack = y+1) ------------>|   Both: ESTABLISHED
```
- **Why 3-way and not 2-way?** Both sides must verify they can send **and** receive, AND agree on both initial sequence numbers (`ISN`), which are randomized to prevent sequence-prediction attacks and stale duplicate packets from old connections.
- **SYN Flood Attack**: Attacker sends thousands of `SYN` packets without completing the final `ACK`, filling the server's half-open backlog queue. **Defense**: **SYN Cookies** (statelessly encode connection parameters into the server's `ISN` until the final `ACK` arrives).

---

## 4. TCP 4-Way Teardown & `TIME_WAIT`

TCP is **full-duplex**, so each direction closes independently:
```text
   Client                                Server
     |--- FIN (seq = u) ------------------>|   Client: FIN_WAIT_1 -> FIN_WAIT_2
     |<-- ACK (ack = u+1) -----------------|   Server: CLOSE_WAIT (may still send data!)
     |<-- FIN (seq = w) -------------------|   Server: LAST_ACK
     |--- ACK (ack = w+1) ---------------->|   Client: TIME_WAIT (waits 2 * MSL)
                                           |   Server: CLOSED
```
### Why Does the Active Closer Wait in `TIME_WAIT` for `2 × MSL`?
*(MSL = Maximum Segment Lifetime, typically 30–120s)*
1. Ensures the final `ACK` actually arrived — if it was lost, the server retransmits `FIN`, and the client can still re-send `ACK`.
2. Lets any delayed duplicate packets from the closed connection expire naturally in the network before the same `(src_ip, src_port, dst_ip, dst_port)` 4-tuple is reused.

---

## 5. Flow Control vs. Congestion Control

| Aspect | Flow Control | Congestion Control |
| :--- | :--- | :--- |
| Protects | The **receiver** from buffer overflow | The **network** (routers/links) from collapsing |
| Mechanism | Receiver advertises **`rwnd`** (Receive Window) in TCP header | Sender maintains **`cwnd`** (Congestion Window) |
| Effective Sending Window | `min(rwnd, cwnd)` | `min(rwnd, cwnd)` |

### TCP Congestion Control Phases (Tahoe / Reno / AIMD)
1. **Slow Start**: `cwnd` starts small (e.g., 10 MSS) and **doubles every RTT** (exponential growth) until reaching `ssthresh` (slow-start threshold).
2. **Congestion Avoidance**: Above `ssthresh`, `cwnd` grows **linearly** (`+1 MSS per RTT` — *Additive Increase*).
3. **Packet Loss Response**:
   - **3 Duplicate ACKs (Fast Retransmit / Fast Recovery)**: Mild congestion → halve `cwnd` (*Multiplicative Decrease* — Reno) and retransmit immediately without waiting for timeout.
   - **RTO Timeout**: Severe congestion → set `ssthresh = cwnd / 2`, drop `cwnd` back to `1 MSS`, restart Slow Start.

*(Modern Linux defaults to **CUBIC**; Google/CDNs widely deploy **BBR**, which estimates bandwidth and RTT directly instead of reacting only to packet loss.)*

---

## 6. Head-of-Line (HoL) Blocking & Nagle's Algorithm
- **TCP Head-of-Line Blocking**: Because TCP enforces strict in-order byte delivery, if packet #2 is lost while packets #3, #4, #5 arrive safely, TCP holds #3–#5 in the kernel buffer until #2 is retransmitted — stalling the application! (Solved at transport level by **QUIC / HTTP/3** using independent streams over UDP.)
- **Nagle's Algorithm**: Buffers tiny writes until an ACK arrives or a full MSS accumulates (reduces tiny-packet overhead). Paired with **Delayed ACK**, it can introduce ~40ms latency spikes — backend servers/DB drivers often disable it with **`TCP_NODELAY`**.

---

## 7. Common Interview Questions

**Q1: How does TCP uniquely identify a connection?**  
By the **4-tuple**: `(source_ip, source_port, destination_ip, destination_port)`. That's why a single server listening on port `443` can serve millions of concurrent clients!

**Q2: What is the difference between a Hub, Switch, and Router?**  
- **Hub (Layer 1)**: Dumb repeater — broadcasts every bit to every port (single collision domain).  
- **Switch (Layer 2)**: Learns MAC addresses per port and forwards frames *only* to the destination port (separates collision domains; same broadcast domain).  
- **Router (Layer 3)**: Forwards IP packets across different networks/subnets (separates broadcast domains).

**Q3: Why is TCP checksum not sufficient if Ethernet already has CRC?**  
Ethernet CRC only checks *one link hop*; routers modify the IP header (TTL, etc.) and bugs/memory flips can happen inside router RAM or end hosts. TCP checksum covers end-to-end delivery.
