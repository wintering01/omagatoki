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
