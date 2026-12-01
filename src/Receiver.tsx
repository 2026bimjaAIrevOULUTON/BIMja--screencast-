import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize, Monitor, Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { CastLink } from './connection';
import './receiver.css';

type Phase = 'welcome' | 'creating' | 'waiting' | 'connected' | 'ended';
type Room = { code: string; expiresAt: number };
type Picture = { kind: 'image' | 'video'; blob: Blob; name: string };
type Media = { kind: 'stream'; stream: MediaStream } | Picture;

function pairUrl(code: string) {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = 'join/' + encodeURIComponent(code);
    return url.href;
}

function DeviceMark() {
    return (
        <div className="rx-device" aria-hidden="true">
            <div className="rx-device-frame">
                <div className="rx-rings"><i /><i /><i /><i /></div>
            </div>
            <div className="rx-device-foot" />
        </div>
    );
}

function Playback({ media, onEnd }: { media: Media; onEnd: () => void }) {
    const stage = useRef<HTMLDivElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const hiding = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const photo = useRef<HTMLImageElement>(null);
    const [controls, setControls] = useState(true);
    const [muted, setMuted] = useState(false);
    const [paused, setPaused] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [error, setError] = useState('');
    const [screenHint, setScreenHint] = useState('');

    const reveal = useCallback(() => {
        setControls(true);
        clearTimeout(hiding.current);
        hiding.current = setTimeout(() => setControls(false), 4500);
    }, []);

    useEffect(() => {
        reveal();
        return () => clearTimeout(hiding.current);
    }, [reveal]);

    useEffect(() => {
        setScreenHint('');
        setError('');
        setPrompt('');
        setPaused(false);
        setMuted(false);
        reveal();
        if (media.kind !== 'image' || !photo.current) return;
        const local = URL.createObjectURL(media.blob);
        photo.current.src = local;
        return () => URL.revokeObjectURL(local);
    }, [media, reveal]);

    useEffect(() => {
        const el = video.current;
        if (!el || media.kind === 'image') return;
        let active = true;
        const videoUrl = media.kind === 'video' ? URL.createObjectURL(media.blob) : '';
        el.muted = false;
        if (media.kind === 'stream') el.srcObject = media.stream;
        else el.src = videoUrl;
        const start = async () => {
            try {
                await el.play();
            } catch (reason) {
                if (!active || (reason as Error).name === 'AbortError') return;
                if ((reason as Error).name === 'NotAllowedError') {
                    el.muted = true;
                    setMuted(true);
                    try { await el.play(); }
                    catch { if (active) setPrompt('Press Play on the TV to start.'); }
                } else {
                    setError('This TV could not play the video. Try an MP4 with H.264 video, or share your screen.');
                }
            }
        };
        void start();
        return () => {
            active = false;
            el.pause();
            el.srcObject = null;
            el.removeAttribute('src');
            el.load();
            if (videoUrl) URL.revokeObjectURL(videoUrl);
        };
    }, [media]);

    async function toggleSound() {
        const el = video.current;
        if (!el) return;
        const next = !el.muted;
        el.muted = next;
        setMuted(next);
        if (!next && el.paused) {
            try { await el.play(); setPrompt(''); }
            catch { setPrompt('Press Play on the TV to start.'); }
        }
        reveal();
    }

    async function togglePlay() {
        const el = video.current;
        if (!el) return;
        if (el.paused) {
            try { await el.play(); setPrompt(''); }
            catch { setPrompt('Playback could not start. Try Play again.'); }
        } else if (media.kind === 'video') {
            el.pause();
        }
        reveal();
    }

    async function fullScreen() {
        const el = stage.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
        if (!el) return;
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else if (el.requestFullscreen) await el.requestFullscreen();
            else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
            else setScreenHint('This browser already uses its largest available view.');
        } catch {
            setScreenHint('Full screen is unavailable in this TV browser.');
        }
        reveal();
    }

    const visible = controls || Boolean(error) || Boolean(prompt) || (media.kind === 'video' && paused);
    return (
        <div className="rx-stage" ref={stage} onPointerMove={reveal} onKeyDown={reveal}
            onClick={reveal} onFocus={reveal} aria-label="Receiver playback">
            {media.kind === 'image'
                ? <img className="rx-picture" ref={photo} alt={media.name}
                    onError={() => setError('This TV could not open the photo. Try a JPEG or PNG.')} />
                : <video className="rx-picture" ref={video} playsInline
                    onPause={() => setPaused(true)} onPlay={() => { setPaused(false); setPrompt(''); }}
                    onError={() => {
                        const failure = video.current?.error;
                        if (failure && failure.code !== 1) setError('This TV could not decode the video. Try an H.264 MP4 or share your screen.');
                    }} />}
            {(prompt || error) && <p className="rx-play-error" role="status">{error || prompt}</p>}
            <div className={'rx-overlay ' + (visible ? 'rx-overlay-visible' : '')}>
                <div className="rx-media-title">
                    <span className="rx-indicator" aria-hidden="true" />
                    {media.kind === 'stream' ? 'Live screen' : media.name}
                </div>
                <div className="rx-actions">
                    {media.kind !== 'image' && <>
                        {(media.kind === 'video' || prompt) && <button className="rx-btn" onClick={togglePlay}>
                            {paused ? <Play /> : <Pause />}{paused ? 'Play' : 'Pause'}
                        </button>}
                        <button className="rx-btn" onClick={toggleSound}>
                            {muted ? <VolumeX /> : <Volume2 />}{muted ? 'Enable sound' : 'Mute'}
                        </button>
                    </>}
                    <button className="rx-btn" onClick={fullScreen}><Maximize />Full screen</button>
                    <button className="rx-btn" onClick={onEnd}><Square />End session</button>
                </div>
                {screenHint && <p role="status" className="rx-screen-hint">{screenHint}</p>}
            </div>
        </div>
    );
}

export default function Receiver({ onBack, bridge = false }: { onBack: () => void; bridge?: boolean }) {
    const link = useRef<CastLink | null>(null);
    const root = useRef<HTMLElement>(null);
    const [phase, setPhase] = useState<Phase>('welcome');
    const [room, setRoom] = useState<Room | null>(null);
    const [status, setStatus] = useState('');
    const [media, setMedia] = useState<Media | null>(null);
    const [now, setNow] = useState(Date.now());

    const release = useCallback(() => {
        const previous = link.current;
        link.current = null;
        previous?.close();
    }, []);

    const end = useCallback((message: string) => {
        release();
        setRoom(null);
        setMedia(null);
        setStatus(message);
        setPhase('ended');
    }, [release]);

    useEffect(() => {
        function navigate(event: KeyboardEvent) {
            const direction = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 :
                ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 0;
            if (!direction || !root.current) return;
            const region = root.current.querySelector('.rx-stage') || root.current;
            const buttons = Array.from(region.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
            if (!buttons.length) return;
            event.preventDefault();
            const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
            const next = index === -1 ? 0 : (index + direction + buttons.length) % buttons.length;
            buttons[next].focus();
        }
        function leavePage() {
            if (link.current) end('The receiver page was closed. Get a new code to connect again.');
        }
        document.addEventListener('keydown', navigate);
        window.addEventListener('pagehide', leavePage);
        return () => {
            document.removeEventListener('keydown', navigate);
            window.removeEventListener('pagehide', leavePage);
            release();
        };
    }, [release, end]);

    useEffect(() => {
        if (phase !== 'waiting' || !room) return;
        function tick() {
            setNow(Date.now());
        }
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [phase, room]);

    async function openRoom() {
        if (link.current) return;
        if (typeof RTCPeerConnection !== 'function') {
            end('This browser does not support WebRTC. Try a newer TV browser or connect a laptop to the TV by HDMI.');
            return;
        }
        setPhase('creating');
        setStatus('');
        let session: CastLink | null = null;
        const current = () => session !== null && link.current === session;
        try {
            session = new CastLink({
                status: message => { if (current()) setStatus(message); },
                ready: () => { if (current()) { setPhase('connected'); setStatus(''); } },
                ended: message => { if (current()) end(message || 'The other device disconnected.'); },
                stream: stream => { if (current()) setMedia({ kind: 'stream', stream }); },
                file: (blob, name) => {
                    if (current()) setMedia({ kind: blob.type.startsWith('image/') ? 'image' : 'video', blob, name });
                },
                clear: () => { if (current()) { setMedia(null); setStatus(''); } },
            });
            link.current = session;
            const created = await session.create();
            if (!current()) return;
            setRoom(created);
            setNow(Date.now());
            setPhase(previous => previous === 'creating' ? 'waiting' : previous);
        } catch (reason) {
            if (!session || current()) end(reason instanceof Error ? reason.message : 'The TV could not open a pairing code. Try again.');
        }
    }

    const seconds = room ? Math.max(0, Math.ceil((room.expiresAt - now) / 1000)) : 0;
    const countdown = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    const connected = phase === 'connected';
    const waiting = phase === 'waiting' && room;

    return (
        <main className="rx-shell" ref={root}>
            {media && connected ? <Playback media={media} onEnd={() => end('The session ended.')} /> : <>
                <header className="rx-bar">
                    <span className="rx-brand"><Monitor aria-hidden="true" />{bridge ? 'Laptop receiver' : 'TV receiver'}</span>
                    <button onClick={() => { release(); onBack(); }} className="rx-back"><ArrowLeft />Back</button>
                </header>
                <div className={waiting ? 'rx-body rx-pairing' : 'rx-body rx-idle'}>
                    {waiting ? <>
                        <div className="rx-code-section">
                            <span className="rx-status"><span className="rx-indicator" />Waiting for a device</span>
                            <h1>{bridge ? 'Laptop pairing code' : 'TV pairing code'}</h1>
                            <div className="rx-code" aria-label={'Pairing code ' + waiting.code}>
                                <span>{waiting.code.slice(0, 4)}</span><span>{waiting.code.slice(4)}</span>
                            </div>
                            <p>Scan the QR code, or enter this code in the app on your phone or computer.</p>
                            {!status && <p className="rx-expiry">Expires in <strong>{countdown}</strong></p>}
                            {status && <p className="rx-detail" role="status">{status}</p>}
                            <button className="rx-btn" onClick={() => end('The pairing code was closed.')}><Square />Close code</button>
                        </div>
                        <div className="rx-qr">
                            <QRCodeSVG value={pairUrl(waiting.code)} size={192} marginSize={4} level="M"
                                bgColor="#fff9ed" fgColor="#190f13" title="Scan to pair with this TV" />
                        </div>
                    </> : <>
                        <DeviceMark />
                        <div className="rx-welcome">
                            {connected && <span className="rx-status"><span className="rx-indicator" />Device connected</span>}
                            <h1>{connected ? 'Ready to receive.' : phase === 'ended' ? 'Session closed.' : bridge ? 'Pair this laptop.' : 'Pair this TV.'}</h1>
                            <p role="status">{connected ? (status || 'Choose a screen, photo or video on the connected device.')
                                : phase === 'ended' ? status : bridge
                                ? 'Keep Windows projecting this laptop to HaiCast. Show the code here, then scan it with your iPhone.'
                                : 'Connect both devices to the same Wi-Fi. Show a code here, then open the app on your phone or computer.'}</p>
                            {connected
                                ? <button className="rx-btn" onClick={() => end('The session ended.')}><Square />End session</button>
                                : <button className="rx-btn rx-primary" onClick={openRoom} disabled={phase === 'creating'} autoFocus>
                                    {phase === 'creating' ? 'Opening receiver…' : phase === 'ended' ? 'Get new code' : 'Show pairing code'}
                                </button>}
                        </div>
                    </>}
                </div>
            </>}
        </main>
    );
}
