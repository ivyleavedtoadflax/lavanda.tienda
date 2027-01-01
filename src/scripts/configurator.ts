/**
 * The bag configurator on the Lavanda page. The label's print is laid over a
 * photo of a bag with a blank label, in the label's own perspective, and the
 * choices are written into the order email.
 */
type Point = [number, number];

/** Photo size the corners below are measured in. */
const W = 960;
/** Corners of the blank label in each photo: top left, top right, bottom right, bottom left. */
const CORNERS: Record<string, Point[]> = {
  A: [[294.7, 240.7], [659.3, 247.3], [629.3, 596], [222.7, 576.7]],
  B: [[208.7, 130.7], [527.3, 132.7], [394, 371.3], [49.3, 336]],
  C: [[242.4, 340.8], [530.4, 314.4], [556.8, 595.2], [264, 621.6]],
};

/** CSS matrix3d that maps a `size` px square onto four corners. */
function perspective(size: number, [p0, p1, p2, p3]: Point[]): string {
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0];
  const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [
    (p1[0] - p0[0] + g * p1[0]) / size, (p1[1] - p0[1] + g * p1[1]) / size, 0, g / size,
    (p3[0] - p0[0] + h * p3[0]) / size, (p3[1] - p0[1] + h * p3[1]) / size, 0, h / size,
    0, 0, 1, 0,
    p0[0], p0[1], 0, 1,
  ];
  return `matrix3d(${m.map(n => n.toFixed(8)).join(',')})`;
}

const root = document.querySelector<HTMLFormElement>('#configurador')!;
const copy = JSON.parse(root.dataset.copy!);
const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
const $$ = <T extends Element>(s: string) => [...root.querySelectorAll<T>(s)];

const stage = $<HTMLElement>('.stage');
const print = $<HTMLElement>('.print');
const fileInput = $<HTMLInputElement>('#archivo');
const status = $<HTMLElement>('#estado');
const checked = (name: string) => $<HTMLInputElement>(`input[name="${name}"]:checked`);
const field = (name: string) => $<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`).value.trim();

let file: File | undefined;
let fileUrl = '';
let message = '';
const pen = document.createElement('canvas').getContext('2d')!;

/** Write text into a label slot, shrinking it until it fits. */
function fill(slot: SVGTextElement, text: string) {
  const size = Number(slot.dataset.size), max = Number(slot.dataset.max);
  const style = getComputedStyle(slot);
  pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
  slot.textContent = text;
  slot.setAttribute('font-size', String(Math.min(size, (size * max) / Math.max(1, pen.measureText(text).width))));
}

const money = (n: number) => n.toLocaleString(copy.locale, { style: 'currency', currency: 'EUR' });

/** Show the price rows for a reference and return the total for the quantity, if there is one. */
function price(ref: string, quantity: number): string {
  const rows: [number, number][] = copy.prices[ref] ?? [];
  const row = rows.filter(([from]) => quantity >= from).at(-1);
  $<HTMLElement>('#consultar').hidden = rows.length > 0;
  $<HTMLElement>('#precios').hidden = !rows.length;
  $('#precios tbody').replaceChildren(...rows.map(r => {
    const tr = document.createElement('tr');
    tr.className = r === row ? 'on' : '';
    tr.insertCell().textContent = `${copy.from} ${r[0]}`;
    tr.insertCell().textContent = money(r[1]);
    return tr;
  }));
  const total = row ? money(row[1] * quantity) : '';
  const out = $<HTMLElement>('#total');
  out.hidden = !rows.length || !quantity;
  out.textContent = total ? `${copy.total}: ${total}` : `${copy.min}: ${rows[0]?.[0]}`;
  return total;
}

function place() {
  const scale = stage.clientWidth / W;
  const corners = CORNERS[checked('tela').value].map(([x, y]) => [x * scale, y * scale] as Point);
  print.style.transform = perspective(print.offsetWidth, corners);
}

function update() {
  const fabric = checked('tela'), label = checked('etiqueta');
  const kind = label.dataset.kind!;
  const hasLabel = kind !== 'none';
  const ref = `LV-${fabric.value}${label.value}`;

  $$<HTMLElement>('[data-photo]').forEach(el => {
    el.hidden = el.dataset.photo !== fabric.value + (hasLabel ? '1' : '0');
  });
  print.hidden = !hasLabel;
  $$<HTMLElement>('.print [data-kind]').forEach(el => { el.hidden = el.dataset.kind !== kind; });
  $$<HTMLElement>('.print [data-hole]').forEach(el => { el.style.display = el.dataset.hole === fabric.value ? '' : 'none'; });
  $$<HTMLElement>('[data-fields]').forEach(el => { el.hidden = el.dataset.fields !== kind; });
  $('#tela-elegida').textContent = fabric.dataset.name!;
  $('#tela-detalle').textContent = fabric.dataset.detail!;
  $('#etiqueta-elegida').textContent = label.dataset.name!;
  $('#referencia').textContent = ref;
  if (hasLabel) place();

  $$<SVGTextElement>('.print [data-slot]').forEach(el => {
    el.dataset.sample ??= el.textContent!;
    fill(el, field(el.dataset.slot!) || el.dataset.sample);
  });

  const lines = [copy.hello, '', `${copy.ref}: ${ref}`, `${copy.fabric}: ${fabric.dataset.name}`, `${copy.label}: ${label.dataset.name}`];
  const add = (name: string) => lines.push(`${copy[name]}: ${field(name) || copy.pending}`);
  if (kind === 'hotel') { add('name'); add('web'); }
  if (kind === 'boda') { add('names'); add('date'); }
  if (kind === 'own') {
    add('idea');
    if (file) lines.push(`${copy.file}: ${file.name}`);
  }
  lines.push(`${copy.quantity}: ${field('cantidad') || copy.pending}`);
  const total = price(ref, Number(field('cantidad')));
  if (total) lines.push(`${copy.total}: ${total}`);
  message = lines.join('\r\n');
  $<HTMLAnchorElement>('#pedir').href =
    `mailto:${copy.to}?subject=${encodeURIComponent(`${copy.order} ${ref}`)}&body=${encodeURIComponent(message)}`;
  $<HTMLElement>('#adjuntar').hidden = !(kind === 'own' && file);
}

function setFile(next: File | undefined) {
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  file = next;
  fileUrl = file ? URL.createObjectURL(file) : '';
  const image = $<SVGImageElement>('.print [data-own-image]');
  const empty = $<SVGGElement>('.print [data-own-empty]');
  const showImage = (on: boolean) => {
    image.setAttribute('display', on ? 'inline' : 'none');
    empty.setAttribute('display', on ? 'none' : 'inline');
  };
  showImage(false);
  $('#archivo-nombre').textContent = file?.name ?? '';
  $<HTMLElement>('#archivo-elegido').hidden = !file;
  $('#archivo-aviso').textContent = '';
  if (file) {
    const url = fileUrl;
    const probe = new Image();
    probe.onload = () => { if (url === fileUrl) { image.setAttribute('href', url); showImage(true); } };
    probe.onerror = () => { if (url === fileUrl) $('#archivo-aviso').textContent = copy.noPreview; };
    probe.src = url;
    $<HTMLInputElement>('input[data-kind="own"]').checked = true;
  }
  update();
}

root.addEventListener('submit', e => e.preventDefault());
root.addEventListener('input', update);
fileInput.addEventListener('change', () => {
  if (fileInput.files?.[0]) setFile(fileInput.files[0]);
  fileInput.value = '';
});
$('#archivo-quitar').addEventListener('click', () => { setFile(undefined); fileInput.focus(); });

// A design dropped anywhere on the configurator becomes the label.
root.addEventListener('dragover', e => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  root.classList.add('dropping');
});
root.addEventListener('dragleave', e => { if (!root.contains(e.relatedTarget as Node)) root.classList.remove('dropping'); });
root.addEventListener('drop', e => {
  root.classList.remove('dropping');
  if (!e.dataTransfer?.files.length) return;
  e.preventDefault();
  setFile(e.dataTransfer.files[0]);
});

$('#copiar').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(`${copy.sendTo}: ${copy.to}\r\n\r\n${message}`);
    status.textContent = copy.copied;
  } catch {
    status.textContent = `${copy.sendTo}: ${copy.to}`;
  }
});

new ResizeObserver(() => { if (!print.hidden) place(); }).observe(stage);
update();
Promise.all(['500 20px "Crimson Pro"', '600 20px "Dancing Script"'].map(f => document.fonts.load(f))).then(update);
// The browser may restore earlier choices when the visitor comes back.
addEventListener('pageshow', update);
// Fetch the other photos once the page has settled, so switching is instant.
addEventListener('load', () => setTimeout(() => $$<HTMLImageElement>('[data-photo] img, img[data-photo]').forEach(i => { i.loading = 'eager'; }), 400));
