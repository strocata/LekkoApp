// Tiny 8x8 pixel icons for the sidebar.
export default function NavGlyph({ id }) {
  const common = { width: 12, height: 12, viewBox: "0 0 8 8", fill: "currentColor" };
  switch (id) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="0" y="0" width="3" height="5" />
          <rect x="0" y="6" width="3" height="2" />
          <rect x="4" y="0" width="4" height="2" />
          <rect x="4" y="3" width="4" height="5" />
        </svg>
      );
    case "tasks":
      return (
        <svg {...common}>
          <rect x="0" y="1" width="2" height="2" />
          <rect x="3" y="1" width="5" height="1" />
          <rect x="0" y="4" width="2" height="2" />
          <rect x="3" y="4" width="5" height="1" />
          <rect x="0" y="7" width="8" height="1" />
        </svg>
      );
    case "projects":
      return (
        <svg {...common}>
          <rect x="0" y="2" width="3" height="1" />
          <rect x="0" y="3" width="8" height="5" />
        </svg>
      );
    case "tags":
      return (
        <svg {...common}>
          <polygon points="0,0 5,0 8,3 5,8 0,8" />
        </svg>
      );
    case "timer":
      return (
        <svg {...common}>
          <rect x="3" y="0" width="2" height="1" />
          <circle cx="4" cy="5" r="3" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <rect x="0" y="1" width="8" height="1" />
          <rect x="0" y="3" width="8" height="5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="3" y="3" width="2" height="2" />
        </svg>
      );
  }
}
