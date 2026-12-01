import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Cast, Check, Image as ImageIcon, LoaderCircle, MonitorUp, Square, Tv } from 'lucide-react';
import { CastLink } from './connection';
import './sender.css';

type Props = { initialCode: string; onBack: () => void; onGuide: () => void };
type Phase = 'pair' | 'joining' | 'connected';
type Sharing = 'idle' | 'picking' | 'screen' | 'sending' | 'file';

const allowedTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    mp4: 'video/mp4',
    m4v: 'video/mp4',
    webm: 'video/webm',
};
const validTypes = new Set(Object.values(allowedTypes));
const maxBytes = 50 * 1024 * 1024;

function cleanCode(value: string) {
    return value.toUpperCase().replace(/[\s-]/g, '');
}

function errorText(error: unknown, fallback: string) {
    return error instanceof Error && error.message ? error.message : fallback;
}

function captureError(error: unknown) {
    if (error instanceof Error) {
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
            return 'Screen sharing was cancelled or blocked. Tap Share screen to choose a source again.';
        }
        if (error.name === 'NotSupportedError' || error.name === 'NotFoundError') {
            return 'This browser could not offer a screen to share. Try Safari, send a photo or video, or use the mirroring guide.';
        }
        if (error.name === 'NotReadableError') {
            return 'Your device could not read that screen. Choose another source or end an existing screen capture.';
        }
    }
    return errorText(error, 'The screen could not be shared. Try again or open the mirroring guide.');
}

function normaliseFile(file: File) {
    if (validTypes.has(file.type)) return file;
    if (file.type && file.type !== 'application/octet-stream' && file.type !== 'video/x-m4v') return null;
    const type = allowedTypes[file.name.split('.').pop()?.toLowerCase() || ''];
    return type ? new File([file], file.name, { type, lastModified: file.lastModified }) : null;
}

export default function Sender({ initialCode, onBack, onGuide }: Props) {
    const [code, setCode] = useState(() => cleanCode(initialCode));
    const [phase, setPhase] = useState<Phase>('pair');
    const [sharing, setSharing] = useState<Sharing>('idle');
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [filename, setFilename] = useState('');
    const [percent, setPercent] = useState(0);
    const link = useRef<CastLink | null>(null);
    const activeStream = useRef<MediaStream | null>(null);
    const action = useRef(0);
    const fileInput = useRef<HTMLInputElement>(null);
    const codeInput = useRef<HTMLInputElement>(null);
    const hasScreenPicker = typeof navigator.mediaDevices?.getDisplayMedia === 'function';

    function releaseStream() {
        activeStream.current?.getTracks().forEach(track => track.stop());
        activeStream.current = null;
    }

    function releaseLink() {
        action.current++;
        const current = link.current;
        link.current = null;
        releaseStream();
        current?.close();
    }

    useEffect(() => () => { releaseLink(); }, []);

    function reset(message: string) {
        releaseLink();
        setPhase('pair');
        setSharing('idle');
        setFilename('');
        setPercent(0);
        setStatus(message);
        setError('');
    }

    async function connect(event: FormEvent) {
        event.preventDefault();
        if (link.current) return;
        const value = cleanCode(code);
        setError('');
        setStatus('');
        if (!/^[A-Z0-9]{8}$/.test(value)) {
            setError('Enter the 8-character code shown on your TV.');
            codeInput.current?.focus();
            return;
        }
        if (typeof RTCPeerConnection === 'undefined') {
            setError('This browser cannot make a TV connection. Open in Safari or another WebRTC-capable browser, or use the mirroring guide.');
            return;
        }
        setCode(value);
        setPhase('joining');
        setStatus('Looking for your TV…');
        const client: CastLink = new CastLink({
            status: message => { if (link.current === client) setStatus(message); },
            ready: () => {
                if (link.current !== client) return;
                setPhase('connected');
                setStatus('');
                setError('');
            },
            ended: message => {
                if (link.current !== client) return;
                reset('');
                setError(message || 'The receiver disconnected. Show a new code on the TV to reconnect.');
            },
            stream: () => {},
            file: () => {},
            clear: () => {},
        });
        link.current = client;
        try {
            await client.join(value);
        } catch (err) {
            if (link.current !== client) return;
            reset('');
            setError(errorText(err, 'Could not connect. Check the code or show a new code on the TV.'));
        }
    }

    function stopSharing(message = 'Sharing stopped.') {
        action.current++;
        link.current?.stopMedia();
        releaseStream();
        setSharing('idle');
        setFilename('');
        setPercent(0);
        setStatus(message);
        setError('');
    }

    async function shareScreen() {
        const client = link.current;
        if (!client || sharing !== 'idle' || !hasScreenPicker) return;
        const id = ++action.current;
        let stream: MediaStream | null = null;
        setError('');
        setStatus('');
        setSharing('picking');
        try {
            // Call inside the button's activation handler, before awaiting any other work.
            stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
            if (link.current !== client || action.current !== id) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            const screen = stream.getVideoTracks()[0];
            if (!screen || screen.readyState === 'ended') throw new Error('The selected screen is no longer available.');
            activeStream.current = stream;
            screen.addEventListener('ended', () => {
                if (link.current === client && action.current === id) stopSharing('Screen sharing ended on your device.');
            }, { once: true });
            await client.share(stream);
            if (link.current === client && action.current === id) {
                setSharing('screen');
                setStatus('Your selected screen is being shared.');
            }
        } catch (err) {
            stream?.getTracks().forEach(track => track.stop());
            if (link.current !== client || action.current !== id) return;
            releaseStream();
            client.stopMedia();
            setSharing('idle');
            setStatus('');
            setError(captureError(err));
        }
    }

    async function sendMedia(event: ChangeEvent<HTMLInputElement>) {
        const choice = event.target.files?.[0];
        event.target.value = '';
        const client = link.current;
        if (!choice || !client || sharing !== 'idle') return;
        setError('');
        setStatus('');
        const file = normaliseFile(choice);
        if (!file) {
            setError('Choose a JPEG, PNG, WebP, MP4 or WebM file. For an iPhone photo in HEIC format, export a JPEG first.');
            return;
        }
        if (!file.size || file.size > maxBytes) {
            setError('Choose a non-empty file of 50 MiB or less.');
            return;
        }
        const id = ++action.current;
        setFilename(file.name);
        setPercent(0);
        setSharing('sending');
        try {
            await client.sendFile(file, value => {
                if (link.current === client && action.current === id) setPercent(Math.round(value));
            });
            if (link.current === client && action.current === id) {
                setSharing('file');
                setStatus('File received by the TV. Use the TV controls for video playback.');
            }
        } catch (err) {
            if (link.current !== client || action.current !== id) return;
            setSharing('idle');
            setError(errorText(err, 'The transfer stopped. Try sending the file again.'));
        }
    }

    const paired = phase === 'connected';
    const busy = phase === 'joining';
    const active = sharing !== 'idle';
    const heading = paired ? 'Share to your TV' : 'Connect to TV';

    return (
        <main className="sender-shell">
            <button type="button" className="sender-back" onClick={onBack}><ArrowLeft size={16} /> Home</button>
            <section className="sender-panel" aria-labelledby="sender-title">
                <div className={'sender-symbol' + (paired ? ' paired' : '')} aria-hidden="true">
                    {paired ? <Cast size={26} /> : <Tv size={29} />}
                </div>
                <h1 id="sender-title">{heading}</h1>
                {paired ? (
                    <>
                        <div className="sender-paired"><span /> Connected <small>·</small> {code.slice(0, 4)} {code.slice(4)}</div>
                        {active ? (
                            <div className="sender-current">
                                <div className="sender-current-title">
                                    {sharing === 'file' ? <Check size={21} /> : sharing === 'screen' ? <MonitorUp size={21} /> : <LoaderCircle className="sender-spin" size={20} />}
                                    <strong>{sharing === 'screen' ? 'Sharing your screen' : sharing === 'picking' ? 'Choose a screen to share' : sharing === 'sending' ? 'Sending to TV' : 'File sent to TV'}</strong>
                                </div>
                                {filename && <p className="sender-filename">{filename}</p>}
                                {sharing === 'sending' && (
                                    <div className="sender-progress"><progress max="100" value={percent} aria-label="File transfer progress" /><span>{percent}%</span></div>
                                )}
                                <button className="btn" type="button" onClick={() => stopSharing()}><Square size={15} /> Stop sharing</button>
                            </div>
                        ) : (
                            <div className="sender-actions">
                                {hasScreenPicker ? (
                                    <button type="button" className="sender-action" onClick={shareScreen}>
                                        <MonitorUp aria-hidden="true" /><span><strong>Share screen</strong><small>Choose a source in the system picker.</small></span><ArrowRight size={18} />
                                    </button>
                                ) : (
                                    <div className="sender-note">
                                        <strong>Screen picker unavailable</strong>
                                        <p>For whole-screen mirroring on iPhone, open in Safari or follow the AirPlay steps.</p>
                                        <button type="button" onClick={onGuide} className="sender-textbtn">Mirroring guide <ArrowRight size={14} /></button>
                                    </div>
                                )}
                                <button type="button" className="sender-action" onClick={() => fileInput.current?.click()}>
                                    <ImageIcon aria-hidden="true" /><span><strong>Send a photo or video</strong><small>JPEG, PNG, WebP, MP4 or WebM · up to 50 MiB</small></span><ArrowRight size={18} />
                                </button>
                            </div>
                        )}
                        <input aria-label="Choose a photo or video" ref={fileInput} className="sender-file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,.m4v" onChange={sendMedia} />
                    </>
                ) : (
                    <>
                        <p className="sender-intro">On your TV, open the receiver and select <strong>Show pairing code</strong>. Connect both devices to the same Wi-Fi.</p>
                        <form onSubmit={connect} noValidate>
                            <label htmlFor="tv-code">TV pairing code</label>
                            <input id="tv-code" className="sender-code" ref={codeInput} value={code} disabled={busy}
                                onChange={event => { setCode(event.target.value.toUpperCase()); setError(''); setStatus(''); }}
                                autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={24}
                                placeholder="XXXX XXXX" aria-invalid={!!error && !busy} aria-describedby={error ? 'sender-error' : undefined} />
                            <button type="submit" disabled={busy} className="btn primary sender-connect">
                                {busy ? <><LoaderCircle size={18} className="sender-spin" /> Connecting…</> : <>Connect to TV <ArrowRight size={18} /></>}
                            </button>
                        </form>
                    </>
                )}
                {error && <p id="sender-error" role="alert" className="sender-error">{error}</p>}
                {status && <p role="status" className="sender-status">{status}</p>}
                <div className="sender-foot">
                    {paired || busy ? (
                        <button type="button" className="sender-textbtn" onClick={() => reset(paired ? 'Disconnected from the TV.' : 'Connection cancelled.')}>{paired ? 'Disconnect' : 'Cancel connection'}</button>
                    ) : (
                        <button type="button" className="sender-textbtn" onClick={onGuide}>Mirroring guide <ArrowRight size={14} /></button>
                    )}
                </div>
            </section>
        </main>
    );
}
