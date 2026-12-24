# IP Addressing, Subnetting, NAT & Routing

## 1. IPv4 vs. IPv6

| Feature | IPv4 | IPv6 |
| :--- | :--- | :--- |
| Address length | **32 bits** (~4.3 billion addresses) | **128 bits** (`3.4 × 10³⁸` addresses) |
| Format | Dotted decimal (`192.168.1.1`) | Colon-hex (`2001:0db8::1`) |
| NAT needed? | Heavily (exhaustion workaround) | No (global end-to-end addressing) |
| Header | Variable (20–60 bytes) | Fixed (**40 bytes**, faster routing) |
| Fragmentation | Routers **and** sender | **Sender only** (Path MTU Discovery) |
| Broadcast | Yes | No (uses **multicast** instead) |

### Special IPv4 Private Ranges (RFC 1918 — non-routable on public internet)
- `10.0.0.0/8` (`10.0.0.0` – `10.255.255.255`)
- `172.16.0.0/12` (`172.16.0.0` – `172.31.255.255`)
- `192.168.0.0/16` (`192.168.0.0` – `192.168.255.255`)
- Loopback: `127.0.0.0/8` (`127.0.0.1` = localhost)
- Link-local (APIPA): `169.254.0.0/16` (used when DHCP fails; also cloud instance metadata `169.254.169.254`)

---

## 2. CIDR & Subnetting (With Worked Example)

**CIDR** (Classless Inter-Domain Routing) replaces wasteful legacy classes (A/B/C) with variable prefix lengths: `IP/prefix`, e.g., `192.168.10.0/26`.

- Total IP addresses = `2^(32 - prefix)`
- **Usable host IPs** = `2^(32 - prefix) - 2` *(subtract **Network ID** all-0s host bits and **Broadcast** all-1s host bits)*

### Worked Example: `192.168.10.70/26`
1. Host bits = `32 - 26 = 6` → Block size = `2^6 = 64`.
2. Subnet mask = `255.255.255.192` (`11111111.11111111.11111111.11000000`).
3. Subnets in last octet jump by 64: `0, 64, 128, 192`.
4. `70` falls in `[64, 127]`:
   - **Network Address**: `192.168.10.64`
   - **First Usable IP**: `192.168.10.65`
   - **Last Usable IP**: `192.168.10.126`
   - **Broadcast Address**: `192.168.10.127`
   - **Usable Hosts**: `64 - 2 = 62`

### Quick Subnet Reference
| CIDR | Mask (last/relevant octet) | Total IPs | Usable Hosts |
| :---: | :--- | :---: | :---: |
| `/24` | `255.255.255.0` | 256 | 254 |
| `/25` | `255.255.255.128` | 128 | 126 |
| `/26` | `255.255.255.192` | 64 | 62 |
| `/28` | `255.255.255.240` | 16 | 14 |
| `/30` | `255.255.255.252` | 4 | 2 (point-to-point links) |
| `/32` | `255.255.255.255` | 1 | 1 (single host route) |

### Longest Prefix Match (LPM)
When a router's forwarding table matches a destination IP against multiple entries (e.g., `0.0.0.0/0`, `10.0.0.0/8`, `10.20.0.0/16`), it **always chooses the most specific route (largest `/prefix`)**.

---

## 3. Essential Supporting Protocols

- **ARP (Address Resolution Protocol)**: Maps a known **IPv4 address → MAC address** inside the same local subnet. Broadcasts `"Who has 192.168.1.1?"` (L2 broadcast `FF:FF:FF:FF:FF:FF`); target replies with its MAC. Cached in OS ARP table. *(IPv6 replaces ARP with NDP.)*
- **DHCP (Dynamic Host Configuration Protocol — DORA)**: Assigns IP, subnet mask, default gateway, and DNS automatically over UDP ports `67/68`:
  1. **D**iscover (client broadcast)
  2. **O**ffer (server proposes IP)
  3. **R**equest (client accepts offer)
  4. **A**cknowledge (server confirms lease)
- **NAT / PAT (Network/Port Address Translation)**: Translates thousands of private LAN IPs (`192.168.1.x:port`) onto a single public IP (`203.0.113.5:ephemeral_port`), tracking `(internal_ip, internal_port) ↔ (external_port)` in a translation table.
- **ICMP**: Diagnostic & control messages (no ports — L3). Powers **`ping`** (Echo Request/Reply) and **`traceroute`** (sends packets with `TTL = 1, 2, 3...`, collecting `Time Exceeded` replies from each router hop!).

---

## 4. Routing Algorithms: Distance Vector vs. Link State

| Feature | Distance Vector (DVR) | Link State (LSR) |
| :--- | :--- | :--- |
| Core Algorithm | **Bellman-Ford** | **Dijkstra's Shortest Path** |
| What routers share | Entire routing table with **direct neighbors only** | Link costs/neighbors flooded to **entire area** (LSAs) |
| View of topology | "Rumored" distances only | Complete topology map at every router |
| Convergence speed | Slow (suffers **Count-to-Infinity**) | **Fast** (loop-free) |
| Memory / CPU | Low | Higher |
| Example Protocol | **RIP** (max hop = 15) | **OSPF**, IS-IS |

### Count-to-Infinity Problem (DVR)
If link `B–C` breaks, `A` might tell `B` "I can reach `C` in 2 hops!" (not realizing its path went *through `B`*!). `B` updates to 3, `A` updates to 4, looping up to infinity (capped at `16` in RIP). Mitigations: **Split Horizon**, **Poison Reverse**, **Triggered Updates**.

### BGP (Border Gateway Protocol) — How the Internet Connects
- **Intra-AS** routing (inside one organization/ISP): **IGPs** like **OSPF**.
- **Inter-AS** routing (between Autonomous Systems — Google, Cloudflare, ISPs): **BGP** (a **Path-Vector** protocol running over **TCP port 179**).
- Uses **policies** (business agreements, peer vs. transit, AS-PATH length) rather than purely shortest hop count.

---

## 5. Common Interview Questions

**Q1: While a packet travels from your laptop to Google, which addresses change at each router hop?**  
- **Source & Destination IP addresses** stay the same end-to-end *(except when rewritten by NAT)*.  
- **Source & Destination MAC addresses** are **rewritten at every single router hop** (L2 only addresses the next hop on the current link!).  
- **TTL** decrements by 1 at every hop (drops packet if `TTL == 0` to kill routing loops).

**Q2: How does `traceroute` discover intermediate routers?**  
It sends packets with `TTL = 1`, then `2`, `3`, etc. Each router that decrements `TTL` to `0` drops the packet and sends back an **ICMP Time Exceeded** message revealing its own IP address.
