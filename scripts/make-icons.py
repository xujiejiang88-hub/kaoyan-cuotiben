#!/usr/bin/env python3
"""Draw the PWA icons with the stdlib only."""

import struct
import zlib
from pathlib import Path

PINE = (26, 60, 50, 255)
PAPER = (243, 238, 228, 255)
FOLD = (228, 216, 196, 255)
LINE = (201, 191, 174, 255)
STAMP = (194, 59, 46, 255)
WHITE = (255, 255, 255, 255)


def png(width: int, height: int, rows: list[bytes]) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = b"".join(b"\x00" + row for row in rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def blend(base: tuple[int, int, int, int], color: tuple[int, int, int, int], cover: float) -> tuple[int, int, int, int]:
    cover = max(0.0, min(1.0, cover))
    return tuple(round(base[i] * (1 - cover) + color[i] * cover) for i in range(4))  # type: ignore[return-value]


def rounded_cover(px: float, py: float, left: float, top: float, right: float, bottom: float, radius: float) -> float:
    if right <= left or bottom <= top:
        return 0
    cx = min(max(px, left + radius), right - radius)
    cy = min(max(py, top + radius), bottom - radius)
    dx = px - cx
    dy = py - cy
    dist = (dx * dx + dy * dy) ** 0.5
    if dist <= radius - 0.6:
        return 1
    if dist >= radius + 0.6:
        return 0
    return (radius + 0.6 - dist) / 1.2


def icon(size: int) -> bytes:
    rows: list[bytes] = []
    for y in range(size):
        row = bytearray()
        py = y + 0.5
        for x in range(size):
            px = x + 0.5
            color = PINE
            page = rounded_cover(px, py, size * 0.22, size * 0.16, size * 0.76, size * 0.84, size * 0.045)
            if page:
                color = blend(color, PAPER, page)
            fold = rounded_cover(px, py, size * 0.62, size * 0.16, size * 0.76, size * 0.30, size * 0.02)
            if fold and px / size + (py - size * 0.16) / (size * 0.16) > 1.35:
                color = blend(color, FOLD, min(page, fold))
            for frac in (0.38, 0.48, 0.58):
                ly = size * frac
                if abs(py - ly) < size * 0.012 and size * 0.30 < px < size * (0.66 if frac < 0.5 else 0.62):
                    color = blend(color, LINE, 0.95)
            circle = ((px - size * 0.70) ** 2 + (py - size * 0.70) ** 2) ** 0.5
            stamp_r = size * 0.145
            if circle < stamp_r:
                cover = 1 if circle < stamp_r - 0.8 else (stamp_r - circle) / 0.8
                color = blend(color, STAMP, cover)
                arm = size * 0.055
                if abs(abs(px - size * 0.70) - abs(py - size * 0.70)) < size * 0.018 and abs(px - size * 0.70) < arm:
                    color = blend(color, WHITE, 0.95)
            row.extend(color)
        rows.append(bytes(row))
    return png(size, size, rows)


def main() -> None:
    root = Path(__file__).resolve().parents[1] / "public" / "icons"
    root.mkdir(parents=True, exist_ok=True)
    (root / "icon-192.png").write_bytes(icon(192))
    (root / "icon-512.png").write_bytes(icon(512))


if __name__ == "__main__":
    main()
