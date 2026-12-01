import { useRef, useState } from './react-runtime.js';
import { ArrowLeft, ArrowRight, Cast, Check, Copy, Laptop, Monitor, Smartphone, Tv } from './icons.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react-runtime.js";
const connectorApk = './downloads/BIMja-TV-Connector.apk';
const receiverStore = 'https://play.google.com/store/apps/details?id=io.github.jqssun.airplay';
const receiverFdroid = 'https://f-droid.org/packages/io.github.jqssun.airplay/';
function LaptopLink() {
  const address = new URL(window.location.href);
  address.search = '';
  address.hash = 'haicast/windows';
  const input = useRef(null);
  const [result, setResult] = useState('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(address.href);
      setResult('copied');
    } catch {
      var _input$current, _input$current2;
      setResult('manual');
      (_input$current = input.current) === null || _input$current === void 0 || _input$current.focus();
      (_input$current2 = input.current) === null || _input$current2 === void 0 || _input$current2.select();
    }
  }
  return _jsxs("div", {
    className: "hc-transfer",
    children: [_jsx("label", {
      htmlFor: "laptop-link",
      children: "Open this link on your Windows laptop"
    }), _jsxs("div", {
      className: "hc-copy",
      children: [_jsx("input", {
        id: "laptop-link",
        value: address.href,
        ref: input,
        readOnly: true,
        onFocus: e => e.currentTarget.select()
      }), _jsxs("button", {
        type: "button",
        className: "btn secondary",
        onClick: copy,
        children: [result === 'copied' ? _jsx(Check, {
          size: 17
        }) : _jsx(Copy, {
          size: 17
        }), result === 'copied' ? 'Copied' : 'Copy link']
      })]
    }), _jsx("span", {
      className: "hc-message",
      "aria-live": "polite",
      children: result === 'manual' ? 'Select Copy from the text menu.' : result === 'copied' ? 'Laptop link copied.' : ''
    })]
  });
}
function PhoneRoute() {
  return _jsxs(_Fragment, {
    children: [_jsxs("div", {
      className: "hc-intro",
      children: [_jsxs("span", {
        className: "hc-mode",
        children: [_jsx(Smartphone, {
          size: 17
        }), "iPhone & Haier TV"]
      }), _jsx("h1", {
        children: "Mirror your iPhone."
      }), _jsxs("p", {
        children: ["Safari cannot select the HaiCast receiver directly. To keep the TV on HaiCast, ", _jsx("a", {
          href: "#haicast/windows",
          children: "connect through a Windows laptop"
        }), ". For whole-phone mirroring without a laptop, use AirPlay if your TV supports it."]
      })]
    }), _jsxs("section", {
      className: "hc-card",
      "aria-labelledby": "hc-connector",
      children: [_jsxs("div", {
        className: "hc-heading",
        children: [_jsx(Tv, {
          "aria-hidden": "true"
        }), _jsx("h2", {
          id: "hc-connector",
          children: "Set up your Haier Android TV"
        })]
      }), _jsx("p", {
        children: "Install this small setup app on the TV. You can download it on a computer and copy the APK to the TV by USB."
      }), _jsxs("a", {
        href: connectorApk,
        download: "BIMja-TV-Connector.apk",
        className: "btn primary",
        children: ["Download BIMja TV Connector (APK)", _jsx(ArrowRight, {
          size: 17,
          "aria-hidden": "true"
        })]
      }), _jsxs("ol", {
        className: "hc-steps",
        children: [_jsxs("li", {
          children: [_jsx("b", {
            children: "Open BIMja TV Connector."
          }), " Select ", _jsx("strong", {
            children: "Get AirPlay Server on Google Play"
          }), " to install ", _jsx("a", {
            href: receiverStore,
            target: "_blank",
            rel: "noreferrer",
            children: "AirPlay Receiver & Server by jqssun"
          }), ". This separate open-source app handles mirroring. If the TV store doesn\u2019t offer it, the ", _jsx("a", {
            href: receiverFdroid,
            target: "_blank",
            rel: "noreferrer",
            children: "F-Droid receiver APK"
          }), " is about 26 MiB."]
        }), _jsxs("li", {
          children: [_jsx("b", {
            children: "Open the receiver."
          }), " In the connector select ", _jsx("strong", {
            children: "Open AirPlay Server"
          }), ". Leave the receiver running and note the name it displays."]
        }), _jsxs("li", {
          children: [_jsx("b", {
            children: "Mirror your iPhone."
          }), " Join the same Wi-Fi as the TV. In ", _jsx("strong", {
            children: "Control Centre \u2192 Screen Mirroring"
          }), ", choose the receiver name and enter the TV passcode if prompted."]
        })]
      }), _jsxs("details", {
        className: "hc-details",
        children: [_jsx("summary", {
          children: "Check the TV connection"
        }), _jsxs("p", {
          children: ["Open ", _jsx("strong", {
            children: "TV diagnostics"
          }), " in BIMja TV Connector to check the TV\u2019s active network. Developer settings are optional."]
        })]
      })]
    }), _jsxs("section", {
      className: "hc-card",
      "aria-labelledby": "hc-airplay",
      children: [_jsxs("div", {
        className: "hc-heading",
        children: [_jsx(Cast, {
          "aria-hidden": "true"
        }), _jsx("h2", {
          id: "hc-airplay",
          children: "If your TV already has Apple AirPlay"
        })]
      }), _jsxs("ol", {
        className: "hc-steps",
        children: [_jsxs("li", {
          children: [_jsx("b", {
            children: "Prepare the TV."
          }), " Connect both devices to the same Wi-Fi. Leave HaiCast and look for ", _jsx("strong", {
            children: "Apple AirPlay"
          }), " in the TV settings. Turn it on if available."]
        }), _jsxs("li", {
          children: [_jsx("b", {
            children: "Open Screen Mirroring."
          }), " On your iPhone, swipe down from the top-right corner for Control Centre. On an iPhone with a Home button, swipe up from the bottom. Tap the two overlapping rectangles."]
        }), _jsxs("li", {
          children: [_jsx("b", {
            children: "Choose your TV."
          }), " Tap the name of the AirPlay receiver and enter any passcode shown on the TV. To finish, open Screen Mirroring again and tap ", _jsx("strong", {
            children: "Stop Mirroring"
          }), "."]
        })]
      }), _jsx("p", {
        className: "hc-source",
        children: _jsx("a", {
          href: "https://support.apple.com/en-in/102661",
          target: "_blank",
          rel: "noreferrer",
          children: "Apple\u2019s AirPlay instructions"
        })
      })]
    }), _jsxs("section", {
      className: "hc-card",
      "aria-labelledby": "hc-browser",
      children: [_jsxs("div", {
        className: "hc-heading",
        children: [_jsx(Tv, {
          "aria-hidden": "true"
        }), _jsx("h2", {
          id: "hc-browser",
          children: "Connect Safari to a TV browser"
        })]
      }), _jsxs("p", {
        children: ["On the same home Wi-Fi, leave HaiCast and open this site in a WebRTC-capable TV browser. Choose ", _jsx("a", {
          href: "#tv",
          children: "Open TV receiver"
        }), " on the TV, then ", _jsx("strong", {
          children: "Show pairing code"
        }), "."]
      }), _jsxs("p", {
        children: ["On your iPhone, scan the TV\u2019s QR code or ", _jsx("a", {
          href: "#join",
          children: "enter the code in Safari"
        }), ". Tap ", _jsx("strong", {
          children: "Share screen"
        }), " if Safari offers the system picker. You can also choose a photo or video to send."]
      })]
    }), _jsxs("section", {
      className: "hc-alternate",
      "aria-labelledby": "hc-pc",
      children: [_jsx(Laptop, {
        "aria-hidden": "true"
      }), _jsxs("div", {
        children: [_jsx("h2", {
          id: "hc-pc",
          children: "Keep using HaiCast with Windows"
        }), _jsx("p", {
          children: "A compatible Windows laptop can receive the iPhone\u2019s screen and project it to HaiCast."
        }), _jsxs("a", {
          href: "#haicast/windows",
          className: "btn secondary",
          children: ["Set up Windows bridge", _jsx(ArrowRight, {
            size: 17
          })]
        })]
      })]
    })]
  });
}
function WindowsRoute() {
  return _jsxs(_Fragment, {
    children: [_jsxs("div", {
      className: "hc-intro",
      children: [_jsxs("span", {
        className: "hc-mode",
        children: [_jsx(Laptop, {
          size: 17
        }), "Windows bridge"]
      }), _jsx("h1", {
        children: "Connect through HaiCast."
      }), _jsx("p", {
        children: "Your laptop receives the iPhone stream in a browser. Windows then projects that laptop display to your TV."
      })]
    }), _jsx(LaptopLink, {}), _jsxs("section", {
      className: "hc-card",
      "aria-labelledby": "hc-project",
      children: [_jsxs("div", {
        className: "hc-heading",
        children: [_jsx(Monitor, {
          "aria-hidden": "true"
        }), _jsx("h2", {
          id: "hc-project",
          children: "On the TV and Windows laptop"
        })]
      }), _jsxs("ol", {
        className: "hc-steps",
        children: [_jsxs("li", {
          children: [_jsx("b", {
            children: "Open HaiCast on the TV."
          }), " Leave its device name on screen. Turn on the laptop\u2019s Wi-Fi and connect the laptop and iPhone to the same home Wi-Fi."]
        }), _jsxs("li", {
          children: [_jsx("b", {
            children: "Project the laptop."
          }), " Press ", _jsx("kbd", {
            children: "Win"
          }), " + ", _jsx("kbd", {
            children: "K"
          }), " on a Miracast-capable Windows 10 or 11 laptop. Choose the name on the HaiCast screen and accept the TV prompt if shown. Press ", _jsx("kbd", {
            children: "Win"
          }), " + ", _jsx("kbd", {
            children: "P"
          }), " and select ", _jsx("strong", {
            children: "Duplicate"
          }), "."]
        }), _jsxs("li", {
          children: [_jsx("b", {
            children: "Open a receiver on this laptop."
          }), " In Edge or Chrome, open the laptop receiver below and select ", _jsx("strong", {
            children: "Show pairing code"
          }), ". The TV should now show the same QR code as the laptop."]
        })]
      }), _jsxs("a", {
        href: "#tv/windows",
        className: "btn primary",
        children: [_jsx(Laptop, {
          size: 18
        }), "Open laptop receiver", _jsx(ArrowRight, {
          size: 17
        })]
      })]
    }), _jsxs("section", {
      className: "hc-card",
      "aria-labelledby": "hc-phone-share",
      children: [_jsxs("div", {
        className: "hc-heading",
        children: [_jsx(Smartphone, {
          "aria-hidden": "true"
        }), _jsx("h2", {
          id: "hc-phone-share",
          children: "On your iPhone"
        })]
      }), _jsxs("p", {
        children: ["Scan the QR code with Camera and open the link in Safari. Tap ", _jsx("strong", {
          children: "Connect to TV"
        }), " if prompted, then ", _jsx("strong", {
          children: "Share screen"
        }), " and approve the system picker. Select a photo or video instead if the browser has no screen picker."]
      }), _jsx("p", {
        children: "For manual pairing, open the sender and enter the eight-character code shown on the laptop."
      }), _jsxs("a", {
        href: "#join",
        className: "btn secondary",
        children: ["Enter laptop code", _jsx(ArrowRight, {
          size: 17
        })]
      })]
    }), _jsxs("details", {
      className: "hc-details",
      children: [_jsx("summary", {
        children: "My laptop cannot find the TV"
      }), _jsx("p", {
        children: "Keep HaiCast open, disconnect any other sender and turn Wi-Fi on in Windows. If Windows reports that wireless display is unsupported, connect the laptop by HDMI, select that TV input and continue with the laptop receiver."
      }), _jsx("a", {
        href: "https://support.microsoft.com/en-us/windows/hardware/display-graphics/screen-mirroring-and-projecting-to-your-pc-or-wireless-display",
        target: "_blank",
        rel: "noreferrer",
        children: "Microsoft\u2019s wireless display instructions"
      })]
    })]
  });
}
export default function HaiCast({
  windows
}) {
  return _jsxs("div", {
    className: "hc-shell",
    children: [_jsxs("header", {
      className: "hc-nav",
      children: [_jsxs("a", {
        className: "wordmark",
        href: "#",
        children: [_jsx(Cast, {
          "aria-hidden": "true",
          size: 24
        }), "BIMja Screen Cast"]
      }), _jsxs("a", {
        className: "hc-back",
        href: windows ? '#haicast' : '#',
        children: [_jsx(ArrowLeft, {
          size: 17
        }), windows ? 'iPhone setup' : 'Home']
      })]
    }), _jsx("main", {
      className: "hc-main",
      children: windows ? _jsx(WindowsRoute, {}) : _jsx(PhoneRoute, {})
    }), _jsxs("footer", {
      className: "hc-footer",
      children: [_jsx(Tv, {
        "aria-hidden": "true",
        size: 17
      }), _jsx("a", {
        href: "https://www.haier.com/in/service-support/self-service/20250509_264314.shtml",
        target: "_blank",
        rel: "noreferrer",
        children: "Haier\u2019s HaiCast compatibility guide"
      })]
    })]
  });
}

