
"use strict";

// ==============================
// HTML要素
// ==============================

const characterArea = document.getElementById("characterArea");

const character = document.getElementById("character");
const halo = document.getElementById("halo");

const hair = document.getElementById("hair");
const face = document.getElementById("face");
const breasts = document.getElementById("breasts");

const soundButton = document.getElementById("soundButton");
const soundIcon = document.getElementById("soundIcon");

// ==============================
// 設定
// ==============================

// 1カウントあたりの胸の拡大率
const GROWTH_PER_CLICK = 0.005;

// 下がり幅
const OFFSET_PER_CLICK_PC = 1;
const OFFSET_PER_CLICK_MOBILE = 0.25;

// 各段階の成長上限
const STAGE1_LIMIT = 50;
const STAGE2_LIMIT = 100;
const STAGE3_LIMIT = 70;

// キャラクター切り替え時の待ち時間
const CHARACTER_WAIT = 500;

// 表情切り替え条件
const FACE_CHANGE = {
  1: 25,
  2: 50,
  3: 60
};

// ==============================
// ゲーム状態
// ==============================

let phase = 0;
let isWaiting = false;

let breastStage = 1;
let stageClicks = 0;

let scale = 1;
let offsetY = 0;

let lastClickTime = 0;

let soundEnabled = true;

// 現在の表情番号
let currentFaceNumber = 1;

// ==============================
// スマホ判定
// ==============================

function isMobile() {
  return window.matchMedia(
    "(max-width: 600px)"
  ).matches;
}

// ==============================
// 効果音
// ==============================

const clickSound = new Audio("./sounds/click.mp3");

const undressingSound = new Audio(
  "./sounds/undressing.mp3"
);

const breakSound = new Audio(
  "./sounds/break.mp3"
);

clickSound.preload = "auto";
undressingSound.preload = "auto";
breakSound.preload = "auto";

function playSound(audio) {

  if (!soundEnabled) return;

  audio.currentTime = 0;

  audio.play().catch(error => {
    console.warn(
      "効果音の再生に失敗しました:",
      error
    );
  });

}

// ==============================
// 画像の先読み
// ==============================

const preloadImages = [];

function preloadAllImages() {

  const imagePaths = [];

  // character0～7
  for (let i = 0; i <= 7; i++) {
    imagePaths.push(
      `./images/character${i}.png`
    );
  }

  // face1～4
  for (let i = 1; i <= 4; i++) {
    imagePaths.push(
      `./images/face${i}.png`
    );
  }

  // breasts1～3
  for (let i = 1; i <= 3; i++) {
    imagePaths.push(
      `./images/breasts${i}.png`
    );
  }

  // その他の画像
  imagePaths.push(
    "./images/halo.png",
    "./images/hair.png",
    "./images/sound-on.png",
    "./images/sound-off.png"
  );

  const promises = imagePaths.map(path => {

    return new Promise(resolve => {

      const img = new Image();

      img.onload = () => {
        resolve(true);
      };

      img.onerror = () => {

        console.error(
          "画像を読み込めません:",
          path
        );

        resolve(false);

      };

      img.src = path;

      preloadImages.push(img);

    });

  });

  return Promise.all(promises);

}

// ==============================
// キャラクター画像
// ==============================

function updateCharacter(number) {

  character.src =
    `./images/character${number}.png`;

}

// ==============================
// 胸画像
// ==============================

function updateBreastImage() {

  breasts.src =
    `./images/breasts${breastStage}.png`;

}

// ==============================
// 表情画像
// ==============================

function updateFaceImage() {

  // 現在の表情を維持した状態から判定
  let newFaceNumber = currentFaceNumber;

  // breasts1：25カウントでface2
  if (
    breastStage === 1 &&
    stageClicks >= FACE_CHANGE[1]
  ) {

    newFaceNumber = Math.max(
      newFaceNumber,
      2
    );

  }

  // breasts2：50カウントでface3
  if (
    breastStage === 2 &&
    stageClicks >= FACE_CHANGE[2]
  ) {

    newFaceNumber = Math.max(
      newFaceNumber,
      3
    );

  }

  // breasts3：60カウントでface4
  if (
    breastStage === 3 &&
    stageClicks >= FACE_CHANGE[3]
  ) {

    newFaceNumber = Math.max(
      newFaceNumber,
      4
    );

  }

  // 表情が変わった場合だけ更新
  if (newFaceNumber !== currentFaceNumber) {

    currentFaceNumber = newFaceNumber;

    face.src =
      `./images/face${currentFaceNumber}.png`;

  }

}

// ==============================
// 胸の表示更新
// ==============================

function updateBreastDisplay() {

  breasts.style.transform =
    `translateY(${offsetY}px) scale(${scale})`;

}

// ==============================
// 胸の成長をリセット
// ==============================

function resetBreastGrowth() {

  stageClicks = 0;

  scale = 1;
  offsetY = 0;

  // 表情はリセットしない
  updateBreastDisplay();

}

// ==============================
// クリック速度倍率
// ==============================

function getGrowthMultiplier() {

  const now = Date.now();

  if (lastClickTime === 0) {

    lastClickTime = now;

    return 1;

  }

  const interval = now - lastClickTime;

  lastClickTime = now;

  // 200ms以下：3倍
  if (interval <= 200) {
    return 3;
  }

  // 400ms以下：2倍
  if (interval <= 400) {
    return 2;
  }

  // それ以外：1倍
  return 1;

}

// ==============================
// 胸の成長
// ==============================

function growBreasts() {

  // breasts3が最大値なら成長停止
  if (
    breastStage === 3 &&
    stageClicks >= STAGE3_LIMIT
  ) {
    return;
  }

  const multiplier = getGrowthMultiplier();

  // 現在の段階の上限
  let limit = Infinity;

  if (breastStage === 1) {

    limit = STAGE1_LIMIT;

  } else if (breastStage === 2) {

    limit = STAGE2_LIMIT;

  } else if (breastStage === 3) {

    limit = STAGE3_LIMIT;

  }

  // 上限を超えないようにする
  const actualGrowth = Math.min(
    multiplier,
    limit - stageClicks
  );

  if (actualGrowth <= 0) return;

  // 成長カウントを増やす
  stageClicks += actualGrowth;

  // 胸を拡大
  scale +=
    GROWTH_PER_CLICK * actualGrowth;

  // PC・スマホで下がり幅を変更
  const offsetPerClick = isMobile()
    ? OFFSET_PER_CLICK_MOBILE
    : OFFSET_PER_CLICK_PC;

  offsetY +=
    offsetPerClick * actualGrowth;

  // 表情と画像位置を更新
  updateFaceImage();

  updateBreastDisplay();

  // クリック音
  playSound(clickSound);

  // ============================
  // breasts1 → breasts2
  // ============================

  if (
    breastStage === 1 &&
    stageClicks >= STAGE1_LIMIT
  ) {

    breastStage = 2;

    resetBreastGrowth();

    updateBreastImage();

    // currentFaceNumberは変更しない
    return;

  }

  // ============================
  // breasts2 → breasts3
  // ============================

  if (
    breastStage === 2 &&
    stageClicks >= STAGE2_LIMIT
  ) {

    breastStage = 3;

    resetBreastGrowth();

    updateBreastImage();

    // currentFaceNumberは変更しない
    return;

  }

}

// ==============================
// キャラクタークリック処理
// ==============================

function handleCharacterClick() {

  if (isWaiting) return;

  // ============================
  // character0～5
  // ============================

  if (phase < 5) {

    phase++;

    updateCharacter(phase);

    playSound(undressingSound);

    isWaiting = true;

    setTimeout(() => {

      isWaiting = false;

    }, CHARACTER_WAIT);

    return;

  }

  // ============================
  // character5 → character6
  // ============================

  if (phase === 5) {

    phase = 6;

    updateCharacter(6);

    playSound(clickSound);

    return;

  }

  // ============================
  // character6 → character7
  // ============================

  if (phase === 6) {

    phase = 7;

    updateCharacter(7);

    breastStage = 1;

    // 新しいゲーム段階の開始時だけ表情を初期化
    currentFaceNumber = 1;

    face.src = "./images/face1.png";

    resetBreastGrowth();

    breasts.hidden = false;
    face.hidden = false;

    updateBreastImage();

    playSound(breakSound);

    return;

  }

  // ============================
  // 胸の成長
  // ============================

  if (phase === 7) {

    growBreasts();

  }

}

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
// ゲーム開始
// ==============================

async function startGame() {

  // 読み込み中はクリック不可
  characterArea.style.pointerEvents = "none";

  // 全画像を先読み
  await preloadAllImages();

  // 初期キャラクター
  updateCharacter(0);

  // ヘイロー表示
  halo.hidden = false;

  // 初期レイヤー表示
  breasts.hidden = true;
  face.hidden = true;

  hair.hidden = false;

  // 初期表情
  currentFaceNumber = 1;
  face.src = "./images/face1.png";

  // 胸の状態を初期化
  resetBreastGrowth();

  // クリックイベントを登録
  characterArea.addEventListener(
    "click",
    handleCharacterClick
  );

  // 操作可能にする
  characterArea.style.pointerEvents = "auto";

}

// ゲーム開始
startGame();
