import React from './react-runtime.js';
import { QRCode, levels } from './qr-engine.js';

export function QRCodeSVG({ value, size = 192, marginSize = 4, level = 'M', bgColor = '#fff', fgColor = '#000', title }) {
    const geometry = React.useMemo(() => {
        const code = new QRCode(-1, levels[level] ?? levels.M);
        code.addData(value);
        code.make();
        const squares = [];
        code.modules.forEach((row, y) => {
            row.forEach((on, x) => { if (on) squares.push(`M${x},${y}h1v1h-1z`); });
        });
        const side = code.moduleCount + 2 * marginSize;
        return { viewBox: `${-marginSize} ${-marginSize} ${side} ${side}`, path: squares.join('') };
    }, [value, level, marginSize]);
    return React.createElement('svg', {
        xmlns: 'http://www.w3.org/2000/svg', width: size, height: size, role: 'img',
        'aria-label': title, viewBox: geometry.viewBox, shapeRendering: 'crispEdges',
        style: { backgroundColor: bgColor }
    }, React.createElement('title', null, title), React.createElement('path', { d: geometry.path, fill: fgColor }));
}
