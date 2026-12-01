import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Cast, Check, ChevronRight, CircleHelp, Download, Laptop, Smartphone, Tv, Wifi, X } from 'lucide-react';
import Sender from './Sender';
import Receiver from './Receiver';
import ProgramArt from './ProgramArt';
import HaiCast from './HaiCast';

type GuideTab = 'iPhone' | 'Android' | 'Computer';
type Panel = 'install' | 'guide' | null;
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function currentRoute() {
    const [name, code = ''] = window.location.hash.slice(1).split('/');
    return { name: ['tv', 'join', 'haicast'].includes(name) ? name : 'home', code: code.slice(0, 24) };
}

function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const dismiss = useRef(onClose);
    dismiss.current = onClose;
    useEffect(() => {
        const el = dialog.current;
        const before = document.activeElement as HTMLElement | null;
        if (!el) return;
        if (typeof el.showModal === 'function') el.showModal();
        else el.setAttribute('open', '');
        const cancel = (e: Event) => { e.preventDefault(); dismiss.current(); };
        el.addEventListener('cancel', cancel);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            el.removeEventListener('cancel', cancel);
            if (typeof el.close === 'function' && el.open) el.close();
            document.body.style.overflow = overflow;
            before?.focus();
        };
    }, []);
    return (
        <dialog className="info-dialog" ref={dialog} aria-labelledby="dialog-heading" onClick={e => {
            if (e.target === e.currentTarget) onClose();
        }}>
            <div className="dialog-body">
                <div className="dialog-head"><h2 id="dialog-heading">{title}</h2>
                    <button className="icon-button" onClick={onClose} aria-label="Close"><X size={21}/></button>
                </div>
                {children}
            </div>
        </dialog>
    );
}

function Guide({ tab, setTab }: { tab: GuideTab; setTab: (value: GuideTab) => void }) {
    return <>
        <div className="guide-switch" aria-label="Choose a device">
            {(['iPhone','Android','Computer'] as const).map(t =>
                <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
        </div>
        <h3>Pair with a TV browser</h3>
        <ol className="directions">
            <li>Connect both devices to the same home Wi-Fi. Open BIMja Screen Cast in a WebRTC-capable browser on the TV.</li>
            <li>On the TV, select <b>Open TV receiver</b> and <b>Show pairing code</b>. Scan the QR code with your phone or enter the code under <b>Connect to TV</b>.</li>
            <li>{tab === 'iPhone'
                ? <>Tap <b>Share screen</b> and choose what Safari offers. Safari on iOS 27 supports the screen picker. If the Home Screen app has no picker, open the link in Safari.</>
                : tab === 'Android'
                ? <>Select <b>Share screen</b> if your browser offers it, or send a photo or video. For whole-phone mirroring to a Google Cast TV, open Google Home, select the TV and use its screen-casting option.</>
                : <>Select <b>Share screen</b> and pick a tab, window or entire display. To include sound, enable audio in the picker when offered.</>}</li>
        </ol>
        {tab === 'iPhone' && <div className="guide-note"><h3>Using HaiCast on a Haier TV?</h3>
            <p><a href="#haicast">Open the BIMja TV Connector guide</a> to set up AirPlay on your Haier Android TV or mirror through a Windows laptop.</p>
            <p>If your TV already supports Apple AirPlay, enable it in settings. For other compatible Android TVs, the connector can install <a href="https://play.google.com/store/apps/details?id=io.github.jqssun.airplay" target="_blank" rel="noreferrer">AirPlay Receiver &amp; Server by jqssun</a>.</p>
            <p>On your iPhone, swipe down from the top-right, tap <b>Screen Mirroring</b>, select the TV or receiver name and enter the TV PIN if prompted.</p></div>}
        {tab !== 'iPhone' && <div className="guide-note"><h3>If pairing stalls</h3><p>Keep the receiver open. Guest Wi-Fi, a VPN or network isolation can block a direct connection. Try the main Wi-Fi and generate a fresh code.</p></div>}
    </>;
}

export default function App() {
    const [route, setRoute] = useState(currentRoute);
    const [panel, setPanel] = useState<Panel>(null);
    const [tab, setTab] = useState<GuideTab>('iPhone');
    const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
    const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches
        || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    useEffect(() => {
        const change = () => { setRoute(currentRoute()); setPanel(null); window.scrollTo(0, 0); };
        const installAvailable = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
        const didInstall = () => { setInstalled(true); setPrompt(null); };
        window.addEventListener('hashchange', change);
        window.addEventListener('beforeinstallprompt', installAvailable);
        window.addEventListener('appinstalled', didInstall);
        if ('serviceWorker' in navigator && location.protocol === 'https:') {
            navigator.serviceWorker.register('./sw.js').catch(() => undefined);
        }
        return () => {
            window.removeEventListener('hashchange', change);
            window.removeEventListener('beforeinstallprompt', installAvailable);
            window.removeEventListener('appinstalled', didInstall);
        };
    }, []);
    const showGuide = (value: GuideTab) => { setTab(value); setPanel('guide'); };
    const home = () => { window.location.hash = ''; };
    const showInstall = async () => {
        if (!prompt) { setPanel('install'); return; }
        try {
            await prompt.prompt();
            await prompt.userChoice;
        } catch { setPanel('install'); }
        setPrompt(null);
    };
    return <>
        {route.name === 'haicast' ? <HaiCast windows={route.code === 'windows'}/> :
            route.name === 'tv' ? <Receiver bridge={route.code === 'windows'}
                onBack={route.code === 'windows' ? () => { window.location.hash = 'haicast/windows'; } : home}/> : route.name === 'join'
            ? <Sender key={route.code} initialCode={route.code} onBack={home} onGuide={() => showGuide('iPhone')}/>
            : <div className="home-shell">
                <header className="home-nav">
                    <div className="wordmark"><Cast aria-hidden="true" size={30} strokeWidth={2.35}/><span>BIMja Screen Cast</span></div>
                    <div className="top-actions">
                        <button className="nav-guide" onClick={() => showGuide('iPhone')}><CircleHelp size={16}/>Setup guide</button>
                        <button className="install-button" onClick={showInstall}>{installed ? <Check size={16}/> : <Download size={16}/>}
                            <span>{installed ? 'Home screen app' : 'Add to home screen'}</span></button>
                    </div>
                </header>
                <main className="home-main">
                    <section className="home-hero">
                        <div className="hero-copy">
                            <h1>Your screen,<br/><em>on the TV.</em></h1>
                            <p>Mirror your iPhone to a Haier TV, or pair with a browser to share a screen, photo or video.</p>
                            <div className="hero-actions">
                                <a href="#haicast" className="btn primary"><Smartphone size={19}/>iPhone to Haier TV<ArrowRight size={17}/></a>
                                <a href="#join" className="btn secondary"><Cast size={19}/>Connect to TV</a>
                                <a href="#tv" className="btn secondary"><Tv size={19}/>Open TV receiver</a>
                            </div>
                        </div>
                        <ProgramArt/>
                    </section>
                    <section className="device-guides" aria-labelledby="guide-label">
                        <header><h2 id="guide-label">Device guide</h2><span><Wifi size={15}/>Same Wi-Fi</span></header>
                        <div className="guide-grid">
                            {([{ name: 'iPhone', title: 'iPhone & iPad', hint: 'Safari and AirPlay', Icon: Smartphone },
                               { name: 'Android', title: 'Android', hint: 'Browser and Google Cast', Icon: Tv },
                               { name: 'Computer', title: 'Mac & Windows', hint: 'Tabs, windows and displays', Icon: Laptop }] as const)
                                .map(({name, title, hint, Icon}) => <button key={name} className="device-card" onClick={() => showGuide(name)}>
                                    <span className="device-icon"><Icon size={22}/></span><span className="device-desc"><b>{title}</b><small>{hint}</small></span><ChevronRight size={17}/>
                                </button>)}
                        </div>
                    </section>
                </main>
            </div>}
        {panel && <Overlay title={panel === 'guide' ? 'Device guide' : 'Add BIMja Screen Cast to your home screen'} onClose={() => setPanel(null)}>
            {panel === 'guide' ? <Guide tab={tab} setTab={setTab}/> : installed
                ? <p className="install-copy">BIMja Screen Cast is already open as a home-screen app on this device.</p>
                : <>
                    <h3>On iPhone or iPad</h3>
                    <ol className="directions"><li>Open this link directly in <b>Safari</b>.</li><li>Tap <b>Share</b>. If it’s under <b>More</b>, open that menu first.</li><li>Choose <b>Add to Home Screen</b>, turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.</li></ol>
                    <div className="guide-note"><h3>On Android or a computer</h3><p>In a compatible browser, open its menu and select <b>Install app</b> or <b>Add to Home screen</b>.</p></div>
                </>}
        </Overlay>}
    </>;
}
