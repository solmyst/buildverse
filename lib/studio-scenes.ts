import type { Wall } from "@/components/city/number-wall";

// The short read for each station. Full records and links remain in data.ts.
export const projectStops: Record<string, string[]> = {
  krate: [
    "A container hides a lot of Linux machinery. I wanted to see where isolation starts.",
    "Run a process with its own view of the system and a limit on resources.",
    "I used Go system calls for namespaces, cgroups for limits and OverlayFS for layered files.",
  ],
  "resume-tailor": [
    "Students have trouble spotting which experience fits a job description.",
    "Compare the role with a résumé and see which details to highlight.",
    "I built a matching and scoring workflow that suggests targeted résumé changes.",
  ],
  memeforge: [
    "I wanted to caption photos without uploading them to an outside service.",
    "Choose a style and generate a caption on your own computer.",
    "I connected a Next.js editor to local vision models through Ollama.",
  ],
  "f1-dashboard": [
    "Checking a race meant switching away from work.",
    "Shrink a simulated race dashboard into a floating widget.",
    "I built a resizable Electron window and animated the layout changes with CSS.",
  ],
  "trip-helper": [
    "A fuel estimate alone misses tolls and meals on Indian road trips.",
    "Plan a route and budget for fuel, tolls and food together.",
    "I paired a Flutter app with a Spring Boot service to estimate distance and costs.",
  ],
  "sand-art": [
    "I wanted a brush whose marks could fall, slide and pile up.",
    "Drop colored grains or mirror a stroke across the canvas.",
    "I built a particle grid in p5.js and limited updates to keep it responsive.",
  ],
  "ascii-camera": [
    "How do you keep a moving subject readable using only text?",
    "Watch characters change as the camera sees brighter or darker areas.",
    "I sampled frames on a hidden canvas and mapped brightness to characters in TypeScript.",
  ],
  "relay-voice": [
    "Teams needed a way to try an AI call and review what happened.",
    "Try an English, Hindi or Hinglish conversation and inspect the call afterwards.",
    "I brought browser calling and review together in one workspace.",
  ],
  daykit: [
    "Everyday file tasks often require an upload or an account.",
    "Choose from 56 browser tools while files stay on your device.",
    "I kept files in memory and moved PDF processing to a Web Worker.",
  ],
  meetingport: [
    "A video call shows whatever the camera sees.",
    "Make a hand sign to disappear from the call and leave the room visible.",
    "I used MediaPipe and a Python gesture classifier to control a virtual camera.",
  ],
  "chat-analyzer": [
    "Long WhatsApp threads make it hard to see how conversations change.",
    "Explore a chat export by relationship, topic or time.",
    "I built a parser, SQLite storage and a relationship graph behind a FastAPI service.",
  ],
  truthgraph: [
    "An AI answer can sound convincing even when evidence is missing.",
    "Follow each claim to its evidence and see how the score was calculated.",
    "I connected claim extraction, Wikipedia retrieval and evidence assessment.",
  ],
  "context-os": [
    "Work history gets scattered across meetings, tasks and decisions.",
    "Search a private project and trace a record back to its source.",
    "I separated original sources from curated context and checked ownership on reads and writes.",
  ],
  synapse: [
    "When people move teams, the reasons behind decisions can disappear.",
    "Trace a decision to its owner, reasoning and dependencies.",
    "I prototyped retrieval with source references and a review step for knowledge changes.",
  ],
};
export const journeys: Record<
  string,
  { title: string; labels: string[]; notes: string[]; walls?: Wall[] }
> = {
  "park-plus-product": {
    title: "From quote to policy",
    labels: ["Listen to buyers", "Rework the quote", "Track policy sales"],
    notes: [
      "I made 60–80 feedback calls a day to learn where buyers stopped.",
      "I redesigned verification, quote discovery, comparison and pricing, then launched WhatsApp reminders.",
      "In eight weeks our team grew daily policy sales from 5 to 60 and daily active users from 2,000 to 14,000.",
    ],
    walls: [
      { total: 80, columns: 16, lit: 60, upTo: 80, figure: "60–80 calls a day", caption: "Each light is one call. The dim ones came on busier days." },
      { total: 100, columns: 20, lit: 6, figure: "About 6 in every 100", caption: "Each light is a WhatsApp message that brought someone back to the app. 49K+ sent, 3K+ opens." },
      { total: 60, columns: 12, lit: 60, from: 5, figure: "5 → 60 policies a day", caption: "Each light is one policy sold in a day. The white ones are where we started." },
    ],
  },
  "park-plus-growth": {
    title: "Who do you trust?",
    labels: ["Find the trust gap", "Match contacts", "See adoption"],
    notes: [
      "Car buyers lacked confidence in dealer and vehicle recommendations.",
      "I launched Phonebook so buyers could find people they knew who owned a car or had taken a test drive.",
      "Phonebook reached 4,000+ daily active users after matching more than 10 million contacts against the Park+ network.",
    ],
    walls: [
      { total: 4000, columns: 125, lit: 1, from: 1, figure: "One buyer", caption: "The white light is the buyer. Everyone around them is a stranger." },
      { total: 4000, columns: 125, lit: 24, from: 1, figure: "People they know", caption: "Phone contacts who own a car or have taken a test drive. The number shown is an example." },
      { total: 4000, columns: 125, lit: 4000, figure: "4,000+ people a day", caption: "Each light is one daily Phonebook user." },
    ],
  },
  "park-plus-foundations": {
    title: "How a feature takes shape",
    labels: ["Discover", "Plan", "Build together"],
    notes: [
      "I joined discovery discussions to understand how a product idea starts.",
      "I followed planning conversations to see how the team turned ideas into feature work.",
      "Working with engineers during development helped me understand how a feature is implemented.",
    ],
  },
};
