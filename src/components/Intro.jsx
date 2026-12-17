import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

// Follow Damselfly at 150px with a mask so the script stays connected.
const penStroke = 'M5 -33 L-9 -9 Q29 -49 15 -17 C56 -61 23 -11 62 -23 L70 -27 C80 -35 61 -19 61 -6 Q61 2 75 -13 C82 -25 74 -33 71 -26 Q74 -12 117 -29 L103 -2 Q147 -45 137 -18 Q132 5 182 -28 Q155 13 201 -18 L227 -36 Q231 -37 228 -32 C229 -45 215 -31 221 -20 C227 -5 203 19 200 11 Q197 -5 263 -30 Q312 -81 309 -93 Q301 -97 245 7 Q283 -43 279 -17 Q279 1 321 -27';

// Resolves once the pen has finished (or there's no intro). The 3D TV waits for it: parsing it on the
// main thread mid-stroke made the handwriting stutter.
let markWritten;
// eslint-disable-next-line react-refresh/only-export-components -- one shared promise, fine to full-reload on edit
export const nameWritten = new Promise(resolve => { markWritten = resolve; });
// The page's own entrance (the purple circle rising, the text blurring in) waits for the .entered class; see index.css.
// Each block's delay grows with its distance from the written name, so the text follows the cover's radial lift.
const ENTERING = '.experience li, .identity-bottom > nav, .social-links, .screen-caption, .corner'; // same list as text-in in index.css
const enter = (ox = 0, oy = 0) => {
  if (document.documentElement.classList.contains('entered')) return; // once: re-timing mid-animation makes items blink
  const far = Math.hypot(innerWidth, innerHeight);
  document.querySelectorAll(ENTERING).forEach(el => {
    const r = el.getBoundingClientRect(); // nearest edge, where the opening reaches it first
    const d = Math.hypot(Math.max(r.left - ox, 0, ox - r.right), Math.max(r.top - oy, 0, oy - r.bottom));
    el.style.setProperty('--d', `${(d / far * .8).toFixed(3)}s`);
  });
  document.documentElement.classList.add('entered');
};

export default function Intro() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState('loading');
  const [anchor, setAnchor] = useState(null);

  useEffect(() => {
    if (reduced) return;
    // Never keep the page covered if the font is unavailable.
    const timer = setTimeout(() => setPhase('done'), 4000);
    document.fonts.load('150px Damselfly').then(
      () => setPhase(current => current === 'loading' ? 'writing' : current),
      () => setPhase('done'),
    );
    return () => clearTimeout(timer);
  }, [reduced]);

  useEffect(() => {
    if (phase !== 'writing') return;
    const sync = () => {
      const h1 = document.querySelector('.signature h1');
      if (!h1) return setAnchor(null);
      const { left, top } = h1.getBoundingClientRect();
      const name = h1.querySelector('.first-name').getBoundingClientRect(); // the cover opens outward from the written name
      const ox = name.left + name.width / 2, oy = name.top + name.height / 2;
      setAnchor({ left, top, fontSize: getComputedStyle(h1).fontSize, ox, oy, origin: { '--ox': `${ox}px`, '--oy': `${oy}px` } });
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [phase]);

  useEffect(() => { if (reduced || phase === 'done') { markWritten(); enter(); } }, [reduced, phase]);

  if (reduced || phase === 'done') return null;
  return (
    <div className={`intro ${phase}`} aria-hidden="true" style={anchor?.origin}
      onAnimationStart={event => { if (event.animationName === 'signature-out') enter(anchor?.ox, anchor?.oy); }} // the page comes in as the cover lifts
      onAnimationEnd={event => {
        if (event.animationName === 'write-name') markWritten();
        if (event.target === event.currentTarget) setPhase('done');
      }}>
      {phase === 'writing' && (
        <div className={`intro-name ${anchor ? 'anchored' : ''}`} style={anchor ? { left: anchor.left, top: anchor.top, fontSize: anchor.fontSize } : undefined}>
          <svg viewBox="-20 -105 350 130">
            <mask id="pen-monish" maskUnits="userSpaceOnUse" x="-20" y="-105" width="350" height="130">
              <path d={penStroke} pathLength="1" />
              <path className="dot" d="M193 -48 L192 -45" pathLength="1" />
            </mask>
            <text mask="url(#pen-monish)" fill="currentColor">monish</text>
          </svg>
          <span className="first-name" style={{ visibility: 'hidden' }}>monish</span>{' '}
          <span className="last-name">{['ramesh', 'jayakumar'].map((word, w) => <span key={word}>{[...word].map((c, i) => <i key={i} style={{ '--i': i + (w ? 7 : 0) }}>{c}</i>)}{w ? '' : ' '}</span>)}</span>
        </div>
      )}
    </div>
  );
}
