//=============================================================================
// Rokudo_Records.js — 로쿠도무라 인물 도감 (픽셀풍)
//=============================================================================
/*:
 * @target MZ
 * @plugindesc [로쿠도무라] 인물 도감(목록 + 픽셀 카드)과 메뉴의 「인물 기록」을 추가합니다.
 * @author Claude
 *
 * @param slots
 * @text 도감 칸 수
 * @desc 목록에 보일 칸 수. 아직 등록 안 된 칸은 ？？？ 로 보입니다.
 * @type number
 * @default 6
 *
 * @command add
 * @text 기록 추가
 * @arg id
 * @text 인물
 * @type select
 * @option 쿠죠 아키라
 * @value akira
 * @option 소우카와 신야
 * @value shinya
 * @default akira
 *
 * @command show
 * @text 기록 카드 보기
 * @arg id
 * @text 인물
 * @type select
 * @option 쿠죠 아키라
 * @value akira
 * @option 소우카와 신야
 * @value shinya
 * @default akira
 *
 * @command list
 * @text 도감 열기
 *
 * @command danger
 * @text 위험도 바꾸기
 * @arg id
 * @text 인물
 * @type select
 * @option 쿠죠 아키라
 * @value akira
 * @option 소우카와 신야
 * @value shinya
 * @default akira
 * @arg value
 * @text 위험도 (0~100)
 * @type number
 * @max 100
 * @default 50
 *
 * @command secret
 * @text 비밀 공개
 * @desc ？？？？？ 대신 보일 글을 정합니다.
 * @arg id
 * @text 인물
 * @type select
 * @option 쿠죠 아키라
 * @value akira
 * @option 소우카와 신야
 * @value shinya
 * @default akira
 * @arg text
 * @text 비밀 내용
 * @default
 *
 * @help
 * 글씨: fonts/Galmuri11.woff2, Galmuri14.woff2, Galmuri9.woff2 (갈무리, OFL)
 * 초상화: img/pictures/Akira_px.png, Shinya_px.png
 * 조건 분기 → 스크립트: RokudoRec.has("akira")
 */
(() => {
"use strict";
const PEOPLE = {"akira": {"name": "쿠죠 아키라", "kanji": "九条 玲", "kana": "くじょう あきら", "tags": ["쿠죠 가의 아가씨", "이번 세대 신의 신부"], "img": "Akira_px", "info": "로쿠도무라의 주인인 쿠죠 가문의 아가씨. 이번 세대의 신의 신부로, 스무 살 생일에 혼례를 올린 뒤 교토의 쿠죠 본가로 올라갈 예정이다.\n생활의 대부분을 저택 안에서 보내 마을에 모습을 드러내는 일이 드물다. 가끔 눈에 띌 때면 늘 은은한 미소를 띠고 있으며, 귀족 집안답게 단정하고 느긋한 말씨를 쓴다.\n마을 사람들에게는 마을을 위해 시집가는 고귀한 아가씨로 여겨진다.", "no": "01", "sprite": "$Akira_sit", "short": "신의 신부", "danger": 60, "place": "쿠죠 저택 · 대광간", "role": "신의 신부", "status": "쿠죠 가의 아가씨"}, "shinya": {"name": "소우카와 신야", "kanji": "宗川 真夜", "kana": "そうかわ しんや", "tags": ["로쿠도무라 출신", "귀성한 대학생"], "img": "Shinya_px", "info": "로쿠도무라 출신으로, 도시의 대학에 다니다 여름방학을 맞아 귀성한 대학생.\n말수가 적고 무뚝뚝하며, 입을 열면 비꼬는 말이 먼저 나온다. 어릴 때부터 누구보다 마을을 떠나고 싶어 하던 아이로 알려져 있다.\n이번에 돌아온 뒤로는 어딘가 지쳐 보이고, 이유를 알 수 없는 행동을 하거나 특정 사람 주변을 맴도는 모습이 종종 눈에 띈다.", "no": "02", "sprite": "$Shinya", "short": "귀성한 대학생", "danger": 30, "place": "쿠죠 저택 앞", "role": "귀성한 대학생", "status": "로쿠도무라 출신"}};
const ORDER = ["akira", "shinya"];
const SLOTS = Number(PluginManager.parameters("Rokudo_Records").slots || 6);
const CSS = `
@font-face{font-family:RG11;src:url(fonts/Galmuri11.woff2)}@font-face{font-family:RG14;src:url(fonts/Galmuri14.woff2)}@font-face{font-family:RG9;src:url(fonts/Galmuri9.woff2)}
#rrec-ov{position:fixed;z-index:1000;overflow:hidden}
#rrec-ov *{box-sizing:border-box}
.rrec-lo h2,.rrec-lo p,.rrec-lo div{margin:0}
.rrec-root{position:absolute;left:0;top:0;width:816px;height:624px;transform-origin:0 0;background:rgba(0,0,0,.55);opacity:0;transition:opacity .2s;user-select:none;-webkit-user-select:none}
.rrec-root.on{opacity:1}
.rrec-lo{position:absolute;left:0;top:0;width:408px;height:312px;transform:scale(2);transform-origin:0 0;font:11px/1 RG11,monospace;color:#fff;-webkit-font-smoothing:none}
.rw{position:absolute;background:#0a0408;border:1px solid #fff;outline:1px solid #000;box-shadow:inset 0 0 0 1px #000,inset 0 0 0 2px #7a1a26}
.rhd{left:8px;top:8px;width:392px;height:22px;padding:6px 8px;color:#ffe08a;letter-spacing:1px}
.rhd b{float:right;font-weight:400;color:#fff}
.rls{left:8px;top:34px;width:116px;height:270px;padding:8px 4px}
.rit{position:relative;height:18px;padding:4px 4px 0 14px;display:flex;justify-content:space-between;margin-bottom:3px;cursor:pointer;white-space:nowrap;overflow:hidden}
.rit em{font:9px RG9,monospace;font-style:normal;color:#8a7074;padding-top:1px}
.rit:hover{background:#2a0e14}
.rit.on{background:#5a1a26}
.rit.on::before{content:"▶";position:absolute;left:3px;top:4px;font-size:8px;color:#ff5a6e;animation:rb 1s steps(2) infinite}
.rit.lk{color:#4e3a3e}
@keyframes rb{50%{opacity:0}}
.rft{position:absolute;left:10px;bottom:6px;font:9px RG9,monospace;color:#6e5a5e}
.rft span{cursor:pointer}
.rpf{left:128px;top:34px;width:88px;height:112px;padding:4px}
.rpf img{display:block;width:80px;height:104px;object-fit:cover;object-position:50% 0;image-rendering:pixelated}
.rpf .lock{width:80px;height:104px;display:grid;place-items:center;background:#140a0c;color:#4e3a3e;font:24px RG14,monospace}
.rst{left:220px;top:34px;width:180px;height:112px;padding:8px}
.rst h2{font:13px RG14,monospace;margin:0 0 2px;font-weight:400}
.rrec-lo .rst .k{font:9px RG9,monospace;color:#b8a0a4;margin:0 0 7px;white-space:nowrap}
.rrec-lo .rr{display:flex;margin:4px 0;white-space:nowrap}.rr>span:first-child{width:42px;flex:none;color:#ffe08a}
.rhp{display:inline-block;width:80px;height:6px;background:#300;border:1px solid #fff;margin-top:2px}.rhp i{display:block;height:100%;background:#e8263c}
.rq{color:#5e5458}
.rmm{left:128px;top:150px;width:272px;height:154px;padding:9px 9px 14px}
.rrec-lo .rmm .h{color:#ffe08a;margin:0 0 5px}
.rmm .tx{height:118px;overflow-y:auto;line-height:1.65;padding-right:44px;scrollbar-width:none;word-break:keep-all}
.rmm .tx::-webkit-scrollbar{display:none}
.rmm .tx p{margin:0 0 4px}
.rmm .sp{position:absolute;right:6px;bottom:6px;width:48px;height:48px;image-rendering:pixelated;transform:scale(.75);transform-origin:bottom right}
.rmm .c{position:absolute;left:130px;bottom:3px;animation:rb 1s steps(2) infinite}
`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const R = window.RokudoRec = {
    data() { return $gameSystem._rokudoRec || ($gameSystem._rokudoRec = {}); },
    extra() { return $gameSystem._rokudoRecX || ($gameSystem._rokudoRecX = {}); },
    has(id) { return !!this.data()[id]; },
    add(id) { if (PEOPLE[id]) this.data()[id] = true; },
    list() { return ORDER.filter(id => this.has(id)); },
    danger(id) { const x = this.extra()[id]; return x && x.danger != null ? x.danger : (PEOPLE[id] ? PEOPLE[id].danger : 0); },
    secret(id) { const x = this.extra()[id]; return x && x.secret ? x.secret : null; },
    open(startId) { SceneManager.push(Scene_RokudoRec); SceneManager.prepareNextScene(startId || null); }
};
const setX = (id, k, v) => { const e = R.extra(); e[id] = Object.assign({}, e[id], { [k]: v }); };

class RecOverlay {
    constructor(startId, onClose) {
        this.onClose = onClose;
        this.slots = [];
        for (let i = 0; i < Math.max(SLOTS, ORDER.length); i++) this.slots.push(ORDER[i] && R.has(ORDER[i]) ? ORDER[i] : null);
        let i = startId ? this.slots.indexOf(startId) : this.slots.findIndex(x => x);
        this.i = i < 0 ? 0 : i;
        if (!document.getElementById("rrec-css")) { const s = document.createElement("style"); s.id = "rrec-css"; s.textContent = CSS; document.head.appendChild(s); }
        else document.getElementById("rrec-css").textContent = CSS;
        const ov = this.ov = document.createElement("div"); ov.id = "rrec-ov";
        ["mousedown", "mouseup", "mousemove", "touchstart", "touchmove", "touchend", "wheel", "pointerdown", "pointerup", "contextmenu"].forEach(e => ov.addEventListener(e, ev => ev.stopPropagation(), { passive: true }));
        this.root = document.createElement("div"); this.root.className = "rrec-root"; ov.appendChild(this.root);
        this.root.addEventListener("click", e => {
            const it = e.target.closest && e.target.closest("[data-i]");
            if (it) { this.select(+it.dataset.i); return; }
            if (e.target.closest && e.target.closest("[data-close]")) this.close();
            if (e.target === this.root) this.close();
        });
        this.fit = this.fit.bind(this); window.addEventListener("resize", this.fit);
        document.body.appendChild(ov); this.fit(); this.render();
        requestAnimationFrame(() => this.root.classList.add("on"));
    }
    fit() {
        const cv = Graphics._canvas || document.querySelector("canvas"), r = cv.getBoundingClientRect();
        Object.assign(this.ov.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
        if (window.RK_POR) { const LW = 420, k = r.width / LW; this.root.style.width = LW + "px"; this.root.style.height = (r.height / k) + "px"; this.root.style.transform = "scale(" + k + ")"; this.root.classList.add("por"); }
        else { this.root.style.width = ""; this.root.style.height = ""; this.root.classList.remove("por"); this.root.style.transform = "scale(" + (r.width / 816) + "," + (r.height / 624) + ")"; }
    }
    render() {
        const got = this.slots.filter(x => x).length, id = this.slots[this.i], P = id && PEOPLE[id];
        let h = '<div class="rrec-lo"><div class="rw rhd">◆ 人物図鑑<b>기록 ' + got + ' / ' + this.slots.length + '</b></div>';
        h += '<div class="rw rls">' + this.slots.map((s, k) => '<div class="rit' + (k === this.i ? " on" : "") + (s ? "" : " lk") + '" data-i="' + k + '">' + (s ? esc(PEOPLE[s].name) : "？？？") + '<em>' + String(k + 1).padStart(2, "0") + '</em></div>').join("") +
             '<div class="rft">↑↓ 고르기　<span data-close>X 닫기</span></div></div>';
        if (P) {
            const sec = R.secret(id);
            h += '<div class="rw rpf"><img src="img/pictures/' + P.img + '.png" alt=""></div>' +
                 '<div class="rw rst"><h2>' + esc(P.name) + '</h2><div class="k">' + esc(P.kanji.replace(/\s/g, "")) + ' ' + esc(P.kana) + '</div>' +
                 '<div class="rr"><span>신분</span><span>' + esc(P.status) + '</span></div>' +
                 '<div class="rr"><span>역할</span><span>' + esc(P.role) + '</span></div>' +
                 '<div class="rr"><span>위험도</span><span class="rhp"><i style="width:' + Math.max(0, Math.min(100, R.danger(id))) + '%"></i></span></div>' +
                 '<div class="rr"><span>비밀</span>' + (sec ? '<span>' + esc(sec) + '</span>' : '<span class="rq">？？？？？</span>') + '</div></div>' +
                 '<div class="rw rmm"><div class="h">◆ 메모</div><div class="tx">' + P.info.split("\n").map(t => "<p>" + esc(t) + "</p>").join("") + '</div>' +
                 '<div class="sp" style="background:url(\'img/characters/' + encodeURI(P.sprite) + '.png\') -48px 0"></div><span class="c">▼</span></div>';
        } else {
            h += '<div class="rw rpf"><div class="lock">？</div></div>' +
                 '<div class="rw rst"><h2>？？？</h2><div class="k">　</div><div class="rr"><span>신분</span><span class="rq">？？？</span></div><div class="rr"><span>역할</span><span class="rq">？？？</span></div></div>' +
                 '<div class="rw rmm"><div class="h">◆ 메모</div><div class="tx"><p class="rq">아직 만나지 않았다.</p></div></div>';
        }
        this.root.innerHTML = h + '</div>';
    }
    select(k) { if (k < 0 || k >= this.slots.length || k === this.i) return; this.i = k; try { SoundManager.playCursor(); } catch (e) {} this.render(); }
    move(d) { this.select((this.i + d + this.slots.length) % this.slots.length); }
    scroll(d) { const tx = this.root.querySelector(".rmm .tx"); if (tx) tx.scrollTop += d; }
    close() {
        if (this.closed) return; this.closed = true;
        window.removeEventListener("resize", this.fit);
        this.root.classList.remove("on"); setTimeout(() => this.ov.remove(), 200);
        this.onClose();
    }
}

class Scene_RokudoRec extends Scene_MenuBase {
    prepare(startId) { this._startId = startId; }
    needsCancelButton() { return false; }
    start() { super.start(); this._ov = new RecOverlay(this._startId, () => { this._closing = 12; }); }
    update() {
        super.update();
        if (this._closing != null) { if (--this._closing <= 0) { this._closing = null; this.popScene(); } return; }
        if (!this._ov) return;
        if (Input.isTriggered("ok") || Input.isTriggered("cancel")) { SoundManager.playCancel(); this._ov.close(); }
        else if (Input.isRepeated("up")) this._ov.move(-1);
        else if (Input.isRepeated("down")) this._ov.move(1);
        else if (Input.isPressed("right") || Input.isPressed("pagedown")) this._ov.scroll(4);
        else if (Input.isPressed("left") || Input.isPressed("pageup")) this._ov.scroll(-4);
        TouchInput.clear();
    }
}
window.Scene_RokudoRec = Scene_RokudoRec;

PluginManager.registerCommand("Rokudo_Records", "add", a => R.add(a.id));
PluginManager.registerCommand("Rokudo_Records", "show", a => R.open(a.id));
PluginManager.registerCommand("Rokudo_Records", "list", () => R.open(null));
PluginManager.registerCommand("Rokudo_Records", "danger", a => setX(a.id, "danger", Number(a.value)));
PluginManager.registerCommand("Rokudo_Records", "secret", a => setX(a.id, "secret", a.text));

// 메뉴에 「인물 기록」 (Rokudo_Menu 가 없을 때용)
const _addOrig = Window_MenuCommand.prototype.addOriginalCommands;
Window_MenuCommand.prototype.addOriginalCommands = function() { _addOrig.call(this); this.addCommand("인물 기록", "rokudoRec", true); };
const _cmdWin = Scene_Menu.prototype.createCommandWindow;
Scene_Menu.prototype.createCommandWindow = function() { _cmdWin.call(this); this._commandWindow.setHandler("rokudoRec", () => R.open(null)); };
})();
