"use client";
import { useEffect, useState } from "react";
import { Link2 } from "lucide-react";
// Every building page has its own address; this puts it on the clipboard.
export default function CopyLink({ floor }: { floor?: number }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [floor]);
  return (
    <button type="button" onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true), () => setCopied(false))}>
      <Link2 size={15} aria-hidden="true" /> <span role="status">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}
