import fs from 'node:fs';
import path from 'node:path';

const TEX_DIR = path.resolve('public', 'assets', 'textures');
fs.mkdirSync(TEX_DIR, { recursive: true });

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'AvinashHouse3D/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function downloadFile(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': 'AvinashHouse3D/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}

const allTextures = await getJson('https://api.polyhaven.com/assets?t=textures');
const allKeys = Object.keys(allTextures);

async function fetchByMatch(slot, candidates) {
  let chosen = null;
  for (const cand of candidates) {
    chosen = allKeys.find((k) => k.toLowerCase().includes(cand));
    if (chosen) break;
  }
  if (!chosen) throw new Error(`No match for ${slot}`);

  const files = await getJson(`https://api.polyhaven.com/files/${chosen}`);
  const slotDir = path.join(TEX_DIR, slot);
  fs.mkdirSync(slotDir, { recursive: true });

  const diffUrl = files?.Diffuse?.['1k']?.jpg?.url || files?.Color?.['1k']?.jpg?.url || files?.col?.['1k']?.jpg?.url;
  const normUrl = files?.nor_gl?.['1k']?.jpg?.url;
  const roughUrl = files?.Rough?.['1k']?.jpg?.url;

  if (diffUrl) await downloadFile(diffUrl, path.join(slotDir, 'diff.jpg'));
  if (normUrl) await downloadFile(normUrl, path.join(slotDir, 'norm.jpg'));
  if (roughUrl) await downloadFile(roughUrl, path.join(slotDir, 'rough.jpg'));
  console.log(`Slot [${slot}] <= ${chosen} (diff=${!!diffUrl}, norm=${!!normUrl}, rough=${!!roughUrl})`);
}

await fetchByMatch('wood', ['oak_veneer_01', 'wood_floor_deck', 'wood_planks', 'laminate_floor']);
await fetchByMatch('marble', ['marble_01', 'white_marble', 'travertine']);
await fetchByMatch('paver', ['brick_pavement', 'cobblestone_paver', 'stone_paver', 'paving_stones']);
await fetchByMatch('plaster', ['plastered_wall', 'painted_plaster', 'stucco']);
await fetchByMatch('asphalt', ['asphalt_02', 'asphalt_01', 'asphalt']);
await fetchByMatch('terrace', ['terracotta', 'tiled_floor', 'roof_tile']);
