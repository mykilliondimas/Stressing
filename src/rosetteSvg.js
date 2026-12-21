const SVG_NS = "http://www.w3.org/2000/svg";
const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const VIEW_W = 820;
const VIEW_H = 542;
const CX = 410;
const CY = 248;
const BASE_RING_R = 92;
const WAFER_R = 108;
const SPECIMEN_R = 126;
const TICK_LABEL_R = 148;

const GAUGE_THEMES = {
    A: { color: "#1b5a7d", wire: "#1d6fa5", border: "#bfd9e8", cardBg: "#f3f9fc" },
    B: { color: "#a6740e", wire: "#c48a10", border: "#ecd89a", cardBg: "#fefaf0" },
    C: { color: "#a32929", wire: "#c23535", border: "#e9c4c4", cardBg: "#fdf4f4" }
};

const STATE_META = {
    tension: { label: "Tension", bg: "#e0f2fe", text: "#0369a1", accent: "#0284c7" },
    compression: { label: "Compression", bg: "#fee2e2", text: "#b91c1c", accent: "#dc2626" },
    zero: { label: "Zero", bg: "#f1f5f9", text: "#475569", accent: "#64748b" }
};

const LAYOUTS = {
    rectangular: {
        title: "Rectangular Rosette Gauge Directions (0° · 45° · 90°)",
        maxTickAngle: 90,
        gauges: [
            { label: "A", angle: 0, card: { x: 612, y: 204 }, leader: "M 572 248 L 612 248", dot: [572, 248] },
            { label: "B", angle: 45, card: { x: 576, y: 58 }, leader: "M 523 135 L 548 102 L 576 102", dot: [523, 135] },
            { label: "C", angle: 90, card: { x: 84, y: 58 }, leader: "M 393 102 L 270 102", dot: [393, 102] }
        ]
    },
    delta: {
        title: "Delta Rosette Gauge Directions (0° · 60° · 120°)",
        maxTickAngle: 120,
        gauges: [
            { label: "A", angle: 0, card: { x: 612, y: 204 }, leader: "M 572 248 L 612 248", dot: [572, 248] },
            { label: "B", angle: 60, card: { x: 568, y: 58 }, leader: "M 490 109 L 522 102 L 568 102", dot: [490, 109] },
            { label: "C", angle: 120, card: { x: 66, y: 58 }, leader: "M 330 109 L 298 102 L 252 102", dot: [330, 109] }
        ]
    }
};

let instanceSeq = 0;
const sceneCache = new WeakMap();
const activeAnimations = new WeakMap();

function el(parent, tag, attrs = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    setAttrs(node, attrs);
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
}

function setAttrs(node, attrs) {
    for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
    }
}

function cleanNumber(raw) {
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
}

function formatMicrostrain(raw, showPlus = true) {
    const v = Math.abs(raw) < 0.005 ? 0 : raw;
    const sign = showPlus && v > 0 ? "+" : "";
    if (Math.abs(v) >= 100000) return `${sign}${v.toExponential(2)} µε`;
    return `${sign}${v.toFixed(2)} µε`;
}

function formatAngle(deg) {
    const v = Math.abs(deg) < 0.005 ? 0 : deg;
    const sign = v > 0 ? "+" : "";
    return `${sign}${v.toFixed(2)}°`;
}

function classifyStrain(raw) {
    const v = Math.abs(raw) < 0.005 ? 0 : raw;
    if (v === 0) return { value: 0, text: "0.00 µε", meta: STATE_META.zero };
    if (v > 0) return { value: v, text: formatMicrostrain(v), meta: STATE_META.tension };
    return { value: v, text: formatMicrostrain(v), meta: STATE_META.compression };
}

export function getRosetteState(type, readings = {}) {
    const normType = String(type).toLowerCase() === "delta" ? "delta" : "rectangular";
    const a = cleanNumber(readings.a);
    const b = cleanNumber(readings.b);
    const c = cleanNumber(readings.c);

    const ex = a;
    let ey;
    let gxy;

    if (normType === "rectangular") {
        ey = c;
        gxy = 2 * b - (a + c);
    } else {
        ey = (2 * (b + c) - a) / 3;
        gxy = (2 * (b - c)) / Math.sqrt(3);
    }

    const eAvg = (ex + ey) / 2;
    const halfDiff = (ex - ey) / 2;
    const halfGamma = gxy / 2;
    const radius = Math.hypot(halfDiff, halfGamma);
    const e1 = eAvg + radius;
    const e2 = eAvg - radius;
    const isIsotropic = radius < 1e-4;
    const thetaP1Rad = isIsotropic ? 0 : 0.5 * Math.atan2(gxy, ex - ey);
    const thetaP1Deg = thetaP1Rad * RAD_TO_DEG;

    return {
        type: normType,
        a, b, c,
        ex, ey, gxy,
        eAvg, halfDiff, halfGamma, radius,
        e1, e2,
        isIsotropic,
        thetaP1Rad,
        thetaP1Deg
    };
}

function buildFoilGridPath(xStart, xEnd, halfH = 7.2, legs = 10) {
    const step = (halfH * 2) / (legs - 1);
    const parts = [`M ${(xEnd + 3).toFixed(2)} ${(-halfH).toFixed(2)}`];

    for (let i = 0; i < legs; i++) {
        const y = (-halfH + i * step).toFixed(2);
        if (i % 2 === 0) {
            parts.push(`L ${xStart.toFixed(2)} ${y}`);
        } else {
            parts.push(`L ${xEnd.toFixed(2)} ${y}`);
        }
        if (i < legs - 1) {
            const nextY = (-halfH + (i + 1) * step).toFixed(2);
            const turnX = i % 2 === 0 ? xStart.toFixed(2) : xEnd.toFixed(2);
            parts.push(`L ${turnX} ${nextY}`);
        }
    }
    parts.push(`L ${(xEnd + 3).toFixed(2)} ${halfH.toFixed(2)}`);
    return parts.join(" ");
}

function buildDeformedEnvelopePath(state, envScale) {
    const pts = [];
    for (let deg = 0; deg < 360; deg += 3) {
        const phi = deg * DEG_TO_RAD;
        const ePhi =
            state.eAvg +
            state.halfDiff * Math.cos(2 * phi) +
            state.halfGamma * Math.sin(2 * phi);
        const r = Math.max(44, Math.min(SPECIMEN_R - 4, BASE_RING_R + ePhi * envScale));
        const px = CX + Math.cos(phi) * r;
        const py = CY - Math.sin(phi) * r;
        pts.push(`${deg === 0 ? "M" : "L"} ${px.toFixed(2)} ${py.toFixed(2)}`);
    }
    pts.push("Z");
    return pts.join(" ");
}

function createDefs(svg, uid) {
    const defs = el(svg, "defs");

    const metal = el(defs, "linearGradient", { id: `${uid}-metal`, x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
    el(metal, "stop", { offset: "0%", "stop-color": "#f6f8fb" });
    el(metal, "stop", { offset: "35%", "stop-color": "#e2e8f0" });
    el(metal, "stop", { offset: "62%", "stop-color": "#f3f6fa" });
    el(metal, "stop", { offset: "100%", "stop-color": "#cfd8e3" });

    const brush = el(defs, "pattern", {
        id: `${uid}-brush`, width: 24, height: 6, patternUnits: "userSpaceOnUse",
        patternTransform: "rotate(-18)"
    });
    el(brush, "line", { x1: 0, y1: 1.5, x2: 24, y2: 1.5, stroke: "#94a3b8", "stroke-width": 0.45, opacity: 0.22 });
    el(brush, "line", { x1: 0, y1: 4.5, x2: 24, y2: 4.5, stroke: "#ffffff", "stroke-width": 0.5, opacity: 0.36 });

    const poly = el(defs, "radialGradient", { id: `${uid}-poly`, cx: "42%", cy: "36%", r: "65%" });
    el(poly, "stop", { offset: "0%", "stop-color": "#fde6a2", "stop-opacity": 0.34 });
    el(poly, "stop", { offset: "70%", "stop-color": "#eab854", "stop-opacity": 0.20 });
    el(poly, "stop", { offset: "100%", "stop-color": "#c58d26", "stop-opacity": 0.26 });

    const copper = el(defs, "linearGradient", { id: `${uid}-copper`, x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
    el(copper, "stop", { offset: "0%", "stop-color": "#e7a955" });
    el(copper, "stop", { offset: "45%", "stop-color": "#c97e2f" });
    el(copper, "stop", { offset: "100%", "stop-color": "#965416" });

    const solder = el(defs, "radialGradient", { id: `${uid}-solder`, cx: "36%", cy: "32%", r: "65%" });
    el(solder, "stop", { offset: "0%", "stop-color": "#ffffff" });
    el(solder, "stop", { offset: "50%", "stop-color": "#cbd5e1" });
    el(solder, "stop", { offset: "100%", "stop-color": "#64748b" });

    const shadow = el(defs, "filter", { id: `${uid}-shadow`, x: "-10%", y: "-10%", width: "120%", height: "130%" });
    el(shadow, "feDropShadow", { dx: 0, dy: 2, stdDeviation: 2.8, "flood-color": "#0f172a", "flood-opacity": 0.07 });
}

function drawAngleArc(parent, radius, angleDeg, color, textLabel, labelR, labelAngleDeg) {
    const rad = angleDeg * DEG_TO_RAD;
    const ex = CX + Math.cos(rad) * radius;
    const ey = CY - Math.sin(rad) * radius;

    el(parent, "path", {
        d: `M ${CX + radius} ${CY} A ${radius} ${radius} 0 0 0 ${ex.toFixed(2)} ${ey.toFixed(2)}`,
        fill: "none", stroke: color, "stroke-width": 1.45, "stroke-opacity": 0.88
    });

    const tx = -Math.sin(rad);
    const ty = -Math.cos(rad);
    const nx = Math.cos(rad);
    const ny = -Math.sin(rad);
    const bx = ex - tx * 5.2;
    const by = ey - ty * 5.2;
    el(parent, "polygon", {
        points: `${ex.toFixed(2)},${ey.toFixed(2)} ${(bx + nx * 2.6).toFixed(2)},${(by + ny * 2.6).toFixed(2)} ${(bx - nx * 2.6).toFixed(2)},${(by - ny * 2.6).toFixed(2)}`,
        fill: color
    });

    const lr = labelAngleDeg * DEG_TO_RAD;
    el(parent, "text", {
        x: (CX + Math.cos(lr) * labelR).toFixed(2),
        y: (CY - Math.sin(lr) * labelR + 3.2).toFixed(2),
        "text-anchor": "middle",
        "font-family": FONT_FAMILY,
        "font-size": 9.8,
        "font-weight": 700,
        fill: color,
        stroke: "#f4f6f9",
        "stroke-width": 3.2,
        "paint-order": "stroke fill"
    }, textLabel);
}

function ensureScene(svg, type, options) {
    const normType = String(type).toLowerCase() === "delta" ? "delta" : "rectangular";
    const key = `${normType}|${Boolean(options.showPrincipal)}|${Boolean(options.showDeformation)}`;
    const cached = sceneCache.get(svg);
    if (cached && cached.key === key) return cached;

    const uid = svg.dataset.rosetteUid || (svg.dataset.rosetteUid = `rsvg-${++instanceSeq}`);
    svg.replaceChildren();
    setAttrs(svg, {
        viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
        preserveAspectRatio: "xMidYMid meet",
        role: "img"
    });
    svg.style.display = "block";
    svg.style.width = "100%";
    svg.style.height = "auto";

    createDefs(svg, uid);
    const layout = LAYOUTS[normType];
    const activeSet = new Set(layout.gauges.map((g) => g.angle));

    el(svg, "text", {
        x: CX, y: 31,
        "text-anchor": "middle",
        "font-family": FONT_FAMILY,
        "font-size": 21,
        "font-weight": 700,
        fill: "#0b2833"
    }, layout.title);

    el(svg, "circle", { cx: CX, cy: CY + 3, r: SPECIMEN_R + 1, fill: "#0f172a", opacity: 0.08 });
    el(svg, "circle", {
        cx: CX, cy: CY, r: SPECIMEN_R,
        fill: `url(#${uid}-metal)`, stroke: "#94a3b8", "stroke-width": 1.35
    });
    el(svg, "circle", { cx: CX, cy: CY, r: SPECIMEN_R - 1, fill: `url(#${uid}-brush)` });
    el(svg, "circle", {
        cx: CX, cy: CY, r: SPECIMEN_R - 1.5,
        fill: "none", stroke: "#ffffff", "stroke-width": 1, opacity: 0.65
    });

    const gridGroup = el(svg, "g");
    for (let deg = 0; deg < 360; deg += 15) {
        const rad = deg * DEG_TO_RAD;
        const isMajor = deg % 90 === 0;
        el(gridGroup, "line", {
            x1: CX, y1: CY,
            x2: (CX + Math.cos(rad) * SPECIMEN_R).toFixed(2),
            y2: (CY - Math.sin(rad) * SPECIMEN_R).toFixed(2),
            stroke: isMajor ? "#64748b" : "#94a3b8",
            "stroke-width": isMajor ? 0.95 : 0.65,
            opacity: isMajor ? 0.48 : 0.25,
            ...(isMajor ? { "stroke-dasharray": "4 4" } : {})
        });
    }

    el(svg, "circle", {
        cx: CX, cy: CY, r: WAFER_R,
        fill: `url(#${uid}-poly)`,
        stroke: "#b8821d",
        "stroke-width": 1.05,
        "stroke-opacity": 0.48
    });
    for (const deg of [0, 90, 180, 270]) {
        const fg = el(svg, "g", { transform: `translate(${CX} ${CY}) rotate(${-deg})` });
        el(fg, "polygon", {
            points: `${WAFER_R - 1},0 ${WAFER_R - 7},-3.2 ${WAFER_R - 7},3.2`,
            fill: "#334155", opacity: 0.68
        });
    }

    for (let deg = 0; deg <= layout.maxTickAngle; deg += 15) {
        const rad = deg * DEG_TO_RAD;
        const isActive = activeSet.has(deg);
        el(svg, "text", {
            x: (CX + Math.cos(rad) * TICK_LABEL_R).toFixed(2),
            y: (CY - Math.sin(rad) * TICK_LABEL_R + 3.8).toFixed(2),
            "text-anchor": "middle",
            "font-family": FONT_FAMILY,
            "font-size": isActive ? 11.5 : 9.8,
            "font-weight": isActive ? 700 : 500,
            fill: isActive ? "#0f172a" : "#64748b",
            stroke: "#ffffff",
            "stroke-width": 3,
            "paint-order": "stroke fill"
        }, `${deg}°`);
    }

    let envelopePath = null;
    if (options.showDeformation) {
        el(svg, "circle", {
            cx: CX, cy: CY, r: BASE_RING_R,
            fill: "none", stroke: "#334155", "stroke-width": 1.15,
            "stroke-dasharray": "4 3", opacity: 0.48
        });
        envelopePath = el(svg, "path", {
            fill: "#0f766e", "fill-opacity": 0.09,
            stroke: "#0f766e", "stroke-width": 2.0, "stroke-linejoin": "round"
        });
    }

    let principalRefs = null;
    if (options.showPrincipal) {
        const pg = el(svg, "g");
        const e1Line = el(pg, "line", {
            stroke: "#047857", "stroke-width": 1.5, "stroke-dasharray": "5 3", opacity: 0.85
        });
        const e2Line = el(pg, "line", {
            stroke: "#6d28d9", "stroke-width": 1.5, "stroke-dasharray": "5 3", opacity: 0.85
        });
        const e1Tag = el(pg, "text", {
            "text-anchor": "middle", "font-family": FONT_FAMILY, "font-size": 9.8, "font-weight": 800,
            fill: "#047857", stroke: "#ffffff", "stroke-width": 3.4, "paint-order": "stroke fill"
        }, "ε₁");
        const e2Tag = el(pg, "text", {
            "text-anchor": "middle", "font-family": FONT_FAMILY, "font-size": 9.8, "font-weight": 800,
            fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 3.4, "paint-order": "stroke fill"
        }, "ε₂");
        principalRefs = { group: pg, e1Line, e2Line, e1Tag, e2Tag };
    }

    drawAngleArc(svg, 31, layout.gauges[1].angle, GAUGE_THEMES.A.color, `${layout.gauges[1].angle}°`, 31, layout.gauges[1].angle / 2);
    drawAngleArc(
        svg, 21, layout.gauges[2].angle, GAUGE_THEMES.C.color,
        `θ = ${layout.gauges[2].angle}°`, 28,
        normType === "rectangular" ? 68 : 92
    );

    const leaderGroup = el(svg, "g");
    layout.gauges.forEach((g) => {
        const theme = GAUGE_THEMES[g.label];
        el(leaderGroup, "path", {
            d: g.leader, fill: "none", stroke: theme.border, "stroke-width": 1.5
        });
        el(leaderGroup, "circle", { cx: g.dot[0], cy: g.dot[1], r: 3, fill: theme.color });
    });

    const gaugeRefs = {};
    const sumY = 428;
    const sumW = 248;
    const sumGap = 14;

    layout.gauges.forEach((g, idx) => {
        const theme = GAUGE_THEMES[g.label];
        const gg = el(svg, "g", { transform: `translate(${CX} ${CY}) rotate(${-g.angle})` });

        el(gg, "line", { x1: 11, y1: 0, x2: 128, y2: 0, stroke: theme.color, "stroke-width": 2.4, opacity: 0.72 });
        el(gg, "polygon", { points: "137,0 125,-5.8 125,5.8", fill: theme.color });

        const padBg = el(gg, "rect", {
            x: 44, y: -11.5, width: 47, height: 23, rx: 2.6,
            fill: "#f8dda0", "fill-opacity": 0.78, stroke: theme.color, "stroke-width": 1.2
        });
        const padTint = el(gg, "rect", {
            x: 44.6, y: -10.9, width: 45.8, height: 21.8, rx: 2,
            fill: STATE_META.zero.accent, "fill-opacity": 0
        });

        const endBarL = el(gg, "rect", { x: 54.4, y: -7.9, width: 1.4, height: 15.8, rx: 0.3, fill: "#334155", opacity: 0.65 });
        const endBarR = el(gg, "rect", { x: 81.2, y: -7.9, width: 1.4, height: 15.8, rx: 0.3, fill: "#334155", opacity: 0.65 });
        const gridPath = el(gg, "path", {
            fill: "none", stroke: "#1f2937", "stroke-width": 1.15,
            "stroke-linecap": "round", "stroke-linejoin": "round"
        });

        const tabTop = el(gg, "rect", { x: 84, y: -8.6, width: 6.4, height: 5.2, rx: 0.8, fill: `url(#${uid}-copper)`, stroke: "#78350f", "stroke-width": 0.45 });
        const tabBot = el(gg, "rect", { x: 84, y: 3.4, width: 6.4, height: 5.2, rx: 0.8, fill: `url(#${uid}-copper)`, stroke: "#78350f", "stroke-width": 0.45 });
        const solTop = el(gg, "ellipse", { cx: 87.2, cy: -6, rx: 2.1, ry: 1.8, fill: `url(#${uid}-solder)` });
        const solBot = el(gg, "ellipse", { cx: 87.2, cy: 6, rx: 2.1, ry: 1.8, fill: `url(#${uid}-solder)` });

        const wireShadowTop = el(gg, "path", { fill: "none", stroke: "#0f172a", "stroke-width": 1.8, opacity: 0.14 });
        const wireTop = el(gg, "path", { fill: "none", stroke: theme.wire, "stroke-width": 1.15, "stroke-linecap": "round" });
        const wireShadowBot = el(gg, "path", { fill: "none", stroke: "#0f172a", "stroke-width": 1.8, opacity: 0.14 });
        const wireBot = el(gg, "path", { fill: "none", stroke: "#f8fafc", "stroke-width": 1.15, "stroke-linecap": "round" });
        const wireBotOutline = el(gg, "path", { fill: "none", stroke: "#64748b", "stroke-width": 1.65, "stroke-linecap": "round", opacity: 0.45 });
        el(gg, "circle", { cx: 106, cy: -3.2, r: 1.6, fill: "#475569" });
        el(gg, "circle", { cx: 106, cy: 3.2, r: 1.6, fill: "#475569" });

        const badgeG = el(gg, "g", { transform: `translate(49.2 0) rotate(${g.angle})` });
        el(badgeG, "circle", { cx: 0, cy: 0, r: 4.9, fill: "#ffffff", "fill-opacity": 0.9, stroke: theme.color, "stroke-width": 0.9 });
        el(badgeG, "text", {
            x: 0, y: 2.7, "text-anchor": "middle", "font-family": FONT_FAMILY,
            "font-size": 7.6, "font-weight": 800, fill: theme.color
        }, g.label);

        const chevron1 = el(gg, "path", { fill: "none", "stroke-width": 2.1, "stroke-linecap": "round", "stroke-linejoin": "round" });
        const chevron2 = el(gg, "path", { fill: "none", "stroke-width": 2.1, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.72 });
        const liveDot = el(gg, "circle", { cy: 0, r: 3.9, stroke: "#ffffff", "stroke-width": 1.3 });

        const cxCard = g.card.x;
        const cyCard = g.card.y;
        const cw = 186;
        const ch = 88;
        const cg = el(svg, "g", { filter: `url(#${uid}-shadow)` });
        el(cg, "rect", { x: cxCard, y: cyCard, width: cw, height: ch, rx: 9, fill: "#ffffff", stroke: theme.border, "stroke-width": 1.3 });
        el(cg, "path", {
            d: `M ${cxCard + 9} ${cyCard} H ${cxCard + cw - 9} A 9 9 0 0 1 ${cxCard + cw} ${cyCard + 9} V ${cyCard + 28} H ${cxCard} V ${cyCard + 9} A 9 9 0 0 1 ${cxCard + 9} ${cyCard} Z`,
            fill: theme.cardBg
        });
        el(cg, "text", {
            x: cxCard + 13, y: cyCard + 19,
            "font-family": FONT_FAMILY, "font-size": 12.6, "font-weight": 700, fill: theme.color
        }, `Gauge ${g.label} · ${g.angle}°`);
        const cardValue = el(cg, "text", {
            x: cxCard + 13, y: cyCard + 48,
            "font-family": FONT_FAMILY, "font-size": 16, "font-weight": 700, fill: "#0f172a"
        });
        const cardPillBg = el(cg, "rect", { x: cxCard + 13, y: cyCard + 59, height: 18, rx: 9 });
        const cardPillTxt = el(cg, "text", {
            y: cyCard + 71.5, "text-anchor": "middle", "font-family": FONT_FAMILY, "font-size": 10.2, "font-weight": 700
        });
        const cardPct = el(cg, "text", {
            x: cxCard + cw - 13, y: cyCard + 71.5, "text-anchor": "end",
            "font-family": FONT_FAMILY, "font-size": 9.8, "font-weight": 600, fill: "#64748b"
        });

        const sx = 24 + idx * (sumW + sumGap);
        const sg = el(svg, "g");
        el(sg, "rect", { x: sx, y: sumY, width: sumW, height: 68, rx: 7, fill: theme.cardBg, stroke: theme.border, "stroke-width": 1.2 });
        el(sg, "path", {
            d: `M ${sx + 7} ${sumY} A 7 7 0 0 0 ${sx} ${sumY + 7} V ${sumY + 61} A 7 7 0 0 0 ${sx + 7} ${sumY + 68} Z`,
            fill: theme.color
        });
        el(sg, "text", {
            x: sx + 15, y: sumY + 23,
            "font-family": FONT_FAMILY, "font-size": 12.8, "font-weight": 700, fill: "#1e293b"
        }, `Gauge ${g.label} (${g.angle}°)`);
        const sumValue = el(sg, "text", {
            x: sx + sumW - 13, y: sumY + 23, "text-anchor": "end",
            "font-family": FONT_FAMILY, "font-size": 13.4, "font-weight": 700, fill: theme.color
        });
        const sumSub = el(sg, "text", {
            x: sx + 15, y: sumY + 39,
            "font-family": FONT_FAMILY, "font-size": 10.6, "font-weight": 500, fill: "#475569"
        });
        const barX = sx + 15;
        const barW = sumW - 28;
        const barMid = barX + barW / 2;
        el(sg, "rect", { x: barX, y: sumY + 50, width: barW, height: 6, rx: 3, fill: "#e2e8f0" });
        const sumBar = el(sg, "rect", { y: sumY + 50, height: 6, rx: 3 });
        el(sg, "line", { x1: barMid, y1: sumY + 47.5, x2: barMid, y2: sumY + 58.5, stroke: "#475569", "stroke-width": 1.2 });

        gaugeRefs[g.label.toLowerCase()] = {
            meta: g,
            theme,
            padBg, padTint, endBarL, endBarR, gridPath,
            tabTop, tabBot, solTop, solBot,
            wireShadowTop, wireTop, wireShadowBot, wireBotOutline, wireBot,
            chevron1, chevron2, liveDot,
            cardValue, cardPillBg, cardPillTxt, cardPct,
            sumValue, sumSub, sumBar, barMid, barHalfW: barW / 2
        };
    });

    const pcX = 24;
    const pcY = 192;
    const pcW = 212;
    const pcH = 122;
    const pcG = el(svg, "g", { filter: `url(#${uid}-shadow)` });
    el(pcG, "rect", { x: pcX, y: pcY, width: pcW, height: pcH, rx: 9, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 1.2 });
    el(pcG, "text", {
        x: pcX + 12, y: pcY + 19,
        "font-family": FONT_FAMILY, "font-size": 10.2, "font-weight": 700, fill: "#475569", "letter-spacing": "0.04em"
    }, "PRINCIPAL STRAIN STATE");
    el(pcG, "line", { x1: pcX + 12, y1: pcY + 26, x2: pcX + pcW - 12, y2: pcY + 26, stroke: "#e2e8f0", "stroke-width": 1 });

    el(pcG, "circle", { cx: pcX + 17, cy: pcY + 40, r: 3.4, fill: "#047857" });
    el(pcG, "text", { x: pcX + 25, y: pcY + 43.5, "font-family": FONT_FAMILY, "font-size": 10.8, "font-weight": 600, fill: "#334155" }, "ε₁ (max)");
    const pE1 = el(pcG, "text", { x: pcX + pcW - 12, y: pcY + 43.5, "text-anchor": "end", "font-family": FONT_FAMILY, "font-size": 11.2, "font-weight": 700, fill: "#047857" });

    el(pcG, "circle", { cx: pcX + 17, cy: pcY + 58, r: 3.4, fill: "#6d28d9" });
    el(pcG, "text", { x: pcX + 25, y: pcY + 61.5, "font-family": FONT_FAMILY, "font-size": 10.8, "font-weight": 600, fill: "#334155" }, "ε₂ (min)");
    const pE2 = el(pcG, "text", { x: pcX + pcW - 12, y: pcY + 61.5, "text-anchor": "end", "font-family": FONT_FAMILY, "font-size": 11.2, "font-weight": 700, fill: "#6d28d9" });

    el(pcG, "text", { x: pcX + 12, y: pcY + 79, "font-family": FONT_FAMILY, "font-size": 10.6, "font-weight": 600, fill: "#475569" }, "θₚ₁ / γₓᵧ");
    const pAngleGamma = el(pcG, "text", { x: pcX + pcW - 12, y: pcY + 79, "text-anchor": "end", "font-family": FONT_FAMILY, "font-size": 10.4, "font-weight": 700, fill: "#0f172a" });

    el(pcG, "line", { x1: pcX + 12, y1: pcY + 89, x2: pcX + pcW - 12, y2: pcY + 89, stroke: "#e2e8f0", "stroke-width": 1 });
    el(pcG, "line", { x1: pcX + 12, y1: pcY + 104, x2: pcX + 29, y2: pcY + 104, stroke: "#334155", "stroke-width": 1.3, "stroke-dasharray": "3 2" });
    el(pcG, "text", { x: pcX + 33, y: pcY + 107.5, "font-family": FONT_FAMILY, "font-size": 9.4, fill: "#64748b" }, "Unstrained");
    el(pcG, "line", { x1: pcX + 94, y1: pcY + 104, x2: pcX + 111, y2: pcY + 104, stroke: "#0f766e", "stroke-width": 2 });
    const pScale = el(pcG, "text", { x: pcX + 115, y: pcY + 107.5, "font-family": FONT_FAMILY, "font-size": 9.4, "font-weight": 600, fill: "#0f766e" });

    el(svg, "circle", { cx: CX, cy: CY, r: 12, fill: "#ffffff", "fill-opacity": 0.92 });
    el(svg, "circle", { cx: CX, cy: CY, r: 8.6, fill: "#ffffff", stroke: "#1e293b", "stroke-width": 3.1 });
    el(svg, "line", { x1: CX - 5, y1: CY, x2: CX + 5, y2: CY, stroke: "#64748b", "stroke-width": 0.8 });
    el(svg, "line", { x1: CX, y1: CY - 5, x2: CX, y2: CY + 5, stroke: "#64748b", "stroke-width": 0.8 });
    el(svg, "circle", { cx: CX, cy: CY, r: 2.5, fill: "#0b2833" });

    el(svg, "text", {
        x: CX, y: CY + 23.5, "text-anchor": "middle", "font-family": FONT_FAMILY,
        "font-size": 9.8, "font-weight": 700, fill: "#1e293b",
        stroke: "#f4f6f9", "stroke-width": 3.4, "paint-order": "stroke fill"
    }, "Center Node");

    el(svg, "text", {
        x: CX, y: 522, "text-anchor": "middle", "font-family": FONT_FAMILY, "font-size": 11.4, fill: "#52606d"
    }, "Gauge lines show measurement directions; deformation ring & foil grids are visually exaggerated. Sign convention: (+) Tension, (−) Compression.");

    const scene = {
        key,
        normType,
        layout,
        envelopePath,
        principalRefs,
        gaugeRefs,
        pE1, pE2, pAngleGamma, pScale
    };
    sceneCache.set(svg, scene);
    return scene;
}

function applyState(svg, scene, state, options) {
    const maxGaugeAbs = Math.max(Math.abs(state.a), Math.abs(state.b), Math.abs(state.c));
    const maxPrincipalAbs = Math.max(Math.abs(state.e1), Math.abs(state.e2));

    const maxEnvDisp = 18 * Math.tanh(maxPrincipalAbs / 850);
    const envScale = maxPrincipalAbs > 1e-4 ? maxEnvDisp / maxPrincipalAbs : 0;
    const maxFoilDisp = 8.5 * Math.tanh(maxGaugeAbs / 850);
    const foilScale = maxGaugeAbs > 1e-4 ? maxFoilDisp / maxGaugeAbs : 0;

    const magnification = envScale > 0 ? Math.round((envScale * 1e6) / BASE_RING_R) : 0;

    if (scene.envelopePath) {
        const envColor = state.e2 >= 0 && state.e1 > 0
            ? "#0284c7"
            : state.e1 <= 0 && state.e2 < 0
                ? "#dc2626"
                : maxPrincipalAbs < 1e-4
                    ? "#64748b"
                    : "#0f766e";
        setAttrs(scene.envelopePath, {
            d: buildDeformedEnvelopePath(state, envScale),
            stroke: envColor,
            fill: envColor,
            "fill-opacity": maxPrincipalAbs < 1e-4 ? 0.03 : 0.09
        });
    }

    if (scene.principalRefs) {
        const { group, e1Line, e2Line, e1Tag, e2Tag } = scene.principalRefs;
        if (state.isIsotropic) {
            group.setAttribute("opacity", "0");
        } else {
            group.setAttribute("opacity", "1");
            const r1 = Math.max(54, Math.min(SPECIMEN_R - 8, BASE_RING_R + state.e1 * envScale));
            const r2 = Math.max(54, Math.min(SPECIMEN_R - 8, BASE_RING_R + state.e2 * envScale));
            const th1 = state.thetaP1Rad;
            const th2 = th1 + Math.PI / 2;

            const c1 = Math.cos(th1), s1 = Math.sin(th1);
            const c2 = Math.cos(th2), s2 = Math.sin(th2);
            setAttrs(e1Line, {
                x1: (CX - c1 * r1).toFixed(2), y1: (CY + s1 * r1).toFixed(2),
                x2: (CX + c1 * r1).toFixed(2), y2: (CY - s1 * r1).toFixed(2)
            });
            setAttrs(e2Line, {
                x1: (CX - c2 * r2).toFixed(2), y1: (CY + s2 * r2).toFixed(2),
                x2: (CX + c2 * r2).toFixed(2), y2: (CY - s2 * r2).toFixed(2)
            });

            const t1x = CX - c1 * (r1 + 8.5);
            const t1y = CY + s1 * (r1 + 8.5) + 3.2;
            const t2x = CX - c2 * (r2 + 8.5);
            const t2y = CY + s2 * (r2 + 8.5) + 3.2;
            setAttrs(e1Tag, { x: t1x.toFixed(2), y: t1y.toFixed(2) });
            setAttrs(e2Tag, { x: t2x.toFixed(2), y: t2y.toFixed(2) });
        }
    }

    scene.layout.gauges.forEach((g) => {
        const k = g.label.toLowerCase();
        const ref = scene.gaugeRefs[k];
        const info = classifyStrain(state[k]);
        const ratio = maxGaugeAbs > 1e-4 ? info.value / maxGaugeAbs : 0;
        const dL = info.value * foilScale;
        const gridEnd = 81.5 + dL;
        const tabX = 84 + dL;
        const solX = 87.2 + dL;

        setAttrs(ref.padBg, { width: (47 + dL).toFixed(2) });
        setAttrs(ref.padTint, {
            width: (45.8 + dL).toFixed(2),
            fill: info.meta.accent,
            "fill-opacity": (Math.abs(ratio) * 0.24).toFixed(3)
        });
        setAttrs(ref.endBarR, { x: (gridEnd - 0.3).toFixed(2) });
        setAttrs(ref.gridPath, { d: buildFoilGridPath(55.2, gridEnd) });

        setAttrs(ref.tabTop, { x: tabX.toFixed(2) });
        setAttrs(ref.tabBot, { x: tabX.toFixed(2) });
        setAttrs(ref.solTop, { cx: solX.toFixed(2) });
        setAttrs(ref.solBot, { cx: solX.toFixed(2) });

        const wt = `M ${solX.toFixed(2)} -6 C ${(solX + 6).toFixed(2)} -6.5, 100 -3.4, 106 -3.2`;
        const wb = `M ${solX.toFixed(2)} 6 C ${(solX + 6).toFixed(2)} 6.5, 100 3.4, 106 3.2`;
        ref.wireShadowTop.setAttribute("d", wt);
        ref.wireTop.setAttribute("d", wt);
        ref.wireShadowBot.setAttribute("d", wb);
        ref.wireBotOutline.setAttribute("d", wb);
        ref.wireBot.setAttribute("d", wb);

        if (info.value === 0) {
            ref.chevron1.setAttribute("d", "");
            ref.chevron2.setAttribute("d", "");
        } else if (info.value > 0) {
            setAttrs(ref.chevron1, { d: "M 111 -4.2 L 115.2 0 L 111 4.2", stroke: STATE_META.tension.accent });
            setAttrs(ref.chevron2, { d: "M 116.5 -4.2 L 120.7 0 L 116.5 4.2", stroke: STATE_META.tension.accent });
        } else {
            setAttrs(ref.chevron1, { d: "M 116.2 -4.2 L 112 0 L 116.2 4.2", stroke: STATE_META.compression.accent });
            setAttrs(ref.chevron2, { d: "M 121.7 -4.2 L 117.5 0 L 121.7 4.2", stroke: STATE_META.compression.accent });
        }

        const envR = Math.max(44, Math.min(SPECIMEN_R - 4, BASE_RING_R + info.value * envScale));
        setAttrs(ref.liveDot, { cx: envR.toFixed(2), fill: info.meta.accent });

        const valSize = info.text.length > 13 ? 13 : info.text.length > 11 ? 14.5 : 16;
        ref.cardValue.textContent = info.text;
        ref.cardValue.setAttribute("font-size", String(valSize));

        const pillW = info.meta.label === "Compression" ? 86 : info.meta.label === "Tension" ? 60 : 44;
        setAttrs(ref.cardPillBg, { width: pillW, fill: info.meta.bg });
        setAttrs(ref.cardPillTxt, { x: g.card.x + 13 + pillW / 2, fill: info.meta.text });
        ref.cardPillTxt.textContent = info.meta.label;

        const pct = maxGaugeAbs > 1e-4 ? Math.round(Math.abs(ratio) * 100) : 0;
        ref.cardPct.textContent = info.value === 0 ? "0% peak" : `${pct}% peak`;

        const sumValSize = info.text.length > 13 ? 11 : info.text.length > 11 ? 12.2 : 13.4;
        ref.sumValue.textContent = info.text;
        ref.sumValue.setAttribute("font-size", String(sumValSize));
        ref.sumSub.textContent = `Normal Strain: ${info.meta.label}`;

        const bw = Math.abs(ratio) * ref.barHalfW;
        setAttrs(ref.sumBar, {
            x: (info.value >= 0 ? ref.barMid : ref.barMid - bw).toFixed(2),
            width: bw.toFixed(2),
            fill: info.meta.accent
        });
    });

    scene.pE1.textContent = formatMicrostrain(state.e1);
    scene.pE2.textContent = formatMicrostrain(state.e2);
    scene.pAngleGamma.textContent = state.isIsotropic
        ? `Isotropic · ${formatMicrostrain(state.gxy)}`
        : `${formatAngle(state.thetaP1Deg)} · ${formatMicrostrain(state.gxy, false).replace(" µε", "")} µε`;
    scene.pScale.textContent = magnification > 0 ? `Def. (${magnification}×)` : "Def. (0 µε)";

    svg.setAttribute(
        "aria-label",
        `${scene.layout.title}. ` +
        `Gauge A: ${formatMicrostrain(state.a)}, Gauge B: ${formatMicrostrain(state.b)}, Gauge C: ${formatMicrostrain(state.c)}. ` +
        `Principal strains: ε1=${formatMicrostrain(state.e1)}, ε2=${formatMicrostrain(state.e2)}.`
    );
}

export function drawRosette(svg, type, readings = {}, options = {}) {
    if (!svg) return null;
    const opts = {
        showPrincipal: options.showPrincipal !== false,
        showDeformation: options.showDeformation !== false,
        animate: Boolean(options.animate)
    };

    const scene = ensureScene(svg, type, opts);
    const targetReadings = {
        a: cleanNumber(readings.a),
        b: cleanNumber(readings.b),
        c: cleanNumber(readings.c)
    };

    const prevAnim = activeAnimations.get(svg);
    if (prevAnim) {
        cancelAnimationFrame(prevAnim.rafId);
        activeAnimations.delete(svg);
    }

    const prevReadings = scene.lastReadings;
    const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (!opts.animate || !prevReadings || prefersReduced || scene.lastType !== scene.normType) {
        const state = getRosetteState(scene.normType, targetReadings);
        applyState(svg, scene, state, opts);
        scene.lastReadings = targetReadings;
        scene.lastType = scene.normType;
        return state;
    }

    const duration = 220;
    const startTime = performance.now();
    const startVals = { ...prevReadings };

    const step = (now) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const interp = {
            a: startVals.a + (targetReadings.a - startVals.a) * eased,
            b: startVals.b + (targetReadings.b - startVals.b) * eased,
            c: startVals.c + (targetReadings.c - startVals.c) * eased
        };
        applyState(svg, scene, getRosetteState(scene.normType, interp), opts);
        scene.lastReadings = interp;

        if (t < 1) {
            const rafId = requestAnimationFrame(step);
            activeAnimations.set(svg, { rafId });
        } else {
            activeAnimations.delete(svg);
            scene.lastReadings = targetReadings;
        }
    };

    scene.lastType = scene.normType;
    const rafId = requestAnimationFrame(step);
    activeAnimations.set(svg, { rafId });
    return getRosetteState(scene.normType, targetReadings);
}

export function bindRosetteInputs({ svg, typeControl, inputA, inputB, inputC, options = {}, onChange }) {
    let pendingRaf = null;
    const readType = () => (typeof typeControl === "function" ? typeControl() : typeControl?.value || "rectangular");
    const readVals = () => ({
        a: cleanNumber(inputA?.value),
        b: cleanNumber(inputB?.value),
        c: cleanNumber(inputC?.value)
    });

    const render = (animate = false) => {
        const state = drawRosette(svg, readType(), readVals(), { ...options, animate });
        if (typeof onChange === "function" && state) onChange(state);
    };

    const scheduleRender = () => {
        if (pendingRaf !== null) return;
        pendingRaf = requestAnimationFrame(() => {
            pendingRaf = null;
            render(false);
        });
    };

    const onTypeChange = () => render(true);
    const controls = [inputA, inputB, inputC].filter(Boolean);
    controls.forEach((ctrl) => {
        ctrl.addEventListener("input", scheduleRender);
        ctrl.addEventListener("change", scheduleRender);
    });
    if (typeControl && typeof typeControl !== "function") {
        typeControl.addEventListener("change", onTypeChange);
    }

    render(false);

    return function unbind() {
        if (pendingRaf !== null) cancelAnimationFrame(pendingRaf);
        controls.forEach((ctrl) => {
            ctrl.removeEventListener("input", scheduleRender);
            ctrl.removeEventListener("change", scheduleRender);
        });
        if (typeControl && typeof typeControl !== "function") {
            typeControl.removeEventListener("change", onTypeChange);
        }
    };
}
