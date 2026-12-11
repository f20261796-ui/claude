/** Starter content shown (and editable) in the form. Same spirit as the template's own defaults. */
export const DEFAULT_REASONS = [
  "The way you laugh at your own jokes before you finish them.",
  "You make ordinary days feel like plans.",
  "How you remember the tiny things I say.",
  "Your good-morning texts.",
  "You are the calmest place I know.",
  "Your voice at the end of a long day.",
  "You make me want to be a bit better.",
  "All our inside jokes, already.",
  "The way you look at me when you think I am not looking.",
  "You chose me, and you keep choosing me.",
  "Even our boring days are my favourite days.",
  "Because the future has you in it.",
];
export const DEFAULT_OPEN = [
  { title: "you miss me", text: "Close your eyes for a second. That warm, slightly annoying feeling is me, missing you right back.\nText me “now” and I will call you, whatever I am doing." },
  { title: "you can’t sleep", text: "Forget counting sheep. Count the things we still haven’t done together. You will be asleep long before you run out.\nAnd if you are still awake, I am probably thinking about you too." },
  { title: "you’ve had a bad day", text: "Whatever happened today does not get to decide who you are. You are kind and clever and a lot stronger than you think.\nDrink some water, get under a blanket, and let me spoil you tomorrow." },
  { title: "you need a laugh", text: "Picture me trying to dance. Now picture me trying to look cool while doing it.\nYes, it is exactly as bad as you think. You are smiling now, so my work here is done." },
];
export const DEFAULT_COUPONS = [
  { title: "Breakfast in bed", text: "Any morning you like. Coffee exactly the way you take it." },
  { title: "A day where you’re always right", text: "Every argument, every restaurant choice. Valid for 24 hours." },
  { title: "One surprise date", text: "I plan all of it. You just show up." },
];
export const defaultLetter = (to: string) =>
  `Hey ${to || "you"},\n\nThere are a hundred small things I never say out loud, so I made you a little sky instead.\n\nThank you for the laughs, the patience and all the late-night calls.\n\nI can’t wait to see what comes next, with you in it.`;

/** Same rule as the gift page: days → weeks → months → years. */
export function duration(start: string) {
  const s = new Date(start + "T00:00:00");
  if (isNaN(+s)) return null;
  const now = new Date();
  const days = Math.max(0, Math.floor((+now - +s) / 864e5));
  let mo = (now.getFullYear() - s.getFullYear()) * 12 + now.getMonth() - s.getMonth();
  if (now.getDate() < s.getDate()) mo--;
  if (mo >= 24) return { n: Math.floor(mo / 12), u: "year", days };
  if (mo >= 2) return { n: mo, u: "month", days };
  if (days >= 14) return { n: Math.floor(days / 7), u: "week", days };
  return { n: Math.max(1, days), u: "day", days };
}
