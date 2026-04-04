"use client";

export default function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === "dark";

  return (
    <button
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-pressed={isDark}
      className="sim-theme-toggle"
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      type="button"
      onClick={onToggle}
    >
      <span
        aria-hidden="true"
        className={`sim-theme-toggle-icon ${isDark ? "sim-theme-toggle-icon-dark" : "sim-theme-toggle-icon-light"}`}
      >
        {isDark ? (
          <svg fill="none" viewBox="0 0 24 24">
            <path
              d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
        ) : (
          <svg fill="none" viewBox="0 0 24 24">
            <circle
              cx="12"
              cy="12"
              r="4"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
            <path d="M12 2v2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M12 20v2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M4.93 4.93l1.41 1.41" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M17.66 17.66l1.41 1.41" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M2 12h2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M20 12h2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M4.93 19.07l1.41-1.41" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            <path d="M17.66 6.34l1.41-1.41" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
        )}
      </span>
      <span className="sim-theme-toggle-label">{isDark ? "Dark" : "Light"} mode</span>
    </button>
  );
}
