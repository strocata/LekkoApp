// Small bar sparkline; `hotIndex` bar is highlighted.
export default function Spark({ data, hotIndex = -1 }) {
  const max = Math.max(...data, 1);
  return (
    <div className="spark">
      {data.map((v, i) => (
        <span key={i} className={i === hotIndex ? "hot" : ""} style={{ height: `${Math.max(2, (v / max) * 100)}%` }} />
      ))}
    </div>
  );
}
