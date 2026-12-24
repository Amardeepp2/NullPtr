# HTTP, HTTPS, TLS, DNS & Web Fundamentals

## 1. What Happens When You Type `https://example.com`? (THE Classic Interview Question)

1. **URL Parsing & HSTS Check**: Browser parses scheme (`https`), host (`example.com`), port (`443`), path (`/`). Checks if HSTS forces HTTPS.
2. **DNS Resolution** (domain → IP address):
   - Browser cache → OS cache (`/etc/hosts`) → Router cache → ISP Recursive Resolver.
   - If cache miss, resolver queries iteratively: **Root DNS (`.`) → TLD DNS (`.com`) → Authoritative DNS (`example.com`)**.
   - Usually runs over **UDP port 53** (falls back to TCP for large responses / DNSSEC).
3. **TCP 3-Way Handshake** (port `443`): `SYN → SYN-ACK → ACK` (or 0/1-RTT QUIC over UDP for HTTP/3).
4. **TLS 1.3 Handshake**: Server presents its X.509 certificate signed by a trusted Certificate Authority (CA); client verifies signature, hostname, and expiry; both derive a shared **symmetric session key** (ECDHE for forward secrecy).
5. **HTTP Request Sent**: Encrypted `GET / HTTP/1.1` (or HTTP/2 binary frame) with headers (`Host`, `Cookie`, `Accept`, `User-Agent`).
6. **Server Processing**: Reverse proxy/load balancer routes to app server → DB/cache query → constructs response (`200 OK`, headers, HTML/JSON body).
7. **Browser Rendering Pipeline**: Parse HTML → **DOM**; Parse CSS → **CSSOM**; Merge → **Render Tree** → **Layout** → **Paint** → **Composite**. Execute JS (which may trigger API fetches, CORS preflights, etc.).

---

## 2. DNS Record Types

| Record | Purpose | Example |
| :--- | :--- | :--- |
| **`A`** | Hostname → IPv4 address | `example.com → 93.184.216.34` |
| **`AAAA`** | Hostname → IPv6 address | `example.com → 2606:2800:...` |
| **`CNAME`** | Alias → another hostname (cannot sit on root/apex domain) | `www.example.com → example.com` |
| **`MX`** | Mail server routing + priority | `10 mail.example.com` |
| **`TXT`** | Arbitrary text (SPF, DKIM, domain ownership checks) | `v=spf1 include:...` |
| **`NS`** | Authoritative nameservers for the zone | `ns1.cloudflare.com` |
| **`PTR`** | Reverse DNS (IP → hostname) | `34.216.184.93.in-addr.arpa` |

---

## 3. HTTP Evolution: 1.1 vs. 2 vs. 3

| Feature | HTTP/1.1 | HTTP/2 | HTTP/3 |
| :--- | :--- | :--- | :--- |
| Transport | TCP | TCP | **QUIC over UDP** |
| Format | Plain text | Binary framing | Binary framing |
| Multiplexing | No (1 req per conn; pipelining broken) | **Yes** (many streams on 1 TCP conn) | **Yes** (independent QUIC streams) |
| Header Compression | None | **HPACK** | **QPACK** |
| HoL Blocking | App-layer **and** TCP-layer | App solved, **TCP HoL remains** | **Completely eliminated** |
| Handshake Latency | TCP + TLS (2–3 RTT) | TCP + TLS (2–3 RTT) | **1-RTT (0-RTT on resume)** |
| Connection Migration | Breaks on Wi-Fi → 5G switch | Breaks on Wi-Fi → 5G switch | **Seamless** (Connection ID) |

---

## 4. HTTP Methods, Idempotency & Status Codes

| Method | Safe (no side effects)? | Idempotent (same result if repeated)? | Typical Use |
| :--- | :---: | :---: | :--- |
| `GET` | Yes | Yes | Read resource |
| `HEAD` | Yes | Yes | Headers only (existence/size check) |
| `OPTIONS` | Yes | Yes | CORS preflight |
| `PUT` | No | **Yes** | Replace resource completely |
| `DELETE` | No | **Yes** | Remove resource |
| `POST` | No | **No** | Create resource / trigger non-idempotent action |
| `PATCH` | No | Not necessarily | Partial update |

### Essential Status Codes
- **2xx Success**: `200 OK`, `201 Created`, `204 No Content`
- **3xx Redirect**: `301 Moved Permanently` (cached), `302 Found` (temp), `304 Not Modified` (ETag cache hit), `307/308` (preserve HTTP method)
- **4xx Client Error**: `400 Bad Request`, `401 Unauthorized` *(actually unauthenticated!)*, `403 Forbidden` *(authenticated, lacking permission!)*, `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity`, `429 Too Many Requests`
- **5xx Server Error**: `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout`

---

## 5. HTTPS & TLS Encryption

Why combine **asymmetric** AND **symmetric** cryptography?
- **Asymmetric (RSA / ECDSA / ECDHE)**: Solves the *key exchange & identity* problem over an untrusted network, but is ~100–1000× slower.
- **Symmetric (AES-GCM / ChaCha20-Poly1305)**: Ultra-fast bulk encryption for all HTTP traffic once both sides share the session key.

### What TLS Guarantees
1. **Confidentiality**: Eavesdroppers cannot read payloads.
2. **Integrity**: Tampered packets fail AEAD authentication tag verification.
3. **Authentication**: Server proves it owns the domain's private key via a CA-signed X.509 certificate.
4. **Perfect Forward Secrecy (PFS)**: With ephemeral Diffie-Hellman (**ECDHE**), even if a server's long-term private key leaks later, past recorded traffic **cannot** be decrypted!

---

## 6. Web Security: Cookies, Sessions, JWT & CORS

### Cookie Flags
- **`HttpOnly`**: Blocks JavaScript `document.cookie` access (mitigates **XSS** token theft).
- **`Secure`**: Sent only over HTTPS.
- **`SameSite=Lax|Strict|None`**: Controls cross-site cookie attachment (mitigates **CSRF**).

### CORS (Cross-Origin Resource Sharing)
Origin = `(scheme, host, port)`. `http://localhost:5173` and `http://localhost:4000` are **different origins**!
- Browser enforces **Same-Origin Policy (SOP)** — *CORS is a browser-enforced relaxation, NOT a server firewall against `curl`/Postman*.
- For non-simple requests (e.g., `Content-Type: application/json`, custom `Authorization` header, `PUT`/`DELETE`), browser first sends an **`OPTIONS` preflight** checking `Access-Control-Allow-Origin`, `-Methods`, `-Headers`, and `-Credentials`.
- Note: When `credentials: 'include'` is used, the server **must** return an exact origin — wildcard `*` is rejected by browsers!

---

## 7. Real-Time Web Communication Options

| Protocol | Direction | Overhead | Best For |
| :--- | :--- | :--- | :--- |
| **Short Polling** | Client repeatedly calls GET | High | Quick prototypes |
| **Long Polling** | Server holds request until event arrives | Medium | Legacy chat fallback |
| **SSE (Server-Sent Events)** | Server → Client (1-way over HTTP) | Low (auto-reconnect) | Live notifications, AI token streaming, stock tickers |
| **WebSockets (`ws://` / `wss://`)** | Full-duplex 2-way persistent TCP | Minimal | Multiplayer games, collaborative editors, real-time chat |
| **WebRTC** | Peer-to-peer (UDP) | Minimal | Video/audio calls |

---

## 8. Common Interview Questions

**Q1: Difference between `401 Unauthorized` and `403 Forbidden`?**  
`401` means *"who are you?"* (missing, invalid, or expired authentication credentials). `403` means *"I know who you are, but you don't have permission"* (e.g., a `USER` hitting `/api/v1/admin/*`).

**Q2: What is the difference between a Forward Proxy and a Reverse Proxy?**  
- **Forward Proxy** sits in front of **clients** (VPN, corporate firewall, hides client identity from servers).  
- **Reverse Proxy** sits in front of **servers** (Nginx, Cloudflare, hides server IPs, handles TLS termination, caching, rate limiting, load balancing).

**Q3: Why does a 2-token JWT setup (short access + HttpOnly refresh cookie) beat a single 30-day JWT?**  
Short-lived access tokens limit blast radius if leaked, while HttpOnly refresh tokens cannot be read by XSS scripts and can be **rotated & revoked server-side** in PostgreSQL/Redis on logout or detected reuse.
