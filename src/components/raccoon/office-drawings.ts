import * as THREE from "three";
import { HOME_CASE } from "@/demo/home-case";

type Ink = CanvasRenderingContext2D;
const SERIF = "Georgia, serif";
const MONO = "ui-monospace, Menlo, Consolas, monospace";

export function toTexture(width: number, height: number, paint: (ink: Ink, width: number, height: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function drawDoorSign(ink: Ink, width: number, height: number) {
  const glass = ink.createLinearGradient(0, 0, width, height);
  glass.addColorStop(0, "#e9d9a8");
  glass.addColorStop(1, "#b99a58");
  ink.fillStyle = glass;
  ink.fillRect(0, 0, width, height);
  ink.fillStyle = "#23180d";
  ink.textAlign = "center";
  ink.font = `bold 50px ${SERIF}`;
  ink.fillText("DocuRaccoon", width / 2, 210);
  ink.font = `28px ${SERIF}`;
  ink.fillText("Private Investigations", width / 2, 262);
  ink.fillRect(width / 2 - 60, 290, 120, 3);
  ink.font = `italic 24px ${SERIF}`;
  ink.fillText("Knock, then commit", width / 2, 335);
}

export function drawWindow(ink: Ink, width: number, height: number) {
  const night = ink.createLinearGradient(0, 0, 0, height);
  night.addColorStop(0, "#0d1f33");
  night.addColorStop(1, "#2c4f63");
  ink.fillStyle = night;
  ink.fillRect(0, 0, width, height);
  ink.fillStyle = "#f3e7bf";
  ink.beginPath();
  ink.arc(width * 0.7, height * 0.24, 38, 0, Math.PI * 2);
  ink.fill();
  for (let i = 0; i < 7; i++) {
    const top = height * (0.55 + ((i * 37) % 23) / 100);
    ink.fillStyle = "#0a1620";
    ink.fillRect(i * 66 - 8, top, 60, height);
    ink.fillStyle = "#e8b64f";
    for (let j = 0; j < 8; j++) if ((i * 5 + j * 3) % 4 === 0) ink.fillRect(i * 66 + (j % 2) * 24, top + 16 + j * 22, 11, 13);
  }
}

function drawLines(ink: Ink, lines: readonly string[], x: number, y: number, gap: number) {
  lines.forEach((line, index) => ink.fillText(line, x, y + index * gap));
}

export function drawReadme(ink: Ink, width: number, height: number) {
  ink.fillStyle = "#e9dfc6";
  ink.fillRect(0, 0, width, height);
  ink.fillStyle = "#1d2b26";
  ink.font = `bold 40px ${SERIF}`;
  ink.fillText("README.md", 28, 60);
  ink.font = `bold 23px ${MONO}`;
  drawLines(ink, ["Built with Next.js 15", "", "npm install", "npm run db:migrate", "npm run dev", "", "POST /api/refunds", "MAIL_FROM  sender"], 28, 112, 38);
  ink.strokeStyle = "#c8372d";
  ink.lineWidth = 5;
  ink.beginPath();
  ink.ellipse(152, 219, 142, 22, -0.03, 0, Math.PI * 2);
  ink.stroke();
}

export function drawCode(ink: Ink, width: number, height: number) {
  ink.fillStyle = "#0e2420";
  ink.fillRect(0, 0, width, height);
  ink.font = `23px ${MONO}`;
  ink.fillStyle = "#7fae9f";
  ink.fillText("package.json", 30, 44);
  const lines: [string, string][] = [
    ['"scripts": {', "#d7ece4"],
    ['  "dev": "next dev",', "#d7ece4"],
    ['  "build": "next build",', "#d7ece4"],
    ['  "db:deploy": "node scripts/migrate.js"', "#f2c14e"],
    ["}", "#d7ece4"],
    ["", ""],
    ["// no db:migrate anywhere", "#7fae9f"],
  ];
  lines.forEach(([text, color], index) => {
    ink.fillStyle = "#3f6358";
    ink.fillText(String(index + 4), 30, 102 + index * 46);
    ink.fillStyle = color;
    ink.fillText(text, 82, 102 + index * 46);
  });
}

export function drawBoard(ink: Ink, width: number, height: number) {
  ink.fillStyle = "#b98a55";
  ink.fillRect(0, 0, width, height);
  for (let i = 0; i < 2600; i++) {
    ink.fillStyle = i % 2 ? "rgba(90,58,28,.24)" : "rgba(240,205,150,.2)";
    ink.fillRect((i * 97.3) % width, (i * 57.7) % height, 4, 3);
  }
  const note = (x: number, y: number, angle: number, title: string, lines: readonly string[], background = "#efe6cf") => {
    ink.save();
    ink.translate(x, y);
    ink.rotate(angle);
    ink.shadowColor = "rgba(0,0,0,.4)";
    ink.shadowBlur = 14;
    ink.shadowOffsetY = 6;
    ink.fillStyle = background;
    ink.fillRect(-210, -95, 420, 190);
    ink.shadowColor = "transparent";
    ink.fillStyle = "#6b5a3c";
    ink.font = `bold 27px ${SERIF}`;
    ink.fillText(title, -186, -46);
    ink.fillStyle = "#1d2b26";
    ink.font = `bold 31px ${MONO}`;
    drawLines(ink, lines, -186, 6, 42);
    ink.restore();
  };
  HOME_CASE.board.forEach(({ docs, code }, index) => {
    const y = 140 + index * 250;
    note(270, y, index % 2 ? 0.025 : -0.03, "The docs say", docs);
    note(930, y + 8, index % 2 ? -0.03 : 0.02, "The code says", code, "#d3e2d6");
    ink.strokeStyle = "#c8372d";
    ink.lineWidth = 6;
    ink.beginPath();
    ink.moveTo(420, y - 90);
    ink.quadraticCurveTo(600, y - 22, 780, y - 88);
    ink.stroke();
    ink.fillStyle = "#c8372d";
    for (const x of [420, 780]) {
      ink.beginPath();
      ink.arc(x, y - 89, 13, 0, Math.PI * 2);
      ink.fill();
    }
  });
}

export function drawFrame(ink: Ink, seed: number) {
  ink.fillStyle = "#efe4c8";
  ink.fillRect(0, 0, 210, 270);
  ink.fillStyle = "#1d2b26";
  ink.textAlign = "center";
  ink.font = `bold 21px ${SERIF}`;
  const [title, body] = seed === 0 ? ["WANTED", "TODO: fix later"] : ["LICENSED", "to read, not write"];
  ink.fillText(title, 105, 46);
  ink.font = `16px ${SERIF}`;
  ink.fillText(body, 105, 240);
  ink.lineWidth = 3;
  ink.strokeStyle = "#1d2b26";
  if (seed === 0) {
    ink.font = `bold 92px ${MONO}`;
    ink.fillText("//", 105, 165);
  } else {
    ink.strokeRect(62, 78, 86, 110);
    for (let y = 96; y < 180; y += 16) ink.fillRect(74, y, 40 + (y % 3) * 10, 4);
  }
}
