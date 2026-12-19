/*:
 * @target MZ
 * @plugindesc 逢魔時 — 폰 세로 화면용 모바일 게임 UI (세로 해상도 · 작은 맵 가운데 · 조이스틱/버튼 · 자동 줄바꿈)
 * @author 2ke
 * @help
 * 터치 기기에서 화면이 세로로 길면 자동으로 세로 모드가 됩니다. (PC·가로 화면은 그대로)
 * 주소 끝에 ?por=1 을 붙이면 PC에서도 세로 모드로 볼 수 있습니다(시험용).
 * 플러그인 관리에서 Rokudo_Boot 바로 위에 두세요.
 */
(() => {
"use strict";
const Q = new URLSearchParams(location.search);
const touch = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
const POR = Q.get("por") === "1" || (touch && innerHeight > innerWidth * 1.15);
window.RK_POR = POR;
if (!POR) return;
const W = 600, H = Math.max(900, Math.min(1400, Math.round(W * innerHeight / Math.max(1, innerWidth))));
window.RK_POR_SIZE = [W, H];
document.documentElement.classList.add("rk-por");

// ── 해상도: 세로 ──
const _rs = Scene_Boot.prototype.resizeScreen;
Scene_Boot.prototype.resizeScreen = function() {
    const a = $dataSystem.advanced; a.screenWidth = W; a.screenHeight = H; a.uiAreaWidth = W; a.uiAreaHeight = H;
    _rs.call(this);
};

// ── 화면보다 작은 맵은 가운데에 ──
const _sdp = Game_Map.prototype.setDisplayPos;
Game_Map.prototype.setDisplayPos = function(x, y) {
    _sdp.call(this, x, y);
    if (!this.isLoopHorizontal() && this.width() < this.screenTileX()) { this._displayX = -(this.screenTileX() - this.width()) / 2; this._parallaxX = this._displayX; }
    if (!this.isLoopVertical() && this.height() < this.screenTileY()) { this._displayY = -(this.screenTileY() - this.height()) / 2; this._parallaxY = this._displayY; }
};

// ── 그림: 맵 조명(Kujo_…)은 맵을 따라가고, 스탠딩(10번)은 대화창 위 가운데로 ──
const _pp = Sprite_Picture.prototype.updatePosition;
Sprite_Picture.prototype.updatePosition = function() {
    _pp.call(this);
    const p = this.picture(); if (!p) return;
    const name = p.name();
    if (/^Kujo_/.test(name)) { this.x = p.x() - $gameMap.displayX() * $gameMap.tileWidth(); this.y = p.y() - $gameMap.displayY() * $gameMap.tileHeight(); }
    else if (this._pictureId === 10 && this.bitmap && this.bitmap.width) {
        const bw = this.bitmap.width * this.scale.x, bh = this.bitmap.height * this.scale.y;
        this.x = Math.round((Graphics.width - bw) / 2 + (p.x() - (/^Akira/.test(p.name()) ? 422 : 399)));   // 멈춘 자리 = 화면 가운데
        this.y = Math.round(Graphics.height - 168 + 70 - bh + (p.y() - 24));   // 아랫부분은 대화창 뒤로
    }
};
// 스탠딩 아래쪽을 흐리게(잘린 선이 안 보이게) — 세로 모드에서만, 그림마다 한 번만 만들어 둠
const FADE = {};
const _pub = Sprite_Picture.prototype.updateBitmap;
Sprite_Picture.prototype.updateBitmap = function() {
    _pub.call(this);
    const p = this.picture();
    if (!p || this._pictureId !== 10 || !this.bitmap || !this.bitmap.isReady() || this.bitmap._rkFaded) return;
    const name = p.name(), src = this.bitmap;
    if (!FADE[name]) {
        const w = src.width, h = src.height, b = new Bitmap(w, h);
        b.blt(src, 0, 0, w, h, 0, 0);
        const c = b.context, g = c.createLinearGradient(0, h * 0.72, 0, h);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
        c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = g; c.fillRect(0, h * 0.72, w, h * 0.28); c.restore();
        if (b._baseTexture) b._baseTexture.update();
        b._rkFaded = true; FADE[name] = b;
    }
    this.bitmap = FADE[name];
};

// ── 대화: 긴 줄은 창 폭에 맞게 자동 줄바꿈 ──
const _sm = Window_Message.prototype.startMessage;
Window_Message.prototype.startMessage = function() {
    const max = this.innerWidth - 8 - ($gameMessage.faceName() ? 168 : 0);
    const plain = t => t.replace(/\\[A-Za-z]+\[[^\]]*\]|\\[{}.|!><^$]/g, "");
    this.resetFontSettings();
    const out = [];
    for (const line of $gameMessage._texts.join("\n").split("\n")) {
        if (this.textWidth(plain(line)) <= max) { out.push(line); continue; }
        let cur = "";
        for (const w of line.split(/(\s+)/)) {
            const t = cur + w;
            if (cur && this.textWidth(plain(t).trimEnd()) > max) { out.push(cur.trimEnd()); cur = w.trimStart(); }
            else cur = t;
        }
        if (cur) out.push(cur);
    }
    $gameMessage._texts = out;
    _sm.call(this);
};

// ── 조이스틱 + 버튼 (맵에서 자유롭게 움직일 때만 보임) ──
const css = `
html.rk-por .rcm-win{width:400px}
html.rk-por .rcm-b{flex-direction:column;gap:8px;padding:10px 12px 4px}
html.rk-por .rcm-pv{width:auto;flex-direction:row;justify-content:center;gap:12px;padding:6px}
html.rk-por .rcm-pv canvas.big{margin-top:0}
html.rk-por .rcm-pv .tip{margin:0}
html.rk-por .rcm-f small{display:none}
html.rk-por .rrec-root.por .rrec-lo{transform:none;left:6px;top:calc(50% - 156px)}
@font-face{font-family:RKPX;src:url(fonts/Galmuri11.woff2)}
#rk-pad{position:fixed;inset:0;pointer-events:none;z-index:900;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:opacity .2s;font-family:RKPX,monospace;-webkit-font-smoothing:none}
#rk-pad.off{opacity:0}#rk-pad.off *{pointer-events:none!important}
/* 십자키: 먹빛 유리 + 가는 선, 누른 쪽만 붉게 */
#rk-pad .dp{position:absolute;left:calc(22px + env(safe-area-inset-left));bottom:calc(30px + env(safe-area-inset-bottom));width:132px;height:132px;pointer-events:auto;touch-action:none}
#rk-pad .dp svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}
#rk-pad .dp .base{fill:rgba(12,8,10,.52);stroke:rgba(244,232,226,.38);stroke-width:1}
#rk-pad .dp .in{fill:none;stroke:rgba(244,232,226,.10);stroke-width:1}
#rk-pad .dp .arm{fill:url(#rkg);opacity:0;transition:opacity .08s}
#rk-pad .dp .arm.on{opacity:1}
#rk-pad .dp .ar{fill:rgba(244,232,226,.72);transition:fill .08s}
#rk-pad .dp .ar.on{fill:#fff}
#rk-pad .dp .hub{fill:none;stroke:rgba(244,232,226,.28);stroke-width:1}
/* 버튼: 낙관처럼 둥근 두 줄 테 */
#rk-pad .btn{position:absolute;pointer-events:auto;touch-action:none;display:grid;place-items:center;border-radius:50%;
 background:radial-gradient(circle at 50% 38%,rgba(40,24,28,.62),rgba(10,6,8,.58) 70%);
 border:1px solid rgba(244,232,226,.4);box-shadow:inset 0 0 0 4px rgba(0,0,0,0),inset 0 0 0 5px rgba(244,232,226,.12),0 4px 10px rgba(0,0,0,.45);
 color:#f4e8e2;transition:transform .08s,background .08s}
#rk-pad .btn b{display:block;font:24px/1 RKPX,monospace;text-align:center;letter-spacing:0}
#rk-pad .btn small{display:block;margin-top:4px;font:10px/1 RKPX,sans-serif;color:rgba(244,232,226,.6);text-align:center;letter-spacing:.12em}
#rk-pad .btn.down{transform:scale(.94);background:radial-gradient(circle at 50% 40%,#c42a3c,#6e1220 75%);border-color:rgba(255,220,220,.7)}
#rk-pad .btn.down b{color:#fff}
#rk-pad .btn.down small{color:rgba(255,240,240,.85)}
#rk-pad .a{right:calc(22px + env(safe-area-inset-right));bottom:calc(78px + env(safe-area-inset-bottom));width:68px;height:68px}
#rk-pad .a b{color:#ff5a6c}
#rk-pad .b{right:calc(100px + env(safe-area-inset-right));bottom:calc(32px + env(safe-area-inset-bottom));width:56px;height:56px}
#rk-pad .b b{font-size:13px;letter-spacing:.04em}
`;
{ const st = document.createElement("style"); st.textContent = css; (document.head || document.documentElement).appendChild(st); }
let pad = null;
function build() {
    if (pad) return;
    pad = document.createElement("div"); pad.id = "rk-pad"; pad.className = "off";
    pad.innerHTML = '<div class="dp"><svg viewBox="0 0 132 132"><defs><radialGradient id="rkg" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#d4364a"/><stop offset="1" stop-color="#7a1424"/></radialGradient></defs><path class="base" d="M46 4 Q46 0 50 0 H82 Q86 0 86 4 V46 H128 Q132 46 132 50 V82 Q132 86 128 86 H86 V128 Q86 132 82 132 H50 Q46 132 46 128 V86 H4 Q0 86 0 82 V50 Q0 46 4 46 H46 Z"/><rect class="arm u" x="47" y="1" width="38" height="44" rx="3"/><rect class="arm d" x="47" y="87" width="38" height="44" rx="3"/><rect class="arm l" x="1" y="47" width="44" height="38" rx="3"/><rect class="arm r" x="87" y="47" width="44" height="38" rx="3"/><circle class="hub" cx="66" cy="66" r="9"/><path class="ar u" d="M66 15 l8 9 h-16 z"/><path class="ar d" d="M66 117 l8 -9 h-16 z"/><path class="ar l" d="M15 66 l9 -8 v16 z"/><path class="ar r" d="M117 66 l-9 -8 v16 z"/></svg></div><div class="btn a"><span><b>Z</b><small>조사</small></span></div><div class="btn b"><span><b>SHIFT</b><small>달리기</small></span></div>';
    document.body.appendChild(pad);
    const stop = e => e.stopPropagation();
    ["touchstart", "touchmove", "touchend", "mousedown", "mouseup", "mousemove", "pointerdown", "pointerup", "click", "wheel"].forEach(t => pad.addEventListener(t, stop, { passive: false }));
    const S = Input._currentState, buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
    // 십자키
    const dpad = pad.querySelector(".dp"), arms = { up: dpad.querySelectorAll(".u"), down: dpad.querySelectorAll(".d"), left: dpad.querySelectorAll(".l"), right: dpad.querySelectorAll(".r") };
    let sid = null, last = "";
    const setDir = k => {
        S.up = S.down = S.left = S.right = false; for (const n in arms) arms[n].forEach(el => el.classList.toggle("on", n === k));
        if (k) S[k] = true; if (k && k !== last) buzz(); last = k;
    };
    const move = e => {
        const r = dpad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        if (Math.hypot(dx, dy) < 10) return setDir("");
        setDir(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down"));
    };
    dpad.addEventListener("pointerdown", e => { e.preventDefault(); sid = e.pointerId; dpad.setPointerCapture(sid); $gameTemp.clearDestination(); move(e); });
    dpad.addEventListener("pointermove", e => { if (e.pointerId === sid) move(e); });
    const end = e => { if (e.pointerId !== sid) return; sid = null; setDir(""); };
    dpad.addEventListener("pointerup", end); dpad.addEventListener("pointercancel", end);
    // 버튼: 조사(확인) · 달리기(누르는 동안) · 메뉴
    const hold = (el, key) => {
        el.addEventListener("pointerdown", e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add("down"); S[key] = true; buzz(); });
        const up = () => { el.classList.remove("down"); S[key] = false; };
        el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    };
    hold(pad.querySelector(".a"), "ok"); hold(pad.querySelector(".b"), "shift");
    window.addEventListener("blur", () => { for (const k of ["up", "down", "left", "right", "ok", "shift", "escape"]) S[k] = false; });
}
const _smu = Scene_Map.prototype.update;
Scene_Map.prototype.update = function() {
    _smu.call(this);
    build();
    const free = !$gameMessage.isBusy() && !$gameMap.isEventRunning() && !SceneManager.isSceneChanging() && !document.getElementById("rcm-ov") && !document.querySelector(".rrec-root");
    pad.classList.toggle("off", !free);
};
const _sst = Scene_Map.prototype.terminate;
Scene_Map.prototype.terminate = function() { _sst.call(this); if (pad) pad.classList.add("off"); };
})();
