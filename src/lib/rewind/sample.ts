/** A sunset used on the home screen and as the sample photo. */
export function samplePhoto() {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 1200;
  const x = c.getContext("2d")!;
  const sky = x.createLinearGradient(0, 0, 0, 800);
  [["0", "#31548a"], [".45", "#8f89a8"], [".75", "#e8a183"], ["1", "#ffd79a"]].forEach(([p, k]) => sky.addColorStop(+p, k));
  x.fillStyle = sky;
  x.fillRect(0, 0, 900, 1200);
  const sun = x.createRadialGradient(610, 640, 20, 610, 640, 330);
  sun.addColorStop(0, "#fffdf0"); sun.addColorStop(0.22, "#ffeeb8"); sun.addColorStop(1, "rgba(255,190,120,0)");
  x.fillStyle = sun;
  x.fillRect(0, 0, 900, 1200);
  const ridge = (y: number, amp: number, f: number, color: string) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, 1200);
    for (let i = 0; i <= 900; i += 6) x.lineTo(i, y + Math.sin(i * f) * amp + Math.sin(i * f * 2.7 + 2) * amp * 0.4);
    x.lineTo(900, 1200);
    x.fill();
  };
  ridge(790, 34, 0.007, "#8c7f98");
  ridge(870, 40, 0.0055, "#5d6b62");
  ridge(980, 26, 0.009, "#38533c");
  // a road, a red car and power lines
  x.fillStyle = "#4b4a50";
  x.beginPath(); x.moveTo(250, 1200); x.lineTo(520, 985); x.lineTo(560, 985); x.lineTo(720, 1200); x.fill();
  x.fillStyle = "#c22f35";
  x.beginPath(); x.roundRect(430, 1040, 150, 62, 14); x.fill();
  x.beginPath(); x.roundRect(456, 1004, 98, 52, 16); x.fill();
  x.fillStyle = "#27303a"; x.fillRect(468, 1014, 74, 26);
  x.fillStyle = "#fff3c9"; x.fillRect(438, 1056, 22, 12); x.fillRect(550, 1056, 22, 12);
  x.fillStyle = "#17181b"; x.fillRect(444, 1098, 26, 16); x.fillRect(540, 1098, 26, 16);
  x.strokeStyle = "#20242c";
  x.lineWidth = 9;
  x.beginPath(); x.moveTo(150, 1110); x.lineTo(150, 420); x.moveTo(85, 480); x.lineTo(215, 480); x.stroke();
  x.lineWidth = 2.5;
  for (const px of [90, 210]) { x.beginPath(); x.moveTo(px, 480); x.quadraticCurveTo(560, 640, 900, 400 + px / 2); x.stroke(); }
  return c;
}
