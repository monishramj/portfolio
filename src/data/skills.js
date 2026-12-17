import { siPython, siCplusplus, siJavascript, siPytorch, siReact, siFlutter, siFastapi, siPostgresql, siDocker } from 'simple-icons';

// Selected from public/resume.pdf; descriptions point to work on the résumé.
export const SKILLS = [
  { name: 'Python', icon: siPython, category: 'Language', detail: 'My go-to. Speech analysis for the aphasia lab, and a chess move generator that does 140k+ nodes a second.' },
  { name: 'FastAPI', icon: siFastapi, category: 'Backend', detail: 'Part of the Campout backend, next to the C++ game server.' },
  { name: 'PyTorch', icon: siPytorch, category: 'Machine learning', detail: 'Trained a small chess evaluator on 10M+ positions, and use it for the aphasia speech work.' },
  { name: 'C / C++', icon: siCplusplus, category: 'Language', detail: "Campout's game server (20 Hz, up to 50 players) and the firmware on a haptic VR glove." },
  { name: 'React', icon: siReact, category: 'Frontend', detail: 'A 35+ component borrower portal at work, and this site.' },
  { name: 'Flutter', icon: siFlutter, category: 'Mobile', detail: 'Co-built UPlate with it: menus, meal picks and photo food logging for 800+ students.' },
  { name: 'PostgreSQL', icon: siPostgresql, category: 'Database', detail: 'The database behind Campout.' },
  { name: 'Docker', icon: siDocker, category: 'Infrastructure', detail: 'Containers for the Campout stack.' },
  { name: 'JavaScript', icon: siJavascript, category: 'Language', detail: 'This site: the 3D TV and everything you click on.' },
];
