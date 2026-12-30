"use client";
// A page left open across a new release can ask for files that no longer exist; a reload fetches the new ones.
export default function PageError() {
  return (
    <main className="page-error">
      <h1>This page needs a reload.</h1>
      <p>A part of the city did not load. Your place in the address bar is kept.</p>
      <button type="button" onClick={() => window.location.reload()}>Reload</button>
      <a href="https://anush.tech/">Open the text portfolio</a>
    </main>
  );
}
