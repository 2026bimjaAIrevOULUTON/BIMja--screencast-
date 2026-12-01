import { StrictMode } from './react-runtime.js';
import { createRoot } from './react-runtime.js';
import App from './App.js';
import { jsx as _jsx } from "./react-runtime.js";
createRoot(document.getElementById('root')).render(_jsx(StrictMode, {
  children: _jsx(App, {})
}));

