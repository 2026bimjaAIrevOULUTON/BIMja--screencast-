import { useCallback, useEffect, useRef, useState } from './react-runtime.js';
import { ArrowLeft, Maximize, Monitor, Pause, Play, Square, Volume2, VolumeX } from './icons.js';
import { QRCodeSVG } from './qr.js';
import { CastLink } from './connection.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react-runtime.js";
function pairUrl(code) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = 'join/' + encodeURIComponent(code);
  return url.href;
}
function DeviceMark() {
  return _jsxs("div", {
    className: "rx-device",
    "aria-hidden": "true",
    children: [_jsx("div", {
      className: "rx-device-frame",
      children: _jsxs("div", {
        className: "rx-rings",
        children: [_jsx("i", {}), _jsx("i", {}), _jsx("i", {}), _jsx("i", {})]
      })
    }), _jsx("div", {
      className: "rx-device-foot"
    })]
  });
}
function Playback({
  media,
  onEnd
}) {
  const stage = useRef(null);
  const video = useRef(null);
  const hiding = useRef(undefined);
  const photo = useRef(null);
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
    if (media.kind === 'stream') el.srcObject = media.stream;else el.src = videoUrl;
    const start = async () => {
      try {
        await el.play();
      } catch (reason) {
        if (!active || reason.name === 'AbortError') return;
        if (reason.name === 'NotAllowedError') {
          el.muted = true;
          setMuted(true);
          try {
            await el.play();
          } catch {
            if (active) setPrompt('Press Play on the TV to start.');
          }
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
      try {
        await el.play();
        setPrompt('');
      } catch {
        setPrompt('Press Play on the TV to start.');
      }
    }
    reveal();
  }
  async function togglePlay() {
    const el = video.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
        setPrompt('');
      } catch {
        setPrompt('Playback could not start. Try Play again.');
      }
    } else if (media.kind === 'video') {
      el.pause();
    }
    reveal();
  }
  async function fullScreen() {
    const el = stage.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();else if (el.requestFullscreen) await el.requestFullscreen();else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();else setScreenHint('This browser already uses its largest available view.');
    } catch {
      setScreenHint('Full screen is unavailable in this TV browser.');
    }
    reveal();
  }
  const visible = controls || Boolean(error) || Boolean(prompt) || media.kind === 'video' && paused;
  return _jsxs("div", {
    className: "rx-stage",
    ref: stage,
    onPointerMove: reveal,
    onKeyDown: reveal,
    onClick: reveal,
    onFocus: reveal,
    "aria-label": "Receiver playback",
    children: [media.kind === 'image' ? _jsx("img", {
      className: "rx-picture",
      ref: photo,
      alt: media.name,
      onError: () => setError('This TV could not open the photo. Try a JPEG or PNG.')
    }) : _jsx("video", {
      className: "rx-picture",
      ref: video,
      playsInline: true,
      onPause: () => setPaused(true),
      onPlay: () => {
        setPaused(false);
        setPrompt('');
      },
      onError: () => {
        var _video$current;
        const failure = (_video$current = video.current) === null || _video$current === void 0 ? void 0 : _video$current.error;
        if (failure && failure.code !== 1) setError('This TV could not decode the video. Try an H.264 MP4 or share your screen.');
      }
    }), (prompt || error) && _jsx("p", {
      className: "rx-play-error",
      role: "status",
      children: error || prompt
    }), _jsxs("div", {
      className: 'rx-overlay ' + (visible ? 'rx-overlay-visible' : ''),
      children: [_jsxs("div", {
        className: "rx-media-title",
        children: [_jsx("span", {
          className: "rx-indicator",
          "aria-hidden": "true"
        }), media.kind === 'stream' ? 'Live screen' : media.name]
      }), _jsxs("div", {
        className: "rx-actions",
        children: [media.kind !== 'image' && _jsxs(_Fragment, {
          children: [(media.kind === 'video' || prompt) && _jsxs("button", {
            className: "rx-btn",
            onClick: togglePlay,
            children: [paused ? _jsx(Play, {}) : _jsx(Pause, {}), paused ? 'Play' : 'Pause']
          }), _jsxs("button", {
            className: "rx-btn",
            onClick: toggleSound,
            children: [muted ? _jsx(VolumeX, {}) : _jsx(Volume2, {}), muted ? 'Enable sound' : 'Mute']
          })]
        }), _jsxs("button", {
          className: "rx-btn",
          onClick: fullScreen,
          children: [_jsx(Maximize, {}), "Full screen"]
        }), _jsxs("button", {
          className: "rx-btn",
          onClick: onEnd,
          children: [_jsx(Square, {}), "End session"]
        })]
      }), screenHint && _jsx("p", {
        role: "status",
        className: "rx-screen-hint",
        children: screenHint
      })]
    })]
  });
}
export default function Receiver({
  onBack,
  bridge = false
}) {
  const link = useRef(null);
  const root = useRef(null);
  const [phase, setPhase] = useState('welcome');
  const [room, setRoom] = useState(null);
  const [status, setStatus] = useState('');
  const [media, setMedia] = useState(null);
  const [now, setNow] = useState(Date.now());
  const release = useCallback(() => {
    const previous = link.current;
    link.current = null;
    previous === null || previous === void 0 || previous.close();
  }, []);
  const end = useCallback(message => {
    release();
    setRoom(null);
    setMedia(null);
    setStatus(message);
    setPhase('ended');
  }, [release]);
  useEffect(() => {
    function navigate(event) {
      const direction = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 0;
      if (!direction || !root.current) return;
      const region = root.current.querySelector('.rx-stage') || root.current;
      const buttons = Array.from(region.querySelectorAll('button:not(:disabled)'));
      if (!buttons.length) return;
      event.preventDefault();
      const index = buttons.indexOf(document.activeElement);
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
    let session = null;
    const current = () => session !== null && link.current === session;
    try {
      session = new CastLink({
        status: message => {
          if (current()) setStatus(message);
        },
        ready: () => {
          if (current()) {
            setPhase('connected');
            setStatus('');
          }
        },
        ended: message => {
          if (current()) end(message || 'The other device disconnected.');
        },
        stream: stream => {
          if (current()) setMedia({
            kind: 'stream',
            stream
          });
        },
        file: (blob, name) => {
          if (current()) setMedia({
            kind: blob.type.startsWith('image/') ? 'image' : 'video',
            blob,
            name
          });
        },
        clear: () => {
          if (current()) {
            setMedia(null);
            setStatus('');
          }
        }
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
  return _jsx("main", {
    className: "rx-shell",
    ref: root,
    children: media && connected ? _jsx(Playback, {
      media: media,
      onEnd: () => end('The session ended.')
    }) : _jsxs(_Fragment, {
      children: [_jsxs("header", {
        className: "rx-bar",
        children: [_jsxs("span", {
          className: "rx-brand",
          children: [_jsx(Monitor, {
            "aria-hidden": "true"
          }), bridge ? 'Laptop receiver' : 'TV receiver']
        }), _jsxs("button", {
          onClick: () => {
            release();
            onBack();
          },
          className: "rx-back",
          children: [_jsx(ArrowLeft, {}), "Back"]
        })]
      }), _jsx("div", {
        className: waiting ? 'rx-body rx-pairing' : 'rx-body rx-idle',
        children: waiting ? _jsxs(_Fragment, {
          children: [_jsxs("div", {
            className: "rx-code-section",
            children: [_jsxs("span", {
              className: "rx-status",
              children: [_jsx("span", {
                className: "rx-indicator"
              }), "Waiting for a device"]
            }), _jsx("h1", {
              children: bridge ? 'Laptop pairing code' : 'TV pairing code'
            }), _jsxs("div", {
              className: "rx-code",
              "aria-label": 'Pairing code ' + waiting.code,
              children: [_jsx("span", {
                children: waiting.code.slice(0, 4)
              }), _jsx("span", {
                children: waiting.code.slice(4)
              })]
            }), _jsx("p", {
              children: "Scan the QR code, or enter this code in the app on your phone or computer."
            }), !status && _jsxs("p", {
              className: "rx-expiry",
              children: ["Expires in ", _jsx("strong", {
                children: countdown
              })]
            }), status && _jsx("p", {
              className: "rx-detail",
              role: "status",
              children: status
            }), _jsxs("button", {
              className: "rx-btn",
              onClick: () => end('The pairing code was closed.'),
              children: [_jsx(Square, {}), "Close code"]
            })]
          }), _jsx("div", {
            className: "rx-qr",
            children: _jsx(QRCodeSVG, {
              value: pairUrl(waiting.code),
              size: 192,
              marginSize: 4,
              level: "M",
              bgColor: "#fff9ed",
              fgColor: "#190f13",
              title: "Scan to pair with this TV"
            })
          })]
        }) : _jsxs(_Fragment, {
          children: [_jsx(DeviceMark, {}), _jsxs("div", {
            className: "rx-welcome",
            children: [connected && _jsxs("span", {
              className: "rx-status",
              children: [_jsx("span", {
                className: "rx-indicator"
              }), "Device connected"]
            }), _jsx("h1", {
              children: connected ? 'Ready to receive.' : phase === 'ended' ? 'Session closed.' : bridge ? 'Pair this laptop.' : 'Pair this TV.'
            }), _jsx("p", {
              role: "status",
              children: connected ? status || 'Choose a screen, photo or video on the connected device.' : phase === 'ended' ? status : bridge ? 'Keep Windows projecting this laptop to HaiCast. Show the code here, then scan it with your iPhone.' : 'Connect both devices to the same Wi-Fi. Show a code here, then open the app on your phone or computer.'
            }), connected ? _jsxs("button", {
              className: "rx-btn",
              onClick: () => end('The session ended.'),
              children: [_jsx(Square, {}), "End session"]
            }) : _jsx("button", {
              className: "rx-btn rx-primary",
              onClick: openRoom,
              disabled: phase === 'creating',
              autoFocus: true,
              children: phase === 'creating' ? 'Opening receiver…' : phase === 'ended' ? 'Get new code' : 'Show pairing code'
            })]
          })]
        })
      })]
    })
  });
}

