//=============================================================================
// Rokudo_Title.js — 逢魔時 타이틀 화면
//=============================================================================
/*:
 * @target MZ
 * @plugindesc [로쿠도무라] 타이틀 메뉴를 逢魔時 스타일(검붉은 상자, ▶ 선택)로 바꿉니다.
 * @author Claude
 * @help
 * 타이틀 배경은 데이터베이스 → 시스템 1 → 타이틀 화면에서 Rokudo_Title 로 지정됩니다.
 * 게임 제목 글자는 그림에 들어 있으므로 「게임 제목 표시」는 끕니다.
 */
(() => {
"use strict";
const IH = 40, WW = 220;
const W = Window_TitleCommand.prototype;

const _init = W.initialize;
W.initialize = function(rect) { _init.call(this, rect); this.setBackgroundType(2); this.paint(); };
W.itemHeight = function() { return IH; };
W.refreshCursor = function() { this.setCursorRect(0, 0, 0, 0); };
const _select = W.select;
W.select = function(i) { _select.call(this, i); if (this._list && this.contents) this.paint(); };
W.drawItemBackground = function() {};
W.drawAllItems = function() {
    const b = this.contentsBack, w = b.width, h = b.height;
    b.clear();
    b.fillRect(0, 0, w, h, "#5a1a22");
    b.fillRect(1, 1, w - 2, h - 2, "#000000");
    b.fillRect(3, 3, w - 6, h - 6, "#d9cccc");
    b.fillRect(5, 5, w - 10, h - 10, "rgba(0,0,0,0.9)");
    Window_Selectable.prototype.drawAllItems.call(this);
};
W.drawItem = function(index) {
    const r = this.itemRect(index), on = index === this.index(), ok = this.isCommandEnabled(index);
    const x = r.x + 8, y = r.y + 4, w = r.width - 16, h = r.height - 4;
    if (on) this.contents.gradientFillRect(x, y, w, h, "rgba(216,33,58,0.45)", "rgba(216,33,58,0.05)", false);
    this.resetFontSettings();
    this.contents.fontSize = 21;
    const ty = r.y + (r.height - this.lineHeight()) / 2 + 2;
    if (on) { this.changeTextColor("#ff4058"); this.contents.fontSize = 13; this.drawText("▶", x + 8, ty, 20); this.contents.fontSize = 21; }
    this.changeTextColor(ok ? "#f1e9e9" : "#5e4448");
    this.changePaintOpacity(true);
    this.drawText(this.commandName(index), x + 32, ty, w - 40, "left");
};
W.updatePadding = function() { this.padding = 10; };
W.itemPadding = function() { return 0; };

Scene_Title.prototype.commandWindowRect = function() {
    const rows = 3, wh = rows * IH + 20;
    return new Rectangle((Graphics.boxWidth - WW) / 2, 410, WW, wh);
};
})();
