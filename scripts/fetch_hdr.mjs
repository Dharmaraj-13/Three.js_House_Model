import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public', 'assets');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function downloadFile(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': 'AvinashHouse3D/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`Saved ${dest} (${(buf.length / 1024).toFixed(1)} KB)`);
}

async function fetchPolyHavenHdr(queryCat, outName) {
  const listRes = await fetch(`https://api.polyhaven.com/assets?t=hdris&c=${encodeURIComponent(queryCat)}`, {
    headers: { 'User-Agent': 'AvinashHouse3D/1.0' },
  });
  if (!listRes.ok) throw new Error(`API list failed: ${listRes.status}`);
  const assets = await listRes.json();
  const keys = Object.keys(assets);
  if (!keys.length) throw new Error(`No HDRIs found for category ${queryCat}`);
  const id = keys.find((k) => k.includes('puresky')) || keys[0];
  const filesRes = await fetch(`https://api.polyhaven.com/files/${id}`, {
    headers: { 'User-Agent': 'AvinashHouse3D/1.0' },
  });
  const files = await filesRes.json();
  const hdrUrl = files?.hdri?.['1k']?.hdr?.url;
  if (!hdrUrl) throw new Error(`No 1k hdr URL for ${id}`);
  console.log(`Downloading ${id} -> ${outName}...`);
  await downloadFile(hdrUrl, path.join(OUT_DIR, outName));
}

try {
  await fetchPolyHavenHdr('skies', 'sky_day.hdr');
  await fetchPolyHavenHdr('sunrise-sunset', 'sky_sunset.hdr');
} catch (err) {
  console.error('HDRI fetch error:', err.message);
  process.exit(1);
}
