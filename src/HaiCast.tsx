import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Cast, Check, Copy, Laptop, Monitor, Smartphone, Tv } from 'lucide-react';
import './haicast.css';

const connectorApk = './downloads/BIMja-TV-Connector.apk';
const receiverStore = 'https://play.google.com/store/apps/details?id=io.github.jqssun.airplay';
const receiverFdroid = 'https://f-droid.org/packages/io.github.jqssun.airplay/';

function LaptopLink() {
    const address = new URL(window.location.href);
    address.search = '';
    address.hash = 'haicast/windows';
    const input = useRef<HTMLInputElement>(null);
    const [result, setResult] = useState<'idle' | 'copied' | 'manual'>('idle');

    async function copy() {
        try {
            await navigator.clipboard.writeText(address.href);
            setResult('copied');
        } catch {
            setResult('manual');
            input.current?.focus();
            input.current?.select();
        }
    }
    return <div className="hc-transfer">
        <label htmlFor="laptop-link">Open this link on your Windows laptop</label>
        <div className="hc-copy">
            <input id="laptop-link" value={address.href} ref={input} readOnly onFocus={e => e.currentTarget.select()}/>
            <button type="button" className="btn secondary" onClick={copy}>
                {result === 'copied' ? <Check size={17}/> : <Copy size={17}/>}
                {result === 'copied' ? 'Copied' : 'Copy link'}
            </button>
        </div>
        <span className="hc-message" aria-live="polite">{result === 'manual' ? 'Select Copy from the text menu.' : result === 'copied' ? 'Laptop link copied.' : ''}</span>
    </div>;
}

function PhoneRoute() {
    return <>
        <div className="hc-intro">
            <span className="hc-mode"><Smartphone size={17}/>iPhone &amp; Haier TV</span>
            <h1>Mirror your iPhone.</h1>
            <p>Safari cannot select the HaiCast receiver directly. To keep the TV on HaiCast, <a href="#haicast/windows">connect through a Windows laptop</a>. For whole-phone mirroring without a laptop, use AirPlay if your TV supports it.</p>
        </div>
        <section className="hc-card" aria-labelledby="hc-connector">
            <div className="hc-heading"><Tv aria-hidden="true"/><h2 id="hc-connector">Set up your Haier Android TV</h2></div>
            <p>Install this small setup app on the TV. You can download it on a computer and copy the APK to the TV by USB.</p>
            <a href={connectorApk} download="BIMja-TV-Connector.apk" className="btn primary">Download BIMja TV Connector (APK)<ArrowRight size={17} aria-hidden="true"/></a>
            <ol className="hc-steps">
                <li><b>Open BIMja TV Connector.</b> Select <strong>Get AirPlay Server on Google Play</strong> to install <a href={receiverStore} target="_blank" rel="noreferrer">AirPlay Receiver &amp; Server by jqssun</a>. This separate open-source app handles mirroring. If the TV store doesn’t offer it, the <a href={receiverFdroid} target="_blank" rel="noreferrer">F-Droid receiver APK</a> is about 26 MiB.</li>
                <li><b>Open the receiver.</b> In the connector select <strong>Open AirPlay Server</strong>. Leave the receiver running and note the name it displays.</li>
                <li><b>Mirror your iPhone.</b> Join the same Wi-Fi as the TV. In <strong>Control Centre → Screen Mirroring</strong>, choose the receiver name and enter the TV passcode if prompted.</li>
            </ol>
            <details className="hc-details"><summary>Check the TV connection</summary>
                <p>Open <strong>TV diagnostics</strong> in BIMja TV Connector to check the TV’s active network. Developer settings are optional.</p>
            </details>
        </section>
        <section className="hc-card" aria-labelledby="hc-airplay">
            <div className="hc-heading"><Cast aria-hidden="true"/><h2 id="hc-airplay">If your TV already has Apple AirPlay</h2></div>
            <ol className="hc-steps">
                <li><b>Prepare the TV.</b> Connect both devices to the same Wi-Fi. Leave HaiCast and look for <strong>Apple AirPlay</strong> in the TV settings. Turn it on if available.</li>
                <li><b>Open Screen Mirroring.</b> On your iPhone, swipe down from the top-right corner for Control Centre. On an iPhone with a Home button, swipe up from the bottom. Tap the two overlapping rectangles.</li>
                <li><b>Choose your TV.</b> Tap the name of the AirPlay receiver and enter any passcode shown on the TV. To finish, open Screen Mirroring again and tap <strong>Stop Mirroring</strong>.</li>
            </ol>
            <p className="hc-source"><a href="https://support.apple.com/en-in/102661" target="_blank" rel="noreferrer">Apple’s AirPlay instructions</a></p>
        </section>
        <section className="hc-card" aria-labelledby="hc-browser">
            <div className="hc-heading"><Tv aria-hidden="true"/><h2 id="hc-browser">Connect Safari to a TV browser</h2></div>
            <p>On the same home Wi-Fi, leave HaiCast and open this site in a WebRTC-capable TV browser. Choose <a href="#tv">Open TV receiver</a> on the TV, then <strong>Show pairing code</strong>.</p>
            <p>On your iPhone, scan the TV’s QR code or <a href="#join">enter the code in Safari</a>. Tap <strong>Share screen</strong> if Safari offers the system picker. You can also choose a photo or video to send.</p>
        </section>
        <section className="hc-alternate" aria-labelledby="hc-pc">
            <Laptop aria-hidden="true"/>
            <div><h2 id="hc-pc">Keep using HaiCast with Windows</h2>
                <p>A compatible Windows laptop can receive the iPhone’s screen and project it to HaiCast.</p>
                <a href="#haicast/windows" className="btn secondary">Set up Windows bridge<ArrowRight size={17}/></a>
            </div>
        </section>
    </>;
}

function WindowsRoute() {
    return <>
        <div className="hc-intro">
            <span className="hc-mode"><Laptop size={17}/>Windows bridge</span>
            <h1>Connect through HaiCast.</h1>
            <p>Your laptop receives the iPhone stream in a browser. Windows then projects that laptop display to your TV.</p>
        </div>
        <LaptopLink/>
        <section className="hc-card" aria-labelledby="hc-project">
            <div className="hc-heading"><Monitor aria-hidden="true"/><h2 id="hc-project">On the TV and Windows laptop</h2></div>
            <ol className="hc-steps">
                <li><b>Open HaiCast on the TV.</b> Leave its device name on screen. Turn on the laptop’s Wi-Fi and connect the laptop and iPhone to the same home Wi-Fi.</li>
                <li><b>Project the laptop.</b> Press <kbd>Win</kbd> + <kbd>K</kbd> on a Miracast-capable Windows 10 or 11 laptop. Choose the name on the HaiCast screen and accept the TV prompt if shown. Press <kbd>Win</kbd> + <kbd>P</kbd> and select <strong>Duplicate</strong>.</li>
                <li><b>Open a receiver on this laptop.</b> In Edge or Chrome, open the laptop receiver below and select <strong>Show pairing code</strong>. The TV should now show the same QR code as the laptop.</li>
            </ol>
            <a href="#tv/windows" className="btn primary"><Laptop size={18}/>Open laptop receiver<ArrowRight size={17}/></a>
        </section>
        <section className="hc-card" aria-labelledby="hc-phone-share">
            <div className="hc-heading"><Smartphone aria-hidden="true"/><h2 id="hc-phone-share">On your iPhone</h2></div>
            <p>Scan the QR code with Camera and open the link in Safari. Tap <strong>Connect to TV</strong> if prompted, then <strong>Share screen</strong> and approve the system picker. Select a photo or video instead if the browser has no screen picker.</p>
            <p>For manual pairing, open the sender and enter the eight-character code shown on the laptop.</p>
            <a href="#join" className="btn secondary">Enter laptop code<ArrowRight size={17}/></a>
        </section>
        <details className="hc-details"><summary>My laptop cannot find the TV</summary>
            <p>Keep HaiCast open, disconnect any other sender and turn Wi-Fi on in Windows. If Windows reports that wireless display is unsupported, connect the laptop by HDMI, select that TV input and continue with the laptop receiver.</p>
            <a href="https://support.microsoft.com/en-us/windows/hardware/display-graphics/screen-mirroring-and-projecting-to-your-pc-or-wireless-display" target="_blank" rel="noreferrer">Microsoft’s wireless display instructions</a>
        </details>
    </>;
}

export default function HaiCast({ windows }: { windows: boolean }) {
    return <div className="hc-shell">
        <header className="hc-nav">
            <a className="wordmark" href="#"><Cast aria-hidden="true" size={24}/>BIMja Screen Cast</a>
            <a className="hc-back" href={windows ? '#haicast' : '#'}><ArrowLeft size={17}/>{windows ? 'iPhone setup' : 'Home'}</a>
        </header>
        <main className="hc-main">
            {windows ? <WindowsRoute/> : <PhoneRoute/>}
        </main>
        <footer className="hc-footer"><Tv aria-hidden="true" size={17}/>
            <a href="https://www.haier.com/in/service-support/self-service/20250509_264314.shtml" target="_blank" rel="noreferrer">Haier’s HaiCast compatibility guide</a>
        </footer>
    </div>;
}
