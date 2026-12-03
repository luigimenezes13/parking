const SVG_NS = "http://www.w3.org/2000/svg";
const stage = document.getElementById("stage");
const worlds = [...document.querySelectorAll(".world")];
const panels = [...document.querySelectorAll(".scene-panel")];
const sceneBound = [...document.querySelectorAll("[data-in]")];
const progressValue = document.getElementById("progressValue");
const progressFill = document.getElementById("progressFill");
const editToggle = document.getElementById("editToggle");
const editHotzone = document.getElementById("editHotzone");

const iconPaths = {
  "graduation-cap": [["stroke","M7 11.47v4.03c0 1.75 2.5 3.25 5 3.25s5-1.5 5-3.25v-4.03m3-1.66V15M10.74 4.95a2.6 2.6 0 0 1 2.53 0l5.85 3.25a1.2 1.2 0 0 1 0 2.1l-5.85 3.25c-.79.44-1.74.44-2.53 0L4.89 10.3a1.2 1.2 0 0 1 0-2.1z"]],
  "help": [["solid","M10.9 17.25c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1"],["stroke","M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0m6.5-2.25a2.5 2.5 0 1 1 3.75 2.14c-.75.45-1.25 1-1.25 1.85v.75"]],
  "trending-down": [["stroke","m3.25 7 5.15 5.15a1.2 1.2 0 0 0 1.7 0l2.05-2.05a1.2 1.2 0 0 1 1.7 0l6.9 6.9m-5.5 0h5.5v-5.5"]],
  "bug": [["stroke","M6.5 13H3m14.5 0H21M7.17 17.63l-3.42 2.62m13.08-2.62 3.42 2.62M9.3 8.57Q9 7.97 9 7.25a3 3 0 1 1 5.7 1.32M10 8.5h4a3.5 3.5 0 0 1 3.5 3.5v3a5.5 5.5 0 1 1-11 0v-3A3.5 3.5 0 0 1 10 8.5m2 3v9"]],
  "arrow-right": [["stroke","M4.5 12h14m-3.9-3.9 3.9 3.9-3.9 3.9"]],
  "search": [["stroke","M3.2 10.6a7.5 7.5 0 1 1 15 0 7.5 7.5 0 0 1-15 0m12.85 5.35 4.55 4.55"]],
  "iteration-cw": [["stroke","M6 10a7 7 0 1 1 7 7m0 0H4.5m3.9-3.9L4.5 17l3.9 3.9"]],
  "boxes": [["stroke","M9.6 10.75A1.6 1.6 0 0 1 8 9.15v-4.8c0-.88.72-1.6 1.6-1.6h4.8c.88 0 1.6.72 1.6 1.6v4.8c0 .88-.72 1.6-1.6 1.6zM8 5.5h8M4.35 21.25a1.6 1.6 0 0 1-1.6-1.6v-4.8c0-.88.72-1.6 1.6-1.6h4.8c.88 0 1.6.72 1.6 1.6v4.8c0 .88-.72 1.6-1.6 1.6zM2.75 16h8m4.1 5.25a1.6 1.6 0 0 1-1.6-1.6v-4.8c0-.88.72-1.6 1.6-1.6h4.8c.88 0 1.6.72 1.6 1.6v4.8c0 .88-.72 1.6-1.6 1.6zM13.25 16h8"]],
  "shield": [["stroke","M11.3 3.5q.7-.25 1.4 0l6.05 2.15q1 .35 1 1.4v4.45c0 4.5-3.25 7.75-7.75 9.25-4.5-1.5-7.75-4.75-7.75-9.25V7.05q0-1.05 1-1.4z"]],
  "network": [["stroke","M12 9.5v3.25M6.75 14.5v-1.3c0-.66.54-1.2 1.2-1.2h8.1c.66 0 1.2.54 1.2 1.2v1.3m-7.15-5a1.6 1.6 0 0 1-1.6-1.6V4.6c0-.88.72-1.6 1.6-1.6h3.8c.88 0 1.6.72 1.6 1.6v3.3c0 .88-.72 1.6-1.6 1.6zM4.85 21a1.6 1.6 0 0 1-1.6-1.6v-3.3c0-.88.72-1.6 1.6-1.6h3.8c.88 0 1.6.72 1.6 1.6v3.3c0 .88-.72 1.6-1.6 1.6zm10.5 0a1.6 1.6 0 0 1-1.6-1.6v-3.3c0-.88.72-1.6 1.6-1.6h3.8c.88 0 1.6.72 1.6 1.6v3.3c0 .88-.72 1.6-1.6 1.6z"]],
  "database": [["stroke","M4 6c0-1.66 3.58-3 8-3s8 1.34 8 3v12c0 1.66-3.58 3-8 3s-8-1.34-8-3zm0 0c0 1.66 3.58 3 8 3s8-1.34 8-3M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"]],
  "camera": [["stroke","M2.75 9.68a2.43 2.43 0 0 1 2.42-2.43H7a1 1 0 0 0 .88-.52l.87-1.6c.21-.39.61-.63 1.05-.63h4.38c.44 0 .84.24 1.05.63l.87 1.6a1 1 0 0 0 .88.52h1.83a2.43 2.43 0 0 1 2.43 2.43v7.22a2.6 2.6 0 0 1-2.6 2.6H5.34a2.6 2.6 0 0 1-2.6-2.6zm5.75 3.57a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0"]],
  "eye-off": [["stroke","M8.64 6.17A8 8 0 0 1 12 5.4c3.3 0 6.2 2.1 8.3 5.5q.6 1.1 0 2.2a14 14 0 0 1-2.07 2.66m-2.87 2.07a8 8 0 0 1-3.36.77c-3.3 0-6.2-2.1-8.3-5.5q-.6-1.1 0-2.2.93-1.52 2.07-2.66m5.74.8Q11.75 9 12 9a3 3 0 0 1 2.96 3.49m-2.47 2.47q-.24.04-.49.04a3 3 0 0 1-2.96-3.49M4 4l16 16"]],
  "lock": [["stroke","M7.75 9.75V7.5a4.25 4.25 0 1 1 8.5 0v2.25m-9.65 11a2.6 2.6 0 0 1-2.6-2.6v-5.8a2.6 2.6 0 0 1 2.6-2.6h10.8a2.6 2.6 0 0 1 2.6 2.6v5.8a2.6 2.6 0 0 1-2.6 2.6z"]],
  "layers": [["stroke","M9.2 3.85a5.4 5.4 0 0 1 5.6 0l5.33 3.23a.9.9 0 0 1 0 1.54l-5.33 3.23a5.4 5.4 0 0 1-5.6 0L3.87 8.62a.9.9 0 0 1 0-1.54zm-5.95 8.4 5.95 3.61a5.4 5.4 0 0 0 5.6 0l5.95-3.61m-17.5 4.3 5.95 3.61a5.4 5.4 0 0 0 5.6 0l5.95-3.61"]],
  "package": [["stroke","M5.6 20.25a2.6 2.6 0 0 1-2.6-2.6V6.35a2.6 2.6 0 0 1 2.6-2.6h12.8a2.6 2.6 0 0 1 2.6 2.6v11.3a2.6 2.6 0 0 1-2.6 2.6zM3 9h18m-9-5.25V9"]],
  "flag": [["stroke","M5 3.5h12.42c.98 0 1.54 1.1.98 1.9l-1.9 2.66c-.3.42-.3.98 0 1.39l1.9 2.66c.57.79 0 1.9-.98 1.9H5zm0 0v17.75"]],
  "car": [["solid","M5.65 14.25c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1m10.5 0c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1"],["stroke","M8 18v1.8c0 .66-.54 1.2-1.2 1.2H5.7a1.2 1.2 0 0 1-1.2-1.2v-1.85m15 0v1.85c0 .66-.54 1.2-1.2 1.2h-1.1a1.2 1.2 0 0 1-1.2-1.2V18M2.75 12.13c0-.76.62-1.37 1.38-1.37h.49c.53 0 .99-.35 1.15-.85l1.3-4.26A1.6 1.6 0 0 1 8.6 4.52h6.83c.7 0 1.33.46 1.53 1.13l1.3 4.26c.15.51.62.85 1.15.85h.49c.76 0 1.38.62 1.38 1.38v3.68a2.2 2.2 0 0 1-2.2 2.2H4.98a2.2 2.2 0 0 1-2.2-2.2z"]],
  "clock": [["stroke","M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0m9-5.5v4.81c0 .43.23.82.6 1.04l3 1.75"]],
  "inbox": [["stroke","M6.13 5.07c.23-.5.73-.82 1.28-.82h9.19c.55 0 1.05.32 1.28.82l3.02 6.69q.1.24.11.49v4.89a2.6 2.6 0 0 1-2.6 2.6H5.61a2.6 2.6 0 0 1-2.6-2.6v-4.89q0-.26.11-.49zM3 12h4.31c.43 0 .82.23 1.04.6l1.06 1.81c.22.37.61.6 1.04.6h3.12c.43 0 .82-.23 1.04-.6l1.06-1.81c.22-.37.61-.6 1.04-.6h4.31"]],
  "mail": [["stroke","M5.35 19a2.6 2.6 0 0 1-2.6-2.6V7.6A2.6 2.6 0 0 1 5.35 5h13.3a2.6 2.6 0 0 1 2.6 2.6v8.8a2.6 2.6 0 0 1-2.6 2.6zM2.75 8l8.56 4.86c.43.24.95.24 1.38 0L21.25 8"]],
  "cpu": [["stroke","M8 18a2 2 0 0 1-2-2V8c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2zm2.7-3.5a1.2 1.2 0 0 1-1.2-1.2v-2.6c0-.66.54-1.2 1.2-1.2h2.6c.66 0 1.2.54 1.2 1.2v2.6c0 .66-.54 1.2-1.2 1.2zM9.5 2.75V6m0 12v3.25M2.75 9.5H6m12 0h3.25M14.5 2.75V6m0 12v3.25M2.75 14.5H6m12 0h3.25"]],
  "server": [["solid","M6.15 7.88c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1m3.25 0c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1m-3.25 8.25c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1m3.25 0c0-.61.49-1.1 1.1-1.1s1.1.49 1.1 1.1-.49 1.1-1.1 1.1a1.1 1.1 0 0 1-1.1-1.1"],["stroke","M6.05 20.25a2.8 2.8 0 0 1-2.8-2.8V6.55a2.8 2.8 0 0 1 2.8-2.8h11.9a2.8 2.8 0 0 1 2.8 2.8v10.9a2.8 2.8 0 0 1-2.8 2.8zM3.25 12h17.5"]],
  "user": [["stroke","M7.6 7.2a4.4 4.4 0 1 1 8.8 0 4.4 4.4 0 0 1-8.8 0M5 20.6h14q1.4 0 1.4-1.4v-.8c0-2.8-3.8-4.5-8.4-4.5s-8.4 1.7-8.4 4.5v.8q0 1.4 1.4 1.4"]],
  "file-text": [["stroke","M4.5 5.35a2.6 2.6 0 0 1 2.6-2.6H14q.5.01.85.35l4.3 4.3q.35.36.35.85v10.4a2.6 2.6 0 0 1-2.6 2.6H7.1a2.6 2.6 0 0 1-2.6-2.6zm10-2.6v3.8c0 .66.54 1.2 1.2 1.2h3.8m-11.5 4h4m-4 3h8m-8 3h8"]],
  "check": [["stroke","m4.8 12.6 3.93 3.93c.48.48 1.26.47 1.72-.03l8.75-9.3"]],
  "close": [["stroke","m6 6 12 12m0-12L6 18"]],
  "edit": [["stroke","M5.78 19.19a.8.8 0 0 1-.97-.97l.85-3.53q.08-.32.32-.57l8.67-8.67a1.4 1.4 0 0 1 1.98 0l1.91 1.91a1.4 1.4 0 0 1 0 1.98l-8.67 8.67q-.24.24-.57.32zM12.81 7.3l3.89 3.89"]],
  "flask-conical": [["stroke","M9.75 3.95c0-.66.54-1.2 1.2-1.2h2.1c.66 0 1.2.54 1.2 1.2v4.57q0 .49.22.91l4.15 8.12a2.2 2.2 0 0 1-1.96 3.2H7.35a2.2 2.2 0 0 1-1.96-3.2l4.15-8.12q.21-.42.22-.91zM6.43 15.5h11.14"]],
  "refresh": [["stroke","M20 12.25a8.01 8.01 0 0 1-15.39 3.07A7.99 7.99 0 0 1 17.66 6.6m0-.01L20 8.94m0-5.5v5.5h-5.5"]],
  "status-error": [["stroke","M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0m5.75-3.25 6.5 6.5m0-6.5-6.5 6.5"]],
  "status-warning": [["solid","M10.85 16.75c0-.64.51-1.15 1.15-1.15s1.15.51 1.15 1.15-.51 1.15-1.15 1.15-1.15-.51-1.15-1.15"],["stroke","M9.75 4.85a2.6 2.6 0 0 1 4.5 0l6.65 11.5a2.6 2.6 0 0 1-2.25 3.9H5.36a2.6 2.6 0 0 1-2.25-3.9zM12 8.75v5"]],
  "status-success": [["stroke","M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0m5.1.3 1.83 1.83a1.2 1.2 0 0 0 1.72-.02l4.55-4.8"]],
  "git-branch": [["stroke","M7 7.55v8.9m10-8.9v3.7c0 4.2-3.4 7.6-7.6 7.6M4.6 5.15a2.4 2.4 0 1 1 4.8 0 2.4 2.4 0 1 1-4.8 0m0 13.7a2.4 2.4 0 1 1 4.8 0 2.4 2.4 0 1 1-4.8 0m10-13.7a2.4 2.4 0 1 1 4.8 0 2.4 2.4 0 1 1-4.8 0"]],
  "hourglass": [["stroke","M7.47 5.88a1.6 1.6 0 0 1 1.22-2.63h6.61a1.6 1.6 0 0 1 1.22 2.63l-3.46 4.1a1.4 1.4 0 0 1-2.14 0zm3.46 8.14a1.4 1.4 0 0 1 2.14 0l3.46 4.1a1.6 1.6 0 0 1-1.22 2.63H8.7a1.6 1.6 0 0 1-1.22-2.63z"]],
  "route": [["stroke","M3.25 18.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0m12.5-13a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0m-7.5 13h8.25a3.26 3.26 0 0 0 0-6.5h-9a3.26 3.26 0 0 1 0-6.5h8.25"]],
  "scan-line": [["stroke","M3.25 8.5V5.85a2.6 2.6 0 0 1 2.6-2.6H8.5m7 0h2.65a2.6 2.6 0 0 1 2.6 2.6V8.5m0 7v2.65a2.6 2.6 0 0 1-2.6 2.6H15.5m-7 0H5.85a2.6 2.6 0 0 1-2.6-2.6V15.5M7 12h10"]],
  "lock-open": [["stroke","M7.75 9.75V7.5a4.25 4.25 0 1 1 8.5 0V7M6.6 20.75a2.6 2.6 0 0 1-2.6-2.6v-5.8a2.6 2.6 0 0 1 2.6-2.6h10.8a2.6 2.6 0 0 1 2.6 2.6v5.8a2.6 2.6 0 0 1-2.6 2.6z"]]
};

const scenes = [
  { center: [600, 640], zoom: 0.8, at: [1180, 430] },
  { center: [1760, 1025], zoom: 0.28, at: [814, 300] },
  { center: [510, 560], zoom: 1.1, at: [1120, 450] },
  { center: [510, 660], zoom: 0.62, at: [800, 567] },
  { center: [2500, 1000], zoom: 0.34, at: [800, 555] },
  { center: [2450, 1000], zoom: 0.38, at: [1250, 450] },
  { center: [1620, 950], zoom: 0.36, at: [960, 520] },
  { center: [1850, 1000], zoom: 0.27, at: [1080, 450] },
  { center: [2050, 1000], zoom: 0.34, at: [1000, 400] },
  { center: [2500, 1000], zoom: 1, at: [1040, 460] },
  { center: [2500, 1000], zoom: 0.29, at: [1334, 430] },
  { center: [1830, 1560], zoom: 1, at: [1050, 470] },
  { center: [510, 1000], zoom: 1, at: [780, 470] },
  { center: [1312, 1400], zoom: 1, at: [1000, 560] },
  { center: [1100, 700], zoom: 0.6, at: [800, 428] },
  { center: [2500, 1000], zoom: 0.34, at: [800, 602] },
  { center: [2050, 1000], zoom: 0.34, at: [1000, 400] },
  { center: [1760, 1025], zoom: 0.25, at: [1140, 450] }
];

const rem = units => `${units / 20}rem`;
const mirrorChannel = "BroadcastChannel" in window ? new BroadcastChannel("defesa-deck") : null;
let current = 0;
let editing = false;

function numbers(text) {
  return text.trim().split(/\s+/).map(Number);
}

function placeBoxes() {
  document.querySelectorAll("[data-box]").forEach(element => {
    const [x, y, width, height] = numbers(element.dataset.box);
    Object.assign(element.style, { left: rem(x), top: rem(y), width: rem(width), height: rem(height) });
  });
}

function placeAnchors() {
  document.querySelectorAll("[data-at]").forEach(element => {
    const [x, y] = numbers(element.dataset.at);
    Object.assign(element.style, { left: rem(x), top: rem(y) });
  });
}

function screenToWorld(sceneNumber, screenX, screenY) {
  const scene = scenes[sceneNumber - 1];
  return [
    scene.center[0] + (screenX - scene.at[0]) / scene.zoom,
    scene.center[1] + (screenY - scene.at[1]) / scene.zoom
  ];
}

function placeScreenAnchors() {
  document.querySelectorAll("[data-screen]").forEach(element => {
    const [sceneNumber, screenX, screenY] = numbers(element.dataset.screen);
    const [x, y] = screenToWorld(sceneNumber, screenX, screenY);
    Object.assign(element.style, { left: rem(x), top: rem(y) });
  });
}

function makeChildren(container, count, className) {
  const children = Array.from({ length: count }, () => {
    const child = document.createElement("span");
    child.className = className;
    return child;
  });
  container.replaceChildren(...children);
}

function drawDotGrids() {
  document.querySelectorAll("[data-fill]").forEach(grid => {
    makeChildren(grid, 100, "");
    [...grid.children].slice(0, Number(grid.dataset.fill)).forEach(dot => dot.classList.add("is-hit"));
  });
}

function drawReadings() {
  document.querySelectorAll("[data-seen]").forEach(readings => {
    const seen = Number(readings.dataset.seen);
    makeChildren(readings, seen + Number(readings.dataset.missed), "");
    [...readings.children].slice(0, seen).forEach(dot => dot.classList.add("is-seen"));
  });
}

function drawPiles() {
  document.querySelectorAll(".pile[data-count]").forEach(pile => makeChildren(pile, Number(pile.dataset.count), ""));
}

function drawLetters() {
  document.querySelectorAll("[data-letters]").forEach(tray => {
    const count = Number(tray.dataset.letters);
    makeChildren(tray, count, "letter");
    [...tray.children].forEach((letter, index) => {
      letter.style.left = rem(12 + (index % 6) * 84);
      letter.style.top = rem(14 + Math.floor(index / 6) * 50);
    });
  });
}

function drawPlates() {
  document.querySelectorAll("[data-plates]").forEach(stack => {
    makeChildren(stack, Number(stack.dataset.count), "plate-chip v4-text--data-sm");
    [...stack.children].forEach(chip => { chip.textContent = stack.dataset.plates; });
  });
}

function drawIcons() {
  document.querySelectorAll("[data-icon]").forEach(holder => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "v4-icon v4-icon--sm");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linejoin", "miter");
    svg.setAttribute("stroke-miterlimit", "4");
    svg.setAttribute("stroke-linecap", "butt");
    iconPaths[holder.dataset.icon].forEach(([role, d]) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("class", `v4-icon__${role}`);
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    holder.replaceChildren(svg);
  });
}

function tableBox(diagram, name) {
  const table = diagram.querySelector(`[data-er="${name}"]`);
  return { left: table.offsetLeft, top: table.offsetTop, right: table.offsetLeft + table.offsetWidth, bottom: table.offsetTop + table.offsetHeight, middle: table.offsetLeft + table.offsetWidth / 2 };
}

function erPath(svg, d, weak) {
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("class", weak ? "er-line er-line--weak" : "er-line");
  path.setAttribute("d", d);
  svg.appendChild(path);
}

function drawRelations() {
  const diagram = document.getElementById("er");
  const svg = diagram.querySelector(".er-lines");
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${diagram.offsetWidth} ${diagram.offsetHeight}`);
  const lots = tableBox(diagram, "lots");
  const spots = tableBox(diagram, "spots");
  const drivers = tableBox(diagram, "drivers");
  const cameras = tableBox(diagram, "cameras");
  const sessions = tableBox(diagram, "sessions");
  const vehicles = tableBox(diagram, "vehicles");
  const bus = (lots.bottom + drivers.top) / 2;
  erPath(svg, `M${lots.middle},${lots.bottom} V${bus} M${spots.middle},${bus} H${cameras.middle} M${spots.middle},${bus} V${spots.top} M${drivers.middle},${bus} V${drivers.top} M${cameras.middle},${bus} V${cameras.top}`);
  erPath(svg, `M${sessions.middle},${sessions.top} V${spots.bottom}`);
  erPath(svg, `M${vehicles.middle},${vehicles.top} V${drivers.bottom}`);
  const row = sessions.top + 24;
  erPath(svg, `M${sessions.right},${row} H${vehicles.left}`);
}

function cameraTransform(scene) {
  const x = scene.at[0] - scene.center[0] * scene.zoom;
  const y = scene.at[1] - scene.center[1] * scene.zoom;
  return `translate(${rem(x)}, ${rem(y)}) scale(${scene.zoom})`;
}

function inScene(element, sceneNumber) {
  return element.dataset.in.split(" ").includes(String(sceneNumber));
}

function showScene(index) {
  current = Math.max(0, Math.min(scenes.length - 1, index));
  const sceneNumber = current + 1;
  const scene = scenes[current];
  stage.style.setProperty("--zoom", scene.zoom);
  worlds.forEach(world => { world.style.transform = cameraTransform(scene); });
  sceneBound.forEach(element => element.classList.toggle("is-on", inScene(element, sceneNumber)));
  panels.forEach(panel => panel.classList.toggle("is-active", panel.dataset.scene === String(sceneNumber)));
  progressValue.textContent = `${sceneNumber}/${scenes.length}`;
  progressFill.style.width = `${(sceneNumber / scenes.length) * 100}%`;
  history.replaceState(null, "", `#${sceneNumber}`);
}

function goToScene(index) {
  showScene(index);
  if (mirrorChannel) mirrorChannel.postMessage(current);
}

function sceneFromHash() {
  const requested = parseInt(location.hash.slice(1), 10);
  return Number.isNaN(requested) ? 0 : requested - 1;
}

function fitStage() {
  const scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

const forwardKeys = ["ArrowRight", "ArrowDown", " ", "PageDown"];
const backwardKeys = ["ArrowLeft", "ArrowUp", "PageUp"];

function navigate(event) {
  if (forwardKeys.includes(event.key)) return goToScene(current + 1);
  if (backwardKeys.includes(event.key)) return goToScene(current - 1);
  if (event.key === "Home") return goToScene(0);
  if (event.key === "End") return goToScene(scenes.length - 1);
  return null;
}

function handleKey(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    return saveCopy();
  }
  if (editing && event.key !== "Escape") return null;
  if (event.key === "Escape" && editing) return setEditing(false);
  if (event.key.toLowerCase() === "e") return setEditing(true);
  const handled = [...forwardKeys, ...backwardKeys, "Home", "End"].includes(event.key);
  if (handled) event.preventDefault();
  return navigate(event);
}

function handleClick(event) {
  if (editing) return;
  if (event.target.closest(".edit-toggle, .edit-hotzone, .deck-progress")) return;
  goToScene(current + (event.shiftKey ? -1 : 1));
}

let touchStart = null;

function handleTouchStart(event) {
  touchStart = event.changedTouches[0].clientX;
}

function handleTouchEnd(event) {
  if (touchStart === null || editing) return;
  const distance = event.changedTouches[0].clientX - touchStart;
  touchStart = null;
  if (Math.abs(distance) < 40) return;
  event.preventDefault();
  goToScene(current + (distance < 0 ? 1 : -1));
}

const editableSelector = ".scene-panel h1, .scene-panel p, .scene-panel li span, .scene-panel .closing-grid span, .scene-panel .panel-author span, .closing-author, .label h2, .label p, .label .v4-text--label-md, .label .v4-text--label-lg, .label .v4-text--body-sm, .label .v4-text--body-md, .v4-table__cell, .v4-stepper__label, .v4-stepper__description, .note-text p";

function setEditing(enabled) {
  editing = enabled;
  stage.classList.toggle("is-editing", enabled);
  editToggle.classList.toggle("active", enabled);
  editToggle.querySelector("span:last-child").textContent = enabled ? "Concluir" : "Editar";
  document.querySelectorAll(editableSelector).forEach(element => {
    if (enabled) element.setAttribute("contenteditable", "true");
    if (!enabled) element.removeAttribute("contenteditable");
  });
}

function editedDocument() {
  const copy = document.documentElement.cloneNode(true);
  copy.querySelectorAll("[contenteditable]").forEach(element => element.removeAttribute("contenteditable"));
  copy.querySelector(".stage").classList.remove("is-editing");
  copy.querySelector(".stage").classList.add("is-instant");
  copy.querySelector(".edit-toggle").classList.remove("active", "show");
  copy.querySelector(".edit-toggle span:last-child").textContent = "Editar";
  return `<!doctype html>\n${copy.outerHTML}`;
}

async function saveWithPicker(html) {
  const handle = await window.showSaveFilePicker({ suggestedName: "index-editado.html", types: [{ description: "HTML", accept: { "text/html": [".html"] } }] });
  const writable = await handle.createWritable();
  await writable.write(html);
  await writable.close();
}

function saveWithDownload(html) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  link.download = "index-editado.html";
  link.click();
  URL.revokeObjectURL(link.href);
}

async function saveCopy() {
  const html = editedDocument();
  if (!window.showSaveFilePicker) return saveWithDownload(html);
  try {
    await saveWithPicker(html);
  } catch (error) {
    if (error.name !== "AbortError") saveWithDownload(html);
  }
  return null;
}

let hideToggleTimer = null;

function revealToggle() {
  clearTimeout(hideToggleTimer);
  editToggle.classList.add("show");
}

function scheduleHideToggle() {
  hideToggleTimer = setTimeout(() => editToggle.classList.remove("show"), 400);
}

function bindEditing() {
  editHotzone.addEventListener("mouseenter", revealToggle);
  editHotzone.addEventListener("mouseleave", scheduleHideToggle);
  editToggle.addEventListener("mouseenter", revealToggle);
  editToggle.addEventListener("mouseleave", scheduleHideToggle);
  editToggle.addEventListener("click", event => {
    event.stopPropagation();
    setEditing(!editing);
  });
}

function build() {
  placeBoxes();
  placeAnchors();
  placeScreenAnchors();
  drawDotGrids();
  drawReadings();
  drawPiles();
  drawLetters();
  drawPlates();
  drawIcons();
  drawRelations();
}

function start() {
  build();
  fitStage();
  showScene(sceneFromHash());
  bindEditing();
  window.addEventListener("resize", fitStage);
  window.addEventListener("keydown", handleKey);
  window.addEventListener("hashchange", () => goToScene(sceneFromHash()));
  if (mirrorChannel) mirrorChannel.addEventListener("message", event => showScene(event.data));
  stage.addEventListener("click", handleClick);
  stage.addEventListener("touchstart", handleTouchStart, { passive: true });
  stage.addEventListener("touchend", handleTouchEnd);
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("is-instant")));
}

document.fonts.ready.then(start);
