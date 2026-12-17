//=============================================================================
// Rokudo_Menu.js — 逢魔時 메뉴 화면 (간단하게)
//=============================================================================
/*:
 * @target MZ
 * @plugindesc [로쿠도무라] ESC 메뉴를 소지품·인물 기록·저장·설정·타이틀로 만 남기고 보기 좋게 바꿉니다.
 * @author Claude
 * @help
 * 레벨·HP·스킬·장비·소지금 같은 전투용 항목을 없앱니다.
 * 왼쪽 아래에 지금 있는 곳과 플레이 시간이 나옵니다.
 * Rokudo_Records 가 켜져 있으면 「인물 기록」이 메뉴에 들어갑니다.
 */
(() => {
"use strict";
const IH = 44;
// 검은 상자 + 밝은 테두리 + 붉은 바깥선 (타이틀 메뉴와 같은 모양)
function drawPanel(win) {
    const b = win.contentsBack, w = b.width, h = b.height;
    b.clear();
    b.fillRect(0, 0, w, h, "#5a1a22");
    b.fillRect(1, 1, w - 2, h - 2, "#000000");
    b.fillRect(3, 3, w - 6, h - 6, "#d9cccc");
    b.fillRect(5, 5, w - 10, h - 10, "rgba(8,3,5,0.92)");
}

// ---- 명령 창 ----
const C = Window_MenuCommand.prototype;
C.makeCommandList = function() {
    this.addCommand("소지품", "item", this.areMainCommandsEnabled());
    if (window.RokudoRec) this.addCommand("인물 기록", "rokudoRec", true);
    this.addCommand("저장", "save", this.isSaveEnabled());
    this.addCommand("설정", "options", this.isOptionsEnabled());
    this.addCommand("타이틀로", "gameEnd", this.isGameEndEnabled());
};
const _cinit = C.initialize;
C.initialize = function(rect) { _cinit.call(this, rect); this.setBackgroundType(2); this.paint(); };
C.itemHeight = function() { return IH; };
C.updatePadding = function() { this.padding = 10; };
C.itemPadding = function() { return 0; };
C.refreshCursor = function() { this.setCursorRect(0, 0, 0, 0); };
const _csel = C.select;
C.select = function(i) { _csel.call(this, i); if (this._list && this.contents) this.paint(); };
C.drawItemBackground = function() {};
C.drawAllItems = function() { drawPanel(this); Window_Selectable.prototype.drawAllItems.call(this); };
C.drawItem = function(index) {
    const r = this.itemRect(index), on = index === this.index(), ok = this.isCommandEnabled(index);
    const x = r.x + 8, y = r.y + 4, w = r.width - 16, h = r.height - 6;
    if (on) this.contents.gradientFillRect(x, y, w, h, "rgba(216,33,58,0.5)", "rgba(216,33,58,0.05)", false);
    this.resetFontSettings(); this.contents.fontSize = 22;
    const ty = r.y + (r.height - this.lineHeight()) / 2 + 1;
    if (on) { this.changeTextColor("#ff4058"); this.contents.fontSize = 13; this.drawText("▶", x + 10, ty, 20); this.contents.fontSize = 22; }
    this.changeTextColor(ok ? "#f1e9e9" : "#5e4448"); this.changePaintOpacity(true);
    this.drawText(this.commandName(index), x + 36, ty, w - 44, "left");
};

// ---- 정보 창 (장소 · 시간 · 주인공) ----
class Window_RokudoInfo extends Window_Base {
    initialize(rect) { super.initialize(rect); this.setBackgroundType(2); this._t = 0; this.refresh(); }
    updatePadding() { this.padding = 10; }
    refresh() {
        drawPanel(this); const c = this.contents; c.clear();
        const actor = $gameParty.leader();
        if (actor) this.drawCharacter(actor.characterName(), actor.characterIndex(), 44, 86);
        const info = $dataMapInfos[$gameMap.mapId()], place = $gameMap.displayName() || (info ? info.name : "");
        this.resetFontSettings();
        c.fontSize = 15; this.changeTextColor("#9c7471"); this.drawText("지금 있는 곳", 92, 12, 220);
        c.fontSize = 22; this.changeTextColor("#f1e9e9"); this.drawText(place, 92, 34, this.contentsWidth() - 104);
        c.fontSize = 15; this.changeTextColor("#9c7471"); this.drawText("플레이 시간", 92, 70, 120);
        c.fontSize = 18; this.changeTextColor("#e6dada"); this.drawText($gameSystem.playtimeText(), 200, 70, this.contentsWidth() - 212, "right");
    }
    update() { super.update(); if (++this._t % 30 === 0) this.refresh(); }
}

// ---- 메뉴 장면 ----
const S = Scene_Menu.prototype;
S.create = function() {
    Scene_MenuBase.prototype.create.call(this);
    this.createCommandWindow();
    this._infoWindow = new Window_RokudoInfo(this.infoWindowRect());
    this.addWindow(this._infoWindow);
};
S.start = function() { Scene_MenuBase.prototype.start.call(this); };
S.commandWindowRect = function() {
    const n = window.RokudoRec ? 5 : 4, w = 240, h = n * IH + 20;
    return new Rectangle(Graphics.boxWidth - w - 28, 28, w, h);
};
S.infoWindowRect = function() {
    const w = 380, h = 128;
    return new Rectangle(28, Graphics.boxHeight - h - 28, w, h);
};
S.createBackground = function() {
    Scene_MenuBase.prototype.createBackground.call(this);
    this.setBackgroundOpacity(150);
};
// 소지품: 무기·방어구 칸 없이 「소지품 / 중요한 것」만
Window_ItemCategory.prototype.makeCommandList = function() {
    this.addCommand("소지품", "item");
    this.addCommand("중요한 것", "keyItem");
};
Window_ItemCategory.prototype.maxCols = function() { return 2; };
// 쓰지 않는 창을 찾는 기본 동작이 있어도 멈추지 않게
S.commandPersonal = function() { this._commandWindow.activate(); };
S.commandFormation = function() { this._commandWindow.activate(); };
})();
