import React, { useRef, useState } from 'react';
import { RotateCcw, Move } from 'lucide-react';
import {
  CARD_IMAGE_ASPECT,
  STUDIO_BACKDROP,
  DEFAULT_CROP,
  ZOOM_MIN,
  ZOOM_MAX,
  cropImgStyle,
  normalizeCrop,
} from '../utils/imageCrop';

const ANCHORS = [0, 50, 100].flatMap((y) => [0, 50, 100].map((x) => ({ x, y })));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Seller-side "Card preview framing": shows the photo in the exact ProductCard
 * frame and lets the seller choose fill/fit, focal point (drag, 3x3 anchors,
 * sliders, arrow keys) and zoom. `crop` / `onChange` use { fit, positionX, positionY, zoom }.
 */
export const ImageFramingControl = ({ src, crop: rawCrop, onChange, discountPercent, labels: u }) => {
  const crop = normalizeCrop(rawCrop);
  const frameRef = useRef(null);
  const drag = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const update = (patch) => onChange(normalizeCrop({ ...crop, ...patch }));

  // Drag the photo: moving it right shows more of its left side (lower positionX)
  const onPointerDown = (e) => {
    if (!src) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = frameRef.current.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, start: crop, w: rect.width, h: rect.height };
    setIsDragging(true);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    update({
      positionX: Math.round(clamp(d.start.positionX - ((e.clientX - d.x) / d.w) * 100, 0, 100)),
      positionY: Math.round(clamp(d.start.positionY - ((e.clientY - d.y) / d.h) * 100, 0, 100)),
    });
  };
  const endDrag = () => {
    drag.current = null;
    setIsDragging(false);
  };
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 10 : 2;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (!moves[e.key]) return;
    e.preventDefault();
    update({ positionX: crop.positionX + moves[e.key][0], positionY: crop.positionY + moves[e.key][1] });
  };

  const segBtn = (active) =>
    `flex-1 min-h-11 sm:min-h-9 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
      active ? 'bg-[#2C1E16] text-white shadow-xs' : 'text-[#4A3D35] hover:bg-white'
    }`;
  const sliderRow = (id, text, value, display, props, onInput) => (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <label htmlFor={id} className="font-semibold text-[#4A3D35]">
          {text}
        </label>
        <span className="tabular-nums text-[#6E5F55]">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        value={value}
        onChange={(e) => onInput(Number(e.target.value))}
        className="w-full h-6 accent-[#6B4E3D] cursor-pointer"
        {...props}
      />
    </div>
  );

  return (
    <fieldset className="rounded-2xl border border-[#ECE3D9] bg-white p-3 xs:p-4 space-y-4">
      <legend className="px-1 text-sm font-semibold text-[#2C1E16]">{u.framingTitle}</legend>
      <p className="-mt-2 text-[11px] text-[#6E5F55]">{u.framingHint}</p>

      <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">
        {/* Live card frame: same ratio, fit, focal point and zoom as the shop's ProductCard */}
        <div>
          <div
            ref={frameRef}
            role="img"
            aria-label={u.framingPreview}
            tabIndex={src ? 0 : -1}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={onKeyDown}
            className={`relative ${CARD_IMAGE_ASPECT} w-full overflow-hidden isolate rounded-xl border border-[#ECE3D9] select-none touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4E3D] ${
              src ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
            style={{ backgroundColor: crop.fit === 'contain' ? STUDIO_BACKDROP : '#F5F1EC' }}
          >
            {src && (
              <img
                src={src}
                alt=""
                draggable={false}
                className="w-full h-full pointer-events-none [transform:scale(var(--crop-zoom,1))] transition-[transform,object-position] duration-150"
                style={cropImgStyle(crop)}
              />
            )}
            {/* What sits on top of the photo in the shop */}
            {discountPercent > 0 && (
              <span aria-hidden="true" className="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-semibold px-1.5 py-0.5 leading-none rounded-full">
                -{discountPercent}%
              </span>
            )}
            <span aria-hidden="true" className="absolute top-2 right-2 z-10 flex gap-1.5">
              <span className="w-7 h-7 rounded-full bg-white/95 shadow-xs" />
              <span className="w-7 h-7 rounded-full bg-white/95 shadow-xs" />
            </span>
            {/* Rule-of-thirds guide while dragging */}
            {isDragging && (
              <span aria-hidden="true" className="absolute inset-0 z-10 pointer-events-none grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="border border-white/50" />
                ))}
              </span>
            )}
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#6E5F55]">
            <Move className="w-3 h-3 shrink-0" /> {u.framingDrag}
          </p>
        </div>

        <div className="space-y-3.5 min-w-0">
          {/* Fit mode */}
          <div role="group" aria-label={u.fitMode} className="flex gap-1 p-1 rounded-xl bg-[#F3ECE4]">
            <button type="button" aria-pressed={crop.fit === 'cover'} onClick={() => update({ fit: 'cover' })} className={segBtn(crop.fit === 'cover')}>
              {u.fitFill}
            </button>
            <button type="button" aria-pressed={crop.fit === 'contain'} onClick={() => update({ fit: 'contain' })} className={segBtn(crop.fit === 'contain')}>
              {u.fitWhole}
            </button>
          </div>

          {/* Focal point: 3x3 quick anchors */}
          <div className="flex items-center gap-3">
            <div role="group" aria-label={u.focalPoint} className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F3ECE4] shrink-0">
              {ANCHORS.map(({ x, y }, i) => {
                const active = crop.positionX === x && crop.positionY === y;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={u.anchors[i]}
                    title={u.anchors[i]}
                    aria-pressed={active}
                    onClick={() => update({ positionX: x, positionY: y })}
                    className={`w-11 h-11 sm:w-8 sm:h-8 rounded-md flex items-center justify-center transition cursor-pointer ${
                      active ? 'bg-[#2C1E16]' : 'bg-white hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : 'bg-[#C9B8A8]'}`} />
                  </button>
                );
              })}
            </div>
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-semibold text-[#4A3D35]">{u.focalPoint}</p>
              <button
                type="button"
                onClick={() => onChange({ ...DEFAULT_CROP })}
                className="min-h-11 sm:min-h-9 inline-flex items-center gap-1.5 px-3 rounded-full border border-[#ECE3D9] bg-white text-xs font-semibold text-[#4A3D35] hover:border-[#6B4E3D] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {u.reset}
              </button>
            </div>
          </div>

          {sliderRow('crop-x', u.posX, crop.positionX, `${Math.round(crop.positionX)}%`, { min: 0, max: 100, step: 1 }, (v) => update({ positionX: v }))}
          {sliderRow('crop-y', u.posY, crop.positionY, `${Math.round(crop.positionY)}%`, { min: 0, max: 100, step: 1 }, (v) => update({ positionY: v }))}
          {sliderRow('crop-zoom', u.zoom, crop.zoom, `${crop.zoom.toFixed(2)}×`, { min: ZOOM_MIN, max: ZOOM_MAX, step: 0.05 }, (v) => update({ zoom: v }))}
        </div>
      </div>
    </fieldset>
  );
};
