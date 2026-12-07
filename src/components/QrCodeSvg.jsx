import { useMemo } from "react";
import { toast } from "react-toastify";

function hashBit(str, r, c) {
  let h = 2166136261 ^ (r * 31 + c * 17);
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2 === 1;
}

function isFinder(r, c, size) {
  const inBox = (br, bc) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
  const check = (br, bc) => {
    const dr = r - br;
    const dc = c - bc;
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    return dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
  };
  if (inBox(0, 0)) return check(0, 0);
  if (inBox(0, size - 7)) return check(0, size - 7);
  if (inBox(size - 7, 0)) return check(size - 7, 0);
  return null;
}

export function QrCodeSvg({ value, size = 200, showCopy = true }) {
  const code = String(value || "GC-EMPTY");
  const grid = 25;

  const cells = useMemo(() => {
    const rects = [];
    for (let r = 0; r < grid; r += 1) {
      for (let c = 0; c < grid; c += 1) {
        const finder = isFinder(r, c, grid);
        const dark = finder !== null ? finder : hashBit(code, r, c);
        if (dark) rects.push({ r, c });
      }
    }
    return rects;
  }, [code]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("QR-код скопирован");
    } catch {
      toast.info(code);
    }
  }

  return (
    <div style={{ display: "grid", gap: "10px", justifyItems: "center" }}>
      <div style={{ background: "#ffffff", padding: "12px", borderRadius: "12px", display: "inline-block" }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${grid} ${grid}`}
          role="img"
          aria-label={`QR-код: ${code}`}
          style={{ display: "block" }}
        >
          <rect width={grid} height={grid} fill="#ffffff" />
          {cells.map(({ r, c }) => (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0b1220" />
          ))}
        </svg>
      </div>
      <code style={{ fontSize: "0.85rem", color: "#e9d5ff", wordBreak: "break-all" }}>{code}</code>
      {showCopy && (
        <button
          type="button"
          onClick={copyCode}
          style={{
            minHeight: "40px",
            padding: "6px 14px",
            borderRadius: "10px",
            border: "1px solid rgba(139,92,246,0.45)",
            background: "#111827",
            color: "#f5f3ff",
            fontFamily: "Arial, sans-serif",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Скопировать код
        </button>
      )}
    </div>
  );
}
