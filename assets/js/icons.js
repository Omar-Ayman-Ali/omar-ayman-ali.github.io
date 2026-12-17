/**
 * Minimal inline SVG icon renderer (35 icons used by the site).
 * Icon paths derived from Lucide v1.49.0 (ISC License, https://lucide.dev).
 * Replaces the 78 KiB lucide.min.js UMD bundle so there is zero third-party
 * icon script download and zero long main-thread parse/replace task.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICONS = {
  "archive": [
    [
      "rect",
      {
        "width": "20",
        "height": "5",
        "x": "2",
        "y": "3",
        "rx": "1"
      }
    ],
    [
      "path",
      {
        "d": "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"
      }
    ],
    [
      "path",
      {
        "d": "M10 12h4"
      }
    ]
  ],
  "arrow-down-right": [
    [
      "path",
      {
        "d": "m7 7 10 10"
      }
    ],
    [
      "path",
      {
        "d": "M17 7v10H7"
      }
    ]
  ],
  "arrow-left": [
    [
      "path",
      {
        "d": "m12 19-7-7 7-7"
      }
    ],
    [
      "path",
      {
        "d": "M19 12H5"
      }
    ]
  ],
  "arrow-up": [
    [
      "path",
      {
        "d": "m5 12 7-7 7 7"
      }
    ],
    [
      "path",
      {
        "d": "M12 19V5"
      }
    ]
  ],
  "arrow-up-right": [
    [
      "path",
      {
        "d": "M7 7h10v10"
      }
    ],
    [
      "path",
      {
        "d": "M7 17 17 7"
      }
    ]
  ],
  "at-sign": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"
      }
    ]
  ],
  "bar-chart-3": [
    [
      "path",
      {
        "d": "M3 3v16a2 2 0 0 0 2 2h16"
      }
    ],
    [
      "path",
      {
        "d": "M18 17V9"
      }
    ],
    [
      "path",
      {
        "d": "M13 17V5"
      }
    ],
    [
      "path",
      {
        "d": "M8 17v-3"
      }
    ]
  ],
  "braces": [
    [
      "path",
      {
        "d": "M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"
      }
    ],
    [
      "path",
      {
        "d": "M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"
      }
    ]
  ],
  "briefcase": [
    [
      "path",
      {
        "d": "M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"
      }
    ],
    [
      "rect",
      {
        "width": "20",
        "height": "14",
        "x": "2",
        "y": "6",
        "rx": "2"
      }
    ]
  ],
  "building-2": [
    [
      "path",
      {
        "d": "M10 12h4"
      }
    ],
    [
      "path",
      {
        "d": "M10 8h4"
      }
    ],
    [
      "path",
      {
        "d": "M14 21v-3a2 2 0 0 0-4 0v3"
      }
    ],
    [
      "path",
      {
        "d": "M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"
      }
    ],
    [
      "path",
      {
        "d": "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"
      }
    ]
  ],
  "calendar-days": [
    [
      "path",
      {
        "d": "M8 2v3"
      }
    ],
    [
      "path",
      {
        "d": "M16 2v3"
      }
    ],
    [
      "rect",
      {
        "x": "3",
        "y": "3",
        "width": "18",
        "height": "18",
        "rx": "2"
      }
    ],
    [
      "path",
      {
        "d": "M3 9h18"
      }
    ],
    [
      "path",
      {
        "d": "M8 13h.01"
      }
    ],
    [
      "path",
      {
        "d": "M12 13h.01"
      }
    ],
    [
      "path",
      {
        "d": "M16 13h.01"
      }
    ],
    [
      "path",
      {
        "d": "M8 17h.01"
      }
    ],
    [
      "path",
      {
        "d": "M12 17h.01"
      }
    ],
    [
      "path",
      {
        "d": "M16 17h.01"
      }
    ]
  ],
  "check-check": [
    [
      "path",
      {
        "d": "M18 6 7 17l-5-5"
      }
    ],
    [
      "path",
      {
        "d": "m22 10-7.5 7.5L13 16"
      }
    ]
  ],
  "chevron-left": [
    [
      "path",
      {
        "d": "m15 18-6-6 6-6"
      }
    ]
  ],
  "chevron-right": [
    [
      "path",
      {
        "d": "m9 18 6-6-6-6"
      }
    ]
  ],
  "code": [
    [
      "path",
      {
        "d": "m16 18 6-6-6-6"
      }
    ],
    [
      "path",
      {
        "d": "m8 6-6 6 6 6"
      }
    ]
  ],
  "cpu": [
    [
      "path",
      {
        "d": "M12 20v2"
      }
    ],
    [
      "path",
      {
        "d": "M12 2v2"
      }
    ],
    [
      "path",
      {
        "d": "M17 20v2"
      }
    ],
    [
      "path",
      {
        "d": "M17 2v2"
      }
    ],
    [
      "path",
      {
        "d": "M2 12h2"
      }
    ],
    [
      "path",
      {
        "d": "M2 17h2"
      }
    ],
    [
      "path",
      {
        "d": "M2 7h2"
      }
    ],
    [
      "path",
      {
        "d": "M20 12h2"
      }
    ],
    [
      "path",
      {
        "d": "M20 17h2"
      }
    ],
    [
      "path",
      {
        "d": "M20 7h2"
      }
    ],
    [
      "path",
      {
        "d": "M7 20v2"
      }
    ],
    [
      "path",
      {
        "d": "M7 2v2"
      }
    ],
    [
      "rect",
      {
        "x": "4",
        "y": "4",
        "width": "16",
        "height": "16",
        "rx": "2"
      }
    ],
    [
      "rect",
      {
        "x": "8",
        "y": "8",
        "width": "8",
        "height": "8",
        "rx": "1"
      }
    ]
  ],
  "crosshair": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "10"
      }
    ],
    [
      "line",
      {
        "x1": "22",
        "x2": "18",
        "y1": "12",
        "y2": "12"
      }
    ],
    [
      "line",
      {
        "x1": "6",
        "x2": "2",
        "y1": "12",
        "y2": "12"
      }
    ],
    [
      "line",
      {
        "x1": "12",
        "x2": "12",
        "y1": "6",
        "y2": "2"
      }
    ],
    [
      "line",
      {
        "x1": "12",
        "x2": "12",
        "y1": "22",
        "y2": "18"
      }
    ]
  ],
  "file-code-2": [
    [
      "path",
      {
        "d": "M4 12.15V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-3.35"
      }
    ],
    [
      "path",
      {
        "d": "M14 2v5a1 1 0 0 0 1 1h5"
      }
    ],
    [
      "path",
      {
        "d": "m5 16-3 3 3 3"
      }
    ],
    [
      "path",
      {
        "d": "m9 22 3-3-3-3"
      }
    ]
  ],
  "flame": [
    [
      "path",
      {
        "d": "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"
      }
    ]
  ],
  "folder-git-2": [
    [
      "path",
      {
        "d": "M18 19a5 5 0 0 1-5-5v8"
      }
    ],
    [
      "path",
      {
        "d": "M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5"
      }
    ],
    [
      "circle",
      {
        "cx": "13",
        "cy": "12",
        "r": "2"
      }
    ],
    [
      "circle",
      {
        "cx": "20",
        "cy": "19",
        "r": "2"
      }
    ]
  ],
  "gauge": [
    [
      "path",
      {
        "d": "m12 14 4-4"
      }
    ],
    [
      "path",
      {
        "d": "M3.34 19a10 10 0 1 1 17.32 0"
      }
    ]
  ],
  "git-branch": [
    [
      "path",
      {
        "d": "M15 6a9 9 0 0 0-9 9V3"
      }
    ],
    [
      "circle",
      {
        "cx": "18",
        "cy": "6",
        "r": "3"
      }
    ],
    [
      "circle",
      {
        "cx": "6",
        "cy": "18",
        "r": "3"
      }
    ]
  ],
  "graduation-cap": [
    [
      "path",
      {
        "d": "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"
      }
    ],
    [
      "path",
      {
        "d": "M22 10v6"
      }
    ],
    [
      "path",
      {
        "d": "M6 12.5V16a6 3 0 0 0 12 0v-3.5"
      }
    ]
  ],
  "layers": [
    [
      "path",
      {
        "d": "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"
      }
    ],
    [
      "path",
      {
        "d": "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"
      }
    ],
    [
      "path",
      {
        "d": "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"
      }
    ]
  ],
  "layout": [
    [
      "rect",
      {
        "width": "18",
        "height": "18",
        "x": "3",
        "y": "3",
        "rx": "2"
      }
    ],
    [
      "path",
      {
        "d": "M3 9h18"
      }
    ],
    [
      "path",
      {
        "d": "M9 21V9"
      }
    ]
  ],
  "mail": [
    [
      "path",
      {
        "d": "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"
      }
    ],
    [
      "rect",
      {
        "x": "2",
        "y": "4",
        "width": "20",
        "height": "16",
        "rx": "2"
      }
    ]
  ],
  "map-pin": [
    [
      "path",
      {
        "d": "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "10",
        "r": "3"
      }
    ]
  ],
  "monitor": [
    [
      "rect",
      {
        "width": "20",
        "height": "14",
        "x": "2",
        "y": "3",
        "rx": "2"
      }
    ],
    [
      "line",
      {
        "x1": "8",
        "x2": "16",
        "y1": "21",
        "y2": "21"
      }
    ],
    [
      "line",
      {
        "x1": "12",
        "x2": "12",
        "y1": "17",
        "y2": "21"
      }
    ]
  ],
  "network": [
    [
      "rect",
      {
        "x": "16",
        "y": "16",
        "width": "6",
        "height": "6",
        "rx": "1"
      }
    ],
    [
      "rect",
      {
        "x": "2",
        "y": "16",
        "width": "6",
        "height": "6",
        "rx": "1"
      }
    ],
    [
      "rect",
      {
        "x": "9",
        "y": "2",
        "width": "6",
        "height": "6",
        "rx": "1"
      }
    ],
    [
      "path",
      {
        "d": "M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"
      }
    ],
    [
      "path",
      {
        "d": "M12 12V8"
      }
    ]
  ],
  "search": [
    [
      "path",
      {
        "d": "m21 21-4.34-4.34"
      }
    ],
    [
      "circle",
      {
        "cx": "11",
        "cy": "11",
        "r": "8"
      }
    ]
  ],
  "sigma": [
    [
      "path",
      {
        "d": "M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2"
      }
    ]
  ],
  "tags": [
    [
      "path",
      {
        "d": "M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z"
      }
    ],
    [
      "path",
      {
        "d": "M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193"
      }
    ],
    [
      "circle",
      {
        "cx": "10.5",
        "cy": "6.5",
        "r": ".5",
        "fill": "currentColor"
      }
    ]
  ],
  "terminal": [
    [
      "path",
      {
        "d": "M12 19h8"
      }
    ],
    [
      "path",
      {
        "d": "m4 17 6-6-6-6"
      }
    ]
  ],
  "trending-up": [
    [
      "path",
      {
        "d": "M16 7h6v6"
      }
    ],
    [
      "path",
      {
        "d": "m22 7-8.5 8.5-5-5L2 17"
      }
    ]
  ],
  "trophy": [
    [
      "path",
      {
        "d": "M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"
      }
    ],
    [
      "path",
      {
        "d": "M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"
      }
    ],
    [
      "path",
      {
        "d": "M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"
      }
    ],
    [
      "path",
      {
        "d": "M4 22h16"
      }
    ],
    [
      "path",
      {
        "d": "M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"
      }
    ],
    [
      "path",
      {
        "d": "M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"
      }
    ]
  ]
};

/**
 * Replace every `<i data-lucide="...">` placeholder inside `root` with an
 * accessible inline `<svg>` matching Lucide’s stroke geometry.
 */
export function drawIcons(root = document) {
  const placeholders = root.querySelectorAll('[data-lucide]');
  if (!placeholders.length) return;

  for (const el of placeholders) {
    const name = el.getAttribute('data-lucide');
    const nodes = ICONS[name];
    if (!nodes) continue;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('xmlns', SVG_NS);
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'square');
    svg.setAttribute('stroke-linejoin', 'miter');
    svg.setAttribute('aria-hidden', 'true');

    const existing = el.getAttribute('class');
    svg.setAttribute('class', existing ? `${existing} lucide lucide-${name}` : `lucide lucide-${name}`);

    for (const [tag, attrs] of nodes) {
      const child = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        child.setAttribute(k, String(v));
      }
      svg.appendChild(child);
    }

    el.replaceWith(svg);
  }
}
