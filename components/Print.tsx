const steps = [
  ["Send the details", "A few photos or the length and width of your driveway are enough to get started."],
  ["Agree on a price", "We’ll check the condition of the surface and go over the price with you."],
  ["Pick a day", "Once you’re happy with the plan, we’ll find a date that works for you."],
];
export function Steps({ heading = "How it works" }: { heading?: string } = {}) {
  return (
    <section id="process" className="how pad">
      <h2 data-enter>{heading}</h2>
      <ol>
        {steps.map(([title, copy], i) => (
          <li key={title} data-enter>
            <svg
              viewBox="0 0 120 96"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden
            >
              {i === 0 ? (
                <g transform="rotate(-9 53 43)">
                  <rect x="19" y="9" width="47" height="77" rx="6" />
                  <path
                    d="M35 15h13M38 79h10M20 34l18-13 27 17M30 49V32h21v17m-15 0l-12 21h37L48 49z"
                    strokeWidth="2"
                  />
                  <path d="M75 77L93 15l12 4-18 62-9 8z" fill="#151719" />
                  <path d="m91 22 12 4m-27 50 11 4m-12-13 5 2m-2-13 6 2m-3-13 6 2m-2-13 5 2" />
                  <path className="chalk" d="M76 9l7-7M71 22l14-4M71 2l-3-6" stroke="#ffcb21" />
                </g>
              ) : i === 1 ? (
                <g transform="rotate(5 55 42)">
                  <path d="M19 10h70v71H19Zm9 12h26M29 34h42M29 45h21M28 67h13" />
                  <circle cx="77" cy="54" r="23" fill="#151719" />
                  <path d="M95 70l17 15-6 7-18-17Z" />
                  <path className="chalk" d="M66 54l8 8 15-20" stroke="#ffcb21" strokeWidth="5" />
                </g>
              ) : (
                <g transform="rotate(-5 60 50)">
                  <path d="M20 18h82v64H20zM35 9v18M86 9v18M20 34h82M41 35v46M61 35v46M81 35v46M20 50h82M20 66h82" />
                  <path
                    className="chalk"
                    d="M87 46Q77 36 52 54T48 83Q66 91 86 66Q100 45 77 41"
                    stroke="#ffcb21"
                    strokeWidth="4"
                  />
                </g>
              )}
            </svg>
            <div>
              <h3>
                <span>0{i + 1}</span> {title}
              </h3>
              <p>{copy}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
const ribs = Array.from({ length: 12 }, (_, i) => i);
function Tower({ x }: { x: number }) {
  return (
    <g transform={"translate(" + x + " 0)"}>
      {ribs.map((i) => (
        <path
          key={i}
          d={`M-4 ${48 + i * 6} L-${42 + i * 19} 198 M4 ${48 + i * 6} L${42 + i * 19} 198`}
          stroke="#193132"
          strokeWidth="1.9"
        />
      ))}
      <path d="M-14 240L-5 43L0 21L5 43L13 240Z" fill="#21363a" />
      <path d="M-10 227L-4 39L-1 28V228Z" fill="#fff1c9" />
      <path d="M-18 220H18L12 247H-12Z" fill="#192e31" />
    </g>
  );
}
export function Bridge() {
  return (
    <div className="landscape" aria-hidden>
      <svg viewBox="0 0 1440 310" preserveAspectRatio="xMidYMax slice" width="1440" height="310">
        <circle cx="1130" cy="159" r="107" fill="#ffcb21" />
        <path
          d="M0 89L78 101L116 99L151 119L291 128L397 163L523 148L675 165L771 146L862 156L1043 117L1098 127L1130 118L1175 120L1246 106L1322 81L1353 78L1440 54V232H0Z"
          fill="#cfa260"
        />
        <path
          d="M0 109L101 129L148 157L46 137L108 164L189 154L279 167L361 192L610 162L699 181L739 162L793 171L923 161L1021 143L1024 151L1144 126L1210 139L1257 125L1293 127L1403 89L1440 99V235H0Z"
          fill="#a2774e"
        />
        <path
          d="M0 163L101 155L156 166L278 150L302 156L439 179L580 185L607 180L748 190L811 180L901 185L1014 161L1123 182L1255 148L1361 142L1440 109V240H0Z"
          fill="#6b7555"
        />
        <path
          d="M0 162L239 180L345 212L605 212L721 192L898 198L1001 193L1087 206L1216 177L1308 171L1440 155V240H0Z"
          fill="#3b5849"
        />
        <path d="M0 226H1440V310H0Z" fill="#659798" />
        <path
          d="M0 232L613 235L289 247L638 254L236 258L65 274L433 276L735 299L364 302L62 285H0Z M1440 228L907 236L1075 241L890 260L1123 247L1440 252Z"
          fill="#416d70"
        />
        <path
          d="M291 264L625 269L569 273L389 269ZM526 283L775 280L601 286ZM811 239H1117L981 247ZM864 265H1186L1002 273ZM1142 283L768 295L926 283Z"
          fill="#c0c7a5"
        />
        <g fill="none" stroke="#1b3035" strokeWidth="3">
          <path d="M230 78q11-2 18 7 5-13 18-13m6 26q7 0 13 4 6-9 13-9m605-35q12-3 19 8 5-13 18-13m32-20q8 1 13 7 7-11 15-10" />
        </g>
        <Tower x={462} />
        <Tower x={972} />
        <path d="M0 200H1440V211H0ZM156 210H173V228H156ZM1255 210H1273V229H1255Z" fill="#1b3035" />
        <path d="M0 202H1440" stroke="#ffcf45" strokeWidth="2" />
        <g className="truck">
          <path d="M-10 156H76L90 139H133L159 169L193 174L200 193H-12Z" fill="#19282b" />
          <path d="M-7 160H77L92 143H131L157 172L189 176L192 188H-8Z" fill="#ffcb21" />
          <path d="M96 147H124L142 169H95ZM-2 156V135H28V156M43 158L49 126L57 127L53 159Z" fill="#15252b" />
          <path d="M111 147L126 148L141 168H124Z" fill="#74a8ad" />
          <path d="M-6 174H73M91 173H107M46 123L69 127" stroke="#151719" strokeWidth="4" />
          <path d="M181 179H192" stroke="#fff4d0" strokeWidth="7" />
          <path d="M26 114L25 160M115 114V141M-21 114H148M-15 120H148" stroke="#15252b" strokeWidth="3" />
          {[24, 154].map((x) => (
            <g key={x}>
              <circle cx={x} cy="188" r="14" fill="#151719" />
              <circle cx={x} cy="188" r="6" fill="#f7f6f0" />
            </g>
          ))}
        </g>
        <path
          d="M0 137L99 175L153 179L203 223L164 229L390 245L235 246L348 275L214 274L374 310H0ZM1440 140L1342 167L1236 205L1194 233L1417 229L1221 256L1101 268L1292 275L1065 310H1440Z"
          fill="#1d3432"
        />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? "translate(1440 0) scale(-1 1)" : ""}>
            {[0, 37, 65, 88, 122, 155].map((x, i) => (
              <path
                key={i}
                transform={`translate(${x} 213) scale(${[1.48, 1.18, 0.7, 0.94, 0.68, 0.43][i]})`}
                d="M-10 0H5L2-28L43-24L24-42L38-45L20-62L30-58L13-89L21-85L0-149L-20-88L-11-90L-35-53L-16-59L-38-44L-26-43L-49-22L-5-27Z"
                fill="#1d3432"
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
