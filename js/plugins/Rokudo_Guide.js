//=============================================================================
// Rokudo_Guide.js — 목표 안내 (화살표 + 왼쪽 위 목표 글씨)
//=============================================================================
/*:
 * @target MZ
 * @plugindesc [로쿠도무라] 갈 곳을 붉은 화살표로 가리키고, 왼쪽 위에 지금 목표를 적어 둡니다.
 * @author Claude
 *
 * @command set
 * @text 목표 정하기
 * @desc 목표 글씨와, 맵마다 가리킬 칸을 정합니다.
 * @arg text
 * @text 목표 글씨
 * @default 해가 지기 전에 쿠죠 저택으로
 * @arg points
 * @text 가리킬 곳
 * @desc 맵번호:x,y 를 ; 로 이어 적기. 예) 1:12.5,0;5:8,0;2:14,8
 * @default 1:12.5,0;5:8,0;2:14,8
 * @arg clearMap
 * @text 도착하면 끝나는 맵
 * @desc 이 맵에 들어가면 목표가 사라집니다. 0이면 사라지지 않음.
 * @type number
 * @default 3
 *
 * @command clear
 * @text 목표 지우기
 *
 * @help
 * 【프롤로그 건너뛰기】 맵 메모에 <스킵:맵번호,x,y,방향> 을 적으면
 * 그 맵에 있는 동안 오른쪽 위에 「건너뛰기 ▶▶」 버튼이 뜹니다.
 * 버튼을 누르거나 W 키(PageDown)를 누르면 바로 그 자리로 이동합니다.
 * 예) <스킵:1,8,10,8>
 *
 * 가리킬 곳이 화면 안이면 그 칸 위에서 ▼가 통통 튀고,
 * 화면 밖이면 화면 가장자리에서 그쪽 방향을 가리킵니다.
 * 대사가 나오는 동안에는 잠시 숨습니다.
 */
(() => {
"use strict";
const G = window.RokudoGoal = {
    get() { return $gameSystem._rokudoGoal || null; },
    set(text, points, clearMap) {
        const pts = {};
        String(points || "").split(";").forEach(s => { const m = /^\s*(\d+)\s*:\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s); if (m) pts[m[1]] = [Number(m[2]), Number(m[3])]; });
        $gameSystem._rokudoGoal = { text: text || "", pts, clearMap: Number(clearMap || 0) };
    },
    clear() { $gameSystem._rokudoGoal = null; }
};
PluginManager.registerCommand("Rokudo_Guide", "set", a => G.set(a.text, a.points, a.clearMap));
PluginManager.registerCommand("Rokudo_Guide", "clear", () => G.clear());

class Sprite_RokudoGuide extends Sprite {
    constructor() {
        super();
        this._hud = new Sprite(new Bitmap(420, 40)); this._hud.x = 0; this._hud.y = 14; this.addChild(this._hud);
        this._arrow = new Sprite(this.makeArrow()); this._arrow.anchor.set(0.5, 0.5); this.addChild(this._arrow);
        this._t = 0; this._lastText = null;
    }
    makeArrow() {
        const b = new Bitmap(40, 40), c = b.context;
        c.save(); c.shadowColor = "rgba(255,40,60,0.9)"; c.shadowBlur = 10;
        c.fillStyle = "#e8263c"; c.strokeStyle = "#1a0306"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(20, 32); c.lineTo(6, 12); c.lineTo(34, 12); c.closePath(); c.stroke(); c.fill();
        c.restore(); b._baseTexture.update(); return b;   // ▼ 모양 (아래를 가리킴)
    }
    drawHud(text) {
        const b = this._hud.bitmap; b.clear(); if (!text) return;
        b.gradientFillRect(0, 4, 420, 32, "rgba(0,0,0,0.75)", "rgba(0,0,0,0)", false);
        b.fillRect(0, 4, 3, 32, "#d8213a");
        b.fontFace = $gameSystem.mainFontFace(); b.fontSize = 17; b.textColor = "#f1e9e9"; b.outlineColor = "rgba(0,0,0,0.8)"; b.outlineWidth = 4;
        b.drawText("◆ " + text, 14, 4, 400, 32, "left");
    }
    update() {
        super.update(); this._t++;
        let g = G.get();
        if (g && g.clearMap && $gameMap.mapId() === g.clearMap) { G.clear(); g = null; }
        const busy = $gameMessage.isBusy() || !g;
        const text = g ? g.text : "";
        if (text !== this._lastText) { this._lastText = text; this.drawHud(text); }
        this._hud.opacity += busy ? -24 : 24;
        const p = g && g.pts[$gameMap.mapId()];
        if (!p || busy) { this._arrow.opacity -= 24; return; }
        this._arrow.opacity += 24;
        const tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();
        const sx = Math.round($gameMap.adjustX(p[0]) * tw + tw / 2), sy = Math.round($gameMap.adjustY(p[1]) * th);
        const W = Graphics.width, H = Graphics.height, M = 34;
        const bob = Math.sin(this._t / 9) * 6;
        if (sx >= M && sx <= W - M && sy >= M + 30 && sy <= H - M) {
            this._arrow.rotation = 0; this._arrow.x = sx; this._arrow.y = Math.max(M + 30, sy - 4) + bob;   // 칸 바로 위에서 통통
        } else {
            const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
            const k = Math.min((W / 2 - M) / Math.abs(dx || 1e-6), (H / 2 - M) / Math.abs(dy || 1e-6));
            this._arrow.x = cx + dx * k; this._arrow.y = Math.max(M + 30, cy + dy * k);
            this._arrow.rotation = Math.atan2(dy, dx) - Math.PI / 2;      // ▼가 목표 쪽을 보게
            const pulse = 1 + Math.sin(this._t / 7) * 0.08; this._arrow.scale.set(pulse, pulse);
        }
    }
}
const _cs = Scene_Map.prototype.createSpriteset;
Scene_Map.prototype.createSpriteset = function() {
    _cs.call(this);
    this._rokudoGuide = new Sprite_RokudoGuide(); this.addChild(this._rokudoGuide);
};

// ---- 프롤로그 건너뛰기 ----
class Sprite_RokudoSkip extends Sprite {
    constructor() {
        super(new Bitmap(150, 34));
        const b = this.bitmap;
        b.fillRect(0, 0, 150, 34, "#5a1a22"); b.fillRect(1, 1, 148, 32, "#000"); b.fillRect(3, 3, 144, 28, "#d9cccc"); b.fillRect(5, 5, 140, 24, "rgba(8,3,5,0.92)");
        b.fontFace = $gameSystem.mainFontFace(); b.fontSize = 16; b.textColor = "#f1e9e9"; b.outlineWidth = 3;
        b.drawText("건너뛰기 ▶▶", 0, 2, 150, 30, "center");
        this.x = Graphics.width - 150 - 16; this.y = 14; this.opacity = 0; this._t = 0;
    }
    target() { const m = /<스킵\s*[:：]\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*(\d+))?\s*>/.exec(($dataMap && $dataMap.note) || ""); return m ? m.slice(1).map(Number) : null; }
    update() {
        super.update(); this._t++;
        const t = this.target();
        if (!t || this._used || $gamePlayer.isTransferring()) { this.opacity -= 30; return; }
        this.opacity = Math.min(230, this.opacity + 12) - (Math.sin(this._t / 20) + 1) * 20;
        const tx = TouchInput.x, ty = TouchInput.y;
        const hit = TouchInput.isTriggered() && tx >= this.x && tx < this.x + 150 && ty >= this.y && ty < this.y + 34;
        if (hit || Input.isTriggered("pagedown") || (Input.isTriggered("up") && window.__rkW)) this.skip(t);
    }
    skip(t) {
        this._used = true; SoundManager.playOk();
        const sc = SceneManager._scene;
        if (sc && sc._messageWindow && sc._messageWindow.terminateMessage) sc._messageWindow.terminateMessage();
        $gameMessage.clear(); $gameMap._interpreter.clear();
        // 같은 맵의 자동 실행 이벤트가 다시 시작되지 않게 셀프 스위치 A 켜기
        for (const ev of $gameMap.events()) {
            if (ev && ev.event().pages.some(pg => pg.trigger === 3)) $gameSelfSwitches.setValue([$gameMap.mapId(), ev.eventId(), "A"], true);
        }
        $gameMap.requestRefresh();
        $gameScreen.startShake(0, 0, 0); for (let i = 1; i <= $gameScreen.maxPictures(); i++) $gameScreen.erasePicture(i);
        $gamePlayer.reserveTransfer(t[0], t[1], t[2], t[3] || 2, 0);
        TouchInput.clear(); Input.clear();
    }
}
const _cs2 = Scene_Map.prototype.createSpriteset;
Scene_Map.prototype.createSpriteset = function() {
    _cs2.call(this);
    this._rokudoSkip = new Sprite_RokudoSkip(); this.addChild(this._rokudoSkip);
};
})();
