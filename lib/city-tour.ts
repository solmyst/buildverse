import { personal } from "@/lib/data";

export const tourStopSeconds = 10;
export const cityTour = [
  {
    id: "jecrc",
    label: "Campus",
    period: "2023 – 2027",
    name: "Where I started",
    line: "At JECRC University in Jaipur, I study computer science and AI. Four internships at Park+ taught me how to decide what to build.",
    proof: "B.Tech · Computer Science",
    detail: "JECRC University, Jaipur",
  },
  {
    id: "experience",
    label: "Discovery",
    period: "Park+ · 2024",
    name: "Advice from friends",
    line: "Car buyers wanted advice from people they knew. I launched Phonebook at Park+ to help them find contacts who owned or had tried a car.",
    proof: "4,000+",
    detail: "daily Phonebook users",
  },
  {
    id: "experience",
    label: "Growth",
    period: "Park+ · 2025",
    name: "Insurance at Park+",
    line: "I made 60–80 customer calls a day, redesigned parts of the insurance checkout and launched WhatsApp reminders. Our team grew daily sales twelvefold.",
    proof: "5 → 60",
    detail: "policies a day, in eight weeks. Each lit window is one policy",
    also: "Daily active users went from 2,000 to 14,000 in the same time",
  },
  {
    id: "interview-ace",
    label: "InterviewAce",
    period: "Independent build · Pilot",
    name: "InterviewAce",
    line: "I built InterviewAce so candidates can practise aloud and retry answers. Hiring teams can review first-round interviews in a separate workspace.",
    image: "/projects/interviewace.jpg",
    proof: "Working pilot",
    detail: "Six interview rounds, feedback in 8 areas",
  },
  {
    id: "relay-voice",
    label: "Relay Voice",
    period: "Independent build · Demo",
    name: "Relay Voice",
    line: "I built Relay Voice to test AI calls in English, Hindi and Hinglish. You can interrupt the assistant, check the transcript and approve follow-ups.",
    image: "/projects/studio/relay-voice.webp",
    proof: "Working demo",
    detail: "Talk to it in English, Hindi or Hinglish",
  },
  {
    id: "contact",
    label: "Contact",
    period: "Next chapter",
    name: "Get in touch",
    line:
      "I’m looking for " +
      personal.openTo +
      ". I enjoy talking to users, testing prototypes and building with engineers.",
    proof: "Anush Gupta",
    detail: personal.email,
  },
];
