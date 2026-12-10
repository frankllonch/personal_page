/** The words of the page itself: navigation, headings, labels, buttons. */
export interface UI {
  nav: { projects: string; experience: string; education: string; useless: string; contact: string };
  sections: { projects: string; experience: string; education: string; useless: string };
  skills: string;
  languages: string;
  contact: string;
  elsewhere: string;
  source: string;
  after: string;
  status: { new: string; upcoming: string };
  kind: { personal: string; client: string; uni: string; tfg: string };
  useless: {
    radar: { title: string; line: string };
    shader: { title: string; line: string };
    start: string;
    clickToPlay: string;
    expand: string;
    shrink: string;
    close: string;
  };
  /** The language toggle's accessible name. */
  language: string;
}

export const en: UI = {
  nav: { projects: "Projects", experience: "Experience", education: "Education", useless: "Useless stuff", contact: "Contact" },
  // The useless title is spelled like this on purpose.
  sections: { projects: "Projects", experience: "Experience", education: "Education", useless: "useless stuff u didnt know u needed" },
  skills: "Skills",
  languages: "Languages",
  contact: "Contact",
  elsewhere: "Elsewhere",
  source: "Source",
  after: "After gabrielferrate.com",
  status: { new: "New", upcoming: "Upcoming" },
  kind: { personal: "Personal", client: "Client", uni: "Uni work", tfg: "TFG" },
  useless: {
    radar: {
      title: "Flight radar",
      line: "Which planes are above you right now, where they came from and where they are going. It asks for your location.",
    },
    shader: {
      title: "Wavy shader",
      line: "A surface of waves to bend, poke and recolour. Drag to orbit, scroll to zoom, click for ripples.",
    },
    start: "Start",
    clickToPlay: "Click to play",
    expand: "Expand over the page",
    shrink: "Shrink back into the page",
    close: "Close",
  },
  language: "Language",
};
