"use client";
import { useState, useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { media, Project } from "@/lib/domain";
// The photo and the two asphalt outlines share a single crop. The sidewalk,
// curb, pavers and house stay untouched as the user moves the handle.
function DrivewayPhoto({ original }: { original: boolean }) {
  return (
    <>
      <picture>
        <source media="(max-width: 700px)" srcSet="/driveway-small.webp" />
        <img
          className="scene"
          src="/driveway.webp"
          alt="Asphalt driveway in front of a brick home with two garage doors"
          width={1785}
          height={1305}
          fetchPriority="high"
        />
      </picture>
      <svg
        aria-hidden="true"
        className="finishPreview"
        viewBox="0 0 1190 870"
        preserveAspectRatio="xMidYMid slice"
      >
        <path d="M299 519 L543 518 L882 519 L907 523 L1035 584 L787 589 L496 596 L202 600 Z" />
        <path d="M0 746 L159 619 L425 614 L825 606 L1091 601 L1190 661 L1190 716 Q936 734 736 751 Q384 776 0 810Z" />
      </svg>
      <a
        href="https://unsplash.com/photos/brown-and-white-concrete-house-under-blue-sky-during-daytime-3Ignkeds3w8"
        className="caption photoSource"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          (original ? "Original photo" : "Simulated finish") +
          ". View the original photo by Dillon Kydd on Unsplash (opens in a new tab)"
        }
        title="Photo by Dillon Kydd on Unsplash"
      >
        {original ? "Original photo" : "Simulated finish"} <ArrowUpRight aria-hidden size={15} />
      </a>
    </>
  );
}

export default function Compare({ pair, photo = false }: { pair?: Project; photo?: boolean }) {
  const preview = photo && !pair;
  const [pct, set] = useState(45);
  const [dragging, drag] = useState(false);
  const touch = useRef<{ x: number; y: number; pct: number } | null>(null);
  const [hint, show] = useState(true);
  const single = !dragging && (pct === 0 || pct === 100);
  function move(x: number) {
    set(Math.round(Math.min(100, Math.max(0, x))));
    show(false);
  }
  return (
    <div
      className={"compare" + (hint ? " demo" : "") + (dragging ? " dragging" : "")}
      data-single={single}
      data-illustrated={!pair && !preview}
      data-photo-preview={preview}
      role="group"
      aria-label={
        pair
          ? pair.material + " driveway comparison"
          : preview
            ? "Original driveway photo with a simulated sealcoat finish"
            : "Illustration of asphalt before and after preparation and sealcoating"
      }
      style={{ "--split": pct + "%" } as React.CSSProperties}
    >
      {pair ? (
        <>
          <img
            aria-hidden={single && pct === 100}
            className="scene"
            src={media(pair.after_id)}
            alt="After sealing"
          />
          <img
            aria-hidden={single && pct === 0}
            className="scene before"
            src={media(pair.before_id)}
            alt="Before sealing"
          />
        </>
      ) : preview ? (
        <DrivewayPhoto original={single && pct === 100} />
      ) : (
        <>
          {["sealed", "curb"].map((art, i) => (
            <picture key={art}>
              <source media="(max-width:700px)" srcSet={"/" + art + "-small.webp?v=2"} />
              <img
                className={"scene" + (i ? " before" : "")}
                src={"/" + art + ".webp?v=2"}
                aria-hidden={single && (i ? pct === 0 : pct === 100)}
                width={1400}
                height={1100}
                fetchPriority="high"
                alt={
                  i
                    ? "Weathered asphalt in front of a garage"
                    : "Smooth asphalt after preparation and sealing"
                }
              />
            </picture>
          ))}
        </>
      )}
      {!pair && !preview && (
        <div className="caption">Illustration{pct === 0 && !dragging ? " · Prep & seal" : ""}</div>
      )}
      <div
        className="track"
        role="slider"
        aria-label="Drag to seal. Compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={
          preview
            ? pct + "% original, " + (100 - pct) + "% simulated finish"
            : pct + "% before, " + (100 - pct) + "% after"
        }
        tabIndex={0}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 100;
          const displayed = parseFloat(getComputedStyle(e.currentTarget).getPropertyValue("--split")) || 0;
          touch.current = {
            x: e.clientX,
            y: e.clientY,
            pct: (Math.abs(displayed - x) * r.width) / 100 < 39 ? displayed : x,
          };
          if (e.pointerType !== "touch") {
            drag(true);
            move(touch.current.pct);
          }
        }}
        onPointerMove={(e) => {
          if (!touch.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const dx = e.clientX - touch.current.x,
            dy = e.clientY - touch.current.y;
          if (!dragging && e.pointerType === "touch" && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)))
            return;
          drag(true);
          move(touch.current.pct + (dx / e.currentTarget.getBoundingClientRect().width) * 100);
        }}
        onPointerUp={(e) => {
          if (touch.current && !dragging && Math.abs(e.clientY - touch.current.y) < 6)
            move(touch.current.pct);
          drag(false);
          touch.current = null;
        }}
        onLostPointerCapture={() => {
          drag(false);
          touch.current = null;
        }}
        onKeyDown={(e) => {
          const next = (
            {
              Home: 0,
              End: 100,
              ArrowLeft: pct - 5,
              ArrowRight: pct + 5,
              ArrowUp: pct + 5,
              ArrowDown: pct - 5,
            } as Record<string, number>
          )[e.key];
          if (next !== undefined) {
            e.preventDefault();
            move(next);
          }
        }}
      >
        <div className="sliderline" />
        <div className="blade">
          <svg className="rubber" viewBox="0 0 22 100" aria-hidden>
            <path fill="#151719" d="M0 3Q0 0 3 0H19Q22 0 22 3V97Q22 100 19 100H3Q0 100 0 97Z" />
            <path fill="#414441" d="M4 3H18V97H4Z" />
            <path stroke="#666860" d="M7 4V96" />
            <circle cx="11" cy="10" r="3" fill="#a5a296" />
            <circle cx="11" cy="90" r="3" fill="#a5a296" />
          </svg>
          <span>
            <ChevronLeft />
            <ChevronRight />
          </span>

          {hint && (
            <b>
              Drag to seal
              <svg width="58" height="34" viewBox="0 0 58 34" aria-hidden>
                <path
                  d="M56 27Q17 35 5 5M2 19L5 4L18 11"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </b>
          )}
        </div>
      </div>
      <div className="compareViews" role="group" aria-label="View options">
        <button type="button" aria-label="Show before" aria-pressed={pct === 100} onClick={() => move(100)}>
          Before
        </button>
        <button
          type="button"
          aria-label="Compare both"
          title="Compare both"
          aria-pressed={pct > 0 && pct < 100}
          onClick={() => move(45)}
        >
          <svg
            aria-hidden
            width="25"
            height="22"
            viewBox="0 0 25 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12.5 2v18M8 4H3a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h5M17 4h5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-5" />
            <path d="M20 7v8m-3-8v8" strokeWidth="1.5" />
          </svg>
        </button>
        <button type="button" aria-label="Show after" aria-pressed={pct === 0} onClick={() => move(0)}>
          After
        </button>
      </div>
    </div>
  );
}
