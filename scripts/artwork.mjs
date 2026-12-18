// Source artwork. All distances in the scene are in the 1400 × 1100 viewBox.
// Repeating cut shapes use a fixed seed so the seal layer always registers.
import sharp from "sharp";

const round = Math.round;
let seed = 28371;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r = (x, y) => round(x + random() * (y - x));
const one = (items) => items[r(0, items.length - 1)];
const repeat = (n, render) => Array.from({ length: n }, (_, i) => render(i)).join("");
const ink = "#172629",
  paper = "#ffefcd",
  blue = "#4a7879";
const p = (d, fill = ink, attr = "") => `<path d="${d}" fill="${fill}" ${attr}/>`;
const l = (d, c, w, extra = "") => p(d, "none", `stroke="${c}" stroke-width="${w}" ${extra}`);
const box = (x, y, w, h, c = ink) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const oval = (x, y, w, h, c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const group = (x, y, contents, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${contents}</g>`;
const svg = (contents, w = 1400, h = 1100) =>
  `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${contents}</svg>`;
function pine(x, y, h, color, lit) {
  const trunk = p("M-2 0L0-218L5 0Z", color);
  const arms = repeat(39, (i) => {
    const t = i / 39,
      d = round(5 + 40 * t),
      base = -223 + 5 * i,
      dir = i % 2 ? 1 : -1;
    const leaves = repeat(14, (j) => `l${dir * r(1, 4)} ${r(0, 4)}l${-dir * r(0, 2)} ${r(-4, 0)}`);
    return group(
      0,
      base,
      p(`M0-6L${dir * d} ${r(8, 18)}l-4 6l${-dir * r(3, 9)} -3l0 4l${-dir * r(2, 9)} -5l2 6L0 9Z`, color) +
        group(0, 0, p("M0-7" + leaves + "L0 10Z", color), t + 0.33) +
        (dir === -1 ? l(`M1-3L-${d} 13l5 -2`, lit, 3) : ""),
    );
  });
  return group(x, y, trunk + arms, h / 220);
}
const dark = ["#182c2b", "#29493c", "#416245", "#69804a", "#91a350"],
  sunny = ["#273e32", "#586d33", "#899940", "#b2b74d", "#e3c65c"],
  red = ["#562f23", "#8e4225", "#ba4e23", "#dc6f2c", "#f5a73b"];
function shrub(x, y, w, h, palette = dark, detail = 1) {
  // jagged silhouette and progressively smaller sunlit branches
  const pts = repeat(50, (i) => {
    const a = (i * Math.PI) / 49;
    return `L${round(-w * Math.cos(a)) + r(-3, 3)} ${round(-h * Math.sin(a)) + r(-6, 4)}`;
  });
  const cut = p("M0 5" + pts + "Z", palette[0]);
  const leaves = repeat(round(w * 0.97 * detail), () => {
    const angle = random() * Math.PI,
      rad = Math.sqrt(random()),
      dx = Math.cos(angle) * rad,
      dy = Math.sin(angle) * rad;
    const b = Math.min(3, Math.max(0, Math.floor((dy - 0.6 * dx) * 3.5 + random() * 0.83)));
    const tx = round(dx * w),
      ty = round(-dy * h),
      k = Math.max(0.4, w / 80);
    return group(
      tx,
      ty,
      p("M-15 5l-7-5 6-2-3-6 10 1-4-9 9 6 4-7 3 7 6-2 1 6 10 1-6 5 3 4 -9-3 -9 10Z", palette[b]) +
        repeat(6, () => p(`M${r(-15, 10)} ${r(-12, 1)}l${r(-6, 6)} -5l7 3l-1 2Z`, palette[b + 1])),
      k * (0.42 + random() * 0.62),
    );
  });
  return group(x, y, cut + leaves);
}
function grass(x, y, size = 1, seedHeads = false) {
  return group(
    x,
    y,
    repeat(74, (i) => {
      const angle = random() * 2.5 - 1.25,
        tx = round(65 * Math.sin(angle)),
        ty = round(-Math.cos(angle) * r(24, 78));
      const color = one(["#727832", "#8b9936", "#b5a345", "#d5ac51", "#d5ca70", "#f1cf78", ink]);
      return (
        p(`M${r(-18, 18)} 0Q${tx * 0.5} ${ty - 8} ${tx} ${ty}Q${tx * 0.4} ${ty - 4} ${r(-6, 6)} 1Z`, color) +
        (seedHeads && i % 6 === 0
          ? l(`M0 0Q${tx * 0.35} ${ty} ${tx} ${ty - 34}`, color, 2) +
            p(`M${tx} ${ty - 30}l${r(-10, 10)} -24 l-1 16Z`, paper)
          : "")
      );
    }),
    size,
  );
}
function bloom(x, y, n, size = 1) {
  return group(
    x,
    y,
    repeat(n, () => {
      const a = r(-45, 45),
        b = r(-60, -6);
      return (
        l(`M${a / 2} 0 L${a} ${b}`, "#738b3f", 2) +
        group(
          a,
          b,
          p(
            "M-2-2C-8-9 2-11 2-3C7-10 11-3 4 0C12 1 6 9 2 3C2 10-6 7-3 2C-10 5-10-4-2-2Z",
            one([paper, "#ffbd15", "#f2a521", "#f4c136"]),
          ) + oval(0.6, 0, 1.9, 1.8, "#924316"),
        )
      );
    }),
    size,
  );
}
function wisp(x, y, w) {
  return group(
    x,
    y,
    p("M0 0H315L203-6L226-10L186-13L167-27L134-32L112-23L96-23L77-9L52-8L61-6Z", paper) +
      p("M115 11h134l-70-6Z", paper),
    w / 300,
  );
}
let sky =
  box(0, 0, 1400, 600, "#75adb4") +
  oval(1080, 164, 113, 113, "#ffdb77") +
  wisp(55, 89, 472) +
  wisp(809, 60, 235) +
  wisp(929, 155, 404) +
  wisp(249, 139, 292) +
  wisp(1171, 92, 176) +
  p(
    "M0 221L85 164 183 184 341 152 443 159 529 148 680 218 1092 210 1156 174 1237 147 1350 179 1400 161V359H0Z",
    "#dfac64",
  ) +
  p("M0 232L111 188 129 194 299 222 886 231 1180 191 1218 175 1347 199 1400 193V347H0Z", "#af804b") +
  p("M0 211L133 228 284 213 615 280 1061 235 1204 246 1261 211 1322 215 1400 183V390H0Z", "#6f7a5e") +
  repeat(63, (i) => pine(i * 23, 344, r(60, 136), "#3c6862", "#587a65")) +
  repeat(8, (i) =>
    pine(
      [70, 114, 212, 248, 391, 924, 1100, 1144][i],
      345,
      [270, 213, 343, 289, 210, 231, 235, 313][i],
      ink,
      "#345748",
    ),
  ) +
  repeat(6, (i) => shrub(i * 281, 404, r(156, 211), r(101, 175), dark)) +
  repeat(3, (i) =>
    group(871 + i * 46, [107, 84, 112][i], l("M-15-5Q-7-6 0 0Q4-9 14-10", ink, 2.5), [0.72, 1, 0.56][i]),
  );
const trim = "#fce5b9",
  lap = "#5e8480",
  slate = "#28494e";
function stony(x, y, w, h) {
  return group(
    x,
    y,
    box(0, 0, w, h, ink) +
      repeat(Math.floor(h / 16), (i) => {
        let row = "",
          at = 0;
        while (at < w - 5) {
          let wide = Math.min(w - at, r(19, 45));
          row +=
            box(
              at + 1,
              i * 16 + 1,
              wide - 2,
              14,
              one(["#aa8b6d", "#c4aa84", "#796551", "#c09972", "#96775e"]),
            ) + box(at + 1, i * 16 + 1, wide - 2, 2, "#e2bf98");
          at += wide;
        }
        return row;
      }) +
      box(-3, -6, w + 6, 9, "#e1c599") +
      box(-3, 1, w + 6, 5, "#483e34"),
  );
}
function lantern(x, y) {
  return group(
    x,
    y,
    p("M0-34v15h16V16H-15v-35H0L-16-19L-20-24L-5-29V-34Z", ink) +
      box(-11, -16, 22, 26, "#f6ac34") +
      box(-6, -16, 9, 26, paper) +
      box(-7, -16, 2, 26) +
      box(6, -16, 2, 26) +
      p("M-16 14h32L3 22H-4Z"),
  );
}
const siding = box(0, 259, 1400, 244, slate) + repeat(19, (i) => box(0, 264 + i * 13, 1400, 10, "#55706a"));
const windows = group(
  50,
  305,
  box(0, 0, 227, 140, trim) +
    box(5, 5, 218, 131, ink) +
    repeat(3, (i) =>
      group(
        11 + 71 * i,
        12,
        box(0, 0, 63, 117, "#243437") +
          p("M0 61L63 22V42L0 78Z", blue) +
          box(29, -4, 4, 125, trim) +
          box(-3, 38, 71, 4, trim) +
          box(-4, 0, 5, 120, trim),
      ),
    ) +
    box(-5, 136, 239, 10, trim),
);
const leanRoof =
  p("M0 125L639 125L801 267H0Z", "#23353c") +
  repeat(
    14,
    (i) =>
      box(0, 129 + 10 * i, 621, 2, "#112025") +
      repeat(9, (j) => box(42 * j + (i % 2) * 20, 130 + i * 10, 1, 10, "#111f23")),
  ) +
  box(0, 254, 647, 12, paper) +
  box(0, 266, 630, 26, ink);
const panel = (x, y, windows) =>
  group(
    x,
    y,
    box(0, 0, 129, 51, windows ? ink : "#bfae92") +
      (windows
        ? box(5, 4, 119, 41, slate) +
          p("M6 42L55 5h48L44 45Z", "#608381") +
          box(61, 1, 6, 49, trim) +
          box(1, 21, 125, 5, trim)
        : p("M0 0H129L119 8H8V41L0 51Z", "#967d66") +
          box(7, 7, 115, 36, "#f1d8ac") +
          p("M0 51l8-8H122L129 51Z", paper)),
  );
const door =
  box(390, 210, 656, 294, ink) +
  box(394, 211, 648, 278, paper) +
  box(410, 219, 612, 286, ink) +
  box(422, 232, 588, 263, "#eed4a8") +
  repeat(
    4,
    (i) =>
      box(421, 233 + i * 65, 590, 2, "#7c6e5d") +
      repeat(4, (j) => panel(435 + j * 144, 241 + i * 65, i === 0)),
  ) +
  box(417, 489, 599, 8) +
  p("M420 230H1017V496H975V277H420Z", "#162633", 'opacity=".33"') +
  box(702, 437, 24, 4);
const garage =
  p("M303 217L714 58L1122 217V500H303Z", lap) +
  repeat(19, (i) => box(301, 218 + i * 15, 820, 3, slate) + box(302, 221 + i * 15, 820, 1, "#95a389")) +
  box(301, 214, 20, 282, trim) +
  box(1099, 214, 20, 282, trim) +
  door +
  stony(298, 404, 94, 96) +
  stony(1042, 404, 84, 96) +
  lantern(354, 302) +
  lantern(1071, 302) +
  p("M274 210L712 28L1162 210L1116 214V282L1081 287L727 135L392 260L303 267Z", "#10262a", 'opacity=".55"') +
  p("M302 228L712 54L1123 228Z", slate) +
  repeat(11, (i) => box(712 - 32 * i, 78 + i * 13, 64 * i, 10, "#547971")) +
  box(664, 137, 94, 44, trim) +
  box(670, 143, 82, 33) +
  repeat(4, (i) => box(670, 146 + 8 * i, 82, 3, "#93a9a3")) +
  p("M237 213L712 13L1189 213L1170 239L712 51L253 239Z", ink) +
  p("M247 206L712 12L1183 208L1183 223L712 34L247 224Z", paper) +
  l("M236 208L712 6L1194 209", ink, 10) +
  p("M278 236L712 58L1148 236H1082L712 86L343 236Z", "#dabf96") +
  box(708, 71, 9, 58, trim) +
  box(325, 199, 32, 39, ink) +
  box(329, 199, 14, 36, trim) +
  box(1069, 199, 32, 39, ink) +
  box(1072, 199, 13, 36, trim);
const house = siding + windows + leanRoof + garage;

let lawn =
  box(0, 500, 1400, 600, "#a8a948") +
  p("M0 499H1400V611Q1198 572 1032 551L420 523 229 561 0 600Z", "#3e5733") +
  p(
    "M0 670L350 558L276 644L0 789ZM0 914L191 772L185 864L0 1076ZM1128 553L1400 587V654L1190 612ZM1260 703L1400 750V839L1320 798Z",
    "#818d35",
  ) +
  repeat(850, (i) =>
    group(
      i % 2 ? r(1070, 1400) : r(0, 390),
      r(520, 1030),
      p("M-7-4L0 0L4-7L6 0L20 2L-4 1Z", one(["#dac464", "#899232", "#556931"])),
      random(),
    ),
  ) +
  p("M0 563L424 500L372 575L0 681Z", "#f4dbac") +
  l("M0 599L372 527M98 540L69 662M281 520L249 612", "#846d4a", 3) +
  p("M0 505L402 482L376 528L0 591ZM1017 473L1400 460V606L1150 559L1051 527Z", ink);
const curb = "M391 496H1041L1520 1100H-76Z";
// The two plates share a perspective, an apron and the yard. Each plate
// gets its own opaque road surface. Wear belongs only to the old pavement.
const apron =
  p(curb, "#333831") + p("M392 495H1041L1056 513H380Z", "#e0caa6") + l("M382 514H1057", "#373532", 4);
const paving = "M381 516H1054L1520 1100H-76Z";

function surface(sealed) {
  seed = 29142;
  const color = sealed ? ["#333c40", "#232b30", "#1c2327"] : ["#a09e92", "#918f86", "#837f75"];
  const asphalt =
    `<defs>
      <linearGradient id="stone" x1="0%" y1="0%" x2="16%" y2="100%">
        <stop stop-color="${color[0]}"/>
        <stop offset=".53" stop-color="${color[1]}"/>
        <stop offset="1" stop-color="${color[2]}"/>
      </linearGradient>
      <clipPath id="lane">${p(paving)}</clipPath>
    </defs>` + p(paving, "url(#stone)");
  // Small pieces of aggregate get wider and slightly less foreshortened
  // towards the street. Vary the tone in patches, without a repeating tile.
  const clouds = field(1600, 1200, 85, 42);
  const flecks = ["", "", "", ""];
  for (let i = 0; i < 38500; i++) {
    const y = r(517, 1060),
      t = (y - 516) / 544;
    const x = r(378 - 420 * t, 1056 + 429 * t);
    const k = 0.35 + 0.9 * t,
      w = Math.max(1, round(k * r(2, 6))),
      h = Math.max(1, round(k * r(1, 3)));
    const v = random() + clouds(x + 80, y) * 0.45;
    const tint = v < 0.14 ? 0 : v < 0.53 ? 1 : v < 0.91 ? 2 : 3;
    flecks[tint] += `M${x} ${y}l${w} -${h} ${r(0, 2)} ${h} -${round(w * 0.7)} ${r(0, h)}Z`;
  }
  const palette = sealed
    ? ["#060e12", "#0f1519", "#485155", "#70777a"]
    : ["#43423c", "#696b67", "#c1bcac", "#e4dac6"];
  const texture = flecks.map((path, i) => p(path, palette[i])).join("");
  const margins =
    p("M381 515H392L-60 1100H-80Z M1054 515H1042L1503 1100H1520Z", sealed ? "#131c20" : "#66665c") +
    l("M386 514L-74 1110M1049 514L1519 1107", "#172326", 5);
  return (
    asphalt + `<g clip-path="url(#lane)"><g opacity="${sealed ? 0.25 : 0.52}">${texture}</g>${margins}</g>`
  );
}
function olderSurface() {
  // Fine surface wear only. The guide has a separate drawing for deep damage.
  const wear = [
    [
      [-12, 958],
      [85, 941],
      [113, 919],
      [185, 907],
      [212, 886],
      [289, 873],
      [366, 828],
      [416, 818],
      [440, 800],
      [526, 776],
      [553, 757],
    ],
    [
      [288, 873],
      [263, 853],
      [256, 824],
      [210, 809],
      [190, 788],
      [159, 783],
    ],
    [
      [365, 829],
      [398, 842],
      [427, 841],
      [452, 852],
    ],
    [
      [195, 902],
      [195, 933],
      [154, 974],
      [150, 1001],
      [131, 1015],
    ],
    [
      [288, 627],
      [352, 641],
      [398, 637],
      [461, 649],
      [492, 648],
      [525, 663],
      [544, 661],
      [576, 673],
    ],
    [
      [1114, 669],
      [1044, 677],
      [1010, 694],
      [926, 709],
      [889, 730],
      [861, 729],
      [814, 745],
      [765, 747],
    ],
    [
      [927, 709],
      [908, 692],
      [864, 685],
      [855, 671],
      [834, 666],
    ],
    [
      [1412, 984],
      [1280, 945],
      [1196, 939],
      [1152, 921],
      [1093, 919],
      [1028, 883],
      [983, 877],
      [966, 858],
      [875, 834],
    ],
  ];
  seed = 3207;
  const lines = wear
    .map((points, i) => {
      let d = "M" + points[0].join(" ");
      for (let j = 1; j < points.length; j++) {
        const [x, y] = points[j - 1],
          [endX, endY] = points[j];
        const steps = Math.ceil(Math.hypot(endX - x, endY - y) / 10);
        for (let n = 1; n < steps; n++) {
          d += `L${round(x + ((endX - x) * n) / steps) + r(-2, 2)} ${round(y + ((endY - y) * n) / steps) + r(-2, 2)}`;
        }
        d += "L" + points[j].join(" ");
      }
      const w = i === 0 ? 3.4 : i === 5 || i === 7 ? 2.4 : 1.6;
      return l(d, "#c8bdab", w + 1.9, 'opacity=".6"') + l(d, "#454440", w, 'stroke-linejoin="round"');
    })
    .join("");
  return `<g clip-path="url(#lane)">
    ${p("M487 518L554 518L405 1070H249ZM872 518L943 518L1180 1070H1025Z", "#e9debd", 'opacity=".08"')}
    ${lines}
  </g>`;
}
seed = 718;
const beds =
  shrub(118, 465, 135, 104, dark) +
  shrub(249, 478, 91, 88, sunny) +
  shrub(314, 514, 57, 48, red) +
  shrub(100, 545, 126, 100, sunny) +
  grass(222, 529, 0.84, true) +
  bloom(161, 544, 40, 1.2) +
  grass(341, 513, 0.6) +
  bloom(340, 513, 14, 0.6) +
  shrub(1153, 512, 81, 99, dark) +
  shrub(1204, 531, 119, 78, sunny) +
  shrub(1326, 536, 93, 114, dark) +
  grass(1077, 518, 0.5) +
  bloom(1122, 526, 25, 0.81) +
  bloom(1202, 541, 72, 1.15) +
  grass(1282, 568, 1.35, true) +
  grass(55, 575, 1.26, true);
const tree =
  p("M1413 5Q1314 126 1311 249L1221 185L1301 281L1315 485L1286 544H1404V0Z", ink) +
  p("M1314 238L1355 120L1328 235L1344 428L1329 404Z", "#956538") +
  repeat(9, (i) => shrub(1276 + r(-121, 164), r(125, 300), r(80, 156), r(108, 190), dark)) +
  shrub(1374, 61, 257, 185, sunny) +
  shrub(1217, 92, 112, 86, dark);
const mailbox = group(
  1247,
  795,
  p("M0 0L6-221H37L42-4Z") +
    box(7, -210, 17, 207, "#b4713e") +
    box(8, -178, 7, 170, "#eeb260") +
    p("M-62-220H70V-196H-62Z") +
    box(-60, -217, 126, 12, "#edb164") +
    p("M-48-218V-270Q-49-314-6-314H56Q91-310 91-272V-220Z") +
    p("M36-226V-279Q36-301 13-308H54Q84-306 84-277V-226Z", "#507071") +
    l("M-41-224V-272Q-41-305-9-305Q23-305 23-270V-224Z", trim, 3) +
    box(-18, -293, 21, 6, "#ecdfae") +
    p("M56-255V-346H95V-322H64V-255Z", "#d74822") +
    oval(60, -254, 9, 9, "#be4319") +
    grass(15, 4, 0.84) +
    bloom(37, 8, 20, 0.72),
  0.87,
);
// A single shadow silhouette keeps adjoining leaves from stacking into
// opaque blobs. Sunlight comes from the upper right, across the driveway.
const leafShadow = repeat(380, () => {
  const x = r(892, 1470);
  const y = round(1014 - (x - 892) * 0.41 + r(-22, 48) + 22 * Math.sin(x / 52));
  const w = r(5, 22),
    h = r(4, 15);
  return `M${x} ${y}q${w} -${h} ${2 * w} -${h}q-${w} ${h + 5} -${2 * w} ${h}Z`;
});
const shade =
  p(
    "M1420 742Q1260 812 1220 920L1159 922 1169 955 1012 984 958 994 889 1058H1470V742Z" + leafShadow,
    "#0a181e",
  ) + p("M0 764L266 683L0 816ZM0 794L131 777L0 848Z", "#12232a");
const postShadow = p(
  "M1255 790L1098 848L1089 844L1045 862L1086 880L1151 858L1132 853L1285 792Z",
  "#0c181a",
  'opacity=".23"',
);
const front =
  postShadow +
  beds +
  tree +
  `<g opacity=".25">${shade}</g>` +
  mailbox +
  grass(1319, 918, 1.6, true) +
  shrub(1388, 985, 126, 138, dark) +
  bloom(1380, 1012, 75, 2.3) +
  shrub(-4, 941, 110, 117, dark) +
  grass(46, 939, 1.2, true);
async function printArt(scene, w, h, file, grain = 14) {
  const { data, info } = await sharp(Buffer.from(svg(scene, w, h)))
    .resize((w * 1.25) | 0)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const n = (random() + random() - 1) * grain + (random() > 0.991 ? r(-43, 40) * (grain / 39) : 0);
    for (let j = 0; j < 3; j++) data[i + j] = Math.max(0, Math.min(255, data[i + j] + n));
  }
  await sharp(data, { raw: info })
    .resize(800)
    .webp({ quality: 82 })
    .toFile("public/" + file + "-small.webp");
  await sharp(data, { raw: info })
    .webp({ quality: file === "inspection" ? 76 : 82 })
    .toFile("public/" + file + ".webp");
}
const view = (paving) => box(0, 0, 1400, 1110, "#75adb4") + group(0, 49, sky + house + lawn + paving + front);
function plate(sealed) {
  const road = apron + surface(sealed) + (sealed ? "" : olderSurface());
  return view(
    `<defs><clipPath id="patch">${p(curb)}</clipPath></defs><g clip-path="url(#patch)">${road}</g>`,
  );
}
const before = plate(false),
  after = plate(true);
seed = 9471;
await printArt(before, 1400, 1100, "curb", 12);
seed = 9471;
await printArt(after, 1400, 1100, "sealed", 12);
if (process.argv.includes("--comparison-only")) process.exit(0);

// A photograph-sized swatch of each material. Cast a low raking light across
// the height field to bring out bits of aggregate and broom marks.
function field(w, h, scaleX, scaleY) {
  const W = Math.ceil(w / scaleX) + 2,
    H = Math.ceil(h / scaleY) + 2;
  const grid = Float32Array.from({ length: W * H }, () => random() - 0.5);
  return (x, y) => {
    const a = x / scaleX,
      b = y / scaleY,
      i = Math.floor(a),
      j = Math.floor(b),
      idx = i + j * W,
      u = a - i,
      v = b - j;
    return (
      (grid[idx] * (1 - u) + grid[idx + 1] * u) * (1 - v) +
      (grid[idx + W] * (1 - u) + grid[idx + W + 1] * u) * v
    );
  };
}
async function samples() {
  const W = 1800,
    H = 780,
    raw = Buffer.alloc(W * H * 3);
  const coarse = field(W, H, 60, 46),
    med = field(W, H, 9, 8),
    fine = field(W, H, 2, 2),
    streak = field(W, H + 52, 69, 1.4),
    sand = field(W, H, 4, 3);
  const grey = (i, k, c) => {
    for (let j = 0; j < 3; j++) raw[i + j] = Math.min(255, Math.max(0, k + c[j]));
  };
  const z = (x, y) => fine(x, y) * 1.8 + med(x, y) * 6 + sand(x, y) * 3;
  for (let i = 0; i < raw.length; i += 3) {
    const x = (i / 3) % W,
      y = Math.floor(i / 3 / W),
      u = med(x, y),
      v = coarse(x, y);
    const lit = z(x + 1, y + 1) - z(x, y),
      k = Math.max(0, lit);
    if (x < W / 2)
      grey(
        i,
        28 + 18 * v + u * 36 + z(x, y) * 5 + lit * 20 + Math.pow(k, 2.1) * 15 + random() * 22,
        [0, 1, 1],
      );
    else
      grey(
        i,
        187 +
          v * 36 +
          u * 17 +
          36 * streak(x, y + 15 + 6 * Math.sin(x / 175) + 5 * u) +
          lit * 5 +
          random() * 24 +
          (random() > 0.998 ? -68 : 0),
        [8, 1, -11],
      );
  }
  await sharp(raw, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 79 })
    .toFile("public/mix.webp");
}
await samples();

// Work detail, seen from above, for the inspection guide.
function stones(n) {
  return repeat(n, () => {
    const x = r(-10, 1300),
      y = r(-10, 860),
      sx = r(2, 8),
      sy = r(1, 6);
    return p(
      `M${x} ${y}l${sx} ${-sy}l${sx} ${r(1, 4)}l-3 ${sy}h-${sx}Z`,
      one(["#3c423f", "#989587", "#8d9083", "#45484a", "#595e5b", "#676c64", "#999486", "#444846"]),
    );
  });
}
const tar = box(0, 0, 1300, 860, "#696d66") + stones(20000);
const crack =
  "M-22 614L44 600 72 563 96 572 132 549 129 511 148 512 165 475 183 474 207 410 274 400 286 414 348 360 341 330 360 324 396 288 422 292 458 245 457 215 476 187 512 182 581 109 587 71 613 63 627 16 657 -15";
function stain(x, y, n) {
  return group(
    x,
    y,
    repeat(n, () => {
      const a = random() * Math.PI * 2,
        j = random(),
        t = 1.16 - j;
      return oval(
        round(Math.cos(a) * j * 154),
        round(Math.sin(a) * j * 134),
        t * r(7, 84),
        t * r(15, 69),
        "#141e1c",
      );
    }),
  );
}
const damage =
  l(crack, "#a8a295", 19) +
  l(crack, "#414342", 15) +
  l(crack, "#161817", 8) +
  l(
    "M341 335L301 311L299 293L269 277L271 253L225 239L162 173L107 177L35 113L-1 109M458 245L512 250L534 273L555 270L585 282L619 276L651 300L683 302L716 345M130 541L181 553L185 589L214 591L222 614L276 621L314 664L315 726L378 816L371 865",
    "#181818",
    4,
  ) +
  `<g opacity=".62">${stain(700, 566, 78) + stain(560, 463, 3) + stain(551, 661, 6)}</g>`;
const edge =
  "M1289 -12 L1233 139 1233 158 1204 196 1207 219 1167 221 1157 266 1122 265 1114 289 1100 291 1105 310 1068 321 1063 346 1082 371 1053 409 1081 424 1077 464 1021 560 910 868";
const verge =
  p(edge + "H1310V-12Z", "#3d392b") +
  l(edge, "#20231e", 12) +
  repeat(314, (i) => {
    const x = r(1040, 1250),
      y = r(198, 460);
    return group(
      x,
      y,
      p("M-12 3l3-12 16 3 2 9-8 6Z", one([ink, "#828378", "#555744", "#6a604c", "#312f2c"])),
      0.2 + random() * 0.86,
    );
  }) +
  repeat(1100, () => {
    const y = r(0, 880);
    return group(
      r(1342 - y * 0.42, 1570 - y * 0.2),
      y,
      p(
        `M0 0q${r(-66, 55)} ${r(-33, 44)} ${r(-60, 75)} ${r(-110, 20)}L6 0Z`,
        one(["#303e26", "#476133", "#758132", "#a49f3c", "#c1af5c", "#68732b"]),
      ),
    );
  });
const printShadow = `<g opacity=".19">${repeat(310, () => {
  const x = r(-44, 1308),
    y = r(-80, 896);
  if (x > 235 - y * 0.5 && x < 1830 - y) return "";
  return group(x, y, p("M-57 3Q-12-35 39-12L57 0Q-2 29-57 3Z", ink), 0.4 + random());
})}</g>`;
await printArt(tar + damage + verge + printShadow, 1300, 860, "inspection", 39);

const grain = Buffer.alloc(180 * 180 * 4);
for (let i = 0; i < grain.length; i += 4) {
  grain.fill(random() > 0.46 ? 255 : 12, i, i + 3);
  grain[i + 3] = r(0, 11);
}
await sharp(grain, { raw: { width: 180, height: 180, channels: 4 } })
  .png({ palette: true })
  .toFile("public/grain.png");
