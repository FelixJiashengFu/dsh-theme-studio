// Dependency-free ZIP writer shared by the browser export and the Node script.
// Entries are stored uncompressed with a fixed timestamp, so the same theme
// always produces byte-identical archives (.zip and .vsix alike).
// Format: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT

const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xEDB88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

export function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

const ZIP_UTF8_FLAG = 0x0800;
const ZIP_DOS_DATE = 0x0021; // 1980-01-01, the earliest date ZIP can express.

function assertArchivePath(path) {
  const unsafe = typeof path !== 'string' || !path || path.startsWith('/') || path.includes('\\')
    || path.split('/').some(part => part === '' || part === '.' || part === '..');
  if (unsafe) throw new Error(`Unsafe archive path: ${path}`);
}

/** Packs [{ path, content }] (text or bytes) into one ZIP archive. */
export function createZip(files) {
  const encoder = new TextEncoder();
  const seen = new Set();
  const chunks = [];
  const directory = [];
  let offset = 0;

  for (const { path, content } of files) {
    assertArchivePath(path);
    if (seen.has(path)) throw new Error(`Duplicate archive path: ${path}`);
    seen.add(path);
    const name = encoder.encode(path);
    const data = typeof content === 'string' ? encoder.encode(content) : content;
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034B50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, ZIP_UTF8_FLAG, true);
    local.setUint16(12, ZIP_DOS_DATE, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014B50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(8, ZIP_UTF8_FLAG, true);
    central.setUint16(14, ZIP_DOS_DATE, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, data.length, true);
    central.setUint32(24, data.length, true);
    central.setUint16(28, name.length, true);
    central.setUint32(42, offset, true);

    chunks.push(new Uint8Array(local.buffer), name, data);
    directory.push(new Uint8Array(central.buffer), name);
    offset += 30 + name.length + data.length;
  }

  const directorySize = directory.reduce((total, part) => total + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054B50, true);
  end.setUint16(8, seen.size, true);
  end.setUint16(10, seen.size, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);

  const archive = new Uint8Array(offset + directorySize + 22);
  let position = 0;
  for (const part of [...chunks, ...directory, new Uint8Array(end.buffer)]) {
    archive.set(part, position);
    position += part.length;
  }
  return archive;
}
