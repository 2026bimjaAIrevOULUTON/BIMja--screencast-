import { newCode, Pairing } from './pairing';

type Events = {
    status: (message: string) => void;
    ready: () => void;
    ended: (message: string) => void;
    stream: (stream: MediaStream) => void;
    file: (blob: Blob, name: string) => void;
    clear: () => void;
};

type IncomingFile = { id: number; name: string; mime: string; size: number; received: number; parts: ArrayBuffer[] };

const maxFileSize = 50 * 1024 * 1024;
const chunkSize = 16 * 1024;
const supportedFiles = new Set([
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/webm', 'video/quicktime',
]);
const networkHint = 'Could not reach the other device. Put both devices on the same home Wi-Fi, then pair again.';

function delay(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(message)), ms);
        work.then(resolve, reject).finally(() => clearTimeout(timer));
    });
}

export class CastLink {
    private readonly events: Events;
    private readonly signaling = new Pairing();
    private remoteDescriptionSeen = false;
    private pc?: RTCPeerConnection;
    private channel?: RTCDataChannel;
    private videoSender?: RTCRtpSender;
    private audioSender?: RTCRtpSender;
    private capture?: MediaStream;
    private receiverStream?: MediaStream;
    private incoming?: IncomingFile;
    private role?: 'sender' | 'receiver';
    private mediaVersion = 0;
    private endFile?: (received: boolean) => void;
    private showScreen = false;
    private screenAudio = false;
    private closed = false;
    private ready = false;
    private watchdog?: ReturnType<typeof setTimeout>;
    private grace?: ReturnType<typeof setTimeout>;

    constructor(events: Events) {
        this.events = events;
    }

    private begin(role: 'sender' | 'receiver') {
        if (this.role || this.closed) throw new Error('Open a new pairing session to continue.');
        if (!window.isSecureContext || typeof RTCPeerConnection !== 'function') {
            throw new Error('Open this app in a browser with WebRTC support, such as Safari or Chrome. On the TV, use a WebRTC-capable browser.');
        }
        this.role = role;
    }

    async create(): Promise<{ code: string; expiresAt: number }> {
        this.begin('receiver');
        const code = newCode();
        try {
            await this.startPairing(code, 'receiver');
            const expiresAt = Date.now() + 10 * 60 * 1000;
            this.watch(expiresAt - Date.now(), 'This code expired. Get a new TV code to pair.');
            return { code, expiresAt };
        } catch (error) {
            this.close();
            throw error;
        }
    }

    async join(code: string): Promise<void> {
        this.begin('sender');
        try {
            this.events.status('Connecting to the TV…');
            this.watch(60000, networkHint);
            await this.startPairing(code, 'sender');
        } catch (error) {
            this.close();
            throw error;
        }
    }

    private async startPairing(code: string, role: 'sender' | 'receiver') {
        const fail = (error: unknown) => this.finish(error instanceof Error ? error.message : networkHint);
        await this.signaling.open(code, role, {
            connected: () => {
                this.watch(50000, networkHint);
                if (role === 'receiver') this.events.status('Connecting to your device…');
                else void this.offer().catch(fail);
            },
            message: data => { void this.acceptDescription(data).catch(fail); },
            failed: message => this.finish(message),
        });
    }

    private async offer() {
        const pc = this.openPeer();
        this.videoSender = pc.addTransceiver('video', { direction: 'sendonly' }).sender;
        this.audioSender = pc.addTransceiver('audio', { direction: 'sendonly' }).sender;
        this.bindChannel(pc.createDataChannel('cast'));
        await this.publishSdp(await pc.createOffer());
    }

    private async acceptDescription(data: unknown) {
        if (this.closed || this.ready || this.remoteDescriptionSeen) return;
        const description = data as Partial<RTCSessionDescriptionInit> | null;
        const expected = this.role === 'receiver' ? 'offer' : 'answer';
        if (!description || description.type !== expected || typeof description.sdp !== 'string' ||
            description.sdp.length > 64000 || !/^v=0\r?\n/.test(description.sdp)) {
            throw new Error('Unrecognized pairing message. Start a new TV code.');
        }
        this.remoteDescriptionSeen = true;
        const pc = this.role === 'receiver' ? this.openPeer() : this.pc;
        if (!pc) throw new Error('This pairing session has ended.');
        await pc.setRemoteDescription({ type: expected, sdp: description.sdp });
        if (this.role === 'receiver') await this.publishSdp(await pc.createAnswer());
        this.signaling.completeExchange();
    }

    private watch(ms: number, message: string) {
        clearTimeout(this.watchdog);
        this.watchdog = setTimeout(() => this.finish(message), Math.max(0, ms));
    }

    private openPeer() {
        if (this.closed) throw new Error('The session has ended.');
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
        this.pc = pc;
        this.receiverStream = new MediaStream();
        pc.ontrack = ({ track }) => {
            this.receiverStream?.addTrack(track);
            if (this.showScreen) this.displayScreen();
        };
        pc.ondatachannel = ({ channel }) => {
            if (this.role === 'receiver' && !this.channel && channel.label === 'cast') this.bindChannel(channel);
            else channel.close();
        };
        const checkConnection = () => {
            clearTimeout(this.grace);
            if (this.closed) return;
            if (pc.iceConnectionState === 'failed' || pc.connectionState === 'failed') this.finish(networkHint);
            else if (pc.iceConnectionState === 'disconnected' || pc.connectionState === 'disconnected') {
                this.grace = setTimeout(() => this.finish(networkHint), 7000);
            }
        };
        pc.onconnectionstatechange = checkConnection;
        pc.oniceconnectionstatechange = checkConnection;
        return pc;
    }

    private async publishSdp(description: RTCSessionDescriptionInit) {
        const pc = this.pc!;
        await pc.setLocalDescription(description);
        const deadline = Date.now() + 6000;
        while (!this.closed && pc.iceGatheringState !== 'complete' && Date.now() < deadline) await delay(80);
        if (this.closed) throw new Error('The session has ended.');
        const sdp = pc.localDescription?.sdp;
        if (!sdp || !/^a=candidate:/m.test(sdp)) throw new Error(networkHint);
        this.signaling.send({ type: description.type, sdp });
    }

    private bindChannel(channel: RTCDataChannel) {
        this.channel = channel;
        channel.binaryType = 'arraybuffer';
        channel.onopen = () => {
            if (this.closed) return;
            clearTimeout(this.watchdog);
            this.ready = true;
            this.events.ready();
            this.signaling.close();
        };
        channel.onclose = () => this.finish('The other device disconnected. Pair again to reconnect.');
        channel.onerror = () => this.finish(networkHint);
        channel.onmessage = ({ data }) => {
            try {
                this.receive(data);
            } catch {
                this.finish('The transfer was interrupted. Pair the devices again.');
            }
        };
    }

    private receive(data: unknown) {
        if (this.closed) return;
        if (data instanceof ArrayBuffer && this.role === 'receiver') {
            const file = this.incoming;
            if (!file || !data.byteLength || data.byteLength > chunkSize || file.received + data.byteLength > file.size) {
                throw new Error('Invalid file data.');
            }
            file.parts.push(data);
            file.received += data.byteLength;
            return;
        }
        if (typeof data !== 'string' || data.length > 1500) throw new Error('Invalid message.');
        const message = JSON.parse(data);
        if (message.kind === 'bye') return this.finish('The other device ended the session.');
        if (this.role === 'sender') {
            if (message.kind === 'received' && message.id === this.mediaVersion) this.endFile?.(true);
            return;
        }
        switch (message.kind) {
            case 'screen':
                this.incoming = undefined;
                this.showScreen = true;
                this.screenAudio = message.audio === true;
                this.displayScreen();
                break;
            case 'clear':
                this.incoming = undefined;
                this.showScreen = false;
                this.events.clear();
                break;
            case 'file':
                if (!Number.isSafeInteger(message.id) || !Number.isSafeInteger(message.size) || message.size < 1 || message.size > maxFileSize ||
                    typeof message.name !== 'string' || message.name.length > 200 || !supportedFiles.has(message.mime)) {
                    throw new Error('Unsupported file.');
                }
                this.showScreen = false;
                this.events.clear();
                this.incoming = { id: message.id, name: message.name, mime: message.mime, size: message.size, received: 0, parts: [] };
                this.events.status('Receiving ' + message.name + '…');
                break;
            case 'complete': {
                const file = this.incoming;
                if (!file || file.id !== message.id || file.received !== file.size) throw new Error('Incomplete file.');
                this.incoming = undefined;
                this.events.file(new Blob(file.parts, { type: file.mime }), file.name);
                this.send({ kind: 'received', id: file.id });
                break;
            }
        }
    }

    private displayScreen() {
        if (!this.receiverStream) return;
        const tracks = this.receiverStream.getVideoTracks();
        if (this.screenAudio) tracks.push(...this.receiverStream.getAudioTracks());
        if (tracks.length) this.events.stream(new MediaStream(tracks));
    }

    private send(message: object) {
        if (this.channel?.readyState !== 'open') throw new Error('The TV is disconnected. Pair the devices again.');
        this.channel.send(JSON.stringify(message));
    }

    private assertCurrent(version: number) {
        if (this.closed || !this.ready || this.mediaVersion !== version) throw new Error('Sharing stopped.');
    }

    private resetMedia() {
        this.mediaVersion++;
        this.endFile?.(false);
        this.endFile = undefined;
        const old = this.capture;
        this.capture = undefined;
        old?.getTracks().forEach((track) => {
            track.onended = null;
            track.stop();
        });
        return this.mediaVersion;
    }

    async share(stream: MediaStream): Promise<void> {
        const version = this.resetMedia();
        this.capture = stream;
        try {
            this.assertCurrent(version);
            const video = stream.getVideoTracks()[0];
            if (!video || video.readyState === 'ended' || !this.videoSender || !this.audioSender) {
                throw new Error('No screen was selected. Choose a screen or try sharing a file.');
            }
            video.onended = () => {
                if (version === this.mediaVersion) this.stopMedia();
            };
            await Promise.all([
                this.videoSender.replaceTrack(video),
                this.audioSender.replaceTrack(stream.getAudioTracks()[0] ?? null),
            ]);
            this.assertCurrent(version);
            this.send({ kind: 'screen', audio: stream.getAudioTracks().length > 0 });
        } catch (error) {
            if (version === this.mediaVersion) this.stopMedia();
            throw error;
        }
    }

    async sendFile(file: File, onProgress: (percent: number) => void): Promise<void> {
        if (!supportedFiles.has(file.type) || file.size < 1 || file.size > maxFileSize) {
            throw new Error('Choose a supported photo or video, up to 50 MiB.');
        }
        const version = this.resetMedia();
        this.detachTracks();
        this.assertCurrent(version);
        const channel = this.channel!;
        let finished = false;
        try {
            this.send({ kind: 'file', id: version, name: file.name.slice(0, 200), mime: file.type, size: file.size });
            onProgress(0);
            let lastPercent = 0;
            for (let offset = 0; offset < file.size; offset += chunkSize) {
                const deadline = Date.now() + 30000;
                while (channel.bufferedAmount > 256 * 1024) {
                    this.assertCurrent(version);
                    if (channel.readyState !== 'open' || Date.now() > deadline) throw new Error(networkHint);
                    await delay(25);
                }
                const data = await file.slice(offset, offset + chunkSize).arrayBuffer();
                this.assertCurrent(version);
                channel.send(data);
                const percent = Math.min(99, Math.floor(100 * (offset + data.byteLength) / file.size));
                if (percent !== lastPercent) onProgress(percent);
                lastPercent = percent;
            }
            const reply = new Promise<boolean>((resolve) => { this.endFile = resolve; });
            this.send({ kind: 'complete', id: version });
            finished = await withTimeout(reply, 30000, 'The TV did not confirm that it received the file.');
            this.assertCurrent(version);
            if (!finished) throw new Error('The transfer was stopped.');
            onProgress(100);
        } finally {
            if (version === this.mediaVersion) {
                this.endFile = undefined;
                if (!finished && channel.readyState === 'open') this.send({ kind: 'clear' });
            }
        }
    }

    private detachTracks() {
        if (!this.pc || this.pc.signalingState === 'closed') return;
        void this.videoSender?.replaceTrack(null).catch(() => {});
        void this.audioSender?.replaceTrack(null).catch(() => {});
    }

    stopMedia() {
        this.resetMedia();
        this.detachTracks();
        if (this.channel?.readyState === 'open') this.send({ kind: 'clear' });
        this.events.clear();
    }

    private finish(message: string) {
        if (this.closed) return;
        this.close();
        this.events.ended(message);
    }

    close() {
        if (this.closed) return;
        this.closed = true;
        this.ready = false;
        this.resetMedia();
        clearTimeout(this.grace);
        clearTimeout(this.watchdog);
        this.incoming = undefined;
        this.receiverStream?.getTracks().forEach((track) => track.stop());
        if (this.channel?.readyState === 'open') {
            try { this.send({ kind: 'bye' }); } catch { /* The peer may have left first. */ }
        }
        this.channel?.close();
        this.pc?.close();
        this.signaling.close();
        this.events.clear();
    }
}
