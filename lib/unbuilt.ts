import { personal, projects } from "@/lib/data";
// The road not taken, once per project: what I built against the option I turned down.
// Product calls come first, then engineering ones. Every word is from the recorded decision.
const order = ["interview-ace", "relay-voice", "memeforge", "krate", "resume-tailor", "f1-dashboard", "trip-helper", "sand-art", "ascii-camera"];
export type Side = "built" | "unbuilt";
export type Picks = Record<string, Side>;
export const unbuiltStops = order.map((id) => {
  const project = projects.find((item) => item.id === id)!;
  const decision = project.decisions[0];
  const [built, unbuilt] = decision.chose === "A" ? [decision.optionA, decision.optionB] : [decision.optionB, decision.optionA];
  // The notes use Markdown code marks; the cards show plain text.
  const plain = (option: typeof built) => ({ ...option, why: option.why.replaceAll("`", "") });
  return { id, name: project.name, tagline: project.tagline, question: decision.statement, built: plain(built), unbuilt: plain(unbuilt), because: decision.because.replaceAll("`", ""), differently: decision.wouldDoDifferently };
});
export type UnbuiltStop = (typeof unbuiltStops)[number];
export function verdict(picks: Picks) {
  const answered = unbuiltStops.filter((stop) => picks[stop.id]);
  const apart = answered.filter((stop) => picks[stop.id] === "unbuilt");
  return { total: answered.length, agreed: answered.length - apart.length, apart };
}
// A ready first message for a visitor who would have decided otherwise.
export function debateLink(picks: Picks) {
  const { total, agreed, apart } = verdict(picks);
  const lines = apart.map((stop) => `- ${stop.name}: you built "${stop.built.label}", I would pick "${stop.unbuilt.label}".`);
  const body = [`Hi ${personal.name.split(" ")[0]},`, "", `I walked through your Unbuilt City. We agreed on ${agreed} of ${total} decisions.`, ...(lines.length ? ["", "Where I would have chosen differently:", ...lines] : []), "", "Let's talk about it."].join("\n");
  return `mailto:${personal.email}?subject=${encodeURIComponent("Your Unbuilt City")}&body=${encodeURIComponent(body)}`;
}
