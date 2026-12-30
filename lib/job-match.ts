import { experiences, labProjects, personal, projects, skillGroups } from "@/lib/data";
// Reads a job post in the visitor's browser and answers each need it recognises with a line from this portfolio.
// Needs it cannot prove are said out loud: they are either only on the skills list, or not shown here at all.
export type Proof = { building: string; floor: number; where: string; line: string };
export type Need = { id: string; label: string; asked: string; proofs: Proof[] };
export type JobMatch = { proven: Need[]; listed: Need[]; missing: Need[]; years: string | null };

const parkRooms = ["Motor insurance", "Test drives", "Phonebook", "First internship"];
// `line` is always copied from lib/data.ts; tests/job-match.test.mjs checks that.
const park = (floor: number, line: string): Proof => ({ building: "experience", floor, where: `Park+ · ${parkRooms[floor]}`, line });
const build = (id: string, line: string): Proof => ({ building: id, floor: 0, where: projects.find((item) => item.id === id)!.name.replace(/ \(.*/, ""), line });
const lab = (id: string, line: string): Proof => {
  const floor = labProjects.findIndex((item) => item.id === id);
  return { building: "lab", floor, where: labProjects[floor].name, line };
};
// Every project whose stack names the tool, best known first.
const uses = (tool: RegExp): Proof[] => [
  ...projects.filter((item) => item.stack.some((name) => tool.test(name))).map((item) => build(item.id, item.tagline)),
  ...labProjects.filter((item) => item.stack.some((name) => tool.test(name))).map((item) => lab(item.id, item.tagline)),
];
type Rule = { id: string; label: string; words: RegExp; proofs?: Proof[] };
const tool = (label: string, words: RegExp, inStack = words): Rule => ({ id: label.toLowerCase(), label, words, proofs: uses(inStack) });
const rules: Rule[] = [
  { id: "research", label: "User research", words: /\b(?:user|customer|market|qualitative)[ -](?:research|interviews?|insights?|feedback|discovery|needs)\b|\b(?:talk(?:ing)?|speak(?:ing)?|listen(?:ing)?|interview(?:ing)?|time) (?:directly )?(?:to |with )?(?:our |real )?(?:customers?|users?)\b|\bproduct discovery\b|\busability test\w*/i, proofs: [
    park(0, "conducting 60–80 customer feedback calls daily (1,000+ total interactions)"),
    park(2, "Identified that users lacked confidence in dealers and vehicle recommendations") ] },
  { id: "prd", label: "PRDs and specs", words: /\bPRDs?\b|\b(?:product|feature|functional) (?:requirements?|specs?|specifications?)\b|\buser stor(?:y|ies)\b|\bwrite (?:clear )?(?:specs|requirements)\b/i, proofs: [
    park(0, "Translated user insights into PRDs, user flows, and wireframes"),
    park(1, "Defined user flows and feature specifications for Dealer Review and Test Drive Review") ] },
  { id: "funnel", label: "Funnels and conversion", words: /\bfunnels?\b|\bconversions?\b|\bactivation\b|\bdrop-?offs?\b/i, proofs: [
    park(1, "informing a funnel redesign that grew daily bookings from 50 to 100+ (2×)"),
    park(0, "redesigning key parts of the funnel including vehicle verification, quote discovery, policy comparison, and pricing presentation") ] },
  { id: "growth", label: "Growth and engagement", words: /\bgrowth\b|\bengagement\b|\bretention\b|\bre-?engag\w+|\blifecycle\b/i, proofs: [
    park(0, "Pitched and launched a WhatsApp re-engagement channel"),
    park(2, "Scaled the feature to 4,000+ DAU") ] },
  { id: "launch", label: "Launching products", words: /\b(?:launch(?:es|ed|ing)?|go-to-market|GTM|zero[- ]to[- ]one|0 ?(?:to|-|→) ?1)\b/i, proofs: [
    park(0, "Part of the core team that scaled the Motor Insurance vertical from 2,000 to 14,000 DAU (7×)"),
    park(2, "Proposed and launched Phonebook to surface trusted contacts") ] },
  { id: "team", label: "Working across teams", words: /\bcross-?functional(?:ly)?\b|\bstakeholders?\b|\b(?:with|across) (?:the )?(?:engineering|engineers|design|designers|teams)\b|\bcollaborat\w+/i, proofs: [
    park(1, "I worked with designers and engineers to simplify test-drive bookings"),
    park(3, "collaborating closely with engineering teams during feature development") ] },
  { id: "data", label: "Data analysis", words: /\bdata[- ](?:driven|informed|analysis|analytics)\b|\banaly(?:tics|tical|se|ze|sis)\b|\bmetrics\b|\bKPIs?\b/i, proofs: [
    park(1, "Analysed friction in test-drive booking and lead management"),
    lab("chat-analyzer", "Parser, analytics, relationship graph, topics and timeline") ] },
  { id: "prototype", label: "Prototypes and wireframes", words: /\bprototyp\w+|\bwirefram\w+|\bmock-?ups?\b|\buser flows?\b/i, proofs: [
    park(2, "Built prototypes and collaborated on contact-sync infrastructure and matching logic"),
    lab("synapse", "A working browser prototype and a researched production blueprint") ] },
  { id: "tradeoffs", label: "Priorities and trade-offs", words: /\bprioriti[sz]\w+|\btrade-?offs?\b|\bdecision[- ]making\b|\bproduct (?:sense|thinking|judge?ment)\b/i, proofs: [
    build("relay-voice", "The demo separates conversational quality from external execution."),
    build("interview-ace", "A simpler product, but individual practice is a hard market to monetise.") ] },
  { id: "b2b", label: "B2B products", words: /\bB2B\b|\bSaaS\b|\benterprise\b/i, proofs: [
    build("interview-ace", "a hiring workspace where companies build a role from their job description and rubric"),
    build("relay-voice", "Teams exploring AI calling need to test a real conversation") ] },
  { id: "consumer", label: "Consumer products", words: /\bB2C\b|\bconsumer\b/i, proofs: [
    park(2, "Scaled the feature to 4,000+ DAU by syncing and matching more than 10 million contacts"),
    build("interview-ace", "B2C: voice interviews with Maya across six rounds") ] },
  { id: "insurance", label: "Insurance and fintech", words: /\bfintech\b|\binsurance\b|\binsurtech\b|\bfinancial (?:services|products)\b/i, proofs: [
    park(0, "I helped launch motor insurance at Park+.") ] },
  { id: "mobility", label: "Cars and mobility", words: /\bautomotive\b|\bmobility\b|\bvehicles?\b|\bdealers?(?:hips?)?\b/i, proofs: [
    park(1, "scaling to 200+ dealer reviews and 250+ vehicle reviews daily"),
    build("trip-helper", "Built an end-to-end trip planner that estimates tolls, fuel, and even food expenses.") ] },
  { id: "ai", label: "AI products", words: /\bAI\b|\bLLMs?\b|\bGen(?:erative )?AI\b|\bmachine learning\b|\bGPT\b|\bartificial intelligence\b/i, proofs: [
    build("interview-ace", "NVIDIA inference powers questions and reports, AssemblyAI transcribes answers, Sarvam voices the interviewer"),
    lab("truthgraph", "TruthGraph extracts the factual claims in a text, finds evidence, and explains exactly how each trust score was computed.") ] },
  { id: "voice", label: "Voice and conversation", words: /\bvoice\b|\bspeech\b|\bconversational\b|\bchat ?bots?\b|\bAI agents?\b|\bagentic\b/i, proofs: [
    build("relay-voice", "A single-workspace browser voice demo with English, Hindi, and Hinglish conversations"),
    build("interview-ace", "voice interviews with Maya across six rounds, adaptive follow-ups") ] },
  { id: "rag", label: "RAG and search", words: /\bRAG\b|\bretrieval\b|\bembeddings?\b|\bvector (?:search|databases?|DBs?)\b|\bsemantic search\b/i, proofs: [
    lab("truthgraph", "Hybrid retrieval fuses BM25, MiniLM embeddings and a source-trust prior"),
    build("resume-tailor", "uses retrieval-augmented generation to support relevant edits") ] },
  { id: "vision", label: "Computer vision", words: /\bcomputer vision\b|\bimage (?:recognition|processing)\b|\bOpenCV\b/i, proofs: [
    lab("meetingport", "MediaPipe segmentation and hand landmarks feed a plain-Python gesture classifier"),
    build("ascii-camera", "TypeScript implementation using a hidden canvas for pixel sampling.") ] },
  { id: "privacy", label: "Privacy and security", words: /\bprivacy\b|\bsecurity\b|\bGDPR\b/i, proofs: [
    lab("context-os", "ownership is checked on every read and write"),
    lab("daykit", "56 browser tools that keep your files on your device.") ] },
  { id: "testing", label: "Automated tests", words: /\bCI ?\/ ?CD\b|\b(?:unit|automated|integration) test\w*/i, proofs: [
    lab("meetingport", "130 automated tests run in CI."),
    lab("daykit", "Tests, a dependency audit and a deploy run on every push to main.") ] },
  { id: "api", label: "APIs and backends", words: /\bREST(?:ful)?\b|\bAPIs?\b|\bback-?end\b|\bmicroservices\b/i, proofs: [
    build("krate", "the REST API uses Go's standard net/http"),
    build("relay-voice", "A FastAPI workspace with SQLite persistence, agent and contact management") ] },
  { id: "systems", label: "Linux and containers", words: /\bLinux\b|\bcontainers?\b|\boperating systems?\b/i, proofs: [
    build("krate", "Runs a Linux process with its own hostname, process list, mounts and network") ] },
  tool("React", /\breact(?:\.?js)?\b(?! (?:native|to|quickly|fast))/i),
  tool("Next.js", /\bnext\.?js\b/i),
  tool("TypeScript", /\btypescript\b/i),
  tool("JavaScript", /\bjavascript\b/i, /javascript|vanilla js/i),
  tool("Node.js", /\bnode(?:\.?js)?\b/i, /^node\.js$|^express$/i),
  tool("Python", /\bpython\b/i),
  tool("FastAPI", /\bfastapi\b/i),
  tool("Flask", /\bflask\b/i),
  // "Go" is also an ordinary word, so it only counts in a list of languages or next to a job word.
  tool("Go", /\bgolang\b|\bGo\b(?=\s*(?:[,/);]|or\b|and [A-Z]|developer|engineer|programming))(?<=[,/(;]\s*Go|\b(?:or|and|in|with|using) Go|^Go)/m, /^Go$/),
  tool("Java", /\bjava\b(?!script)/i, /^java$/i),
  tool("Spring Boot", /\bspring(?: ?boot)?\b/i),
  tool("Flutter", /\bflutter\b|\bdart\b/i),
  tool("Docker", /\bdocker\b/i),
  tool("MySQL", /\bmysql\b/i),
  tool("SQLite", /\bsqlite\b/i),
  tool("Electron", /\belectron\b/i),
  tool("Tailwind CSS", /\btailwind\b/i),
  // Named on the skills list, with no project here that shows them.
  { id: "sql", label: "SQL", words: /\bSQL\b/i },
  { id: "ab", label: "A/B Thinking", words: /\bA ?\/ ?B\b|\bexperiment(?:s|ation)\b/i },
  ...(["Figma", "Metabase", "Excel", "Jira", "Notion", "Postman", "MoEngage", "Firebase", "GCP", "PostgreSQL", "Redis", "ChromaDB", "C++", "DSA", "System Design"] as const).map((name): Rule => ({
    id: name.toLowerCase(), label: name,
    words: ({
      Excel: /\bExcel\b(?! (?:in|at)\b)/, Notion: /\bNotion\b/, GCP: /\bGCP\b|\bGoogle Cloud\b/i, PostgreSQL: /\bpostgres(?:ql)?\b/i, "C++": /\bC\+\+/i,
      DSA: /\bDSA\b|\bdata structures\b|\balgorithms\b/i,
    } as Record<string, RegExp>)[name] ?? new RegExp(`\\b${name}\\b`, "i"),
  })),
  // Often asked for, and nothing in this portfolio shows them.
  ...([
    ["Roadmap ownership", /\broad-?maps?\b/i], ["OKRs", /\bOKRs?\b/i], ["Agile and Scrum", /\bagile\b|\bscrum\b|\bsprints?\b/i], ["Managing people", /\b(?:people|team) management\b|\bmanag(?:e|ing) a team\b|\bdirect reports\b/i],
    ["AWS", /\bAWS\b|\bAmazon Web Services\b/i], ["Azure", /\bazure\b/i], ["Kubernetes", /\bkubernetes\b|\bk8s\b/i], ["Terraform", /\bterraform\b/i], ["Kafka", /\bkafka\b/i],
    ["iOS and Swift", /\biOS\b|\bSwift(?:UI)?\b/], ["Kotlin", /\bkotlin\b/i], ["React Native", /\breact native\b/i], ["Angular", /\bangular\b/i], ["Vue", /\bvue(?:\.?js)?\b/i], ["C#", /\bC#|\.NET\b/i], ["PHP", /\bPHP\b/i], ["Rust", /\bRust\b/],
    ["Tableau", /\btableau\b/i], ["Power BI", /\bpower ?bi\b/i], ["Looker", /\blooker\b/i], ["Amplitude", /\bamplitude\b/i], ["Mixpanel", /\bmixpanel\b/i], ["Google Analytics", /\bgoogle analytics\b/i],
    ["Snowflake", /\bsnowflake\b/i], ["Spark", /\b(?:apache |py)spark\b/i], ["Salesforce", /\bsalesforce\b/i], ["MBA", /\bMBA\b/], ["Payments", /\bpayments\b/i], ["Healthcare", /\bhealth-?care\b|\bhealth-?tech\b/i], ["Pricing", /\bpricing\b/i],
  ] as [string, RegExp][]).map(([label, words]): Rule => ({ id: label.toLowerCase(), label, words })),
];
const onSkillsList = new Set(skillGroups.flatMap((group) => group.skills.map((skill) => skill.name)));

export function matchJob(post: string): JobMatch {
  const result: JobMatch = { proven: [], listed: [], missing: [], years: post.match(/\b\d+\s*(?:\+|(?:-|–|to)\s*\d+\+?)?\s*(?:years?|yrs?)\b(?=[^.\n]{0,40}experience| (?:of )?(?:building|shipping|writing|working|managing|leading|developing|designing))/i)?.[0] ?? null };
  for (const { words, proofs = [], id, label } of rules) {
    const asked = words.exec(post)?.[0];
    if (!asked) continue;
    const need = { id, label, asked, proofs: proofs.slice(0, 2) };
    (proofs.length ? result.proven : onSkillsList.has(label) ? result.listed : result.missing).push(need);
  }
  return result;
}
// The buildings that answer at least one need, with the needs each one answers.
export function litBuildings(match: JobMatch): Record<string, string[]> {
  const lit: Record<string, string[]> = {};
  for (const need of match.proven) for (const { building } of need.proofs) if (!lit[building]?.includes(need.label)) (lit[building] ??= []).push(need.label);
  return lit;
}
// A first message the visitor can edit. It carries the need names, never the pasted post.
export function roleLink(match: JobMatch) {
  const list = (needs: Need[]) => needs.map((need) => `- ${need.label}`);
  const open = [...match.listed, ...match.missing];
  const body = [`Hi ${personal.name.split(" ")[0]},`, "", "I matched a role against your city.", ...(match.proven.length ? ["", "Your work covers:", ...list(match.proven)] : []), ...(open.length ? ["", "I would like to hear more about:", ...list(open)] : []), "", "The role: "].join("\n");
  return `mailto:${personal.email}?subject=${encodeURIComponent("A role for you")}&body=${encodeURIComponent(body)}`;
}
// What the experience line can honestly say when a post asks for years.
export const experienceAnswer = `${experiences.length} product internships at Park+, and I graduate in ${personal.graduating}.`;
export const samplePost = `Associate Product Manager, AI products

You will:
- Talk to customers and turn user research into clear PRDs
- Improve onboarding funnels and conversion with a data-driven approach
- Work cross-functionally with engineering and design to launch features
- Shape our voice AI assistant and its LLM quality

You have:
- 1+ years of product experience
- SQL and experience with A/B tests
- Python is a plus
- You have owned a roadmap`;
