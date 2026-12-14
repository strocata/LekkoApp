// The pixel "LEKKO." logo with a blinking cursor.
const LETTERS = {
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  ".": ["00", "00", "00", "00", "00", "00", "11"],
};

export default function Brandmark({ size = 3 }) {
  const dot = size;
  const gap = Math.max(1, Math.floor(size * 0.5));
  return (
    <span className="brandmark" aria-label="LEKKO" style={{ gap: size * 2 }}>
      {"LEKKO.".split("").map((c, i) => {
        const rows = LETTERS[c];
        const cols = rows[0].length;
        return (
          <svg key={i} width={cols * dot + (cols - 1) * gap} height={7 * dot + 6 * gap}>
            {rows.map((row, r) =>
              row.split("").map((px, x) =>
                px === "1" ? (
                  <rect
                    key={`${r}-${x}`}
                    x={x * (dot + gap)}
                    y={r * (dot + gap)}
                    width={dot}
                    height={dot}
                    rx={1}
                    fill="currentColor"
                  />
                ) : null,
              ),
            )}
          </svg>
        );
      })}
      <span className="blink" style={{ width: size * 2, height: size * 3, background: "currentColor", display: "inline-block" }} />
    </span>
  );
}
