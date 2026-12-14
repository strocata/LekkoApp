// A small tag label: colored dot + name.
//   <TagChip tag={{ name, color }} />                      plain label
//   <TagChip tag={t} selected={on} onClick={toggle} />    toggle button (tag pickers / filters)
export default function TagChip({ tag, selected, onClick, children }) {
  const content = (
    <>
      <span className="tag-dot" style={{ background: tag.color }} />
      <span className="tag-name">{tag.name}</span>
      {children}
    </>
  );
  if (!onClick) return <span className="tag-chip">{content}</span>;
  return (
    <button type="button" className={`tag-chip toggle ${selected ? "on" : ""}`} aria-pressed={Boolean(selected)} onClick={onClick}>
      {content}
    </button>
  );
}
