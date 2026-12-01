import { useEffect, useRef, useState } from './react-runtime.js';
import { ArrowLeft, ArrowRight, Cast, Check, Image as ImageIcon, LoaderCircle, MonitorUp, Square, Tv } from './icons.js';
import { CastLink } from './connection.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react-runtime.js";
const allowedTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm'
};
const validTypes = new Set(Object.values(allowedTypes));
const maxBytes = 50 * 1024 * 1024;
function cleanCode(value) {
  return value.toUpperCase().replace(/[\s-]/g, '');
}
function errorText(error, fallback) {
  return error instanceof Error && error.message ? error.message : fallback;
}
function captureError(error) {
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
function normaliseFile(file) {
  var _file$name$split$pop;
  if (validTypes.has(file.type)) return file;
  if (file.type && file.type !== 'application/octet-stream' && file.type !== 'video/x-m4v') return null;
  const type = allowedTypes[((_file$name$split$pop = file.name.split('.').pop()) === null || _file$name$split$pop === void 0 ? void 0 : _file$name$split$pop.toLowerCase()) || ''];
  return type ? new File([file], file.name, {
    type,
    lastModified: file.lastModified
  }) : null;
}
export default function Sender({
  initialCode,
  onBack,
  onGuide
}) {
  var _navigator$mediaDevic;
  const [code, setCode] = useState(() => cleanCode(initialCode));
  const [phase, setPhase] = useState('pair');
  const [sharing, setSharing] = useState('idle');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [filename, setFilename] = useState('');
  const [percent, setPercent] = useState(0);
  const link = useRef(null);
  const activeStream = useRef(null);
  const action = useRef(0);
  const fileInput = useRef(null);
  const codeInput = useRef(null);
  const hasScreenPicker = typeof ((_navigator$mediaDevic = navigator.mediaDevices) === null || _navigator$mediaDevic === void 0 ? void 0 : _navigator$mediaDevic.getDisplayMedia) === 'function';
  function releaseStream() {
    var _activeStream$current;
    (_activeStream$current = activeStream.current) === null || _activeStream$current === void 0 || _activeStream$current.getTracks().forEach(track => track.stop());
    activeStream.current = null;
  }
  function releaseLink() {
    action.current++;
    const current = link.current;
    link.current = null;
    releaseStream();
    current === null || current === void 0 || current.close();
  }
  useEffect(() => () => {
    releaseLink();
  }, []);
  function reset(message) {
    releaseLink();
    setPhase('pair');
    setSharing('idle');
    setFilename('');
    setPercent(0);
    setStatus(message);
    setError('');
  }
  async function connect(event) {
    event.preventDefault();
    if (link.current) return;
    const value = cleanCode(code);
    setError('');
    setStatus('');
    if (!/^[A-Z0-9]{8}$/.test(value)) {
      var _codeInput$current;
      setError('Enter the 8-character code shown on your TV.');
      (_codeInput$current = codeInput.current) === null || _codeInput$current === void 0 || _codeInput$current.focus();
      return;
    }
    if (typeof RTCPeerConnection === 'undefined') {
      setError('This browser cannot make a TV connection. Open in Safari or another WebRTC-capable browser, or use the mirroring guide.');
      return;
    }
    setCode(value);
    setPhase('joining');
    setStatus('Looking for your TV…');
    const client = new CastLink({
      status: message => {
        if (link.current === client) setStatus(message);
      },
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
      clear: () => {}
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
    var _link$current;
    action.current++;
    (_link$current = link.current) === null || _link$current === void 0 || _link$current.stopMedia();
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
    let stream = null;
    setError('');
    setStatus('');
    setSharing('picking');
    try {
      // Call inside the button's activation handler, before awaiting any other work.
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      if (link.current !== client || action.current !== id) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const screen = stream.getVideoTracks()[0];
      if (!screen || screen.readyState === 'ended') throw new Error('The selected screen is no longer available.');
      activeStream.current = stream;
      screen.addEventListener('ended', () => {
        if (link.current === client && action.current === id) stopSharing('Screen sharing ended on your device.');
      }, {
        once: true
      });
      await client.share(stream);
      if (link.current === client && action.current === id) {
        setSharing('screen');
        setStatus('Your selected screen is being shared.');
      }
    } catch (err) {
      var _stream;
      (_stream = stream) === null || _stream === void 0 || _stream.getTracks().forEach(track => track.stop());
      if (link.current !== client || action.current !== id) return;
      releaseStream();
      client.stopMedia();
      setSharing('idle');
      setStatus('');
      setError(captureError(err));
    }
  }
  async function sendMedia(event) {
    var _event$target$files;
    const choice = (_event$target$files = event.target.files) === null || _event$target$files === void 0 ? void 0 : _event$target$files[0];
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
  return _jsxs("main", {
    className: "sender-shell",
    children: [_jsxs("button", {
      type: "button",
      className: "sender-back",
      onClick: onBack,
      children: [_jsx(ArrowLeft, {
        size: 16
      }), " Home"]
    }), _jsxs("section", {
      className: "sender-panel",
      "aria-labelledby": "sender-title",
      children: [_jsx("div", {
        className: 'sender-symbol' + (paired ? ' paired' : ''),
        "aria-hidden": "true",
        children: paired ? _jsx(Cast, {
          size: 26
        }) : _jsx(Tv, {
          size: 29
        })
      }), _jsx("h1", {
        id: "sender-title",
        children: heading
      }), paired ? _jsxs(_Fragment, {
        children: [_jsxs("div", {
          className: "sender-paired",
          children: [_jsx("span", {}), " Connected ", _jsx("small", {
            children: "\xB7"
          }), " ", code.slice(0, 4), " ", code.slice(4)]
        }), active ? _jsxs("div", {
          className: "sender-current",
          children: [_jsxs("div", {
            className: "sender-current-title",
            children: [sharing === 'file' ? _jsx(Check, {
              size: 21
            }) : sharing === 'screen' ? _jsx(MonitorUp, {
              size: 21
            }) : _jsx(LoaderCircle, {
              className: "sender-spin",
              size: 20
            }), _jsx("strong", {
              children: sharing === 'screen' ? 'Sharing your screen' : sharing === 'picking' ? 'Choose a screen to share' : sharing === 'sending' ? 'Sending to TV' : 'File sent to TV'
            })]
          }), filename && _jsx("p", {
            className: "sender-filename",
            children: filename
          }), sharing === 'sending' && _jsxs("div", {
            className: "sender-progress",
            children: [_jsx("progress", {
              max: "100",
              value: percent,
              "aria-label": "File transfer progress"
            }), _jsxs("span", {
              children: [percent, "%"]
            })]
          }), _jsxs("button", {
            className: "btn",
            type: "button",
            onClick: () => stopSharing(),
            children: [_jsx(Square, {
              size: 15
            }), " Stop sharing"]
          })]
        }) : _jsxs("div", {
          className: "sender-actions",
          children: [hasScreenPicker ? _jsxs("button", {
            type: "button",
            className: "sender-action",
            onClick: shareScreen,
            children: [_jsx(MonitorUp, {
              "aria-hidden": "true"
            }), _jsxs("span", {
              children: [_jsx("strong", {
                children: "Share screen"
              }), _jsx("small", {
                children: "Choose a source in the system picker."
              })]
            }), _jsx(ArrowRight, {
              size: 18
            })]
          }) : _jsxs("div", {
            className: "sender-note",
            children: [_jsx("strong", {
              children: "Screen picker unavailable"
            }), _jsx("p", {
              children: "For whole-screen mirroring on iPhone, open in Safari or follow the AirPlay steps."
            }), _jsxs("button", {
              type: "button",
              onClick: onGuide,
              className: "sender-textbtn",
              children: ["Mirroring guide ", _jsx(ArrowRight, {
                size: 14
              })]
            })]
          }), _jsxs("button", {
            type: "button",
            className: "sender-action",
            onClick: () => {
              var _fileInput$current;
              return (_fileInput$current = fileInput.current) === null || _fileInput$current === void 0 ? void 0 : _fileInput$current.click();
            },
            children: [_jsx(ImageIcon, {
              "aria-hidden": "true"
            }), _jsxs("span", {
              children: [_jsx("strong", {
                children: "Send a photo or video"
              }), _jsx("small", {
                children: "JPEG, PNG, WebP, MP4 or WebM \xB7 up to 50 MiB"
              })]
            }), _jsx(ArrowRight, {
              size: 18
            })]
          })]
        }), _jsx("input", {
          "aria-label": "Choose a photo or video",
          ref: fileInput,
          className: "sender-file",
          type: "file",
          accept: "image/jpeg,image/png,image/webp,video/mp4,video/webm,.m4v",
          onChange: sendMedia
        })]
      }) : _jsxs(_Fragment, {
        children: [_jsxs("p", {
          className: "sender-intro",
          children: ["On your TV, open the receiver and select ", _jsx("strong", {
            children: "Show pairing code"
          }), ". Connect both devices to the same Wi-Fi."]
        }), _jsxs("form", {
          onSubmit: connect,
          noValidate: true,
          children: [_jsx("label", {
            htmlFor: "tv-code",
            children: "TV pairing code"
          }), _jsx("input", {
            id: "tv-code",
            className: "sender-code",
            ref: codeInput,
            value: code,
            disabled: busy,
            onChange: event => {
              setCode(event.target.value.toUpperCase());
              setError('');
              setStatus('');
            },
            autoComplete: "off",
            autoCapitalize: "characters",
            spellCheck: false,
            maxLength: 24,
            placeholder: "XXXX XXXX",
            "aria-invalid": !!error && !busy,
            "aria-describedby": error ? 'sender-error' : undefined
          }), _jsx("button", {
            type: "submit",
            disabled: busy,
            className: "btn primary sender-connect",
            children: busy ? _jsxs(_Fragment, {
              children: [_jsx(LoaderCircle, {
                size: 18,
                className: "sender-spin"
              }), " Connecting\u2026"]
            }) : _jsxs(_Fragment, {
              children: ["Connect to TV ", _jsx(ArrowRight, {
                size: 18
              })]
            })
          })]
        })]
      }), error && _jsx("p", {
        id: "sender-error",
        role: "alert",
        className: "sender-error",
        children: error
      }), status && _jsx("p", {
        role: "status",
        className: "sender-status",
        children: status
      }), _jsx("div", {
        className: "sender-foot",
        children: paired || busy ? _jsx("button", {
          type: "button",
          className: "sender-textbtn",
          onClick: () => reset(paired ? 'Disconnected from the TV.' : 'Connection cancelled.'),
          children: paired ? 'Disconnect' : 'Cancel connection'
        }) : _jsxs("button", {
          type: "button",
          className: "sender-textbtn",
          onClick: onGuide,
          children: ["Mirroring guide ", _jsx(ArrowRight, {
            size: 14
          })]
        })
      })]
    })]
  });
}

