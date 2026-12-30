/** The name in a personal link such as buildverse.anush.tech/?for=Acme, cut down to plain text that fits a banner. */
export const guestName = (search: string) =>
  (new URLSearchParams(search).get("for") ?? "").replace(/[^\p{L}\p{M}\p{N} &+.'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24).trim();
