"use strict";

// ==============================
// HTML要素
// ==============================

const characterArea = document.getElementById("characterArea");
const character = document.getElementById("character");
const hair = document.getElementById("hair");
const face = document.getElementById("face");
const breasts = document.getElementById("breasts");

const soundButton = document.getElementById("soundButton");
const soundIcon = document.getElementById("soundIcon");

// ==============================
// 効果音
// ==============================

const clickSound = new Audio("./sounds/click.mp3");
const undressingSound = new Audio("./sounds/undressing.mp3");
const breakSound = new Audio("./sounds/break.mp3");

clickSound.preload = "auto";
undressingSound.preload = "auto";
breakSound.preload = "auto";

let soundEnabled = true;

function playSound(audio) {
  if (!soundEnabled) return;

  audio.currentTime = 0;

  audio.play().catch(error => {
    console.warn("効果音の再生に失敗しました:", error);
  });
}

// ==============================
// ゲーム進行状態
// ==============================

// 0～5：脱衣演出
// 6：character6
// 7：character7 + breasts1
// 8：胸の成長中

let phase = 0;
let isWaiting = false;

// ==============================
// 胸の成長設定
// ==============================

const GROWTH_PER_CLICK = 0.005;

// breasts1、2の成長条件
const STAGE1_LIMIT = 50;
const STAGE2_LIMIT = 100;

// 表情の切り替え間隔
const FACE_INTERVAL = {
  1: 15,
  2: 30,
  3: 50
};

// 現在の胸の段階
let breastStage = 1;

// 現在の段階での成長カウント
let stageClicks = 0;

// 胸の拡大率
let scale = 1;

// 胸の下方向への移動量
let offsetY = 0;

// 最後に胸をクリックした時刻
let lastClickTime = 0;

// ==============================
// キャラクター画像切り替え
// ==============================

function updateCharacter(number) {
  character.src = `./images/character${number}.png`;
}

// ==============================
// 胸画像・表情画像切り替え
// ==============================

function updateBreastImage() {
  breasts.src = `./images/breasts${breastStage}.png`;
}

function updateFaceImage() {
  const interval = FACE_INTERVAL[breastStage];

  const faceCount = breastStage === 3 ? 4 : 3;

  // 最初はface1、その後順番に切り替える
  const index = Math.floor((stageClicks - 1) / interval) % faceCount + 1;

  face.src = `./images/face${index}.png`;
}

// ==============================
// 胸のサイズと位置を反映
// ==============================

function updateBreastDisplay() {
  breasts.style.transform =
    `translateY(${offsetY}px) scale(${scale})`;
}

// ==============================
// 胸の成長を初期状態に戻す
// ==============================

function resetBreastGrowth() {
  stageClicks = 0;
  scale = 1;
  offsetY = 0;

  face.src = "./images/face1.png";

  updateBreastDisplay();
}

// ==============================
// クリック速度による成長倍率
// ==============================

function getGrowthMultiplier() {
  const now = Date.now();

  if (lastClickTime === 0) {
    lastClickTime = now;
    return 1;
  }

  const interval = now - lastClickTime;

  lastClickTime = now;

  if (interval <= 200) {
    return 3;
  }

  if (interval <= 400) {
    return 2;
  }

  return 1;
}

// ==============================
// 胸の成長処理
// ==============================

function growBreasts() {

  const multiplier = getGrowthMultiplier();

  // クリック速度に応じて成長量を増やす
  stageClicks += multiplier;

  scale += GROWTH_PER_CLICK * multiplier;

  // 成長量1につき1px下へ移動
  offsetY += multiplier;

  // 表情を更新
  updateFaceImage();

  // 胸の表示を更新
  updateBreastDisplay();

  playSound(clickSound);

  // breasts1からbreasts2へ
  if (breastStage === 1 && stageClicks >= STAGE1_LIMIT) {

    breastStage = 2;

    resetBreastGrowth();

    updateBreastImage();
    updateFaceImage();

    return;
  }

  // breasts2からbreasts3へ
  if (breastStage === 2 && stageClicks >= STAGE2_LIMIT) {

    breastStage = 3;

    resetBreastGrowth();

    updateBreastImage();
    updateFaceImage();

    return;
  }
}

// ==============================
// キャラクターのクリック処理
// ==============================

function handleCharacterClick() {

  // 脱衣演出中の待ち時間
  if (isWaiting) return;

  // ------------------------------
  // character0～character5
  // ------------------------------

  if (phase < 5) {

    phase++;

    updateCharacter(phase);

    playSound(undressingSound);

    // 1秒間操作を受け付けない
    isWaiting = true;

    setTimeout(() => {
      isWaiting = false;
    }, 1000);

    return;
  }

  // ------------------------------
  // character5 → character6
  // ------------------------------

  if (phase === 5) {

    phase = 6;

    updateCharacter(6);

    playSound(clickSound);

    return;
  }

  // ------------------------------
  // character6 → character7
  // ブラジャー破壊演出
  // ------------------------------

  if (phase === 6) {

    phase = 7;

    updateCharacter(7);

    breastStage = 1;

    resetBreastGrowth();

    breasts.hidden = false;
    face.hidden = false;

    updateBreastImage();

    face.src = "./images/face1.png";

    playSound(breakSound);

    return;
  }

  // ------------------------------
  // character7以降：胸の成長
  // ------------------------------

  if (phase === 7) {

    growBreasts();

  }
}

// ==============================
// キャラクタークリックイベント
// ==============================

characterArea.addEventListener("click", handleCharacterClick);

// ==============================
// 効果音ON/OFF
// ==============================

soundButton.addEventListener("click", () => {

  soundEnabled = !soundEnabled;

  if (soundEnabled) {

    soundIcon.src = "./images/sound-on.png";
    soundIcon.alt = "効果音 ON";

  } else {

    soundIcon.src = "./images/sound-off.png";
    soundIcon.alt = "効果音 OFF";

  }

});

// ==============================
// 初期表示
// ==============================

updateCharacter(0);

breasts.hidden = true;
face.hidden = true;

hair.hidden = false;