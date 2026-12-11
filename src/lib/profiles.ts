import type { PortfolioData } from "./portfolio-types";

/**
 * Hand-built profiles served at /p/<slug> without going through the
 * order flow (e.g. the founder's own resume site). Rendered by exactly the
 * same Portfolio component as customer sites.
 */
const img = (f: string) => `/me/${f}`;
const art = (id: string) => `https://claude.ai/artifact/${id}`;

export const PROFILES: Record<string, PortfolioData> = {
  "ishan-fulbandhe": {
    slug: "ishan-fulbandhe",
    name: "Ishan Fulbandhe",
    headline: "Creative developer & founder — building cinematic things for the web",
    city: "BITS Pilani, India",
    intro: "I design and ship interactive websites, WebGL experiments and study tools — and I'm building IDENTITY., a studio that gives anyone a cinematic portfolio.",
    about:
      "I'm a first-year Computer Science & Engineering student at BITS Pilani who can't stop building things for the screen. I work across product, design and code: from a full-stack portfolio platform with payments and an admin dashboard, to shaders that bend light around a black hole.\n\nI use AI as a serious engineering tool — I direct it, review it and ship with it — which lets me move from idea to live product in days. Outside of code I write worked-solution guides for physics and maths so my batch can learn faster, and I enjoy case competitions in HR and engineering.",
    photoUrl: "",
    resumeUrl: "",
    email: "f20261796@pilani.bits-pilani.ac.in",
    phone: "+91 80108 86536",
    style: "cinematic",
    accent: "#e1121b",
    education: [
      {
        institution: "BITS Pilani",
        degree: "B.E.",
        field: "Computer Science & Engineering",
        startYear: "2026",
        endYear: "2030",
        grade: "",
      },
    ],
    skills: [
      { name: "AI-assisted development", level: 5 },
      { name: "Creative coding", level: 5 },
      { name: "WebGL & GLSL shaders", level: 4 },
      { name: "UI / UX & web design", level: 4 },
      { name: "Next.js & React", level: 4 },
      { name: "TypeScript", level: 3 },
      { name: "Supabase & Postgres", level: 3 },
      { name: "Physics & maths problem solving", level: 4 },
      { name: "Case analysis & presentations", level: 4 },
    ],
    projects: [
      {
        title: "IDENTITY. — portfolio studio",
        description:
          "A startup I founded: people fill a 10-step form, upload their work, pay by UPI and get a cinematic personal website at their own link. Includes a WebGL 'hold to enter' portal, a raymarched 3D red-room scroll scene, signed direct-to-storage uploads, manual payment verification and a secure admin dashboard.",
        tech: ["Next.js", "TypeScript", "Supabase", "WebGL / GLSL", "Tailwind", "Motion"],
        imageUrl: img("identity.jpg"),
        githubUrl: "https://github.com/f20261796-ui/claude",
        liveUrl: "",
      },
      {
        title: "Moonshine Spine Hospital",
        description:
          "A hospital website where a glowing 3D spine stays pinned on a night sky and rotates and zooms to each region — neck, mid back, lower back, sacrum — as you scroll through services, the care team and a booking form.",
        tech: ["Three.js", "Scroll animation", "Web design"],
        imageUrl: img("moonshine.jpg"),
        githubUrl: "",
        liveUrl: art("5qurjD8fjGV1TF96V7ezGr"),
      },
      {
        title: "Five Months of Us",
        description:
          "A cinematic, interactive story site told in light. Hold a glowing heart to open it, then scroll through eleven chapters where particles morph into a heart, a galaxy, a lily of ninety thousand points and a constellation — with a 3D film ribbon to wind, letters to open, scratch cards, drawings that turn into stars, and a fireworks countdown at the end.",
        tech: ["Three.js", "Particles", "Interaction design", "Storytelling"],
        imageUrl: img("five-months.jpg"),
        githubUrl: "",
        liveUrl: art("BvMeRN4JFhA3cuq1a5SdVi"),
      },
      {
        title: "Event Horizon",
        description:
          "A real-time GLSL shader: carry a black hole across a deep-space nebula and watch it bend the light behind it with gravitational lensing and a Doppler-shifted accretion disk. Hold to feed it and grow its mass.",
        tech: ["GLSL", "WebGL", "Raymarching-style lensing"],
        imageUrl: img("event-horizon.jpg"),
        githubUrl: "",
        liveUrl: art("DGdeYsXoerFJcHfvda6A8H"),
      },
      {
        title: "Turing Patterns",
        description:
          "A live Gray–Scott reaction–diffusion simulation that grows coral, zebra stripes, spots and mazes from two virtual chemicals — paint with the cursor to seed new growth. Morphogenesis you can play with.",
        tech: ["Simulation", "Canvas", "Numerical methods"],
        imageUrl: img("turing.jpg"),
        githubUrl: "",
        liveUrl: art("HQ9Hq2TXChLKdJnfVeFHi8"),
      },
      {
        title: "Ink in Water",
        description:
          "Thousands of particles advected through a curl-noise flow field: tap to drop ink that blooms and curls, drag to stir. Part of a series of 40+ interactive generative pieces I've built.",
        tech: ["Curl noise", "Particles", "Generative art"],
        imageUrl: img("ink-in-water.jpg"),
        githubUrl: "",
        liveUrl: art("4dfZFyzynkJSt7kL6JGbvb"),
      },
      {
        title: "Solved with Theory — physics series",
        description:
          "Worked-solution guides for quantum mechanics and waves (tunnelling, matter waves, Schrödinger's equation, forced and coupled oscillations). Every question first teaches the theory it needs from zero, then solves it step by step to a boxed answer.",
        tech: ["Physics", "KaTeX", "Teaching"],
        imageUrl: img("tunnelling.jpg"),
        githubUrl: "",
        liveUrl: art("LX7hGgoBdaQhvcQicokVEX"),
      },
      {
        title: "HUL — recruitment & employer branding",
        description:
          "Group case study on Hindustan Unilever: its recruitment sources, employee value proposition and the LIME programme, evaluated with HRM concepts and turned into a recommendation with a rollout plan and measures.",
        tech: ["HRM", "Case analysis", "Presentation"],
        imageUrl: img("hul.jpg"),
        githubUrl: "",
        liveUrl: "",
      },
      {
        title: "NimbusCloud — cooling design",
        description:
          "An engineering consulting case: four data-centre cooling options weighed against each other, a proposed design, the cost case for the CFO and the main risks.",
        tech: ["Engineering", "Decision analysis", "Presentation"],
        imageUrl: img("nimbus.jpg"),
        githubUrl: "",
        liveUrl: "",
      },
    ],
    experience: [
      {
        company: "IDENTITY.",
        role: "Founder",
        kind: "Full-time",
        duration: "2026 — Present",
        description:
          "Designed and built the product end to end — brand, landing page, onboarding, UPI payment flow, portfolio generator and admin tools — and run it as a business selling personal websites through Instagram.",
      },
    ],
    achievements: [],
    certifications: [],
    socials: [{ label: "GitHub", url: "https://github.com/f20261796-ui" }],
  },
};

export const getProfile = (slug: string) => PROFILES[slug] ?? null;
