// Where the live content is stored. The key is a publishable key: it is meant to be public.
const DB_URL = "https://dmdwaoiiwnncfvgomnib.supabase.co";
const DB_KEY = "sb_publishable_cYaSOQRkSQ5slX4kiSPB-A_iFMN6R-Y";

// Starting content. It shows until you save something in admin.html,
// and again if the database cannot be reached.
const STARTER = {
  profile: {
    tagline: "Biomedical Engineering, BUET",
    intro: "I build with AI, code and electronics, and explain engineering in Bangla.",
    status: "Now building: Brain Tumor Detector",
    about: "I'm a Biomedical Engineering undergraduate at BUET, Dhaka. My projects sit where medicine meets computing: MRI images, walking data, sensors and motors.\n\nMost of my time now goes into AI: training models, learning how they work inside, and explaining them in animated Bangla videos.",
    photo: "img/abeer.webp"
  },
  skills: [
    { name: "Python", group: "Code", level: 60 },
    { name: "HTML / CSS", group: "Code", level: 85 },
    { name: "JavaScript", group: "Code", level: 60 },
    { name: "C / C++", group: "Code", level: 60 },
    { name: "PyTorch", group: "AI and data", level: 30 },
    { name: "Data analysis", group: "AI and data", level: 60 },
    { name: "Arduino", group: "Hardware and design", level: 60 },
    { name: "SolidWorks", group: "Hardware and design", level: 30 },
    { name: "Manim", group: "Video and animation", level: 60 },
    { name: "Blender", group: "Video and animation", level: 30 }
  ],
  projects: [
    { title: "Brain Tumor Detector", text: "A deep learning model that looks for tumors in brain MRI images.", skills: ["Python", "PyTorch"], status: "In progress", image: "", live: "", code: "" },
    { title: "BME Live Routine", text: "Class tests, labs and the weekly routine for my BUET class, with phone notifications. Class representatives update it themselves.", skills: ["JavaScript", "HTML / CSS"], status: "Live", image: "img/routine.webp", live: "https://bme-live-routine.pages.dev/", code: "https://github.com/NahiarAbeer/ct-routine" },
    { title: "Gait Analysis", text: "Compares ground reaction forces between different walking patterns, using force data from each foot.", skills: ["Python", "Data analysis"], status: "", image: "img/gait.webp", live: "", code: "https://github.com/NahiarAbeer/Gait-Analysis-Assisting-Codes" },
    { title: "Joystick Servo Control", text: "One joystick steers two servo motors, and its button switches an LED.", skills: ["Arduino", "C / C++"], status: "", image: "img/joystick.webp", live: "", code: "https://github.com/NahiarAbeer/JoyStick-with-ServoMotor" },
    { title: "Penalty", text: "A football penalty game that runs in the browser.", skills: ["JavaScript", "HTML / CSS"], status: "", image: "img/penalty.webp", live: "https://nahiarabeer.github.io/Penalty/", code: "https://github.com/NahiarAbeer/Penalty" },
    { title: "Football Face Matcher", text: "Upload a photo and see which footballer you look like.", skills: ["JavaScript"], status: "", image: "", live: "https://nahiarabeer.github.io/PlayerFaceSimilarity/", code: "https://github.com/NahiarAbeer/PlayerFaceSimilarity" }
  ],
  updates: [],
  videos: [],
  focus: ["Finding brain tumors in MRI images with deep learning", "Building and training neural networks in PyTorch", "Bangla videos that show how AI works"],
  writings: [],
  ranks: [
    { name: "BUET", rank: "720", note: "" },
    { name: "BUP", rank: "72", note: "" },
    { name: "MIST", rank: "165", note: "" },
    { name: "RUET", rank: "360", note: "" },
    { name: "Dhaka University", rank: "1202", note: "" },
    { name: "KUET", rank: "1626", note: "" },
    { name: "CUET", rank: "2046", note: "" },
    { name: "Medical (MBBS)", rank: "5840", note: "Missed by 0.5 marks" }
  ]
};

// A skill level is a number from 5 to 100
const levelName = n => n < 40 ? "Learning" : n < 75 ? "Comfortable" : "Strong";

// Fills in anything missing, and brings content saved by the first version up to date
function complete(d) {
  d = { ...STARTER, ...d, profile: { ...STARTER.profile, ...(d && d.profile) } };
  delete d.teaching;
  if (d.profile.about.includes("I tutor students")) d.profile.about = STARTER.profile.about;
  d.skills = d.skills.map(s => ({ ...s, level: s.level <= 3 ? [0, 30, 60, 85][s.level] : s.level,
    group: s.group === "Teaching and video" ? "Video and animation" : s.group }));
  return JSON.parse(JSON.stringify(d));
}

// Small helper: make an element. Text always goes in as text, never as HTML.
function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const safeUrl = u => /^https:\/\//i.test(u || "") ? u : "";
const safeImage = u => /^(https:\/\/|img\/)/i.test(u || "") ? u : "";
const videoId = u => ((u || "").match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([\w-]{11})/) || [])[1] || "";
