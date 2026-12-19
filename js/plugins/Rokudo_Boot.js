//=============================================================================
// Rokudo_Boot.js — 티스토리(2ke) 시작화면과 연결
//=============================================================================
/*:
 * @target MZ
 * @plugindesc [로쿠도무라] 쯔꾸르 타이틀을 건너뛰고 바로 시작합니다. 티스토리 시작화면과 신호를 주고받습니다.
 * @author Claude
 * @help
 * 주소 끝에 ?mode=continue 가 붙으면 마지막 저장부터 이어하고,
 * 아니면 바로 새 게임으로 시작합니다.
 * 게임 안에서 「타이틀로」 가거나 게임 오버 후 타이틀로 가면
 * 바깥(티스토리) 시작화면으로 돌아가도록 신호를 보냅니다.
 * 티스토리 밖에서 그냥 열면 원래 쯔꾸르 타이틀이 나옵니다.
 * 화면은 항상 창 크기에 맞게 늘어납니다(비율 유지).
 * WASD로도 움직일 수 있습니다(W는 프롤로그 건너뛰기 겸용).
 * ?mode=wait 이면 준비만 해 두고, 바깥에서 「go」 신호가 오면 바로 시작합니다.
 */
(() => {
"use strict";
const inFrame = (() => { try { return window.parent && window.parent !== window; } catch (e) { return true; } })();
let mode = new URLSearchParams(location.search).get("mode") || "new";
const tell = (type, extra) => { if (inFrame) try { window.parent.postMessage(Object.assign({ rokudo: type }, extra || {}), "*"); } catch (e) {} };

// WASD 이동: W↑ A← S↓ D→ (방향키와 같이 씀). W는 프롤로그 「건너뛰기」 키도 겸함
Object.assign(Input.keyMapper, { 87: "up", 65: "left", 83: "down", 68: "right" });
window.addEventListener("keydown", e => { if (e.keyCode === 87) window.__rkW = true; });
window.addEventListener("keyup", e => { if (e.keyCode === 87) window.__rkW = false; });

// 화면 맞춤: 브라우저(PC)에서도 게임 화면을 창 크기에 맞게 늘림 (비율 유지)
// 쯔꾸르 기본값은 PC 브라우저에서 원래 크기(816×624)로만 그려서 테두리가 생김
Graphics._defaultStretchMode = function() { return true; };
const fitScreen = () => { try { Graphics._stretchEnabled = true; if (Graphics._updateAllElements) Graphics._updateAllElements(); } catch (e) {} };
fitScreen();
const _bootInit = Scene_Boot.prototype.initialize;
Scene_Boot.prototype.initialize = function() { _bootInit.apply(this, arguments); fitScreen(); };
const _bootStart = Scene_Boot.prototype.start;
Scene_Boot.prototype.start = function() { fitScreen(); _bootStart.apply(this, arguments); };
window.addEventListener("resize", () => setTimeout(fitScreen, 0));

// 미리 불러두기: 티스토리가 ?mode=wait 로 미리 열어두면, 엔진·데이터를 다 읽은 뒤
// 「새 게임/이어하기」 신호(go)가 올 때까지 기다렸다가 바로 시작 → 로딩 화면이 거의 안 보임
let goWaiting = null, goPending = null;
window.addEventListener("message", e => {
    const d = e.data || {};
    if (d.rokudo !== "go") return;
    try { if (WebAudio._context && WebAudio._context.state !== "running") WebAudio._context.resume(); } catch (_) {}
    if (goWaiting) { const f = goWaiting; goWaiting = null; f(d.mode || "new"); } else goPending = d.mode || "new";
});
const _start = Scene_Boot.prototype.startNormalGame;
Scene_Boot.prototype.startNormalGame = function() {
    if (!inFrame) return _start.call(this);
    if (mode === "wait") {
        const go = m => { mode = m; this.startNormalGame(); };
        if (goPending) { const m = goPending; goPending = null; return go(m); }
        goWaiting = go; tell("ready"); return;
    }
    this.checkPlayerLocation();
    if (mode === "continue" && DataManager.isAnySavefileExists()) {
        DataManager.loadGame(DataManager.latestSavefileId()).then(() => {
            Scene_Load.prototype.reloadMapIfUpdated.call(null);
            SceneManager.goto(Scene_Map);
            $gameSystem.onAfterLoad();
        }).catch(() => { DataManager.setupNewGame(); SceneManager.goto(Scene_Map); });
        SceneManager.goto(Scene_Base);
    } else {
        DataManager.setupNewGame();
        SceneManager.goto(Scene_Map);
    }
    tell("start", { mode: mode });
};

// 타이틀로 가려 하면 → 바깥 시작화면으로
const _goto = SceneManager.goto;
SceneManager.goto = function(sceneClass) {
    if (inFrame && sceneClass === Scene_Title) { tell("title"); AudioManager.stopAll(); return _goto.call(this, Scene_Base); }
    return _goto.call(this, sceneClass);
};

// 저장하면 → 바깥 「이어하기」 켜기
const _save = DataManager.saveGame;
DataManager.saveGame = function(id) {
    return _save.call(this, id).then(r => { tell("saved"); return r; });
};

// 인물 기록 추가 → 바깥 「기록」에도 알림
const _upd = Scene_Map.prototype.start;
Scene_Map.prototype.start = function() {
    _upd.call(this);
    if (!window.__rkShown) { window.__rkShown = true; tell("shown"); }
    const R = window.RokudoRec;
    if (R && !R._tolds) { R._tolds = true; const add = R.add.bind(R); R.add = id => { add(id); tell("rec", { id: id }); }; }
};
})();

// ── 쯔꾸르 기본 「로딩 원」 대신 티스토리와 같은 NOW LOADING, 짧은 로딩(0.4초 미만)은 아예 안 띄움 ──
(() => {
    const css = document.createElement("style");
    css.textContent = "#loadingSpinner{position:fixed!important;inset:0!important;margin:0!important;width:auto!important;height:auto!important;z-index:10!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#000;pointer-events:none}" +
        "#loadingSpinnerImage{display:none!important}" +
        "#loadingSpinner::before{content:'NOW LOADING';color:#d8213a;font:800 14px 'Nanum Myeongjo','Noto Serif JP',serif;letter-spacing:.35em}" +
        "#loadingSpinner::after{content:'';width:120px;height:2px;background:linear-gradient(90deg,transparent,#d8213a,transparent);background-size:200% 100%;animation:rkldm 1.1s linear infinite}" +
        "@keyframes rkldm{from{background-position:100% 0}to{background-position:-100% 0}}";
    (document.head || document.documentElement).appendChild(css);
    let t = null;
    const _s = Graphics.startLoading, _e = Graphics.endLoading;
    Graphics.startLoading = function() {
        if (t) return;
        t = setTimeout(() => { t = null; _s.call(Graphics); }, 400);
    };
    Graphics.endLoading = function() {
        if (t) { clearTimeout(t); t = null; }
        return _e.call(Graphics);
    };
})();

// ── 대사·나레이션: 클릭/Z/터치를 누르거나 누르고 있으면 기다림(\| \.)까지 건너뛰고 바로 뜨게 ──
(() => {
    const held = () => Input.isPressed("ok") || Input.isPressed("cancel") || TouchInput.isPressed();
    const _uw = Window_Message.prototype.updateWait;
    Window_Message.prototype.updateWait = function() {
        if (this._waitCount > 0 && (this._showFast || this.isTriggered())) { this._waitCount = 0; this._showFast = true; }
        return _uw.call(this);
    };
    const _sw = Window_Message.prototype.startWait;
    Window_Message.prototype.startWait = function(count) {
        if (this._showFast) return;
        _sw.call(this, count);
    };
    const _usf = Window_Message.prototype.updateShowFast;
    Window_Message.prototype.updateShowFast = function() {
        _usf.call(this);
        if (!this._showFast && this._textState && held() && this._rkHeld > 6) this._showFast = true;   // 누르고 있으면 빨리감기
        this._rkHeld = held() ? (this._rkHeld || 0) + 1 : 0;
    };
})();

// ── 맵 조명 그림(Kujo_…)은 맵 크기 그대로 깔고 화면을 따라 스크롤 ──
(() => {
    const _pp = Sprite_Picture.prototype.updatePosition;
    Sprite_Picture.prototype.updatePosition = function() {
        _pp.call(this);
        const p = this.picture();
        if (p && /^Kujo_/.test(p.name()) && $gameMap) {
            this.x = p.x() - $gameMap.displayX() * $gameMap.tileWidth();
            this.y = p.y() - $gameMap.displayY() * $gameMap.tileHeight();
        }
    };
})();

// ── 맵 위 사물(이벤트)이 내는 효과음은 멀수록 작게, 좌우로 들리게 (시시오도시 등) ──
(() => {
    const _pmc = Game_Character.prototype.processMoveCommand;
    Game_Character.prototype.processMoveCommand = function(command) {
        if (command.code === Game_Character.ROUTE_PLAY_SE && this instanceof Game_Event && $gamePlayer) {
            const se = Object.assign({}, command.parameters[0]);
            const dx = $gameMap.deltaX(this.x, $gamePlayer.x), dy = $gameMap.deltaY(this.y, $gamePlayer.y);
            const d = Math.hypot(dx, dy), k = Math.max(0, 1 - d / 16);
            if (k <= 0.02) return;
            se.volume = Math.round(se.volume * (0.15 + 0.85 * k * k));
            se.pan = Math.max(-80, Math.min(80, Math.round(dx * 8)));
            AudioManager.playSe(se); return;
        }
        _pmc.call(this, command);
    };
})();

// ── 시시오도시·잉어는 화면 밖에 있어도 계속 움직이게 (쯔꾸르는 원래 화면 근처 이벤트만 움직임) ──
(() => {
    const ALWAYS = /^(시시오도시|잉어)$/;
    const _near = Game_Event.prototype.isNearTheScreen;
    Game_Event.prototype.isNearTheScreen = function() {
        const ev = this.event();
        return (ev && ALWAYS.test(ev.name)) || _near.call(this);
    };
})();

// ── 시시오도시: 12장 각도 그림을 시간에 맞춰 부드럽게 (물 차며 살짝 내려감 → 휙 기울어 쏟음 → 탁! 튕김) ──
(() => {
    const playAt = (ev, name, vol) => {
        if (!$gamePlayer) return;
        const dx = $gameMap.deltaX(ev.x, $gamePlayer.x), dy = $gameMap.deltaY(ev.y, $gamePlayer.y);
        const k = Math.max(0, 1 - Math.hypot(dx, dy) / 16); if (k <= 0.02) return;
        AudioManager.playSe({ name, volume: Math.round(vol * (0.15 + 0.85 * k * k)), pitch: 96 + Math.floor(Math.random() * 9), pan: Math.max(-80, Math.min(80, Math.round(dx * 8))) });
    };
    window.RK_playAt = playAt;
    const ease = t => t * t * t;                       // 처음엔 천천히, 갈수록 빨라짐
    const frameOf = t => {                             // 쯔꾸르식: 몇 장만 또각또각 넘김 (부드러운 보간 없음)
        if (t < 170) return 0;                         // 물 받는 중
        if (t < 200) return 1;                         // 거의 다 참
        if (t < 210) return 5;                         // 기울기 1
        if (t < 220) return 9;                         // 기울기 2
        if (t < 250) return 11;                        // 쏟는 중
        if (t < 258) return 5;                         // 돌아오는 중
        return 0;                                      // 탁!
    };
    const CYCLE = 280;
    const _upd = Game_Event.prototype.update;
    Game_Event.prototype.update = function() {
        _upd.call(this);
        const ev = this.event();
        if (!ev || ev.name !== "시시오도시") return;
        this._rkT = ((this._rkT === undefined ? 100 : this._rkT) + 1) % CYCLE;
        const t = this._rkT;
        if (t === 220) playAt(this, "rk_shishi_pour", 60);
        if (t === 258) playAt(this, "rk_shishi_tok", 80);
        this._rkFrame = Math.max(0, Math.min(11, Math.round(frameOf(t))));
    };
    const _px = Sprite_Character.prototype.characterPatternX, _py = Sprite_Character.prototype.characterPatternY;
    Sprite_Character.prototype.characterPatternX = function() { const f = this._character._rkFrame; return f == null ? _px.call(this) : f % 3; };
    Sprite_Character.prototype.characterPatternY = function() { const f = this._character._rkFrame; return f == null ? _py.call(this) : Math.floor(f / 3); };
})();

// ── 최적화 ① 화면 색조(톤)가 0일 땐 화면 전체 색 필터를 떼어 냄 → 매 프레임 화면을 한 번 더 그리는 비용 절약 ──
(() => {
    const _ubf = Spriteset_Base.prototype.updateBaseFilters;
    Spriteset_Base.prototype.updateBaseFilters = function() {
        _ubf.call(this);
        const t = $gameScreen.tone(), idle = !t[0] && !t[1] && !t[2] && !t[3];
        if ((this._baseSprite.filters == null) !== idle) this._baseSprite.filters = idle ? null : [this._baseColorFilter];
    };
    const _uof = Spriteset_Base.prototype.updateOverallFilters;
    Spriteset_Base.prototype.updateOverallFilters = function() {
        _uof.call(this);
        const idle = !$gameScreen.flashColor()[3] && $gameScreen.brightness() >= 255;
        if ((this.filters == null) !== idle) this.filters = idle ? null : [this._overallColorFilter];
    };
})();

// ── 최적화 ② 설정 → 「가벼운 모드」: 불빛 번짐 그림을 끄고, 잉어·시시오도시는 화면 근처에서만 움직임 ──
(() => {
    ConfigManager.rkLite = false;
    const _make = ConfigManager.makeData, _apply = ConfigManager.applyData;
    ConfigManager.makeData = function() { const c = _make.call(this); c.rkLite = this.rkLite; return c; };
    ConfigManager.applyData = function(c) { _apply.call(this, c); this.rkLite = !!c.rkLite; };
    const _add = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function() { _add.call(this); this.addCommand("가벼운 모드 (렉 줄이기)", "rkLite"); };
    const _vis = Sprite_Picture.prototype.updateBitmap;
    Sprite_Picture.prototype.updateBitmap = function() {
        _vis.call(this);
        const p = this.picture();
        if (p && ConfigManager.rkLite && /^Kujo_.*_glow$/.test(p.name())) this.visible = false;
    };
    const _near = Game_Event.prototype.isNearTheScreen;
    Game_Event.prototype.isNearTheScreen = function() {
        if (ConfigManager.rkLite) return Game_CharacterBase.prototype.isNearTheScreen.call(this);
        return _near.call(this);
    };
})();

// ── 최적화 ③ 게임이 한 프레임 진행됐을 때만 화면을 그림 (120·144Hz 모니터에서 같은 화면을 2~3번씩 그리던 것 방지) ──
(() => {
    let last = -1;
    const _can = Graphics._canRender;
    Graphics._canRender = function() {
        if (!_can.call(this)) return false;
        if (this.frameCount === last) return false;
        last = this.frameCount; return true;
    };
})();
// ── 최적화 ④ 소리 없는 효과(이펙키어)는 애니메이션이 있을 때만 갱신 ──
(() => {
    const _ue = SceneManager.updateEffekseer;
    SceneManager.updateEffekseer = function() {
        const sc = this._scene, ss = sc && sc._spriteset;
        if (ss && ss._animationSprites && ss._animationSprites.length === 0) return;
        _ue.call(this);
    };
})();

// ── 최적화 ⑤ 미리 불러두기: 맵에 들어가고 조금 한가해지면, 다음에 쓸 그림·타일·효과음을 몰래 읽어 둠
//    (처음 스탠딩이 뜨거나 맵을 넘어갈 때·소리가 처음 날 때 '턱' 걸리는 것 방지)
(() => {
    const PICS = ["Akira_stand", "Shinya_stand", "Rk_dusk_mul", "Rk_dusk_add",
        "Kujo_out_dark", "Kujo_out_glow", "Kujo_path_dark", "Kujo_path_glow", "Kujo_in_dark", "Kujo_in_glow", "Kujo_shin_dark", "Kujo_shin_glow"];
    const CHARS = ["$Kujo_maid", "$Akira_sit", "$Shinya", "!$Kujo_shishi", "!$Kujo_furin", "!$Kujo_furin2", "!$Kujo_smoke", "$Kujo_koi_r", "$Kujo_koi_w", "$Kujo_koi_k"];
    const SES = ["rk_door_open", "rk_door_close", "rk_steps", "rk_shishi_pour", "rk_shishi_tok",
        "v_akira_01", "v_akira_02", "v_akira_03", "v_akira_04", "v_akira_05", "v_akira_06",
        "v_shinya_01", "v_shinya_02", "v_shinya_02b", "v_shinya_03", "v_shinya_04", "v_shinya_05", "v_shinya_06", "v_shinya_07"];
    let queued = false;
    const jobs = [];
    const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 800 }) : setTimeout(f, 120));
    const pump = () => { const j = jobs.shift(); if (!j) return; try { j(); } catch (e) {} idle(pump); };
    const _st = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        _st.call(this);
        if (queued) return; queued = true;
        for (const id of [7, 8, 9, 10]) {
            const t = $dataTilesets[id]; if (!t) continue;
            t.tilesetNames.forEach(n => n && jobs.push(() => ImageManager.loadTileset(n)));
        }
        PICS.forEach(n => jobs.push(() => ImageManager.loadPicture(n)));
        CHARS.forEach(n => jobs.push(() => ImageManager.loadCharacter(n)));
        SES.forEach(n => jobs.push(() => AudioManager.loadStaticSe({ name: n, volume: 0, pitch: 100, pan: 0 })));
        setTimeout(() => idle(pump), 1500);
    };
})();
// 미리 읽어 둔 효과음은 새로 받지 않고 바로 재생
(() => {
    const _ps = AudioManager.playSe;
    AudioManager.playSe = function(se) {
        if (se && se.name && this.isStaticSe(se)) return this.playStaticSe(se);
        return _ps.call(this, se);
    };
})();
// 「효과음 정지」 명령이 미리 읽어 둔 목소리·효과음도 멈추게
(() => {
    const _stop = AudioManager.stopSe;
    AudioManager.stopSe = function() {
        _stop.call(this);
        for (const b of this._staticBuffers) if (/^(v_|rk_)/.test(b.name)) b.stop();
    };
})();

// ── 연기: 「연기」 이벤트가 켜지면 문틈에서 부드러운 연기 입자가 피어올라 흔들리며 흩어짐 ──
(() => {
    let tex = null;
    const puff = () => {
        if (tex) return tex;
        const b = new Bitmap(32, 32), c = b.context, g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, "rgba(236,230,224,0.9)"); g.addColorStop(0.45, "rgba(220,214,208,0.45)"); g.addColorStop(1, "rgba(200,196,192,0)");
        c.fillStyle = g; c.fillRect(0, 0, 32, 32); b._baseTexture.update(); return (tex = b);
    };
    const _cc = Spriteset_Map.prototype.createCharacters;
    Spriteset_Map.prototype.createCharacters = function() {
        _cc.call(this);
        this._rkSmoke = new Sprite(); this._rkPuffs = []; this._rkT = 0; 
    };
    const _cp = Spriteset_Map.prototype.createPictures;
    Spriteset_Map.prototype.createPictures = function() { _cp.call(this); if (this._rkSmoke) this.addChild(this._rkSmoke); };   // 어둠 그림 위에 그려 또렷하게
    const _up = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() {
        _up.call(this);
        if (!this._rkSmoke) return;
        this._rkT++;
        const src = $gameMap.events().filter(e => e.characterName() === "!$Kujo_smoke");
        for (const sp of this._characterSprites) if (sp._character && sp._character.characterName && sp._character.characterName() === "!$Kujo_smoke") sp.visible = false;
        const tw = $gameMap.tileWidth();
        for (const e of src) {
            if (this._rkT % 4 !== 0) continue;
            const s = new Sprite(puff()); s.anchor.set(0.5, 0.5); s.blendMode = 0;
            s._ox = e.screenX() - tw * 0.5 + 6 + Math.random() * 6; s._oy = e.screenY() - tw - 4;
            s._life = 0; s._max = 140 + Math.random() * 60; s._ph = Math.random() * 6.28; s._dr = 0.25 + Math.random() * 0.25;
            this._rkSmoke.addChild(s); this._rkPuffs.push(s);
        }
        for (let i = this._rkPuffs.length - 1; i >= 0; i--) {
            const s = this._rkPuffs[i], t = ++s._life / s._max;
            if (t >= 1) { this._rkSmoke.removeChild(s); this._rkPuffs.splice(i, 1); continue; }
            s.x = s._ox + Math.sin(s._ph + s._life * 0.045) * (3 + t * 14) + t * 10;
            s.y = s._oy - s._life * s._dr * 1.3;
            const k = 0.4 + t * 2.0; s.scale.set(k * 1.25, k);
            s.opacity = 255 * Math.min(1, t * 6) * Math.pow(1 - t, 1.4) * 0.65;
        }
    };
})();
