import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RiArrowLeftSFill, RiArrowRightSFill, RiGithubFill, RiLinkedinBoxFill, RiTwitterXFill, RiMailFill, RiCheckFill, RiFileTextFill, RiCloseFill, RiAppStoreFill } from '@remixicon/react';
import { siDevpost } from 'simple-icons';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
// import ContributionGraph from '../components/ContributionGraph'; // hidden for now; see the commented usage below
import { shelfFrame } from '../components/shelfLayout';
import { PROJECTS, TECH_ICONS, TECH_LINKS } from '../data/projects';
import { SKILLS } from '../data/skills';
import { EXPERIENCE } from '../data/experience';
import { nameWritten } from '../components/Intro';
import NotFound from './NotFound';

// The TV and its shelf (all of three.js) load together and only on desktop, so phones never download them.
let VhsShelf;
const ModelViewer = lazy(() => nameWritten.then(() => Promise.all([import('../components/ModelViewer'), import('../components/VhsShelf')]).then(([viewer, shelf]) => { VhsShelf = shelf.default; return viewer; })));
const Egg = lazy(() => import('../components/Egg'));
const SECTIONS = ['about', 'projects', 'skills'];
const LABELS = ['me', 'projects', 'skills'];
const base = import.meta.env.BASE_URL;
const ABOUT = { id: 'about', title: 'About me', img: `${base}images/monish.jpeg` };
const CHANNELS = PROJECTS.map(project => ({ ...project, id: project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));
const projectUrl = index => `/projects/${CHANNELS[index].id}`;

const DevpostIcon = ({ size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={siDevpost.path} fill="currentColor" /></svg>;
const ICONS = { prev: RiArrowLeftSFill, next: RiArrowRightSFill, github: RiGithubFill, linkedin: RiLinkedinBoxFill, x: RiTwitterXFill, mail: RiMailFill, check: RiCheckFill, resume: RiFileTextFill, close: RiCloseFill, devpost: DevpostIcon, store: RiAppStoreFill };
const Icon = ({ name, size = 19 }) => { const Glyph = ICONS[name]; return <Glyph size={size} aria-hidden="true" />; };

// brand logo in its own colour (black ones flipped to white so they show on the dark page)
const SkillIcon = ({ skill }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={skill.icon.path} fill={`#${skill.icon.hex === '000000' ? 'ffffff' : skill.icon.hex}`} /></svg>;

// Hand-drawn "click a tape" note: fades in once the skills view has been up for HINT_DELAY_MS, and fades back out
// as soon as a tape is clicked (or the section is left). Clicking first means it never shows. Resets on reload.
const HINT_DELAY_MS = 4000;
function ClickHint({ active }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setOn(true), HINT_DELAY_MS);
    return () => { clearTimeout(timer); setOn(false); };
  }, [active]);
  return <img className={`click-hint ${on ? 'shown' : ''}`} src={`${base}images/click-left.png`} alt="" aria-hidden="true" />;
}

// Fibonacci tiling behind the layout: 13 × 8 golden rectangle split into 8, 5, 3, 2, 1, 1 squares.
const FIB_GRID = 'M0 0H13V8H0ZM5 0V8M0 3H5M3 0V3M3 2H5M4 2V3';
// every cell line inside the 13 × 8 rectangle, drawn in the same SVG as the squares and spiral (see .golden in index.css)
const CELL_GRID = [...Array(14)].map((_, x) => `M${x} 0V8`).join('') + [...Array(9)].map((_, y) => `M0 ${y}H13`).join('');
const SPIRAL = 'M13 0A8 8 0 0 1 5 8A5 5 0 0 1 0 3A3 3 0 0 1 3 0A2 2 0 0 1 5 2A1 1 0 0 1 4 3A1 1 0 0 1 3 2';

const AUTOPLAY_MS = 9000;
const EMAIL = 'mrameshj@purdue.edu';
// Same counter and key as the previous site, so the existing count carries on. Only production
// loads count (/hit); local development just reads it (/get) so testing doesn't inflate it.
const VISITS_URL = `https://abacus.jasoncameron.dev/${import.meta.env.PROD ? 'hit' : 'get'}/monishramj.dev/pageviews`;

// Copies the address instead of opening a mail app (which many visitors don't have set up).
// If the clipboard isn't available (insecure context, permission denied) it falls back to mailto.
function EmailButton() {
  const [copied, setCopied] = useState(false);
  const [fading, setFading] = useState(false); // the popup fades out very quickly before it is removed
  const timers = useRef([]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); } catch { window.location.href = `mailto:${EMAIL}`; return; }
    timers.current.forEach(clearTimeout);
    setCopied(true); setFading(false);
    timers.current = [setTimeout(() => setFading(true), 1700), setTimeout(() => { setCopied(false); setFading(false); }, 1700 + 140)];
  };
  return <button type="button" className={copied ? 'copied' : undefined} aria-label="copy email address" title={copied ? 'copied!' : 'copy email'} onClick={copy}>
    <Icon name={copied ? 'check' : 'mail'} />{copied && <span className={`copy-toast ${fading ? 'fading' : ''}`} aria-hidden="true">copied email!</span>}<span className="sr-only" role="status">{copied ? 'email copied to clipboard' : ''}</span>
  </button>;
}

class Television extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onReady?.(); } // nothing to wait for: show the photo fallback
  render() {
    const { channel, reducedMotion, view, selectedSkill, onSelectSkill, onReady } = this.props;
    const fallback = <img className="screen-fallback" src={channel.img} alt={channel.title} />;
    if (this.state.failed) return fallback;
    return <Suspense fallback={null}><ModelViewer
      url={`${base}grandmas_tv.glb`} width="100%" height="100%"
      defaultRotationX={180} defaultRotationY={0} defaultZoom={2.09}
      screenTextureSrc={channel.img} screenTextureFit={channel.fit} screenTextureFocus={channel.focus} screenDip={!reducedMotion} onReady={onReady}
      environmentPreset="dawn" enableManualZoom={false} enableManualRotation={false}
      enableMouseParallax={!reducedMotion} enableHoverRotation={!reducedMotion}
      showScreenshotButton={false} focusScreen autoFrame
      focus={view === 'skills' ? shelfFrame : 'screen'} instantFocus={reducedMotion}
    >{bounds => <VhsShelf bounds={bounds} skills={SKILLS} selected={selectedSkill} active={view === 'skills'} onSelect={onSelectSkill} />}</ModelViewer></Suspense>;
  }
}

// Text swaps (sections, carousel steps): the old text blurs out while the new blurs in over it in the same grid cell,
// drifting a few px the way the carousel turned (dir 1 / -1; 0 for sections, which only blur).
const SWAP = {
  enter: dir => ({ opacity: 0, filter: 'blur(8px)', x: 12 * dir }),
  center: { opacity: 1, filter: 'blur(0px)', x: 0 },
  exit: dir => ({ opacity: 0, filter: 'blur(8px)', x: -12 * dir }),
};
// the copy on its way out can't be clicked, focused or read out
function Leaving(props) {
  const present = useIsPresent();
  return <motion.div {...props} inert={!present} aria-hidden={!present || undefined} />;
}
const Swap = ({ id, dir = 0, transition, className = '', children }) => <div className={`caption-swap ${className}`}>
  <AnimatePresence initial={false} custom={dir}>
    <Leaving key={id} custom={dir} variants={SWAP} initial="enter" animate="center" exit="exit" transition={transition}>{children}</Leaving>
  </AnimatePresence>
</div>;

function ProjectCaption({ index, reducedMotion }) {
  // which way the carousel last turned: the shorter way round, so last → first counts as "next"
  const [turn, setTurn] = useState({ index, dir: 1 });
  const step = { duration: reducedMotion ? 0 : .16, ease: 'easeOut' };
  if (turn.index !== index) setTurn({ index, dir: (index - turn.index + CHANNELS.length) % CHANNELS.length <= CHANNELS.length / 2 ? 1 : -1 });
  const project = CHANNELS[index];
  const links = [
    ['github', project.github, 'source on github'],
    ['devpost', project.devpost, 'devpost'],
    ['store', project.store, 'app store'],
  ];
  const previous = projectUrl((index + CHANNELS.length - 1) % CHANNELS.length);
  const next = projectUrl((index + 1) % CHANNELS.length);
  return <>
    <div className="project-heading">
      <Swap id={project.id} dir={turn.dir} transition={step} className="project-title"><h2>{project.title}</h2></Swap>
      <nav className="channels" aria-label="project channels">
        <Link to={previous} aria-label="previous project"><Icon name="prev" /></Link>
        <Link to={next} aria-label="next project"><Icon name="next" /></Link>
      </nav>
    </div>
    <Swap id={project.id} dir={turn.dir} transition={step}><div className="project-details">
      {/* every description sits in one grid cell, only the current one visible: the box is always as tall as the
          longest, so the icons below never move between projects */}
      <div className="project-desc">{CHANNELS.map((item, i) => <p key={item.id} className={i === index ? 'current' : undefined} aria-hidden={i !== index || undefined}>{item.desc}</p>)}</div>
      <ul className="project-meta" aria-label="technologies">
        {project.tech.map(tech => <li key={tech}><a href={TECH_LINKS[tech]} target="_blank" rel="noopener noreferrer" title={tech}>{TECH_ICONS[tech] ? <>{typeof TECH_ICONS[tech] === 'string' ? <img src={TECH_ICONS[tech]} alt="" /> : <SkillIcon skill={{ icon: TECH_ICONS[tech] }} />}<span className="sr-only">{tech}</span></> : tech}</a></li>)}
      </ul>
      <div className="project-links">
        {links.filter(([, href]) => href).map(([icon, href, label]) => (
          <a key={icon} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
            <Icon name={icon} size={18} />
          </a>
        ))}
      </div>
    </div></Swap>
  </>;
}

export default function Home() {
  const params = useParams();
  const navigate = useNavigate();
  const projectIndex = CHANNELS.findIndex(project => project.id === params.channel);
  const view = SECTIONS.includes(params.view) ? params.view : 'about';
  const index = Math.max(0, projectIndex);
  const channel = view === 'projects' ? CHANNELS[index] : ABOUT;
  const [selectedSkill, setSelectedSkill] = useState(0);
  const [visits, setVisits] = useState(null);
  // phones get plain photos and an icon grid instead of the 3D TV; follows the window as it is resized or rotated
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  const [tvReady, setTvReady] = useState(mobile);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 760px)');
    const update = () => { setMobile(query.matches); setTvReady(query.matches); }; // the TV fades in again when it comes back
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  // mobile swaps (photo to photo, photo to skills and back): the old picture stays underneath while it blurs and fades out
  const shown = view === 'skills' ? null : channel.img; // null while the icon grid is up
  const [photo, setPhoto] = useState({ cur: shown, prev: null });
  if (photo.cur !== shown) setPhoto({ cur: shown, prev: reducedMotion ? null : photo.cur }); // no animation, so nothing to fade out
  const clearPrev = () => setPhoto(p => ({ ...p, prev: null }));
  const markTvReady = useCallback(() => setTvReady(true), []);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const preview = useRef(null);
  const nav = useRef(null);
  useLayoutEffect(() => {
    const place = () => {
      const a = nav.current?.querySelector('[aria-current]');
      if (a) nav.current.style.cssText += `--y:${a.offsetTop + 1}px;--h:${a.offsetHeight - 2}px`;
    };
    place();
    document.fonts.ready.then(place);
  }, [view]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(VISITS_URL, { signal: controller.signal }).then(r => r.json()).then(d => { if (typeof d.value === 'number') setVisits(d.value); }).catch(() => {});
    return () => controller.abort();
  }, []);
  const [skillClicked, setSkillClicked] = useState(false);
  const openPreview = () => { setPreviewOpen(true); preview.current.showModal(); };
  const pickSkill = i => { setSkillClicked(true); setSelectedSkill(i); };
  const skill = SKILLS[selectedSkill];
  const next = projectUrl((index + 1) % CHANNELS.length);

  // once the TV is up, quietly fetch every project photo so the carousel never waits on the network
  useEffect(() => {
    if (!tvReady) return;
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
    const handle = idle(() => CHANNELS.forEach(item => { new Image().src = item.img; }));
    return () => (window.cancelIdleCallback || clearTimeout)(handle);
  }, [tvReady]);

  // the stage stays hidden until the TV is fully ready (see ModelViewer's onReady); never wait forever, though
  useEffect(() => {
    const t = setTimeout(markTvReady, 10000);
    return () => clearTimeout(t);
  }, [markTvReady]);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Give readers a full interval after leaving the TV or its caption. Phones
  // have no reliable hover state, so their channels are always manual.
  const autoplay = view === 'projects' && tvReady && !mobile && !reducedMotion && tabVisible && !hovered && !focused && !previewOpen;
  useEffect(() => {
    if (!autoplay) return;
    const timer = setTimeout(() => navigate(next, { replace: true }), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [autoplay, index, next, navigate]);

  if ((params.view && !SECTIONS.includes(params.view)) || (params.channel && (view !== 'projects' || projectIndex < 0))) return <NotFound />;
  return <main className="portfolio">
    {!mobile && (
      <svg className="golden" viewBox="0 0 13 8" aria-hidden="true">
        <g>
          <path className="golden-cells" d={CELL_GRID} />
          <path className="golden-spiral" d={SPIRAL} />
          <path d={FIB_GRID} /> {/* on top: where the spiral touches a square's edge the edge stays one straight line */}
        </g>
      </svg>
    )}
    <a className="skip-link" href="#screen-content" onClick={event => { event.preventDefault(); document.getElementById('screen-content').focus(); }}>skip to content</a>
    <aside className="identity">
      <div className="signature">
        <h1><span className="first-name">monish</span> <span className="last-name">ramesh <span>jayakumar</span></span></h1>
      </div>
      <section className="experience" aria-label="experience"><ul>{EXPERIENCE.map(item => <li key={item.role}><span>{item.role}</span><span>{item.org}{item.when && ` (${item.when})`}</span></li>)}</ul></section>
      {/* <ContributionGraph /> hidden for now: re-enable together with the import above (and the graph test in tests/portfolio.spec.js) */}
      <div className="identity-bottom"><nav ref={nav} aria-label="Main navigation">{SECTIONS.map((id, i) => <Link key={id} to={id === 'about' ? '/' : `/${id}`} data-label={LABELS[i]} aria-current={view === id ? 'page' : undefined}>{LABELS[i]}</Link>)}</nav>
        <div className="social-links" aria-label="social links">
          {[
            ['github', 'github', 'https://github.com/monishramj'], ['linkedin', 'linkedin', 'https://www.linkedin.com/in/monish-rj'], ['x', 'x (twitter)', 'https://x.com/monishramj'],
          ].map(([icon, label, href]) => <a key={icon} href={href} aria-label={label} title={label} target="_blank" rel="noopener noreferrer"><Icon name={icon} /></a>)}
          <EmailButton />
          <a href={`${base}resume.pdf`} aria-label="résumé" title="résumé" target="_blank" rel="noopener noreferrer"><Icon name="resume" /></a>
          <nav className="webring" aria-label="Purdue Hackers webring">
            <a href="https://ring.purduehackers.com/previous" aria-label="previous site" title="previous site"><Icon name="prev" /></a>
            <a href="https://ring.purduehackers.com/" aria-label="Purdue Hackers webring" title="Purdue Hackers webring"><img src={`${base}images/purdue-hackers.svg`} alt="" /></a>
            <a href="https://ring.purduehackers.com/next" aria-label="next site" title="next site"><Icon name="next" /></a>
          </nav>
        </div>
      </div>
    </aside>
    <section className="screen-panel" id="screen-content" tabIndex={-1} aria-label="portfolio content" data-view={view}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }} onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className={`screen-stage ${view === 'projects' ? 'clickable' : ''} ${tvReady ? '' : 'booting'}`} role={mobile ? undefined : 'img'} aria-label={mobile ? undefined : `tv showing ${channel.title}`} onClick={view === 'projects' ? openPreview : undefined}>
        {mobile
          ? <>{photo.prev && <img className="screen-photo out" src={photo.prev} alt="" />}
            {view === 'skills'
              ? <div className="skill-grid" role="group" aria-label="skills" onAnimationEnd={clearPrev}>{SKILLS.map((item, i) => <button key={item.name} aria-label={item.name} aria-pressed={selectedSkill === i} onClick={() => setSelectedSkill(i)}><SkillIcon skill={item} /></button>)}</div>
              : <img key={photo.cur} className="screen-photo in" src={photo.cur} alt={channel.title} onAnimationEnd={clearPrev} />}
            {(view !== 'skills' || photo.prev) && <div className="glass-edge" aria-hidden="true"><i /><i /><i /><i /></div>}</>
          : <><Television channel={channel} reducedMotion={reducedMotion} onReady={markTvReady} view={view} selectedSkill={selectedSkill} onSelectSkill={pickSkill} />
            <div className="glass-edge" aria-hidden="true"><i /><i /><i /><i /></div></>}
      </div>
      {view === 'skills' && !mobile && <div className="sr-only-group" role="group" aria-label="skills">{SKILLS.map((item, i) => <button key={item.name} className="sr-only" aria-pressed={selectedSkill === i} onClick={() => pickSkill(i)}>{item.name}</button>)}</div>}
      {!mobile && <ClickHint active={view === 'skills' && tvReady && !skillClicked} />}
      <div className="screen-caption">
        <Swap id={view} transition={{ duration: reducedMotion ? 0 : .22, ease: 'easeInOut' }}>
        {view === 'about' && <div className="bio">
          <p>hi! i'm monish - learning to code, bit by bit 🐌</p>
          <p>CS @ Purdue, concentrating in ML &amp; AI. i have experience w/ UX and backend work.</p>
          <p>love movies, sketching, and I have an origami collection.</p>
        </div>}
        {view === 'projects' && <ProjectCaption index={index} reducedMotion={reducedMotion} />}
        {view === 'skills' && <div className="skill-detail" aria-live="polite" aria-atomic="true">
          <h2><SkillIcon skill={skill} />{skill.name}</h2>
          <p>{skill.detail}</p>
        </div>}
        </Swap>
      </div>
      <div className="corner">
        {!mobile && <Suspense fallback={null}><Egg reducedMotion={reducedMotion} /></Suspense>}
        {visits !== null && <span className="visits">{visits.toLocaleString()} visits</span>}
      </div>
    </section>
    <dialog ref={preview} className="image-preview" onClose={() => setPreviewOpen(false)} aria-label={`${channel.title} image preview`} onClick={event => { if (event.target === event.currentTarget) preview.current.close(); }}>
      <div className="preview-body">
        <img src={channel.img} alt={channel.title} />
        <div className="preview-caption"><span>{channel.title}</span>{channel.tech && <span>{channel.tech.join(' · ')}</span>}</div>
        <button className="preview-close" onClick={() => preview.current.close()} aria-label="close image preview"><Icon name="close" size={16} /></button>
      </div>
    </dialog>
  </main>;
}
