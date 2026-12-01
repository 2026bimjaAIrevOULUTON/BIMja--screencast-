import Peer from './peerjs.js';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const label = 'bimja-cast-pair-v1';
const pairingServiceHint = 'Could not reach the public pairing service. Check that both devices are online, then try again.';
export function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => alphabet[byte % 32]).join('');
}
function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
async function digest(purpose, code) {
  const input = new TextEncoder().encode(label + '/' + purpose + '/' + code);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', input)));
}
function serviceError(problem) {
  if (problem.type === 'peer-unavailable') return 'This TV code is unavailable. Check the code or show a new one on the TV.';
  if (problem.type === 'unavailable-id') return 'This pairing address is already in use. Show a new code on the TV.';
  if (problem.type === 'browser-incompatible') return 'This browser cannot pair. Open the app in a WebRTC-capable browser.';
  if (problem.type === 'webrtc') return 'Could not connect the devices. Use the same home Wi-Fi and try again.';
  return pairingServiceHint;
}
export class Pairing {
  constructor() {
    this.peer = void 0;
    this.wire = void 0;
    this.cancelOpening = void 0;
    this.closed = false;
    this.exchanged = false;
  }
  async open(code, role, events) {
    // Separate the routable peer ID from the proof needed to claim the receiver.
    const [address, senderProof, receiverProof] = await Promise.all([digest('address', code), digest('sender', code), digest('receiver', code)]);
    if (this.closed) throw new Error('The session has ended.');
    const receiverId = 'bimja-tv-' + address.slice(0, 36);
    const senderId = 'bimja-send-' + hex(crypto.getRandomValues(new Uint8Array(16)));
    const peer = new Peer(role === 'receiver' ? receiverId : senderId, {
      secure: true,
      config: {
        iceServers: [{
          urls: 'stun:stun.l.google.com:19302'
        }]
      }
    });
    this.peer = peer;
    const attach = connection => {
      this.wire = connection;
      let verified = role === 'receiver';
      const onOpen = () => {
        if (this.closed || role !== 'receiver') return;
        connection.send({
          receiverProof
        });
        events.connected();
      };
      connection.on('open', onOpen);
      connection.on('data', value => {
        if (this.closed) return;
        if (verified) {
          events.message(value);
          return;
        }
        const reply = value;
        if ((reply === null || reply === void 0 ? void 0 : reply.receiverProof) !== receiverProof) {
          events.failed('This receiver could not confirm the TV code. Show a new code and reconnect.');
          return;
        }
        verified = true;
        events.connected();
      });
      connection.on('close', () => {
        if (!this.exchanged && !this.closed) events.failed('The other device left during pairing. Show a new code and reconnect.');
      });
      connection.on('error', () => {
        if (!this.exchanged && !this.closed) events.failed('Pairing was interrupted. Connect both devices to the same Wi-Fi and try again.');
      });
      if (connection.open) onOpen();
    };
    peer.on('connection', connection => {
      var _connection$metadata;
      if (this.closed || role !== 'receiver' || this.wire || connection.label !== label || ((_connection$metadata = connection.metadata) === null || _connection$metadata === void 0 ? void 0 : _connection$metadata.proof) !== senderProof) {
        connection.close();
        return;
      }
      attach(connection);
    });
    peer.on('call', call => call.close());
    await new Promise((resolve, reject) => {
      let opened = false;
      const timeout = setTimeout(() => reject(new Error(pairingServiceHint)), 20000);
      this.cancelOpening = () => {
        clearTimeout(timeout);
        reject(new Error('The session has ended.'));
      };
      function startupFailure(reason) {
        clearTimeout(timeout);
        reject(new Error(reason));
      }
      peer.on('error', problem => {
        var _this$wire;
        const reason = serviceError(problem);
        if (!opened) startupFailure(reason);else if (!this.closed && !((_this$wire = this.wire) !== null && _this$wire !== void 0 && _this$wire.open)) events.failed(reason);
      });
      peer.on('disconnected', () => {
        var _this$wire2;
        if (this.closed || (_this$wire2 = this.wire) !== null && _this$wire2 !== void 0 && _this$wire2.open) return;
        if (!opened) startupFailure(pairingServiceHint);else events.failed(pairingServiceHint);
      });
      peer.on('open', () => {
        if (opened || this.closed) return;
        opened = true;
        clearTimeout(timeout);
        this.cancelOpening = undefined;
        resolve();
      });
    });
    if (this.closed) throw new Error('The session has ended.');
    if (role === 'sender') {
      attach(peer.connect(receiverId, {
        label,
        reliable: true,
        metadata: {
          proof: senderProof
        },
        serialization: 'json'
      }));
    }
  }
  send(message) {
    var _this$wire3;
    if (!((_this$wire3 = this.wire) !== null && _this$wire3 !== void 0 && _this$wire3.open) || this.closed) throw new Error('The other device is no longer available. Pair again.');
    this.wire.send(message);
  }
  completeExchange() {
    this.exchanged = true;
  }
  close() {
    var _this$cancelOpening, _this$wire4, _this$peer;
    if (this.closed) return;
    this.closed = true;
    (_this$cancelOpening = this.cancelOpening) === null || _this$cancelOpening === void 0 || _this$cancelOpening.call(this);
    (_this$wire4 = this.wire) === null || _this$wire4 === void 0 || _this$wire4.close();
    (_this$peer = this.peer) === null || _this$peer === void 0 || _this$peer.destroy();
  }
}

