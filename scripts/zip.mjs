// Zip mínimo, sin dependencias. Mismo contenido = mismos bytes: fecha fija y orden alfabético.
import { deflateRawSync } from 'node:zlib';

const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01
const UTF8 = 0x0800;

/** @param {Map<string, Buffer>} files rutas con "/" -> contenido */
export function zip(files) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const name of [...files.keys()].sort()) {
    const data = files.get(name);
    const packed = deflateRawSync(data, { level: 9 });
    const path = Buffer.from(name, 'utf8');

    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); // versión necesaria
    common.writeUInt16LE(UTF8, 2);
    common.writeUInt16LE(8, 4); // deflate
    common.writeUInt16LE(0, 6);
    common.writeUInt16LE(DATE, 8);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(path.length, 22);

    const sig = Buffer.from('PK\x03\x04', 'latin1');
    locals.push(sig, common, path, packed);

    const tail = Buffer.alloc(14);
    tail.writeUInt32LE((0o100644 << 16) >>> 0, 6);
    tail.writeUInt32LE(offset, 10);
    central.push(Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 3]), common, tail, path);
    offset += sig.length + common.length + path.length + packed.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1');
  end.writeUInt16LE(files.size, 8);
  end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}
