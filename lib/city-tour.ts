import { personal } from "@/lib/data";

export const tourStopSeconds = 10;
export const cityTour = [
  {
    id: "jecrc",
    label: "Campus",
    period: "2023 – 2027",
    name: "Where I started",
    line: "At JECRC University, I study computer science with a focus on AI and machine learning. I wanted to learn how to choose the right thing to build, too.",
    proof: "B.Tech · Computer Science",
    detail: "JECRC University, Jaipur",
  },
  {
    id: "experience",
    label: "Discovery",
    period: "Park+ · 2024",
    name: "Who do you trust?",
    line: "People hesitated to trust dealer recommendations. After my first Park+ internship, I returned and launched Phonebook so buyers could find people they knew who had tried the car.",
    proof: "4,000+",
    detail: "daily Phonebook users",
  },
  {
    id: "experience",
    label: "Growth",
    period: "Park+ · 2025",
    name: "From calls to conversions",
    line: "After working on test-drive bookings, I made 60–80 insurance feedback calls a day. I redesigned parts of the purchase flow and launched WhatsApp reminders.",
    proof: "5 → 60",
    detail: "daily policy sales · team result in 8 weeks",
  },
  {
    id: "interview-ace",
    label: "InterviewAce",
    period: "Independent build · Pilot",
    name: "Practice the next answer",
    line: "A score alone doesn’t teach you how to improve. I built a voice interviewer that asks follow-ups, gives feedback and lets you retry the answer aloud.",
    image: "/projects/Interview-practice.png",
    proof: "6 rounds",
    detail: "8 feedback dimensions",
  },
  {
    id: "relay-voice",
    label: "Relay Voice",
    period: "Independent build · Demo",
    name: "A call you can review",
    line: "I built a browser demo for English, Hindi and Hinglish calls. You can interrupt the assistant, inspect the transcript and approve the next action yourself.",
    image: "/projects/relay-voice.png",
    proof: "3 languages",
    detail: "Human-reviewed follow-ups",
  },
  {
    id: "contact",
    label: "Contact",
    period: "Next chapter",
    name: "Let’s build together",
    line:
      "I’m looking for " +
      personal.openTo +
      ". I can run discovery, prototype the product and work with engineers through launch.",
    proof: "Anush Gupta",
    detail: personal.email,
  },
];
