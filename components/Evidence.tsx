"use client";
import { useState, useRef } from "react";
import { MapPinPlus, Trash2, X, Camera } from "lucide-react";
import { type Measure, areaOf, Mark, Photo, kinds, media } from "@/lib/domain";
import { sendFile, accepts, message } from "@/lib/client";

export function Plan({ measure }: { measure: Measure }) {
  const area = areaOf(measure);
  if (!area) return null;
  if (measure.mode !== "sections") return <div className="stat">{area.toLocaleString("en-US")} sq ft</div>;
  const [a, b] = measure.sections;
  const height = Math.max(a.length, b?.length || 0),
    width = a.width + (b?.width || 0),
    scale = Math.min(270 / width, 154 / height);
  const x = (400 - width * scale) / 2,
    y = 121 + (height * scale) / 2;
  return (
    <figure className="plan">
      <svg
        viewBox="0 0 400 244"
        role="img"
        aria-label={
          measure.sections
            .map((s, i) => (i ? "B" : "A") + ": " + s.length + " by " + s.width + " ft")
            .join(", ") +
          ". Total " +
          area +
          " sq ft"
        }
      >
        {measure.sections.map((s, i) => {
          const w = s.width * scale,
            h = s.length * scale,
            l = x + (i ? a.width * scale : 0),
            t = y - h,
            v = i ? l + w + 10 : l - 10,
            u = i ? y + 11 : t - 11;
          return (
            <g key={i}>
              <rect x={l} y={t} width={w} height={h} fill={i ? "#ffcb21" : "#282c30"} stroke="#151719" />
              <path
                d={`M${v} ${t}v${h}m-4 0h8M${v - 4} ${t}h8M${l} ${u}h${w}m0 -4v8M${l} ${u - 4}v8`}
                stroke="#51565b"
                fill="none"
              />
              <text textAnchor="middle" x={l + w / 2} y={u + (i ? 18 : -7)}>
                {s.width} ft
              </text>
              <text
                textAnchor="middle"
                transform={`translate(${v + (i ? 17 : -8)} ${t + h / 2}) rotate(-90)`}
              >
                {s.length} ft
              </text>
              {Math.min(w, h) > 16 && (
                <text textAnchor="middle" x={l + w / 2} y={t + h / 2 + 5} fill={i ? "#151719" : "white"}>
                  {i ? "B" : "A"}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption>
        {measure.sections.map((s) => s.length + " × " + s.width).join(" + ")} ft²{" "}
        <strong>{area.toLocaleString("en-US")} sq ft</strong>
      </figcaption>
    </figure>
  );
}
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function PhotoView({
  suggestion,
  photo,
  index,
  onChange,
  remove,
}: {
  suggestion?: Mark["kind"];
  photo: Photo;
  index: number;
  onChange?: (p: Photo) => void;
  remove?: () => void;
}) {
  const [selected, select] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const marks = photo.marks,
    current = marks[selected];
  function point(e: { clientX: number; clientY: number }) {
    const r = box.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  }
  function add(coords: { x: number; y: number }) {
    if (!onChange || marks.length >= 20) return;
    onChange({
      ...photo,
      marks: [
        ...marks,
        { ...coords, kind: !index && !marks.length && suggestion ? suggestion : "Other", note: "" },
      ],
    });
    select(marks.length);
  }
  function change(values: Partial<Mark>, idx = selected) {
    onChange?.({ ...photo, marks: marks.map((m, i) => (i === idx ? { ...m, ...values } : m)) });
  }
  return (
    <figure className="photoView">
      <div className="spread">
        <b>Photo {index + 1}</b>
        {remove && (
          <button type="button" className="link" onClick={remove}>
            <X size={16} /> Remove photo
          </button>
        )}
      </div>
      {onChange && <p className="muted">Tap a spot you want us to check</p>}
      <div
        ref={box}
        className="photoBox"
        data-edit={!!onChange}
        onClick={(e) => {
          if (e.target === box.current || e.target instanceof HTMLImageElement) add(point(e));
        }}
      >
        <img src={photo.url || media(photo.id)} alt={"Driveway photo " + (index + 1)} draggable={false} />
        {marks.map((m, i) => (
          <button
            key={i}
            type="button"
            className="pin"
            style={{ left: m.x * 100 + "%", top: m.y * 100 + "%" }}
            aria-label={`Spot ${i + 1}, ${m.kind}${onChange ? ", drag or use arrow keys to move" : ""}`}
            aria-pressed={selected === i}
            onClick={() => select(i)}
            onPointerDown={(e) => {
              if (onChange) {
                e.currentTarget.setPointerCapture(e.pointerId);
                select(i);
              }
            }}
            onPointerMove={(e) => {
              if (onChange && e.currentTarget.hasPointerCapture(e.pointerId)) change(point(e), i);
            }}
            onKeyDown={(e) => {
              if (!onChange || !e.key.startsWith("Arrow")) return;
              e.preventDefault();
              select(i);
              change(
                {
                  x: clamp(m.x + (e.key === "ArrowLeft" ? -0.01 : e.key === "ArrowRight" ? 0.01 : 0)),
                  y: clamp(m.y + (e.key === "ArrowUp" ? -0.01 : e.key === "ArrowDown" ? 0.01 : 0)),
                },
                i,
              );
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {onChange && marks.length < 20 && (
        <button className="link" type="button" onClick={() => add({ x: 0.5, y: 0.5 })}>
          <MapPinPlus size={17} /> Add a spot
        </button>
      )}
      {onChange && current ? (
        <div className="editMark">
          <div className="spread">
            <b>Spot {selected + 1}</b>
            <button
              type="button"
              className="link"
              onClick={() => {
                onChange({ ...photo, marks: marks.filter((_, i) => i !== selected) });
                select(-1);
              }}
            >
              <Trash2 size={16} /> Delete spot
            </button>
          </div>
          <p className="muted">Drag the number or use arrow keys to move it.</p>
          <div className="pills">
            {kinds.map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => change({ kind: k })}
                aria-pressed={k === current.kind}
              >
                {k}
              </button>
            ))}
          </div>
          <label>
            Comment (optional)
            <input maxLength={240} value={current.note} onChange={(e) => change({ note: e.target.value })} />
          </label>
        </div>
      ) : (
        marks.map((m, i) => (
          <p key={i} className="markText">
            <strong>
              {i + 1}. {m.kind}
            </strong>{" "}
            {m.note}
          </p>
        ))
      )}
    </figure>
  );
}
export function Uploads({
  suggestion,
  photos,
  onChange,
  busy,
  setBusy,
}: {
  suggestion?: Mark["kind"];
  photos: Photo[];
  onChange: (p: Photo[]) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const [error, err] = useState("");
  async function upload(files: File[]) {
    err("");
    if (photos.length + files.length > 5) {
      err("Choose up to five photos in total.");
      return;
    }
    setBusy(true);
    const results = [...photos];
    try {
      for (const f of files) {
        const { id } = await sendFile(f);
        results.push({ id, marks: [] });
      }
    } catch (e) {
      err(message(e));
    } finally {
      onChange(results);
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <p>
        Take a wide shot from the street and a close-up of any trouble spots. You can mark details after
        uploading.
      </p>
      <p className="policyHint">
        Photos upload privately as soon as you choose them. We use a cookie to link them to this browser. Keep
        faces, house numbers and license plates out of the frame.{" "}
        <a href="/privacy#photos" target="_blank" rel="noopener noreferrer">
          How we handle photos<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
      {photos.length < 5 && (
        <label className="drop">
          <Camera size={29} />
          <b>{busy ? "Preparing photos…" : photos.length ? "Add more photos" : "Take or upload photos"}</b>
          <span>
            1–5 photos · Up to 10 MB each
            <br /> JPEG, PNG, WebP or HEIC
          </span>
          <input
            type="file"
            multiple
            accept={accepts}
            disabled={busy}
            onChange={(e) => {
              upload(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
      )}
      {suggestion && (
        <p className="spotNotice">
          Your first pin will be labeled “{suggestion}.” You can change it or skip marking the photo.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy} className="stack">
        {photos.map((photo, i) => (
          <PhotoView
            suggestion={suggestion}
            key={photo.id}
            photo={photo}
            index={i}
            onChange={(p) => onChange(photos.map((x, j) => (i === j ? p : x)))}
            remove={() => onChange(photos.filter((_, j) => i !== j))}
          />
        ))}
      </fieldset>
    </div>
  );
}
