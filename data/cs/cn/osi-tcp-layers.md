# The OSI & TCP/IP Reference Models

## Seven Layers of OSI
1. **Application (Layer 7)**: HTTP, SMTP, DNS, FTP. User-interface and protocols.
2. **Presentation (Layer 6)**: Encryption (TLS/SSL), Compression, Data formatting.
3. **Session (Layer 5)**: Dialog control, token management, synchronization.
4. **Transport (Layer 4)**: TCP, UDP. End-to-end communication, port addressing, flow & congestion control.
5. **Network (Layer 3)**: IP, ICMP, Routing algorithms (OSPF, BGP). Logical IP addressing, packet forwarding.
6. **Data Link (Layer 2)**: Ethernet, Wi-Fi (802.11). Framing, physical MAC addressing, error detection (CRC).
7. **Physical (Layer 1)**: Bits, signals, cables, fiber optics, radio frequencies.

## TCP vs UDP
| Feature | TCP | UDP |
|---|---|---|
| Connection | Connection-oriented (3-way handshake) | Connectionless |
| Reliability | Guaranteed delivery (ACK, retransmission) | Best-effort, lossy |
| Overhead | High (20-60 byte header) | Low (8 byte header) |
| Speed | Slower due to flow/congestion control | Fast, minimal latency |
| Use Cases | Web (HTTP), Email, File transfer | Streaming, Gaming, DNS, VoIP |

