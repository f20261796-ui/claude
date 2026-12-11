import type { StarlitConfig } from "./schema";

/** Fictional couple used for the public demo. */
export function demoConfig(brandUrl: string): StarlitConfig {
  const p = (n: number) => `/starlit/demo/${n}.jpg`;
  return {
    key: "demo",
    to: "Meera",
    from: "Kabir",
    start: "2026-04-14",
    occasion: "valentine",
    question: "Will you be my Valentine?",
    yesLine: "I knew it.",
    letter: [
      "Hey Meera,",
      "Somewhere between the first awkward coffee and the hundredth late-night call, you became my favourite part of every day.",
      "Thank you for the patience, the terrible puns and for always saving me the last bite.",
      "I made you a little sky. Every star in it is for you.",
    ],
    moments: ["The coffee that turned into three hours.", "Rain, one umbrella, zero complaints.", "The month of inside jokes.", "When you met my friends and they liked you more."],
    photos: [
      { src: p(1), label: "City lights", caption: "The night we got lost on purpose." },
      { src: p(2), label: "Goa", caption: "The sunset you made me wait for." },
      { src: p(3), label: "Dinner", caption: "Our first proper date." },
      { src: p(4), label: "Stars", caption: "You pointed at a plane and called it a star." },
      { src: p(5), label: "Spring", caption: "Petals in your hair for a week." },
      { src: p(6), label: "Us", caption: "My favourite picture of all." },
    ],
    brandUrl,
  };
}
