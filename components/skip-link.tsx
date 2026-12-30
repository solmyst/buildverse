"use client";
// The address holds the open tab or building, so the link moves focus without changing it.
export default function SkipLink() {
  return (
    <a
      href="#main-content"
      className="skip-link"
      onClick={(event) => {
        event.preventDefault();
        document.getElementById("main-content")?.focus();
      }}
    >
      Skip to content
    </a>
  );
}
