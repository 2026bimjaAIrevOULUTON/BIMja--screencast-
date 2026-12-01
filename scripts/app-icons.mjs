// Render small raster variants of the cast glyph for iOS and web app launchers.
import { deflateSync } from 'node:zlib';

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
});

function chunk(tag, data) {
    const buffer = Buffer.alloc(data.length + 12);
    buffer.writeUInt32BE(data.length);
    buffer.write(tag, 4);
    data.copy(buffer, 8);
    let crc = 0xffffffff;
    for (const byte of buffer.subarray(4, -4)) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
    buffer.writeUInt32BE((crc ^ 0xffffffff) >>> 0, buffer.length - 4);
    return buffer;
}

function glyph(x, y) {
    const tv = (x >= 22 && x <= 74 && Math.abs(y - 22) < 3)
        || (x >= 52 && x <= 74 && Math.abs(y - 67) < 3)
        || (y >= 24 && y <= 65 && Math.abs(x - 77) < 3)
        || (y >= 24 && y <= 37 && Math.abs(x - 19) < 3);
    const radius = Math.hypot(x - 19, y - 74);
    const waves = x >= 19 && y <= 74 && (Math.abs(radius - 26) < 3 || Math.abs(radius - 13) < 3);
    return tv || waves || radius < 4;
}

function icon(size) {
    const row = size * 3 + 1;
    const rgb = Buffer.alloc(row * size);
    const bg = [24, 21, 28], fg = [255, 130, 89];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            let coverage = 0;
            for (const oy of [0.25, 0.75]) for (const ox of [0.25, 0.75]) {
                if (glyph((x + ox) * 96 / size, (y + oy) * 96 / size)) coverage += 0.25;
            }
            for (let c = 0; c < 3; c++) {
                rgb[y * row + 1 + x * 3 + c] = Math.round(bg[c] + (fg[c] - bg[c]) * coverage);
            }
        }
    }
    const head = Buffer.alloc(13);
    head.writeUInt32BE(size);
    head.writeUInt32BE(size, 4);
    head[8] = 8;
    head[9] = 2;
    return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head),
        chunk('IDAT', deflateSync(rgb)), chunk('IEND', Buffer.alloc(0))]);
}

export function launcherIcons() {
    return {
        name: 'roomcast-launcher-icons',
        generateBundle() {
            for (const size of [180, 192, 512]) {
                this.emitFile({ type: 'asset', fileName: 'roomcast-' + size + '.png', source: icon(size) });
            }
        },
    };
}
