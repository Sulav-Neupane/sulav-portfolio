"use client";
import { useEffect, useState } from "react";
export function Pulse() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true">
      <path
        d="M2 18h6V8h6v13h6v-9h6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      />
    </svg>
  );
}
export function Scope() {
  const [on, run] = useState(true),
    [phase, set] = useState(0),
    [mode, change] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) run(false);
  }, []);
  useEffect(() => {
    if (!on) return;
    let id = setInterval(() => set((t) => (t + 0.032) % (Math.PI * 2)), 85);
    return () => clearInterval(id);
  }, [on]);
  function path(ch: number) {
    return Array.from({ length: 451 }, (_, i) => {
      const t = (i / 450) * Math.PI * (mode ? 7 : 5) + phase;
      const y = ch
        ? Math.sin(t - 0.43) * 30
        : Math.sin(t) * 38 + Math.sin(t * 8) * 7 + Math.sin(t * 15) * 3;
      return (i ? "L" : "M") + i + " " + (76 - y).toFixed(1);
    }).join(" ");
  }
  return (
    <div className="scope">
      <div className="scopeHead">
        <span>
          <i className={on ? "led" : "led off"} />
          SIGNAL VIEWER
        </span>
        <span className="scopeModel">DSP / 02CH</span>
      </div>
      <div className="screen">
        <svg
          viewBox="0 0 450 152"
          preserveAspectRatio="none"
          aria-label="Simulated input and low-pass output waveforms"
          role="img"
        >
          <defs>
            <pattern
              id="small"
              width="15"
              height="15"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M15 0H0V15"
                fill="none"
                stroke="#2b3531"
                strokeWidth=".65"
              />
            </pattern>
            <pattern
              id="big"
              width="75"
              height="75"
              patternUnits="userSpaceOnUse"
            >
              <rect width="75" height="75" fill="url(#small)" />
              <path
                d="M75 0H0V75"
                fill="none"
                stroke="#526058"
                strokeWidth=".8"
              />
            </pattern>
          </defs>
          <rect width="450" height="152" fill="url(#big)" />
          <path d="M0 76H450" stroke="#5b655d" strokeDasharray="3 5" />
          <path d={path(1)} fill="none" stroke="#77ae98" strokeWidth="2" />
          <path d={path(0)} fill="none" stroke="#ffc25a" strokeWidth="2.5" />
        </svg>
      </div>
      <div className="channels">
        <span>
          <i /> Input
        </span>
        <span>
          <i /> Filtered
        </span>
        <button aria-label="Change time scale" onClick={() => change(1 - mode)}>
          {mode ? "2" : "1"} ms/div
        </button>
      </div>
      <div className="scopeFoot">
        <span>SIMULATED TRACE</span>
        <button onClick={() => run(!on)}>
          {on ? "Ⅱ  Pause" : "▷  Resume"}
        </button>
      </div>
    </div>
  );
}
export function Art({ kind }: { kind: string }) {
  const id = "art-" + kind;
  return (
    <svg
      className={"art " + kind}
      viewBox="0 0 360 180"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        kind === "lock"
          ? "Illustrated FPGA chip and circuit traces"
          : kind === "health"
            ? "Mean diabetes prevalence in the lowest and highest inactivity groups"
            : kind === "fir"
              ? "Illustrated digital filter stages"
              : "Repository illustration"
      }
    >
      <defs>
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".75" fill="currentColor" opacity=".23" />
        </pattern>
      </defs>
      <rect width="360" height="180" fill={"url(#" + id + ")"} />
      {kind === "lock" ? (
        <g
          transform="translate(178,89) scale(1,.63) rotate(-32)"
          stroke="currentColor"
          fill="none"
        >
          {Array.from({ length: 12 }, (_, i) => {
            let v = -43 + i * 8;
            return (
              <g key={i}>
                {[0, 90, 180, 270].map((a) => (
                  <g key={a} transform={"rotate(" + a + ")"}>
                    <path d={"M" + v + " -50v-11"} strokeWidth="3.5" />
                    <path
                      d={
                        "M" +
                        v +
                        " -61v-" +
                        (6 + (i % 4) * 3) +
                        "l" +
                        v * 0.39 +
                        " -17v-" +
                        (12 + (i % 3) * 15)
                      }
                      opacity=".45"
                      strokeWidth=".9"
                    />
                  </g>
                ))}
              </g>
            );
          })}
          <rect
            x="-52"
            y="-51"
            width="104"
            height="104"
            rx="5"
            fill="#384d40"
            strokeWidth="2"
          />
          <rect
            x="-53"
            y="-57"
            width="104"
            height="104"
            rx="5"
            fill="#283e32"
            strokeWidth="2"
          />
          <rect
            x="-44"
            y="-48"
            width="86"
            height="86"
            rx="2"
            strokeWidth=".7"
          />
          <text
            x="-33"
            y="1"
            fill="currentColor"
            stroke="none"
            fontSize="20"
            fontFamily="monospace"
          >
            FPGA
          </text>
          <circle cx="-36" cy="28" r="3" fill="currentColor" />
        </g>
      ) : kind === "health" ? (
        <g transform="translate(55 18)" fill="currentColor">
          <text x="0" y="12" fontSize="9" fontFamily="monospace">
            MEAN DIABETES PREVALENCE
          </text>
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={"M0 " + (40 + i * 23) + "h245"}
              stroke="currentColor"
              opacity=".19"
              strokeDasharray="2 4"
            />
          ))}
          {[8.99, 13.97].map((n, i) => (
            <g key={n} transform={"translate(" + (32 + i * 121) + " 0)"}>
              <rect
                x="0"
                y={117 - n * 5.5}
                width="66"
                height={n * 5.5}
                fill={i ? "#8fc7c0" : "#537f83"}
              />
              <text
                x="32"
                y={110 - n * 5.5}
                textAnchor="middle"
                fontSize="12"
                fontFamily="monospace"
              >
                {n}%
              </text>
              <text
                x="32"
                y="136"
                textAnchor="middle"
                fontSize="10"
                fontFamily="monospace"
              >
                {i ? "HIGHEST" : "LOWEST"}
              </text>
            </g>
          ))}
          <text
            x="125"
            y="153"
            textAnchor="middle"
            fontSize="8"
            fontFamily="monospace"
          >
            INACTIVITY QUARTILE
          </text>
        </g>
      ) : kind === "fir" ? (
        <g stroke="currentColor" fill="none" transform="translate(10 2)">
          {[0, 1, 2].map((v) => (
            <g key={v} transform={"translate(" + v * 103 + " 0)"}>
              <path d="M0 51h35m43 0h25M17 51v53h23m29 0h20v34h14" />
              <circle cx="17" cy="51" r="3" fill="currentColor" />
              <rect x="35" y="36" width="43" height="30" fill="#393241" />
              <text
                x="46"
                y="56"
                fill="currentColor"
                stroke="none"
                fontSize="16"
              >
                z⁻¹
              </text>
              <circle cx="55" cy="104" r="15" />
              <path d="m50 99 10 10m-10 0 10-10M0 138h103" />
              <circle cx="89" cy="138" r="6" fill="#37313a" />
            </g>
          ))}
        </g>
      ) : (
        <text
          x="180"
          y="108"
          textAnchor="middle"
          fontSize="52"
          fill="currentColor"
          fontFamily="monospace"
        >
          {"{ / }"}
        </text>
      )}
    </svg>
  );
}
