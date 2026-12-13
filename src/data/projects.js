import { siCplusplus, siFastapi, siPostgresql, siDocker, siPython, siMongodb, siThreedotjs, siArduino, siUnity, siPytorch } from 'simple-icons';

const base = import.meta.env.BASE_URL;

// Logos for the tech list: simple-icons, or a file in public/logos: C# and matplotlib from devicon (MIT); Grok
// (Grok-icon.svg) and WebSockets (WebSocket_colored_logo.svg) from Wikimedia Commons (CC0).
export const TECH_ICONS = { 'C#': `${base}logos/csharp.svg`, matplotlib: `${base}logos/matplotlib.svg`, Grok: `${base}logos/grok.svg`, WebSockets: `${base}logos/websocket.svg`, 'C++': siCplusplus, FastAPI: siFastapi, PostgreSQL: siPostgresql, Docker: siDocker, Python: siPython, 'MongoDB Atlas': siMongodb, 'Three.js': siThreedotjs, Arduino: siArduino, Unity: siUnity, PyTorch: siPytorch };
// Each one links to its official site.
export const TECH_LINKS = {
  'C++': 'https://isocpp.org', FastAPI: 'https://fastapi.tiangolo.com', PostgreSQL: 'https://www.postgresql.org', Docker: 'https://www.docker.com',
  WebSockets: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API', Python: 'https://www.python.org', Grok: 'https://x.ai/grok',
  'MongoDB Atlas': 'https://www.mongodb.com/atlas', 'Three.js': 'https://threejs.org', Arduino: 'https://www.arduino.cc', Unity: 'https://unity.com',
  'C#': 'https://learn.microsoft.com/dotnet/csharp/', PyTorch: 'https://pytorch.org', matplotlib: 'https://matplotlib.org',
};

export const PROJECTS = [
  {
    title: 'Campout',
    desc: 'A browser survival game for up to 50 players, kept in sync by a custom C++ server at 20 updates per second.',
    tech: ['C++', 'FastAPI', 'PostgreSQL', 'Docker', 'WebSockets'],
    img: `${base}images/campout.png`,
    fit: 'contain',
    github: 'https://github.com/monishramj/campout',
    featured: true,
  },
  {
    title: 'FlyBy',
    desc: 'Search and rescue that ranks drone sightings with a local model and reads radio reports with an LLM. 2nd overall at HackGT 13.',
    tech: ['Python', 'Grok', 'MongoDB Atlas', 'Three.js'],
    img: `${base}images/flyby.png`,
    fit: 'contain',
    github: 'https://github.com/monishramj/flyby',
    devpost: 'https://devpost.com/software/flyby-fdxcua',
    featured: true,
  },
  {
    title: 'MedVR Haptic Glove',
    desc: 'A haptic glove for the Oculus Quest that tracks your fingers in real time, so you can feel virtual objects in Unity.',
    tech: ['Arduino', 'Unity', 'C#'],
    img: `${base}images/vrglove.jpg`,
    github: 'https://github.com/monishramj/medvr-haptic-glove',
    featured: true,
  },
  {
    title: 'Monkish',
    desc: 'A chess engine with a six-layer CNN trained on 10M Stockfish-scored positions, searching 140,000+ nodes per second.',
    tech: ['Python', 'PyTorch', 'matplotlib'],
    img: `${base}images/chess_eval.png`,
    fit: 'contain',
    github: 'https://github.com/monishramj/monkish',
    featured: true,
  },
];
