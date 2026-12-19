//=============================================================================
// Rokudo_CharaMaker.js  — 로쿠도무라 주인공 외형 만들기
//=============================================================================
/*:
 * @target MZ
 * @plugindesc [로쿠도무라] 맵 위에 외형 창을 띄워 앞머리·뒷머리·머리색·피부색을 고릅니다. 캐릭터 배율·이동 속도도 조절합니다.
 * @author Claude
 *
 * @param charScale
 * @text 캐릭터 배율
 * @desc 맵 위 캐릭터 기본 배율. 맵마다 다르게 하려면 맵 속성의 메모에 <캐릭터배율:1.5> 처럼 적으세요. !로 시작하는 물건 그림은 그대로.
 * @type number
 * @decimals 1
 * @min 1
 * @max 3
 * @default 1.5
 *
 * @param speedBonus
 * @text 이동 속도 보정
 * @desc 플레이어 걷기 속도에 더할 값. 0이면 쯔꾸르 기본, 0.5면 조금 빠르게, 1이면 대시 속도로 걷기.
 * @type number
 * @decimals 1
 * @min 0
 * @max 2
 * @default 0.5
 *
 * @command open
 * @text 외형 만들기 열기
 * @desc 외형 만들기 화면을 엽니다. 결정하면 지정한 액터의 보행 그래픽이 바뀝니다.
 *
 * @arg actorId
 * @text 액터
 * @type actor
 * @default 1
 *
 * @help
 * img/characters/rcm/ 폴더의 부품을 겹쳐 주인공 보행 그래픽을 만듭니다.
 * 플러그인 명령 "외형 만들기 열기"로 화면을 엽니다.
 * 배포할 때 "미사용 파일 제외"와 "이미지 암호화"는 끄세요.
 */
(() => {
"use strict";
// ---- core: 부품 합성 + 색 바꾸기 ----
const RCM = {};
RCM.META = {"lists": {"F": {"front": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"], "rear": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"]}, "M": {"front": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17"], "rear": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"]}}, "exists": {"F": {"F": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"], "R1": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"], "R2": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"]}, "M": {"F": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17"], "R1": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"], "R2": ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"]}}};
RCM.HAIR_KEY = [252, 203, 10];
RCM.SKIN_KEY = [249, 193, 157];
RCM.HAIR_SW = [["흑발","#2a2630"],["흑갈색","#3d2a22"],["밤색","#5a2e22"],["갈색","#7a4e2c"],["밀색","#b08a56"],["금발","#d8b45a"],
  ["애쉬","#8e8a86"],["은발","#c8ccd8"],["백발","#ecebee"],["적발","#a8302c"],["와인","#5c1a28"],["주황","#c8642c"],
  ["남색","#24345c"],["청색","#3a5a9a"],["하늘","#7aa4d0"],["흑녹","#2c3e38"],["녹색","#4a7a52"],["보라","#5a3a6e"],["분홍","#d88ca0"]];
RCM.SKIN_SW = [["창백","#f6e2dc"],["밝음","#ffe0c8"],["기본","#f9c19d"],["살구","#f0b48c"],["구릿빛","#d49870"],["갈색","#a86e48"],["짙음","#6e4630"]];
RCM.hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
RCM.near = (d, i, k) => Math.abs(d[i] - k[0]) <= 8 && Math.abs(d[i + 1] - k[1]) <= 8 && Math.abs(d[i + 2] - k[2]) <= 8;
RCM.lerp = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
RCM.hairRamp = (c, t) => {
    const dark = c.map(v => v * 0.22), light = c.map(v => v + (255 - v) * 0.5), knee = 0.6;
    return t < knee ? RCM.lerp(dark, c, t / knee) : RCM.lerp(c, light, (t - knee) / (1 - knee));
};
RCM.canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
RCM._imgs = {};
RCM.loader = null; // name => Promise<image>
RCM.load = name => RCM._imgs[name] || (RCM._imgs[name] = RCM.loader(name));
RCM._layers = {};
RCM.layer = (name, mode, hex) => {
    const key = name + "|" + mode + "|" + hex;
    if (RCM._layers[key]) return RCM._layers[key];
    const p = (mode ? Promise.all([RCM.load(name), RCM.load(name + "_c")]) : Promise.all([RCM.load(name)])).then(([img, map]) => {
        const cv = RCM.canvas(144, 192), ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0);
        if (!mode) return cv;
        const mc = RCM.canvas(144, 192).getContext("2d"); mc.drawImage(map, 0, 0);
        const id = ctx.getImageData(0, 0, 144, 192), p = id.data, m = mc.getImageData(0, 0, 144, 192).data;
        const c = RCM.hex2rgb(hex);
        const key = mode === "hair" ? RCM.HAIR_KEY : RCM.SKIN_KEY;
        if (mode === "hair") {
            let lo = 999, hi = -1; const lum = i => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
            for (let i = 0; i < p.length; i += 4) if (p[i + 3] && m[i + 3] && RCM.near(m, i, key)) { const l = lum(i); if (l < lo) lo = l; if (l > hi) hi = l; }
            for (let i = 0; i < p.length; i += 4) if (p[i + 3] && m[i + 3] && RCM.near(m, i, key)) {
                const r = RCM.hairRamp(c, (lum(i) - lo) / Math.max(1, hi - lo)); p[i] = r[0]; p[i + 1] = r[1]; p[i + 2] = r[2];
            }
            // 머리 장식(머리띠·끈)은 검붉은색으로
            const A = [184, 146, 197], ac = [138, 28, 38];
            for (let i = 0; i < p.length; i += 4) if (p[i + 3] && m[i + 3] && RCM.near(m, i, A)) {
                const r = RCM.hairRamp(ac, Math.min(1, lum(i) / 230)); p[i] = r[0]; p[i + 1] = r[1]; p[i + 2] = r[2];
            }
        } else {
            const b = RCM.SKIN_KEY;
            for (let i = 0; i < p.length; i += 4) if (p[i + 3] && m[i + 3] && RCM.near(m, i, key)) {
                for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, Math.round(p[i + k] * c[k] / b[k]));
            }
        }
        ctx.putImageData(id, 0, 0);
        return cv;
    });
    return (RCM._layers[key] = p);
};
// state: {sex, f, r, hair, skin}
RCM.compose = st => {
    const ex = RCM.META.exists[st.sex], S = st.sex, L = [];
    // 뒷머리2는 몸 위에 그려야 정수리·옆통수가 안 비침
    L.push(RCM.layer("body_" + S, "skin", st.skin));
    if (ex.R2.includes(st.r)) L.push(RCM.layer(S + "_R2_p" + st.r, "hair", st.hair));
    L.push(RCM.layer("cloth_" + S, null, ""));
    if (ex.R1.includes(st.r)) L.push(RCM.layer(S + "_R1_p" + st.r, "hair", st.hair));
    if (ex.F.includes(st.f)) L.push(RCM.layer(S + "_F_p" + st.f, "hair", st.hair));
    return Promise.all(L).then(cvs => {
        const out = RCM.canvas(144, 192), ctx = out.getContext("2d");
        for (const c of cvs) ctx.drawImage(c, 0, 0);
        return out;
    });
};
RCM.nameOf = st => "$RCM_" + st.sex + "_" + st.f + "_" + st.r + "_" + st.hair.slice(1) + "_" + st.skin.slice(1);
RCM.parse = n => {
    const m = /^\$RCM_([FM])_(\d+)_(\d+)_([0-9a-fA-F]{6})_([0-9a-fA-F]{6})$/.exec(n);
    return m ? { sex: m[1], f: m[2], r: m[3], hair: "#" + m[4], skin: "#" + m[5] } : null;
};
RCM.defaultState = () => ({ sex: "F", f: RCM.META.lists.F.front[0], r: RCM.META.lists.F.rear[0], hair: "#b08a56", skin: "#f9c19d" });
// ---- UI: 맵 위에 뜨는 작은 외형 창 (줄마다 옆으로 넘겨 고르기) ----
RCM.CSS = `
#rcm-ov{position:fixed;z-index:1000;overflow:hidden;pointer-events:none}
#rcm-ov *{box-sizing:border-box}
.rcm-root{position:absolute;left:0;top:0;width:816px;height:624px;transform-origin:0 0;display:grid;place-items:center;
 font-family:rmmz-mainfont,"Noto Sans KR","Malgun Gothic",sans-serif;color:#f1e9e9;user-select:none;-webkit-user-select:none}
.rcm-win{pointer-events:auto;width:720px;display:flex;flex-direction:column;opacity:0;transform:translateY(8px);transition:opacity .22s,transform .22s;
 background:linear-gradient(180deg,rgba(26,8,12,.93),rgba(8,3,5,.95));border:2px solid #d9cccc;box-shadow:0 0 0 2px #000,inset 0 0 0 1px #5a1a22,0 8px 24px rgba(0,0,0,.55);border-radius:3px}
.rcm-win.on{opacity:1;transform:none}
.rcm-h{display:flex;align-items:center;justify-content:space-between;padding:8px 16px;border-bottom:2px solid #5a1a22;background:linear-gradient(90deg,#5a1a22,rgba(90,26,34,0))}
.rcm-h b{font-weight:400;font-size:17px;letter-spacing:.3em}
.rcm-sex{display:flex;gap:2px}
.rcm-sex span{padding:3px 14px;font-size:14px;color:#b99490;cursor:pointer;border:1px solid #5a1a22}
.rcm-sex span.on{background:#8c1822;color:#fff;border-color:#d64a4a}
.rcm-b{display:flex;gap:14px;padding:12px 14px 6px}
.rcm-pv{width:132px;flex:none;display:flex;flex-direction:column;align-items:center;border:1px solid rgba(190,60,60,.3);background:radial-gradient(circle at 50% 45%,rgba(90,26,34,.55),rgba(0,0,0,0) 70%)}
.rcm-pv canvas.big{width:96px;height:96px;image-rendering:pixelated;margin-top:14px;cursor:pointer}
.rcm-pv .sh{width:54px;height:8px;border-radius:50%;background:rgba(0,0,0,.5);margin-top:-8px}
.rcm-pv .tip{font-size:11px;color:#7d5f5c;margin:8px 0 6px}
.rcm-rows{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.rcm-row{display:flex;align-items:center;gap:6px;padding:3px 4px;border:1px solid transparent}
.rcm-row.focus{border-color:rgba(214,74,74,.55);background:rgba(140,24,34,.18)}
.rcm-row label{width:50px;flex:none;font-size:14px;color:#c99a9a}
.rcm-row.focus label{color:#fff}
.rcm-ar{flex:none;width:18px;text-align:center;color:#d64a4a;cursor:pointer;font-size:13px}
.rcm-strip{flex:1;display:flex;gap:4px;overflow-x:auto;scroll-behavior:smooth;scroll-snap-type:x mandatory;scrollbar-width:none;padding:2px}
.rcm-strip>*{scroll-snap-align:start}
.rcm-strip::-webkit-scrollbar{display:none}
.rcm-it{flex:none;width:50px;height:50px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);cursor:pointer;display:grid;place-items:center;position:relative}
.rcm-it canvas{width:48px;height:48px;image-rendering:pixelated}
.rcm-it:hover{border-color:rgba(214,74,74,.6)}
.rcm-it.on{border-color:#d64a4a;background:rgba(140,24,34,.45);box-shadow:inset 0 0 0 1px #d64a4a}
.rcm-c{flex:none;width:30px;height:30px;margin:4px 1px;border-radius:50%;cursor:pointer;border:2px solid rgba(255,255,255,.15);position:relative}
.rcm-c:hover{border-color:rgba(255,255,255,.6)}
.rcm-c.on{border-color:#fff;box-shadow:0 0 0 2px #d64a4a}
.rcm-c.custom{background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}
.rcm-c.custom input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.rcm-f{display:flex;justify-content:space-between;align-items:center;padding:6px 14px 10px}
.rcm-f small{font-size:12px;color:#9c7471}
.rcm-rnd{padding:6px 14px;font-size:14px;cursor:pointer;border:1px solid #5a1a22;color:#c99a9a;margin-left:auto;margin-right:8px}
.rcm-rnd:hover{border-color:#d64a4a;color:#fff}
.rcm-ok{padding:6px 26px;font-size:15px;letter-spacing:.2em;cursor:pointer;border:1px solid #d64a4a;color:#fff;background:linear-gradient(#a3202c,#6e1219)}
.rcm-ok.focus,.rcm-ok:hover{filter:brightness(1.2);box-shadow:0 0 0 2px rgba(214,74,74,.5)}

/* ── 쯔꾸르 느낌 살짝 ── */
.rcm-win{border-radius:4px;transform:scaleY(0);opacity:1;transition:transform .16s steps(6);box-shadow:0 0 0 2px #000,inset 0 0 0 1px rgba(255,255,255,.08),0 6px 18px rgba(0,0,0,.5);background:linear-gradient(180deg,rgba(28,10,14,.94),rgba(10,4,6,.95))}
.rcm-win.on{transform:scaleY(1)}
.rcm-win *{text-shadow:1px 1px 0 #000,-1px 1px 0 #000,1px -1px 0 #000,-1px -1px 0 #000}
.rcm-h{background:none;border-bottom:1px solid rgba(217,204,204,.25)}
.rcm-sex span{border:none;padding:3px 10px 3px 18px;position:relative;color:#8a7476}
.rcm-sex span.on{background:none;color:#fff}
.rcm-sex span.on::before{content:"▶";position:absolute;left:4px;font-size:10px;top:50%;transform:translateY(-50%);color:#ff4058}
.rcm-row{border:none;border-radius:3px;padding:3px 4px 3px 16px;position:relative}
.rcm-row.focus{border:none;background:rgba(255,255,255,.12);animation:rcmBlink 1.2s ease-in-out infinite}
.rcm-row.focus::before{content:"▶";position:absolute;left:3px;top:50%;transform:translateY(-50%);font-size:10px;color:#ff4058;animation:rcmArr 1s steps(2) infinite}
@keyframes rcmBlink{50%{background:rgba(255,255,255,.05)}}
@keyframes rcmArr{50%{opacity:.2}}
.rcm-row label{color:#c9a46a}
.rcm-row.focus label{color:#ffe6a8}
.rcm-it{border:2px solid #000;background:#3a2c2e;border-radius:0}
.rcm-it.on{border-color:#fff;background:#6a3038;box-shadow:none}
.rcm-it:hover{border-color:rgba(255,255,255,.55)}
.rcm-c{border-radius:0;width:28px;height:28px;margin:5px 2px;border:2px solid #000}
.rcm-c.on{border-color:#fff;box-shadow:0 0 0 1px #000}
.rcm-c:hover{border-color:rgba(255,255,255,.55)}
.rcm-ar{font-size:11px;color:#fff;animation:rcmArr 1s steps(2) infinite}
.rcm-pv{border:1px solid rgba(217,204,204,.2);background:rgba(0,0,0,.35)}
.rcm-ok,.rcm-rnd{border-radius:0;background:rgba(0,0,0,.5);border:2px solid #d9cccc;color:#fff;letter-spacing:.15em;box-shadow:0 0 0 1px #000}
.rcm-ok{position:relative;padding-left:30px}
.rcm-ok.focus,.rcm-ok:hover{filter:none;background:rgba(255,255,255,.14);box-shadow:0 0 0 1px #000}
.rcm-ok.focus::before{content:"▶";position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:10px;color:#ff4058;animation:rcmArr 1s steps(2) infinite}
.rcm-rnd{border-color:#6b5a5c;color:#c9b4b4}
.rcm-rnd:hover{background:rgba(255,255,255,.1);color:#fff}
.rcm-win{width:748px}
.rcm-row label{width:46px}
.rcm-strip{flex:none;width:432px;padding:2px 0}
.rcm-row .rcm-ar:last-child{margin-left:auto}
`;
RCM.UI = {
    open(state, onDone) {
        const st = Object.assign({}, state), M = RCM.META;
        if (!document.getElementById("rcm-css")) { const s = document.createElement("style"); s.id = "rcm-css"; s.textContent = RCM.CSS; document.head.appendChild(s); }
        const el = (tag, cls, parent, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };
        const ov = el("div"); ov.id = "rcm-ov";
        const root = el("div", "rcm-root", ov), win = el("div", "rcm-win", root);
        ["mousedown", "mouseup", "mousemove", "touchstart", "touchmove", "touchend", "wheel", "pointerdown", "pointerup", "click", "contextmenu"].forEach(e => win.addEventListener(e, ev => ev.stopPropagation(), { passive: true }));
        const head = el("div", "rcm-h", win); el("b", "", head, "모 습");
        const sexBox = el("div", "rcm-sex", head), sexBtn = {};
        for (const [k, n] of [["F", "여자"], ["M", "남자"]]) sexBtn[k] = el("span", "", sexBox, n);
        const body = el("div", "rcm-b", win);
        const pv = el("div", "rcm-pv", body);
        const big = el("canvas", "big", pv); big.width = 48; big.height = 48;
        el("div", "sh", pv); el("div", "tip", pv, "눌러서 돌려 보기");
        const rowsBox = el("div", "rcm-rows", body);
        const foot = el("div", "rcm-f", win);
        el("small", "", foot, "←→ 하나씩 · Q/E·◀▶·옆으로 밀기 = 한 페이지씩 · ↑↓ 줄 이동");
        const rnd = el("div", "rcm-rnd", foot, "무작위");
        const ok = el("div", "rcm-ok", foot, "이 모습으로");

        // ---- 미리보기 ----
        let preview = null, dir = 0, anim = 0, token = 0;
        const DIRS = [0, 1, 3, 2];
        const draw = () => {
            if (!preview) return;
            const pat = [1, 0, 1, 2][anim % 4], x = big.getContext("2d");
            x.clearRect(0, 0, 48, 48); x.drawImage(preview, pat * 48, DIRS[dir] * 48, 48, 48, 0, 0, 48, 48);
        };
        big.onclick = () => { dir = (dir + 1) % 4; draw(); };
        const timer = setInterval(() => { anim++; draw(); }, 180);
        const refreshPreview = () => { const t = ++token; RCM.compose(st).then(cv => { if (t === token) { preview = cv; draw(); } }); };

        // ---- 줄 만들기 ----
        const rows = [];
        const makeRow = (label, key, kind) => {
            const row = el("div", "rcm-row", rowsBox); el("label", "", row, label);
            const L = el("span", "rcm-ar", row, "◀"), strip = el("div", "rcm-strip", row), R = el("span", "rcm-ar", row, "▶");
            const r = { row, strip, key, kind, items: [], values: [] };
            L.onclick = () => page(r, -1); R.onclick = () => page(r, 1);
            strip.addEventListener("wheel", e => { strip.scrollLeft += (e.deltaY || e.deltaX); }, { passive: true });
            // 밀어서 넘기기: 줄을 옆으로 쓱 밀면 한 페이지(보이는 만큼) 통째로 넘어감
            let sx = null, sy = 0, moved = false;
            strip.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; moved = false; }, true);
            strip.addEventListener("pointermove", e => { if (sx !== null && Math.abs(e.clientX - sx) > 12) moved = true; }, true);
            const endSwipe = e => {
                if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
                if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) { setFocus(rows.indexOf(r)); page(r, dx < 0 ? 1 : -1); }
            };
            strip.addEventListener("pointerup", endSwipe, true); strip.addEventListener("pointercancel", () => { sx = null; }, true);
            strip.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
            strip.style.touchAction = "pan-y";
            row.addEventListener("mouseenter", () => setFocus(rows.indexOf(r)));
            rows.push(r); return r;
        };
        const rFront = makeRow("앞머리", "f", "thumb"), rRear = makeRow("뒷머리", "r", "thumb");
        const rHair = makeRow("머리색", "hair", "color"), rSkin = makeRow("피부색", "skin", "color");
        let thumbToken = 0;
        const fillThumbs = r => {
            r.strip.innerHTML = ""; r.items = []; r.values = [];
            const list = r.key === "f" ? M.lists[st.sex].front : M.lists[st.sex].rear, t = thumbToken;
            list.forEach(v => {
                const it = el("div", "rcm-it", r.strip), c = el("canvas", "", it); c.width = 48; c.height = 48;
                it.onclick = () => { setFocus(rows.indexOf(r)); choose(r, v); };
                r.items.push(it); r.values.push(v);
                RCM.compose(Object.assign({}, st, { [r.key]: v })).then(cv => { if (t === thumbToken) { const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(cv, 56, 1, 32, 32, 0, 0, 48, 48); } });
            });
        };
        const fillColors = (r, list) => {
            r.strip.innerHTML = ""; r.items = []; r.values = [];
            for (const [n, h] of list) {
                const c = el("div", "rcm-c", r.strip); c.style.background = h; c.title = n;
                c.onclick = () => { setFocus(rows.indexOf(r)); choose(r, h); }; r.items.push(c); r.values.push(h);
            }
            const cu = el("div", "rcm-c custom", r.strip); cu.title = "직접 고르기";
            const inp = el("input", "", cu); inp.type = "color"; inp.value = st[r.key];
            let raf = 0; inp.oninput = () => { st[r.key] = inp.value; mark(r); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { refreshPreview(); redrawThumbs(); }); };
        };
        const mark = r => {
            const cur = String(st[r.key]).toLowerCase();
            r.items.forEach((it, i) => it.classList.toggle("on", String(r.values[i]).toLowerCase() === cur));
            const i = r.values.findIndex(v => String(v).toLowerCase() === cur);
            if (i >= 0) { const it = r.items[i]; r.strip.scrollLeft = it.offsetLeft - r.strip.clientWidth / 2 + it.offsetWidth / 2 - r.strip.offsetLeft; }
        };
        const redrawThumbs = () => { thumbToken++; fillThumbs(rFront); fillThumbs(rRear); mark(rFront); mark(rRear); };
        const choose = (r, v) => {
            st[r.key] = v; mark(r); refreshPreview();
            if (r.kind === "color") redrawThumbs();
            else { thumbToken++; const other = r === rFront ? rRear : rFront; fillThumbs(other); mark(other); }
            if (window.SoundManager) try { SoundManager.playCursor(); } catch (e) {}
        };
        const perPage = r => {
            const it = r.items[0]; if (!it) return 1;
            const w = it.offsetWidth + 4; return Math.max(1, Math.floor(r.strip.clientWidth / w));
        };
        const page = (r, d) => {   // 보이는 개수만큼 한 번에 (끝에서는 처음/마지막으로)
            const vals = r.values, n = vals.length, k = perPage(r);
            let i = vals.findIndex(v => String(v).toLowerCase() === String(st[r.key]).toLowerCase()); if (i < 0) i = 0;
            let j = i + d * k;
            if (j >= n) j = (i === n - 1) ? 0 : n - 1; else if (j < 0) j = (i === 0) ? n - 1 : 0;
            choose(r, vals[j]);
        };
        const step = (r, d) => {
            const vals = r.values; let i = vals.findIndex(v => String(v).toLowerCase() === String(st[r.key]).toLowerCase());
            i = i < 0 ? 0 : (i + d + vals.length) % vals.length; choose(r, vals[i]);
        };
        // ---- 성별 ----
        const setSex = k => {
            st.sex = k; const L = M.lists[k];
            if (!L.front.includes(st.f)) st.f = L.front[0]; if (!L.rear.includes(st.r)) st.r = L.rear[0];
            sexBtn.F.classList.toggle("on", k === "F"); sexBtn.M.classList.toggle("on", k === "M");
            redrawThumbs(); refreshPreview();
        };
        sexBtn.F.onclick = () => setSex("F"); sexBtn.M.onclick = () => setSex("M");

        // ---- 키보드 ----
        let focus = 0;
        const setFocus = i => { focus = i; rows.forEach((r, k) => r.row.classList.toggle("focus", k === i)); ok.classList.toggle("focus", i === rows.length); };
        const finish = () => {
            if (this._closed) return; this._closed = true;
            clearInterval(timer); window.removeEventListener("resize", fit); window.removeEventListener("keydown", onKey, true);
            win.classList.remove("on"); setTimeout(() => ov.remove(), 220);
            onDone(st);
        };
        this._closed = false;
        const onKey = e => {
            const k = ({ w: "ArrowUp", W: "ArrowUp", a: "ArrowLeft", A: "ArrowLeft", s: "ArrowDown", S: "ArrowDown", d: "ArrowRight", D: "ArrowRight" })[e.key] || e.key; let used = true;
            if (k === "ArrowLeft") { if (focus < rows.length) (e.shiftKey ? page : step)(rows[focus], -1); }
            else if (k === "ArrowRight") { if (focus < rows.length) (e.shiftKey ? page : step)(rows[focus], 1); }
            else if (k === "q" || k === "Q" || k === "PageUp") { if (focus < rows.length) page(rows[focus], -1); }
            else if (k === "e" || k === "E" || k === "PageDown") { if (focus < rows.length) page(rows[focus], 1); }
            else if (k === "ArrowUp") setFocus((focus + rows.length) % (rows.length + 1));
            else if (k === "ArrowDown") setFocus((focus + 1) % (rows.length + 1));
            else if (k === "Enter" || k === " " || k === "z" || k === "Z") { if (focus === rows.length) finish(); else setFocus(focus + 1); }
            else if (k === "Tab") setSex(st.sex === "F" ? "M" : "F");
            else used = false;
            if (used || /^(Escape|x|X|Shift|Control|PageUp|PageDown|q|w|Q|W)$/.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
        };
        window.addEventListener("keydown", onKey, true);
        ok.onclick = finish;
        rnd.onclick = () => {
            const pick = a => a[Math.floor(Math.random() * a.length)], L = M.lists[st.sex];
            st.f = pick(L.front); st.r = pick(L.rear); st.hair = pick(RCM.HAIR_SW)[1];
            redrawThumbs(); mark(rHair); refreshPreview();
            if (window.SoundManager) try { SoundManager.playCursor(); } catch (e) {}
        };

        const fit = () => {
            const cv = RCM.targetCanvas(), r = cv ? cv.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
            Object.assign(ov.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
            if (window.RK_POR) { const LW = 420, k = r.width / LW; root.style.width = LW + "px"; root.style.height = (r.height / k) + "px"; root.style.transform = "scale(" + k + ")"; }
            else { root.style.width = ""; root.style.height = ""; root.style.transform = "scale(" + (r.width / 816) + "," + (r.height / 624) + ")"; }
        };
        window.addEventListener("resize", fit);
        document.body.appendChild(ov); fit();
        fillColors(rHair, RCM.HAIR_SW); fillColors(rSkin, RCM.SKIN_SW);
        setSex(st.sex); mark(rHair); mark(rSkin); setFocus(0);
        requestAnimationFrame(() => win.classList.add("on"));
    }
};
RCM.targetCanvas = () => document.getElementById("gameCanvas") || document.querySelector("canvas");
// ---- MZ 연결 ----
const DIR = "img/characters/rcm/";
RCM.loader = name => new Promise(res => {
    const b = ImageManager.loadBitmap(DIR, name);
    b.addLoadListener(() => res(b._image || b._canvas));
});
RCM.targetCanvas = () => (Graphics._canvas || document.querySelector("canvas"));
RCM._bmps = {};
RCM.bitmap = name => {
    if (RCM._bmps[name]) return RCM._bmps[name];
    const st = RCM.parse(name), bmp = new Bitmap(144, 192);
    if (st) RCM.compose(st).then(cv => { bmp.context.drawImage(cv, 0, 0); bmp._baseTexture.update(); });
    return (RCM._bmps[name] = bmp);
};
const _loadCharacter = ImageManager.loadCharacter;
ImageManager.loadCharacter = function(filename) {
    if (/^\$RCM_/.test(filename)) return RCM.bitmap(filename);
    return _loadCharacter.call(this, filename);
};
// 외형 창: 맵 위에 띄우고, 닫힐 때까지 이벤트를 기다리게 함
RCM.isOpen = false;
const _uwm = Game_Interpreter.prototype.updateWaitMode;
Game_Interpreter.prototype.updateWaitMode = function() {
    if (this._waitMode === "rokudoCM") { if (RCM.isOpen) return true; this._waitMode = ""; return false; }
    return _uwm.call(this);
};
window.RokudoCM = RCM;
PluginManager.registerCommand("Rokudo_CharaMaker", "open", function(args) {
    const actorId = Number(args.actorId || 1);
    const saved = $gameSystem._rcmState, st = saved && saved.hair ? saved : RCM.defaultState();
    RCM.isOpen = true;
    RCM.UI.open(st, res => {
        const actor = $gameActors.actor(actorId);
        if (actor) { actor.setCharacterImage(RCM.nameOf(res), 0); actor.setFaceImage("", 0); }
        $gameSystem._rcmState = res;
        $gamePlayer.refresh();
        try { SoundManager.playOk(); } catch (e) {}
        Input.clear(); TouchInput.clear();
        RCM.isOpen = false;
    });
    this.setWaitMode("rokudoCM");
});


// ---- 맵 캐릭터 배율 ----
// 플레이어 이동 속도 보정
const SPEED_BONUS = Number(PluginManager.parameters("Rokudo_CharaMaker").speedBonus || 0.5);
const _rms = Game_Player.prototype.realMoveSpeed;
Game_Player.prototype.realMoveSpeed = function() { return _rms.call(this) + SPEED_BONUS; };
const _frms = Game_Follower.prototype.realMoveSpeed;
Game_Follower.prototype.realMoveSpeed = function() { return $gamePlayer.realMoveSpeed(); };
const CHAR_SCALE = Number(PluginManager.parameters("Rokudo_CharaMaker").charScale || 1.5);
// 맵 메모에 <캐릭터배율:1.5> 라고 적으면 그 맵만 따로 적용
RCM.mapScale = () => {
    const note = ($dataMap && $dataMap.note) || "";
    const mm = /<캐릭터배율\s*[:：]\s*([\d.]+)\s*>/.exec(note);
    return mm ? Number(mm[1]) : CHAR_SCALE;
};
const _SC_update = Sprite_Character.prototype.update;
Sprite_Character.prototype.update = function() {
    _SC_update.call(this);
    const n = this._characterName || "";
    const k = (this._tileId === 0 && n && !ImageManager.isObjectCharacter(n)) ? RCM.mapScale() : 1;
    if (this.scale.x !== k) this.scale.set(k, k);
    // 커진 캐릭터 머리가 윗칸 ☆타일(꽃·전봇대·간판 등)에 가려지지 않게:
    // 자기 칸에 ☆타일이 없으면 ☆타일보다 위에 그림 (나무 밑·처마 밑에 들어가면 그대로 가려짐)
    const ch = this._character;
    if (k > 1 && ch && this.z === 3 && $gameMap && $dataMap) {
        const under = RCM.hasStar(ch.x, ch.y) || RCM.hasStar(Math.round(ch._realX), Math.round(ch._realY));
        this.z = under ? 3 : 4.5;
    }
};
RCM.hasStar = (x, y) => {
    if (!$gameMap.isValid(x, y)) return false;
    const fl = $gameMap.tilesetFlags();
    return $gameMap.layeredTiles(x, y).some(t => t > 0 && (fl[t] & 0x10));
};
})();
