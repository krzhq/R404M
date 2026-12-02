/**
 * "AI output" for the demo. In the real product this JSON would come from the
 * lesson-parsing pipeline; here it is a fixed fixture so the demo is deterministic.
 */

export interface Question {
  before: string;
  after: string;
  options: string[];
  answer: number;
  idiom: string;
  meaning: string;
  /** Miss Aidana's context-aware clue */
  hint: string;
}

export interface RoomSet {
  terminal: string;
  room: string;
  theme: string;
  questions: Question[];
}

export const ROOM_SETS: RoomSet[] = [
  {
    terminal: "Terminal 01",
    room: "The Archive",
    theme: "Startup & work ethic",
    questions: [
      {
        before: "Our new developer started on Monday and wanted to",
        after: ", so she shipped her first feature on day one.",
        options: ["hit the ground running", "beat around the bush", "spill the beans", "call it a day"],
        answer: 0,
        idiom: "hit the ground running",
        meaning: "to start something immediately and with a lot of energy",
        hint: "She didn't waste a single minute! Imagine a sprinter whose feet are already moving the moment they touch the track. Which idiom is about starting fast?",
      },
      {
        before: "If we",
        after: "on security testing, hackers will break into our servers.",
        options: ["get the ball rolling", "cut corners", "hit the nail on the head", "break a leg"],
        answer: 1,
        idiom: "cut corners",
        meaning: "to lower the quality of work to do it faster or cheaper",
        hint: "Remember: when a startup rushes the MVP and sacrifices quality, they're taking shortcuts… think about edges and corners!",
      },
      {
        before: "The pitch is tomorrow morning, so the whole team will",
        after: "tonight to finish the slides.",
        options: ["miss the boat", "go back to square one", "burn the midnight oil", "let the cat out of the bag"],
        answer: 2,
        idiom: "burn the midnight oil",
        meaning: "to work late into the night, usually before a deadline",
        hint: "Picture the team working by lamplight long after midnight. Before electricity, people burned something to keep working late…",
      },
    ],
  },
  {
    terminal: "Terminal 02",
    room: "Server Matrix",
    theme: "Tech & problem solving",
    questions: [
      {
        before: "We can't just copy our competitors. To win, we need to",
        after: "and build something new.",
        options: ["spill the beans", "cut corners", "think outside the box", "call it a day"],
        answer: 2,
        idiom: "think outside the box",
        meaning: "to find a creative, unconventional solution",
        hint: "Copying is 'inside' the usual rules. To build something new, your thinking has to escape the container. What shape is that container?",
      },
      {
        before: "Everyone knows our app is too slow, but nobody talks about it. It's the",
        after: "of every team meeting.",
        options: ["piece of cake", "elephant in the room", "icing on the cake", "apple of my eye"],
        answer: 1,
        idiom: "an elephant in the room",
        meaning: "an obvious, serious problem that nobody wants to discuss",
        hint: "It's huge, everyone can see it, and nobody mentions it. Think of the biggest animal you could ever squeeze into a meeting room!",
      },
      {
        before: "The investors rejected our prototype, so it's",
        after: "for the design team.",
        options: ["a piece of cake", "on cloud nine", "under the weather", "back to the drawing board"],
        answer: 3,
        idiom: "back to the drawing board",
        meaning: "to start again after a plan has failed",
        hint: "The prototype failed, so the designers need a blank page again. Where do designers sketch their very first ideas?",
      },
    ],
  },
  {
    terminal: "Terminal 03",
    room: "Command Core",
    theme: "Presentation & collaboration",
    questions: [
      {
        before: "Start your pitch with a funny story to",
        after: "with the judges.",
        options: ["burn bridges", "break the ice", "hit the sack", "face the music"],
        answer: 1,
        idiom: "break the ice",
        meaning: "to relieve tension and make people feel comfortable at the start",
        hint: "At the start of a pitch, the room feels a little frozen and cold. A funny story helps to… crack that cold layer!",
      },
      {
        before: "Before the demo, let's have a quick meeting so the whole team is",
        after: ".",
        options: ["under the weather", "out of the blue", "in hot water", "on the same page"],
        answer: 3,
        idiom: "on the same page",
        meaning: "to completely understand and agree with each other",
        hint: "If the whole team reads the same plan at the same moment, they're literally looking at the same… what in a book?",
      },
      {
        before: "Every founder should explain what unique skills they",
        after: ".",
        options: ["bring to the table", "sweep under the rug", "throw in the towel", "bite off more than they can chew"],
        answer: 0,
        idiom: "bring to the table",
        meaning: "to offer a useful skill or value to a team or project",
        hint: "Imagine a meeting table where each founder places a gift. What skill do you put down in front of everyone?",
      },
    ],
  },
];

export const ALL_QUESTIONS = ROOM_SETS.flatMap((r) => r.questions);

export const LESSON = {
  file: "Startup_and_Tech_Idioms.pdf",
  size: "4.2 MB",
  slides: 18,
  words: "2,340",
  topic: "Startup & Tech Idioms",
  level: "B2",
  className: "11B · English",
  lobbyCode: "404-K7Q",
  vocabulary: ALL_QUESTIONS.map((q) => q.idiom),
};
