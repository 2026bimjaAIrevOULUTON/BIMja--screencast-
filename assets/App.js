import { useEffect, useRef, useState } from './react-runtime.js';
import { ArrowRight, Cast, Check, ChevronRight, CircleHelp, Download, Laptop, Smartphone, Tv, Wifi, X } from './icons.js';
import Sender from './Sender.js';
import Receiver from './Receiver.js';
import ProgramArt from './ProgramArt.js';
import HaiCast from './HaiCast.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react-runtime.js";
function currentRoute() {
  const [name, code = ''] = window.location.hash.slice(1).split('/');
  return {
    name: ['tv', 'join', 'haicast'].includes(name) ? name : 'home',
    code: code.slice(0, 24)
  };
}
function Overlay({
  title,
  onClose,
  children
}) {
  const dialog = useRef(null);
  const dismiss = useRef(onClose);
  dismiss.current = onClose;
  useEffect(() => {
    const el = dialog.current;
    const before = document.activeElement;
    if (!el) return;
    if (typeof el.showModal === 'function') el.showModal();else el.setAttribute('open', '');
    const cancel = e => {
      e.preventDefault();
      dismiss.current();
    };
    el.addEventListener('cancel', cancel);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.removeEventListener('cancel', cancel);
      if (typeof el.close === 'function' && el.open) el.close();
      document.body.style.overflow = overflow;
      before === null || before === void 0 || before.focus();
    };
  }, []);
  return _jsx("dialog", {
    className: "info-dialog",
    ref: dialog,
    "aria-labelledby": "dialog-heading",
    onClick: e => {
      if (e.target === e.currentTarget) onClose();
    },
    children: _jsxs("div", {
      className: "dialog-body",
      children: [_jsxs("div", {
        className: "dialog-head",
        children: [_jsx("h2", {
          id: "dialog-heading",
          children: title
        }), _jsx("button", {
          className: "icon-button",
          onClick: onClose,
          "aria-label": "Close",
          children: _jsx(X, {
            size: 21
          })
        })]
      }), children]
    })
  });
}
function Guide({
  tab,
  setTab
}) {
  return _jsxs(_Fragment, {
    children: [_jsx("div", {
      className: "guide-switch",
      "aria-label": "Choose a device",
      children: ['iPhone', 'Android', 'Computer'].map(t => _jsx("button", {
        "aria-pressed": tab === t,
        onClick: () => setTab(t),
        children: t
      }, t))
    }), _jsx("h3", {
      children: "Pair with a TV browser"
    }), _jsxs("ol", {
      className: "directions",
      children: [_jsx("li", {
        children: "Connect both devices to the same home Wi-Fi. Open BIMja Screen Cast in a WebRTC-capable browser on the TV."
      }), _jsxs("li", {
        children: ["On the TV, select ", _jsx("b", {
          children: "Open TV receiver"
        }), " and ", _jsx("b", {
          children: "Show pairing code"
        }), ". Scan the QR code with your phone or enter the code under ", _jsx("b", {
          children: "Connect to TV"
        }), "."]
      }), _jsx("li", {
        children: tab === 'iPhone' ? _jsxs(_Fragment, {
          children: ["Tap ", _jsx("b", {
            children: "Share screen"
          }), " and choose what Safari offers. Safari on iOS 27 supports the screen picker. If the Home Screen app has no picker, open the link in Safari."]
        }) : tab === 'Android' ? _jsxs(_Fragment, {
          children: ["Select ", _jsx("b", {
            children: "Share screen"
          }), " if your browser offers it, or send a photo or video. For whole-phone mirroring to a Google Cast TV, open Google Home, select the TV and use its screen-casting option."]
        }) : _jsxs(_Fragment, {
          children: ["Select ", _jsx("b", {
            children: "Share screen"
          }), " and pick a tab, window or entire display. To include sound, enable audio in the picker when offered."]
        })
      })]
    }), tab === 'iPhone' && _jsxs("div", {
      className: "guide-note",
      children: [_jsx("h3", {
        children: "Using HaiCast on a Haier TV?"
      }), _jsxs("p", {
        children: [_jsx("a", {
          href: "#haicast",
          children: "Open the BIMja TV Connector guide"
        }), " to set up AirPlay on your Haier Android TV or mirror through a Windows laptop."]
      }), _jsxs("p", {
        children: ["If your TV already supports Apple AirPlay, enable it in settings. For other compatible Android TVs, the connector can install ", _jsx("a", {
          href: "https://play.google.com/store/apps/details?id=io.github.jqssun.airplay",
          target: "_blank",
          rel: "noreferrer",
          children: "AirPlay Receiver & Server by jqssun"
        }), "."]
      }), _jsxs("p", {
        children: ["On your iPhone, swipe down from the top-right, tap ", _jsx("b", {
          children: "Screen Mirroring"
        }), ", select the TV or receiver name and enter the TV PIN if prompted."]
      })]
    }), tab !== 'iPhone' && _jsxs("div", {
      className: "guide-note",
      children: [_jsx("h3", {
        children: "If pairing stalls"
      }), _jsx("p", {
        children: "Keep the receiver open. Guest Wi-Fi, a VPN or network isolation can block a direct connection. Try the main Wi-Fi and generate a fresh code."
      })]
    })]
  });
}
export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [panel, setPanel] = useState(null);
  const [tab, setTab] = useState('iPhone');
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone));
  useEffect(() => {
    const change = () => {
      setRoute(currentRoute());
      setPanel(null);
      window.scrollTo(0, 0);
    };
    const installAvailable = event => {
      event.preventDefault();
      setPrompt(event);
    };
    const didInstall = () => {
      setInstalled(true);
      setPrompt(null);
    };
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
  const showGuide = value => {
    setTab(value);
    setPanel('guide');
  };
  const home = () => {
    window.location.hash = '';
  };
  const showInstall = async () => {
    if (!prompt) {
      setPanel('install');
      return;
    }
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setPanel('install');
    }
    setPrompt(null);
  };
  return _jsxs(_Fragment, {
    children: [route.name === 'haicast' ? _jsx(HaiCast, {
      windows: route.code === 'windows'
    }) : route.name === 'tv' ? _jsx(Receiver, {
      bridge: route.code === 'windows',
      onBack: route.code === 'windows' ? () => {
        window.location.hash = 'haicast/windows';
      } : home
    }) : route.name === 'join' ? _jsx(Sender, {
      initialCode: route.code,
      onBack: home,
      onGuide: () => showGuide('iPhone')
    }, route.code) : _jsxs("div", {
      className: "home-shell",
      children: [_jsxs("header", {
        className: "home-nav",
        children: [_jsxs("div", {
          className: "wordmark",
          children: [_jsx(Cast, {
            "aria-hidden": "true",
            size: 30,
            strokeWidth: 2.35
          }), _jsx("span", {
            children: "BIMja Screen Cast"
          })]
        }), _jsxs("div", {
          className: "top-actions",
          children: [_jsxs("button", {
            className: "nav-guide",
            onClick: () => showGuide('iPhone'),
            children: [_jsx(CircleHelp, {
              size: 16
            }), "Setup guide"]
          }), _jsxs("button", {
            className: "install-button",
            onClick: showInstall,
            children: [installed ? _jsx(Check, {
              size: 16
            }) : _jsx(Download, {
              size: 16
            }), _jsx("span", {
              children: installed ? 'Home screen app' : 'Add to home screen'
            })]
          })]
        })]
      }), _jsxs("main", {
        className: "home-main",
        children: [_jsxs("section", {
          className: "home-hero",
          children: [_jsxs("div", {
            className: "hero-copy",
            children: [_jsxs("h1", {
              children: ["Your screen,", _jsx("br", {}), _jsx("em", {
                children: "on the TV."
              })]
            }), _jsx("p", {
              children: "Mirror your iPhone to a Haier TV, or pair with a browser to share a screen, photo or video."
            }), _jsxs("div", {
              className: "hero-actions",
              children: [_jsxs("a", {
                href: "#haicast",
                className: "btn primary",
                children: [_jsx(Smartphone, {
                  size: 19
                }), "iPhone to Haier TV", _jsx(ArrowRight, {
                  size: 17
                })]
              }), _jsxs("a", {
                href: "#join",
                className: "btn secondary",
                children: [_jsx(Cast, {
                  size: 19
                }), "Connect to TV"]
              }), _jsxs("a", {
                href: "#tv",
                className: "btn secondary",
                children: [_jsx(Tv, {
                  size: 19
                }), "Open TV receiver"]
              })]
            })]
          }), _jsx(ProgramArt, {})]
        }), _jsxs("section", {
          className: "device-guides",
          "aria-labelledby": "guide-label",
          children: [_jsxs("header", {
            children: [_jsx("h2", {
              id: "guide-label",
              children: "Device guide"
            }), _jsxs("span", {
              children: [_jsx(Wifi, {
                size: 15
              }), "Same Wi-Fi"]
            })]
          }), _jsx("div", {
            className: "guide-grid",
            children: [{
              name: 'iPhone',
              title: 'iPhone & iPad',
              hint: 'Safari and AirPlay',
              Icon: Smartphone
            }, {
              name: 'Android',
              title: 'Android',
              hint: 'Browser and Google Cast',
              Icon: Tv
            }, {
              name: 'Computer',
              title: 'Mac & Windows',
              hint: 'Tabs, windows and displays',
              Icon: Laptop
            }].map(({
              name,
              title,
              hint,
              Icon
            }) => _jsxs("button", {
              className: "device-card",
              onClick: () => showGuide(name),
              children: [_jsx("span", {
                className: "device-icon",
                children: _jsx(Icon, {
                  size: 22
                })
              }), _jsxs("span", {
                className: "device-desc",
                children: [_jsx("b", {
                  children: title
                }), _jsx("small", {
                  children: hint
                })]
              }), _jsx(ChevronRight, {
                size: 17
              })]
            }, name))
          })]
        })]
      })]
    }), panel && _jsx(Overlay, {
      title: panel === 'guide' ? 'Device guide' : 'Add BIMja Screen Cast to your home screen',
      onClose: () => setPanel(null),
      children: panel === 'guide' ? _jsx(Guide, {
        tab: tab,
        setTab: setTab
      }) : installed ? _jsx("p", {
        className: "install-copy",
        children: "BIMja Screen Cast is already open as a home-screen app on this device."
      }) : _jsxs(_Fragment, {
        children: [_jsx("h3", {
          children: "On iPhone or iPad"
        }), _jsxs("ol", {
          className: "directions",
          children: [_jsxs("li", {
            children: ["Open this link directly in ", _jsx("b", {
              children: "Safari"
            }), "."]
          }), _jsxs("li", {
            children: ["Tap ", _jsx("b", {
              children: "Share"
            }), ". If it\u2019s under ", _jsx("b", {
              children: "More"
            }), ", open that menu first."]
          }), _jsxs("li", {
            children: ["Choose ", _jsx("b", {
              children: "Add to Home Screen"
            }), ", turn on ", _jsx("b", {
              children: "Open as Web App"
            }), " if shown, then tap ", _jsx("b", {
              children: "Add"
            }), "."]
          })]
        }), _jsxs("div", {
          className: "guide-note",
          children: [_jsx("h3", {
            children: "On Android or a computer"
          }), _jsxs("p", {
            children: ["In a compatible browser, open its menu and select ", _jsx("b", {
              children: "Install app"
            }), " or ", _jsx("b", {
              children: "Add to Home screen"
            }), "."]
          })]
        })]
      })
    })]
  });
}

