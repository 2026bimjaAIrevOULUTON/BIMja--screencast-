import { useEffect, useRef } from 'react';
import { Wifi } from 'lucide-react';

function landscape(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const sky = ctx.createLinearGradient(0, 0, w * 0.4, h);
    sky.addColorStop(0, '#624979');
    sky.addColorStop(0.35, '#c98a90');
    sky.addColorStop(0.67, '#ffab6d');
    sky.addColorStop(1, '#ffcf86');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sx = 0.66 * w, sy = 0.495 * h, radius = 0.2 * h;
    const halo = ctx.createRadialGradient(sx, sy, radius * 0.55, sx, sy, radius * 2);
    halo.addColorStop(0, '#ffc67d99');
    halo.addColorStop(1, '#ffc67d00');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe3a0';
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
    const layers = [
        { y: 0.68, a: 0.06, phase: 1.1, top: '#a8798a', base: '#ba7884' },
        { y: 0.75, a: 0.105, phase: 2.9, top: '#95617f', base: '#865771' },
        { y: 0.81, a: 0.13, phase: 0.25, top: '#734967', base: '#6a4161' },
        { y: 0.98, a: 0.17, phase: 4.2, top: '#4e344e', base: '#46314b' },
    ];
    for (const layer of layers) {
        const shade = ctx.createLinearGradient(0, h * 0.55, 0, h);
        shade.addColorStop(0, layer.top);
        shade.addColorStop(1, layer.base);
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x++) {
            const t = x / w, p = layer.phase;
            const ridge = 0.8 * Math.sin(6.5 * t + p) + 0.42 * Math.sin(14 * t + 2 * p)
                + 0.22 * Math.sin(25 * t + p) + 0.09 * Math.cos(67 * t + p * 3)
                + 0.06 * Math.sin(163 * t + p);
            ctx.lineTo(x, h * (layer.y + layer.a * ridge));
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
    }
    const pixels = ctx.getImageData(0, 0, w, h);
    let seed = 6283;
    for (let i = 0; i < pixels.data.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = 5.5 * (seed / 4294967296 - 0.5);
        for (let ch = 0; ch < 3; ch++) pixels.data[i + ch] += grain;
    }
    ctx.putImageData(pixels, 0, 0);
}

export default function ProgramArt() {
    const art = useRef<HTMLCanvasElement>(null);
    const phone = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const surface = art.current;
        if (!surface || !phone.current) return;
        const ctx = surface.getContext('2d');
        if (!ctx) return;
        landscape(ctx, surface.width, surface.height);
        phone.current.getContext('2d')?.drawImage(surface, 400, 0, 270, 480, 0, 0, 180, 320);
    }, []);
    return (
        <div className="stage" role="img" aria-label="A phone sharing a sunset landscape with a television">
            <div className="stage-glow"/>
            <div className="screen-prop">
                <div className="prop-panel"><canvas ref={art} width="850" height="480"/></div>
                <i className="stand-neck"/><i className="stand-foot"/>
            </div>
            <div className="phone-prop"><canvas ref={phone} width="180" height="320"/><i/></div>
            <div className="air-glyph"><Wifi size={28} strokeWidth={1.8}/></div>
        </div>
    );
}
