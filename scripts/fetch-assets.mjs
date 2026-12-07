#!/usr/bin/env node
/**
 * Prepara os assets locais do MediaPipe (`npm run assets`).
 *
 * Por que existir: o HandLandmarker precisa de dois artefatos — o runtime wasm
 * e o modelo .task. Baixá-los da CDN em toda carga custa ~8 MB e quebra o app
 * offline. Este script copia o wasm que já veio no node_modules e baixa o
 * modelo uma única vez para `public/mediapipe/`, de onde o Vite serve ambos.
 *
 * Node puro, sem dependências: roda antes do install completo, em CI, em
 * qualquer lugar. Se o download falhar, avisa e segue — o HandTracker tem
 * fallback para CDN e o app ainda funciona.
 */

import { cp, mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const WASM_SRC = join(ROOT, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const DEST_DIR = join(ROOT, 'public', 'mediapipe');
const WASM_DEST = join(DEST_DIR, 'wasm');
const MODEL_DEST = join(DEST_DIR, 'hand_landmarker.task');

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const MODEL_TIMEOUT_MS = 60_000;
/** o modelo real tem ~7 MB; bem menos que isso é página de erro salva como arquivo */
const MODEL_MIN_BYTES = 1_000_000;

const log = (message) => console.log(`· ${message}`);
const warn = (message) => console.warn(`! ${message}`);

const toMb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** stat sem exceção: devolve null quando o caminho não existe */
async function fileSize(path) {
  try {
    const info = await stat(path);
    return info.isFile() ? info.size : null;
  } catch {
    return null;
  }
}

async function copyWasm() {
  const size = await fileSize(join(WASM_SRC, 'vision_wasm_internal.wasm'));
  if (size === null) {
    warn(`runtime wasm não encontrado em ${WASM_SRC}`);
    warn('instale as dependências primeiro (npm install) e rode de novo');
    return false;
  }

  await mkdir(DEST_DIR, { recursive: true });
  await cp(WASM_SRC, WASM_DEST, { recursive: true });
  log(`wasm copiado para public/mediapipe/wasm/ (vision_wasm_internal.wasm, ${toMb(size)})`);
  return true;
}

async function downloadModel() {
  const existing = await fileSize(MODEL_DEST);
  if (existing !== null && existing >= MODEL_MIN_BYTES) {
    log(`modelo já presente em public/mediapipe/hand_landmarker.task (${toMb(existing)})`);
    return true;
  }

  if (typeof fetch !== 'function') {
    warn('este Node não tem fetch global; baixe o modelo manualmente de:');
    warn(MODEL_URL);
    return false;
  }

  log(`baixando hand_landmarker.task (~7 MB, limite de 60s)…`);

  try {
    const response = await fetch(MODEL_URL, { signal: AbortSignal.timeout(MODEL_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength < MODEL_MIN_BYTES) {
      throw new Error(`resposta suspeita (${bytes.byteLength} bytes)`);
    }

    await writeFile(MODEL_DEST, bytes);
    log(`modelo salvo em public/mediapipe/hand_landmarker.task (${toMb(bytes.byteLength)})`);
    return true;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    warn(`não foi possível baixar o modelo (${reason})`);
    warn('o app vai continuar funcionando: o HandTracker cai para a CDN');
    warn(`baixe manualmente, se quiser: ${MODEL_URL} → public/mediapipe/hand_landmarker.task`);
    return false;
  }
}

async function main() {
  log('preparando assets locais do MediaPipe');

  const wasmOk = await copyWasm();
  if (!wasmOk) {
    process.exitCode = 1;
    return;
  }

  const modelOk = await downloadModel();

  if (modelOk) {
    log('assets locais prontos: o rastreamento de mão roda sem rede');
  } else {
    log('assets parciais: o wasm está local, o modelo virá da CDN');
  }
}

await main();
