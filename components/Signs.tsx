import { ArrowUpRight, ArrowDownRight } from "lucide-react";

// A die-cut travel decal. Keep the lettering on the same curves at every scale.
export function CitiesDecal() {
  return (
    <a
      className="citiesDecal"
      href="#service-area"
      aria-label="Tri-Cities, Washington. Check service coverage"
      title="Check service coverage"
    >
      <svg viewBox="0 0 180 180" width="180" height="180" fill="none" aria-hidden="true">
        <defs>
          <path id="cityArc" d="M 27,90 A 63,63 0 0 1 153,90" />
          <path id="stateArc" d="M 11,90 A 79,79 0 0 0 169,90" />
          <clipPath id="bridgeCut">
            <circle cx="90" cy="90" r="57.5" />
          </clipPath>
        </defs>
        <circle cx="90" cy="90" r="89" fill="#fff7de" />
        <circle cx="90" cy="90" r="84" fill="#162b2c" />
        <circle cx="90" cy="90" r="58" fill="#fff2c8" stroke="#fff1c9" strokeWidth="3" />
        <g clipPath="url(#bridgeCut)">
          <path d="M25 23h130v87H25z" fill="#88b9b1" />
          <circle cx="94" cy="85" r="38" fill="#ffca27" />
          <path
            fill="#fff2d0"
            d="M29 54h30l8 4h9l5 2H29zm67 11 15-1 6-4 19-2 13 6v1zm-64 7h32l9 3-47 1zm57-24h19l12 4H96z"
          />
          <path fill="#d27c39" d="m17 76 17-8 18 8 11 3 14 7 12 4 23-12 10 2 24-12 14 26H20z" />
          <path fill="#37655c" d="m24 77 29 10 22 2 15 6 29-10 12 1 22-9v37H16z" />
          <path fill="#326468" d="M24 104h150v46H24z" />
          <path
            fill="#9bc1aa"
            d="M34 110h45l-17 4-21 1zm88 1 28-2-6 5h-38zm-42 12 44-4-14 5-14 1zm-22 4 33 3-8 2H64zm41 11 27-7-7 6z"
          />
          <path
            fill="#ffcb21"
            d="m78 109 30 1-22 3 11 2-26-1zm-18 11 38-3-10 4zm27 6 16-2 7 1-12 2zm-2 8 18-4-9 5z"
          />
          <g fill="#152b2c">
            <path d="M15 102h150v6H15zm42 6 2-51 2-8 2 8 2 55h-8zm59 4 2-55 2-8 2 8 2 55z" />
            <path d="M30 74 18 95l8-2-11 13h36L39 93l5 2zm11 10-8 15 4-2-10 9h26l-8-10 4 1zM144 76l-10 18 5-2-12 14h32l-10-14 4 2z" />
          </g>
          {[61, 120].map((x) => (
            <g key={x} stroke="#152b2c" strokeWidth="1.65">
              {[0, 1, 2, 3].map((n) => (
                <path key={n} d={`M${x - 30 + n * 7} 102 L${x} ${59 + n * 8} L${x + 30 - n * 7} 102`} />
              ))}
            </g>
          ))}
          <path d="M42 104h100" stroke="#ffda50" strokeWidth="1.5" />
          <path d="M78 54q6 0 10 4 4-6 11-6m-9-6q3 0 5 2 2-3 6-3" stroke="#162b2c" strokeWidth="2.3" />
        </g>
        <g fill="#fff4d5" textAnchor="middle" fontFamily="Oswald, sans-serif" fontWeight="700">
          <text fontSize="22.5" letterSpacing="2">
            <textPath href="#cityArc" startOffset="50%">
              TRI-CITIES
            </textPath>
          </text>
          <text fontSize="19.5" letterSpacing="2.5">
            <textPath href="#stateArc" startOffset="50%">
              WASHINGTON
            </textPath>
          </text>
        </g>
        {[19, 161].map((x) => (
          <path
            key={x}
            transform={`translate(${x} 89)`}
            fill="#ffcb21"
            d="m0-9 2.6 6 6.7.6-5 4.5 1.4 6.5L0 5.2l-5.7 3.4 1.4-6.5-5-4.5 6.7-.6z"
          />
        ))}
      </svg>
    </a>
  );
}

type Tool = "camera" | "measure" | "map";
export function ToolPrint({ tool }: { tool: Tool }) {
  return (
    <svg
      className="toolPrint"
      aria-hidden
      width="92"
      height="74"
      viewBox="0 0 92 74"
      fill="#ffcb21"
      stroke="#151719"
      strokeWidth="2.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {tool === "camera" ? (
        <>
          <g transform="rotate(9 56 30)">
            <rect x="31" y="3" width="49" height="47" rx="2" fill="#fff7df" />
            <path d="M36 9h39v28H36z" fill="#87b6ad" strokeWidth="2" />
            <path d="m40 31 15-13 7 5 5-3 8 7v10H40z" fill="#284a45" strokeWidth="1.5" />
          </g>
          <g transform="rotate(-8 40 45)">
            <path d="M12 30v-7h12v7m1 0 5-10h20l6 10" />
            <rect x="6" y="28" width="67" height="36" rx="5" fill="#fff7df" />
            <rect x="6" y="34" width="67" height="24" rx="3" />
            <circle cx="41" cy="46" r="19" fill="#fff7df" />
            <circle cx="41" cy="46" r="13.5" fill="#213c3e" />
            <path d="M33 46a8 8 0 0 1 8-8m8 8-2 5" fill="none" stroke="#fff7df" strokeWidth="3" />
            <rect x="12" y="39" width="7" height="5" rx="1" fill="#151719" strokeWidth="1.5" />
            <path d="M61 41h5m-5 5h5m-5 5h5" strokeWidth="2" />
          </g>
        </>
      ) : tool === "measure" ? (
        <g transform="rotate(-7 46 37)">
          <path d="M11 53v-21C11 15 24 6 40 6h10c16 0 25 10 25 26v21H58v6H17z" fill="#fff7df" />
          <path d="M12 35h62v18H53v8H18z" fill="#305454" />
          <path d="M8 35C8 15 23 6 36 6c16 0 29 12 29 29v18L54 61H24Q8 55 8 35Z" />
          <circle cx="36.5" cy="33" r="18" fill="#fff7df" />
          <circle cx="36.5" cy="33" r="12" fill="#213a3a" />
          <path d="M31 33l5-5v10l5-5" stroke="#ffcb21" fill="none" />
          <path d="M56 47h31v14H53z" fill="#fff7df" />
          <path d="M61 49v5m6-5v3m6-3v5m6-5v3" strokeWidth="2" />
          <path d="M84 46h5v19h-5zM50 50l6-8 4 2-3 8z" />
        </g>
      ) : (
        <g>
          <path d="m6 60 9-37 20-7 22 8 20-6 9 40-23 9-28-9L6 67Z" fill="#fff7df" />
          <path
            d="m13 56 6-29 13-5-2 32zM39 23l15 5 5 32-20-6zM61 30l12-5 7 29-14 6z"
            fill="#76a69d"
            stroke="none"
          />
          <path d="m14 45 19-8 14 7 11-2 17-10" stroke="#fff7df" strokeWidth="5" fill="none" />
          <path d="m35 17-1 41m25-32 4 40" fill="none" strokeWidth="2" />
          <path d="M66 21c0 13-18 30-18 30S30 34 30 21a18 18 0 1 1 36 0Z" />
          <circle cx="48" cy="21" r="7" fill="#253b3a" />
        </g>
      )}
    </svg>
  );
}

const routes = [
  ["camera", "#guide", "Photo tips", "See what to photograph"],
  ["measure", "/estimate?path=size", "Use dimensions", "Enter length and width"],
  ["map", "#service-area", "Check your ZIP", "See where we work"],
] as const;

export function QuickRoutes() {
  return (
    <nav className="quickRoutes" aria-label="Driveway tools">
      {routes.map(([tool, href, title, detail]) => (
        <a key={tool} href={href}>
          <ToolPrint tool={tool} />
          <span>
            <strong>{title}</strong>
            <small>{detail}</small>
          </span>
          {href.startsWith("#") ? <ArrowDownRight aria-hidden /> : <ArrowUpRight aria-hidden />}
        </a>
      ))}
    </nav>
  );
}
