import { Fragment } from "react";

// Breadcrumbs on the left; whatever is passed inside <Topbar>...</Topbar> goes on the right.
export default function Topbar({ crumbs = [], children }) {
  return (
    <header className="topbar">
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <span className="sep">/</span>}
            <span className={i === crumbs.length - 1 ? "here" : ""}>{c}</span>
          </Fragment>
        ))}
      </div>
      <div className="right">{children}</div>
    </header>
  );
}
