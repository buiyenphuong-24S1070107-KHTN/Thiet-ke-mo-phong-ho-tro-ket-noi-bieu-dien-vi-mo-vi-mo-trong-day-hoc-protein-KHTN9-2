/* =========================================================
   MÔ PHỎNG PROTEIN – KHTN 9
========================================================= */

/* =========================================================
   KẾT NỐI HTML
========================================================= */

const macroCanvas = document.getElementById("macroCanvas");
const microCanvas = document.getElementById("microCanvas");
const temperatureSlider = document.getElementById("temperature");
const resetButton = document.getElementById("reset");
const observeButton =
    document.getElementById("observeButton") ||
    document.getElementById("observe");
const observeMacroButton = document.getElementById("observeMacro");
const macroCtx = macroCanvas.getContext("2d");
const microCtx = microCanvas.getContext("2d");

/* =========================================================
   BIẾN CHUNG
========================================================= */

let macroW = 0;
let macroH = 0;
let microW = 0;
let microH = 0;

let dpr = window.devicePixelRatio || 1;

let temperature = 0;
let time = 0;
let eggWhiteAmount = 0;

let foamAmount = 0;
let internalBubbleAmount = 0;
let coagulationAmount = 0;
// Trạng thái đun nóng lòng trắng trứng
let heatingProgress = 0;
let heatingStartTime = null;

// Mức độ nước bay hơi
let evaporationAmount = 0;

// Mức độ chuyển màu nâu
let browningAmount = 0;

// Mức độ cháy sẫm
let burningAmount = 0;

// Khói xuất hiện ở giai đoạn cuối
const smokeParticles = [];
// Trạng thái thí nghiệm
let isObservingMacro = false;
let isObservingMicro = false;
let macroPhase = 0; // 0: chưa chạy, 1: đang đun đông tụ, 2: giữ đông tụ chờ xem vi mô 1, 3: đang đun cháy khét, 4: đã cháy khét xong
let microPhase = 0; // 0: chưa chạy, 1: đang chạy đến đông tụ, 2: đã xong đông tụ (chờ bấm X), 3: đang chạy phân hủy nhiệt, 4: đã xong
let microHeatingTime = 0;
let observationTime = 0;
let alcoholLampFlameActive = false;
// Mức biến tính và kết tụ ở vi mô
let proteinDenaturation = 0;
let proteinAggregation = 0;
let pipetteEggWhite = 0;



let speechTimer = null;


const pipette = {
    x: 0,
    y: 0,
    angle: -0.55,
    dragging: false,
    offsetX: 0,
    offsetY: 0
};

const proteins = [];

const proteinColors = [
    "#72a9e8",
    "#897be0",
    "#e19aa8",
    "#68a8dc"
];

const proteinLinks = [];
const waterParticles = [];

// Các hạt khí minh họa sản phẩm bay hơi và phân hủy nhiệt.
const microGasParticles = [];

// Các bọt khí đang chuyển động trong ống nghiệm.
let internalBubbles = [];
/* =========================================================
   THAY ĐỔI KÍCH THƯỚC CANVAS
========================================================= */

function resizeCanvases() {
    const macroRect = macroCanvas.getBoundingClientRect();
    const microRect = microCanvas.getBoundingClientRect();

    macroW = macroRect.width;
    macroH = macroRect.height;
    microW = microRect.width;
    microH = microRect.height;

    dpr = window.devicePixelRatio || 1;

    macroCanvas.width = macroW * dpr;
    macroCanvas.height = macroH * dpr;

    microCanvas.width = microW * dpr;
    microCanvas.height = microH * dpr;

    macroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    microCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* =========================================================
   RESET VỊ TRÍ PIPETTE
========================================================= */

function resetPipette() {
    pipette.x = macroW * 0.75;
    pipette.y = macroH * 0.76;
    pipette.angle = -0.55;
    pipette.dragging = false;
    pipetteEggWhite = 0;
}

/* =========================================================
   HÀM VẼ HÌNH CHỮ NHẬT BO GÓC
========================================================= */

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

/* =========================================================
   BÓNG
========================================================= */

function addShadow(ctx, blur = 10, alpha = 0.16) {
    ctx.shadowColor = `rgba(30,50,45,${alpha})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
}

function removeShadow(ctx) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

/* =========================================================
   NỀN MỨC VĨ MÔ
   Giữ ảnh nền phòng thí nghiệm từ HTML.
========================================================= */

function drawBackground() {
    // Không vẽ thêm nền hoặc mặt bàn.
}

/* =========================================================
   ỐNG NGHIỆM
========================================================= */

function drawTestTube() {
    const centerX = macroW * 0.47;
    const tubeWidth = macroW * 0.035;
    const tubeHeight = macroH * 0.25;
    const top = macroH * 0.46;

    const x = centerX - tubeWidth / 2;
    const bottom = top + tubeHeight;
    const radius = tubeWidth / 2;

    macroCtx.save();

    // Thân ống nghiệm, đáy bo tròn.
    macroCtx.beginPath();
    macroCtx.moveTo(x, top + radius * 0.35);
    macroCtx.lineTo(x, bottom - radius * 0.75);
    macroCtx.quadraticCurveTo(
        x,
        bottom,
        centerX,
        bottom
    );
    macroCtx.quadraticCurveTo(
        x + tubeWidth,
        bottom,
        x + tubeWidth,
        bottom - radius * 0.75
    );
    macroCtx.lineTo(
        x + tubeWidth,
        top + radius * 0.35
    );
    macroCtx.closePath();

    const glassGradient = macroCtx.createLinearGradient(
        x, 0,
        x + tubeWidth, 0
    );

    glassGradient.addColorStop(0, "rgba(178,220,211,0.42)");
    glassGradient.addColorStop(0.25, "rgba(255,255,255,0.22)");
    glassGradient.addColorStop(0.75, "rgba(211,239,230,0.14)");
    glassGradient.addColorStop(1, "rgba(113,158,147,0.42)");

    macroCtx.fillStyle = glassGradient;
    macroCtx.fill();

    macroCtx.strokeStyle = "#78958c";
    macroCtx.lineWidth = Math.max(1.5, macroW * 0.002);
    macroCtx.stroke();

    
    // Lòng trắng trứng bên trong ống nghiệm.
    if (eggWhiteAmount > 0) {
        // Lòng trắng trứng và HCl cùng làm tăng thể tích chất lỏng.
const totalLiquidAmount = Math.min(
    eggWhiteAmount,
    0.65
);

const liquidHeight =
    tubeHeight *
    Math.min(totalLiquidAmount / 0.65, 1) *
    0.72 *
    (1 - evaporationAmount * 0.72);

        const liquidTop = bottom - liquidHeight;

        const eggGradient = macroCtx.createLinearGradient(
            x, 0, x + tubeWidth, 0
        );

        eggGradient.addColorStop(0, "rgba(249, 244, 218, 0.91)");
        eggGradient.addColorStop(0.5, "rgba(255, 249, 218, 0.96)");
        eggGradient.addColorStop(1, "rgba(247, 241, 216, 0.88)");

        macroCtx.save();

        macroCtx.beginPath();
        macroCtx.moveTo(x + 1, top + radius * 0.35);
        macroCtx.lineTo(x + 1, bottom - radius * 0.75);

        macroCtx.quadraticCurveTo(
            x + 1, bottom - 1,
            centerX, bottom - 1
        );

        macroCtx.quadraticCurveTo(
            x + tubeWidth - 1, bottom - 1,
            x + tubeWidth - 1, bottom - radius * 0.75
        );

        macroCtx.lineTo(
            x + tubeWidth - 1,
            top + radius * 0.35
        );

        macroCtx.closePath();
        macroCtx.clip();

        macroCtx.fillStyle = eggGradient;
        macroCtx.fillRect(
            x,
            liquidTop,
            tubeWidth,
            liquidHeight + radius
        );
        // Dung dịch đục dần khi protein đông tụ.
if (coagulationAmount > 0) {
    macroCtx.fillStyle =
        `rgba(255,255,255,${coagulationAmount * 0.62})`;

    macroCtx.fillRect(
        x,
        liquidTop,
        tubeWidth,
        liquidHeight + radius
    );
// Mẫu vật chuyển dần sang màu nâu khi nước bay hơi.
if (browningAmount > 0) {
    macroCtx.fillStyle =
        `rgba(139, 76, 35, ${browningAmount * 0.72})`;

    macroCtx.fillRect(
        x,
        liquidTop,
        tubeWidth,
        liquidHeight + radius
    );
}

// Giai đoạn cháy sẫm.
if (burningAmount > 0) {
    macroCtx.fillStyle =
        `rgba(45, 30, 22, ${burningAmount * 0.88})`;

    macroCtx.fillRect(
        x,
        liquidTop,
        tubeWidth,
        liquidHeight + radius
    );
}
        // Những mảng trắng xuất hiện và biến mất dần khi mẫu chuyển nâu, cháy đen.
    const whiteFade = Math.max(0, 1 - browningAmount * 1.25);
    if (whiteFade > 0.02) {
        for (let i = 0; i < 9; i++) {
            const phase = i * 2.41;
            const progress = Math.min(
                1,
                Math.max(0, (coagulationAmount - i * 0.055) / 0.65)
            );
            if (progress <= 0) continue;
            const cx = centerX + Math.sin(phase) * tubeWidth * 0.22;
            const cy = liquidTop + liquidHeight * (0.18 + (i % 5) * 0.15);
            const rx = tubeWidth * (0.035 + progress * (0.07 + (i % 3) * 0.025));
            const ry = rx * (0.65 + (i % 2) * 0.35);
            macroCtx.beginPath();
            macroCtx.ellipse(cx, cy, rx, ry, phase, 0, Math.PI * 2);
            macroCtx.fillStyle =
                `rgba(255,255,255,${(0.35 + progress * 0.65) * whiteFade})`;
            macroCtx.fill();
        }
    }

}

                // Vẽ các cục cặn than đen lồi lõm khi protein cháy khét
        if (burningAmount > 0.2) {
            for (let i = 0; i < 8; i++) {
                const seed = i * 1.9;
                const cx = centerX + Math.sin(seed * 2.3) * tubeWidth * 0.24;
                const cy = liquidTop + liquidHeight * (0.25 + (i % 4) * 0.16);
                const rx = tubeWidth * (0.12 + (i % 3) * 0.04);
                const ry = rx * 0.7;
                macroCtx.beginPath();
                macroCtx.ellipse(cx, cy, rx, ry, seed, 0, Math.PI * 2);
                macroCtx.fillStyle = `rgba(28, 22, 18, ${burningAmount * 0.95})`;
                macroCtx.fill();
            }
        }

        // Mặt thoáng chất lỏng mờ dần và biến mất hẳn khi nước bay hơi cạn
        const meniscusAlpha = Math.max(0, 1 - evaporationAmount * 1.15);
        if (meniscusAlpha > 0.02) {
            macroCtx.beginPath();
            macroCtx.ellipse(
                centerX,
                liquidTop,
                tubeWidth * 0.42,
                Math.max(1.5, tubeWidth * 0.07),
                0, 0, Math.PI * 2
            );
            macroCtx.fillStyle = `rgba(255, 252, 231, ${0.95 * meniscusAlpha})`;
            macroCtx.fill();
        }


        macroCtx.restore();
    }


    // Miệng ống nghiệm.
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        top + radius * 0.35,
        tubeWidth / 2,
        tubeWidth * 0.15,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fillStyle = "rgba(240,250,246,0.85)";
    macroCtx.fill();
    macroCtx.strokeStyle = "#78958c";
    macroCtx.stroke();

    // Vệt sáng dọc thân ống.
    macroCtx.beginPath();
    macroCtx.moveTo(
        x + tubeWidth * 0.18,
        top + radius
    );
    macroCtx.lineTo(
        x + tubeWidth * 0.18,
        bottom - radius * 0.8
    );

    macroCtx.strokeStyle = "rgba(255,255,255,0.8)";
    macroCtx.lineWidth = Math.max(2, macroW * 0.0025);
    macroCtx.stroke();

    macroCtx.restore();

    /// ==========================================
// BỌT KHÍ BÊN TRONG DUNG DỊCH
// ==========================================

// Tính chính xác mực dung dịch hiện tại.
const currentLiquidHeight =
    tubeHeight *
    Math.min(eggWhiteAmount / 0.65, 1) *
    0.72 *
    (1 - evaporationAmount * 0.72);

const currentLiquidTop = bottom - currentLiquidHeight;

// Bọt khí chỉ tồn tại trong phần dung dịch còn lại.
drawInternalBubbles(
    centerX,
    currentLiquidTop,
    currentLiquidHeight,
    tubeWidth,
    bottom,
    internalBubbleAmount
);

// Bọt trên bề mặt tan dần và biến mất hoàn toàn khi nước bay hơi cạn.
const remainingWater = Math.max(
    0,
    1 - evaporationAmount
);
drawFoam(
    centerX,
    currentLiquidTop,
    tubeWidth,
    foamAmount * remainingWater
);

}

/* =========================================================
   BỌT TRẮNG TRÊN BỀ MẶT
========================================================= */

function drawFoam(centerX, liquidTop, tubeWidth, amount) {
    if (amount <= 0.02 || eggWhiteAmount <= 0) return;

    const foamWidth = tubeWidth * 0.78;
    const foamHeight = 5 + amount * 7;
    const foamCount = Math.floor(12 + amount * 35);

    macroCtx.save();

    // Giới hạn bọt trong khu vực phía trên dung dịch
    macroCtx.beginPath();
    macroCtx.rect(
        centerX - tubeWidth * 0.43,
        liquidTop - foamHeight - 2,
        tubeWidth * 0.86,
        foamHeight + 5
    );
    macroCtx.clip();

    // Nền lớp bọt trắng
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        liquidTop - 1,
        foamWidth * 0.5,
        foamHeight * 0.55,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fillStyle = "rgba(248, 248, 240, 0.68)";
    macroCtx.fill();

    // Các bọt nhỏ và vừa tụ sát nhau
    for (let i = 0; i < foamCount; i++) {
        const angle = i * 2.399;
        const spread = Math.sqrt(i / foamCount);

        const x = centerX +
            Math.cos(angle) * spread * foamWidth * 0.46;

        const y = liquidTop - 1 +
            Math.sin(angle) * spread * foamHeight * 0.48;

        const radius =
    (2.0 + 1.5 * (0.5 + 0.5 * Math.sin(i * 5.3))) *
    (0.85 + amount * 0.6);

        macroCtx.beginPath();
        macroCtx.arc(x, y, radius, 0, Math.PI * 2);

        macroCtx.fillStyle = "rgba(255, 255, 255, 0.9)";
        macroCtx.fill();

        macroCtx.strokeStyle = "rgba(215, 220, 210, 0.85)";
        macroCtx.lineWidth = 0.65;
        macroCtx.stroke();
    }

    macroCtx.restore();
}


/* =========================================================
   BỌT KHÍ HÌNH THÀNH Ở ĐÁY VÀ NỔI LÊN MẶT DUNG DỊCH
========================================================= */

function drawInternalBubbles(
    centerX,
    liquidTop,
    liquidHeight,
    tubeWidth,
    bottom,
    amount
) {
    if (eggWhiteAmount <= 0 || liquidHeight <= 4) {
        internalBubbles.length = 0;
        return;
    }

    const remainingWater = Math.max(
        0,
        1 - evaporationAmount
    );

    // Khi nước gần cạn, ngừng sinh bọt mới.
    if (amount > 0.02 && remainingWater > 0.04) {

        // Số bọt hình thành phụ thuộc vào nhiệt độ
        // và lượng nước còn lại.
        const spawnRate =
            0.055 * amount * remainingWater;

        if (Math.random() < spawnRate) {

            internalBubbles.push({
                x: centerX +
                    (Math.random() - 0.5) * tubeWidth * 0.30,

                y: bottom - 3,

                radius: 0.8 + Math.random() * 0.9,

                speed: 0.45 + Math.random() * 0.65,

                drift: (Math.random() - 0.5) * 0.12
            });
        }
    }

    macroCtx.save();

    // Giới hạn bọt trong lòng ống nghiệm và phần dung dịch.
    macroCtx.beginPath();

    macroCtx.rect(
        centerX - tubeWidth * 0.42,
        liquidTop,
        tubeWidth * 0.84,
        liquidHeight
    );

    macroCtx.clip();

    for (let i = internalBubbles.length - 1; i >= 0; i--) {

        const bubble = internalBubbles[i];

        // Bọt nổi dần từ đáy lên phía trên.
        bubble.y -= bubble.speed * (
            0.8 + amount * 0.7
        );

        // Bọt dao động nhẹ theo chiều ngang.
        bubble.x += bubble.drift;

        // Bọt chạm mặt dung dịch thì vỡ và biến mất.
        if (bubble.y <= liquidTop + bubble.radius) {
            internalBubbles.splice(i, 1);
            continue;
        }

        // Loại bỏ bọt nếu mực dung dịch hạ xuống
        // và bọt không còn nằm trong chất lỏng.
        if (bubble.y >= bottom - 2) {
            bubble.y = bottom - 2;
        }

        if (
            bubble.x < centerX - tubeWidth * 0.38 ||
            bubble.x > centerX + tubeWidth * 0.38
        ) {
            bubble.drift *= -1;
        }

        // Vẽ bọt khí nhỏ, trong suốt.
        macroCtx.beginPath();

        macroCtx.arc(
            bubble.x,
            bubble.y,
            bubble.radius,
            0,
            Math.PI * 2
        );

        macroCtx.fillStyle = "rgba(255,255,255,0.62)";
        macroCtx.fill();

        macroCtx.strokeStyle = "rgba(215,220,210,0.85)";
        macroCtx.lineWidth = 0.7;
        macroCtx.stroke();
    }

    macroCtx.restore();
}




/* =========================================================
   GIÁ ĐỠ ỐNG NGHIỆM - THANH NGANG VÀ NGÀM KẸP
========================================================= */

function drawStand() {
    const tubeCenterX = macroW * 0.47;
    const tubeWidth = macroW * 0.035;

    // Thu gọn chiều cao và bề rộng giá đỡ.
    const standX = macroW * 0.32;
    const baseY = macroH * 0.87;
    const baseHeight = Math.max(15, macroH * 0.018);
    const postWidth = Math.max(8, macroW * 0.012);

    // Vị trí thanh ngang tương ứng với phần giữa ống nghiệm.
    const clampY = macroH * 0.53;
    const clampHeight = Math.max(8, macroH * 0.018);

    // Đế giá đỡ ngắn và gọn hơn.
    const baseWidth = macroW * 0.25;
    const baseX = standX - macroW * 0.025;

    const baseGradient = macroCtx.createLinearGradient(
        baseX, baseY,
        baseX + baseWidth, baseY
    );

    baseGradient.addColorStop(0, "#354d46");
    baseGradient.addColorStop(0.5, "#526a61");
    baseGradient.addColorStop(1, "#354d46");

    macroCtx.fillStyle = baseGradient;
    roundedRect(
        macroCtx,
        baseX,
        baseY,
        baseWidth,
        baseHeight,
        5
    );
    macroCtx.fill();

    // Cột đứng thấp hơn, giữ bề rộng đồng nhất.
    const postTop = macroH * 0.35;

    const poleGradient = macroCtx.createLinearGradient(
        standX - postWidth / 2,
        0,
        standX + postWidth / 2,
        0
    );

    poleGradient.addColorStop(0, "#61756d");
    poleGradient.addColorStop(0.48, "#a4b3ae");
    poleGradient.addColorStop(1, "#50645d");

    macroCtx.fillStyle = poleGradient;
    roundedRect(
        macroCtx,
        standX - postWidth / 2,
        postTop,
        postWidth,
        baseY - postTop + 1,
        postWidth / 2
    );
    macroCtx.fill();

    // Thanh ngang nối từ cột đứng đến ngàm kẹp.
    const jawWidth = tubeWidth * 1.8;
const jawX = tubeCenterX - jawWidth / 2;
const barX = standX;
const barWidth = jawX - barX + 3;

    const barGradient = macroCtx.createLinearGradient(
        0,
        clampY,
        0,
        clampY + clampHeight
    );

    barGradient.addColorStop(0, "#aab8b2");
    barGradient.addColorStop(0.5, "#71847c");
    barGradient.addColorStop(1, "#4b6057");

    macroCtx.fillStyle = barGradient;
    roundedRect(
        macroCtx,
        barX,
        clampY,
        barWidth,
        clampHeight,
        clampHeight / 2
    );
    macroCtx.fill();

    // Ngàm kẹp nằm chính giữa ống nghiệm.
    macroCtx.fillStyle = "#53675f";
    roundedRect(
        macroCtx,
        tubeCenterX - jawWidth / 2,
        clampY - clampHeight * 0.45,
        jawWidth,
        clampHeight * 1.9,
        5
    );
    macroCtx.fill();

    // Đệm kẹp phía trước, cũng căn giữa ống nghiệm.
    macroCtx.fillStyle = "#3d5149";
    roundedRect(
        macroCtx,
        tubeCenterX - tubeWidth * 0.25,
        clampY - clampHeight * 0.32,
        tubeWidth * 0.5,
        clampHeight * 1.55,
        4
    );
    macroCtx.fill();
}


/* =========================================================
   HỘP DIÊM VÀ QUE DIÊM
========================================================= */

let matchHovered = false;
let matchDragging = false;
let matchPosition = null;
let matchFlameActive = false;
let matchFlameStart = 0;
let matchFlameFrame = null;
let matchTipNearLamp = false;

// =========================================================
// 1. BỐ CỤC HỘP DIÊM VÀ QUE DIÊM
// =========================================================

function getMatchLayout() {
    return {
        // Hộp diêm nhỏ hơn
        boxW: macroW * 0.060,
        boxH: macroH * 0.065,
        // Nhấc lên trên mặt bàn để không bị nút lưu ý che
        boxCenterX: macroW * 0.16,
        boxCenterY: macroH * 0.84,
        // Nghiêng sang phải
        boxAngle: 0.65,
        // Que diêm nhỏ hơn
        matchLength: macroH * 0.070,
        matchThickness: Math.max(2, macroH * 0.004),
        // Đặt que diêm bên trái hộp
        matchCenterX: macroW * 0.11,
        matchCenterY: macroH * 0.85,
        matchAngle: 0.55
    };
}


// Lấy tọa độ chính xác của đầu que diêm sau khi xoay
function getMatchTipPosition() {
    const layout = getMatchLayout();

    const centerX = matchPosition
        ? matchPosition.x
        : layout.matchCenterX;

    const centerY = matchPosition
        ? matchPosition.y
        : layout.matchCenterY;

    const angle = layout.matchAngle;

    // Đầu que diêm nằm ở phía dưới thân que trước khi xoay
    return {
        x: centerX - Math.sin(angle) * layout.matchLength / 2,
        y: centerY + Math.cos(angle) * layout.matchLength / 2
    };
}

    function isMatchTipNearLamp() {
    if (!matchDragging || !matchFlameActive) {
        return false;
    }

    const tip = getMatchTipPosition();

    const centerX = macroW * 0.47;

    const bodyHeight = macroH * 0.07;
    const bodyTop = macroH * 0.80;
    const neckTop = bodyTop - bodyHeight * 0.34;
    const capY = neckTop - bodyHeight * 0.15 * 0.35;
    const wickTop = capY - bodyHeight * 0.30;

    const dx = tip.x - centerX;
    const dy = tip.y - wickTop;

    const detectionRadius = Math.max(22, macroW * 0.025);

    return (
        dx * dx + dy * dy <=
        detectionRadius * detectionRadius
    );
}
// =========================================================
// 2. VẼ HÌNH CHIM BỒ CÂU
// =========================================================

function drawBirdLogo(ctx, cx, cy, size) {
    ctx.save();

    ctx.translate(cx, cy);
    ctx.scale(size, size);

    ctx.fillStyle = "#FFFFFF";

    // Cánh trái
    ctx.beginPath();
    ctx.moveTo(-0.05, 0.05);
    ctx.bezierCurveTo(-0.42, -0.18, -0.78, -0.43, -0.92, -0.72);
    ctx.bezierCurveTo(-0.55, -0.67, -0.22, -0.43, 0.02, -0.10);
    ctx.closePath();
    ctx.fill();

    // Cánh phải
    ctx.beginPath();
    ctx.moveTo(0.02, 0.02);
    ctx.bezierCurveTo(0.24, -0.35, 0.58, -0.64, 0.92, -0.65);
    ctx.bezierCurveTo(0.77, -0.30, 0.43, -0.04, 0.15, 0.17);
    ctx.closePath();
    ctx.fill();

    // Thân chim
    ctx.beginPath();
    ctx.moveTo(-0.45, 0.08);
    ctx.bezierCurveTo(-0.18, -0.12, 0.15, -0.13, 0.48, 0.05);
    ctx.bezierCurveTo(0.25, 0.22, -0.10, 0.27, -0.45, 0.08);
    ctx.closePath();
    ctx.fill();

    // Đầu chim
    ctx.beginPath();
    ctx.arc(0.42, -0.12, 0.13, 0, Math.PI * 2);
    ctx.fill();

    // Mỏ chim
    ctx.beginPath();
    ctx.moveTo(0.51, -0.14);
    ctx.lineTo(0.72, -0.09);
    ctx.lineTo(0.52, -0.02);
    ctx.closePath();
    ctx.fill();

    // Đuôi chim
    ctx.beginPath();
    ctx.moveTo(-0.40, 0.08);
    ctx.lineTo(-0.70, -0.04);
    ctx.lineTo(-0.55, 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// =========================================================
// HIỆU ỨNG NGỌN LỬA GIỐNG ẢNH THAM KHẢO
// =========================================================

function startMatchFlame() {
    playMatchSound();
    matchFlameActive = true;
    matchFlameStart = performance.now();


    if (matchFlameFrame !== null) {
        cancelAnimationFrame(matchFlameFrame);
    }

    function animateFlame() {
        const elapsed = performance.now() - matchFlameStart;

        if (elapsed >= 2500 && !matchDragging) {
    matchFlameActive = false;
    matchFlameFrame = null;
    drawMacro();
    return;
}

        drawMacro();
        matchFlameFrame = requestAnimationFrame(animateFlame);
    }

    animateFlame();
}


function drawMatchFlame() {
    if (!matchFlameActive) return;

    const layout = getMatchLayout();

    const matchX = matchPosition
        ? matchPosition.x
        : layout.matchCenterX;

    const matchY = matchPosition
        ? matchPosition.y
        : layout.matchCenterY;

    const elapsed = performance.now() - matchFlameStart;

    // Chuyển động nhấp nháy nhẹ
    const flicker1 = Math.sin(elapsed * 0.018) * 0.12;
    const flicker2 = Math.sin(elapsed * 0.031) * 0.08;

    macroCtx.save();

    macroCtx.translate(matchX, matchY);
    macroCtx.rotate(layout.matchAngle);

    // Đưa hiệu ứng đến đúng đầu que diêm
    macroCtx.translate(
        0,
        layout.matchLength / 2
    );
    macroCtx.scale(1, -1);

    const s = layout.matchThickness;

    // Quầng sáng màu cam
    const glow = macroCtx.createRadialGradient(
        0, 0, s,
        0, 0, s * 10
    );

    glow.addColorStop(0, "rgba(255, 120, 0, 0.55)");
    glow.addColorStop(0.5, "rgba(255, 165, 30, 0.25)");
    glow.addColorStop(1, "rgba(255, 150, 0, 0)");

    macroCtx.fillStyle = glow;
    macroCtx.beginPath();
    macroCtx.arc(0, 0, s * 10, 0, Math.PI * 2);
    macroCtx.fill();

    // Thân ngọn lửa màu cam đỏ
    macroCtx.fillStyle = "#F4510B";
    macroCtx.beginPath();

    macroCtx.moveTo(-s * 1.2, s * 1.5);

    macroCtx.bezierCurveTo(
        -s * 5,
        -s * 1,
        -s * 4,
        -s * 6,
        -s * (1.5 + flicker1)
        ,
        -s * (10 + flicker2 * 5)
    );

    macroCtx.bezierCurveTo(
        s * 1,
        -s * 7,
        s * 6,
        -s * 5,
        s * 4,
        -s * 1
    );

    macroCtx.bezierCurveTo(
        s * 3,
        s * 2,
        s * 1,
        s * 3,
        -s * 1.2,
        s * 1.5
    );

    macroCtx.fill();

    // Phần lửa vàng cam bên trong
    macroCtx.fillStyle = "#FF9D18";
    macroCtx.beginPath();

    macroCtx.moveTo(-s * 1, s * 1);

    macroCtx.bezierCurveTo(
        -s * 2.5,
        -s * 2,
        -s * 1,
        -s * 6,
        s * (0.5 + flicker1),
        -s * 8
    );

    macroCtx.bezierCurveTo(
        s * 3,
        -s * 5,
        s * 3,
        -s * 2,
        s * 1,
        s * 1
    );

    macroCtx.closePath();
    macroCtx.fill();

    // Lõi sáng nhỏ
    macroCtx.fillStyle = "#FFD45A";
    macroCtx.beginPath();

    macroCtx.ellipse(
        0,
        -s * 1,
        s * 1.1,
        s * 2.5,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fill();

    macroCtx.restore();
}

// =========================================================
// 3. VẼ HỘP DIÊM
// =========================================================

function drawMatchbox() {
    const layout = getMatchLayout();

    const w = layout.boxW;
    const h = layout.boxH;

    macroCtx.save();

    macroCtx.translate(
        layout.boxCenterX,
        layout.boxCenterY
    );

    macroCtx.rotate(layout.boxAngle);

    const left = -w / 2;
    const top = -h / 2;

    // CẠNH DƯỚI MÀU NÂU
    macroCtx.fillStyle = "#67432F";

    macroCtx.beginPath();
    macroCtx.moveTo(left, top);
    macroCtx.lineTo(left + w, top);
    macroCtx.lineTo(left + w, top + h + h * 0.18);
    macroCtx.lineTo(left, top + h + h * 0.18);
    macroCtx.closePath();
    macroCtx.fill();

    // CẠNH BÊN PHẢI
    macroCtx.fillStyle = "#493024";

    macroCtx.beginPath();
    macroCtx.moveTo(left + w, top);
    macroCtx.lineTo(left + w + h * 0.09, top + h * 0.12);
    macroCtx.lineTo(left + w + h * 0.09, top + h + h * 0.18);
    macroCtx.lineTo(left + w, top + h);
    macroCtx.closePath();
    macroCtx.fill();

    // VIỀN TRẮNG
    macroCtx.fillStyle = "#F5F3E9";

    macroCtx.fillRect(
        left,
        top,
        w,
        h
    );

    // MẶT HỘP XANH DƯƠNG
    const blueGradient = macroCtx.createLinearGradient(
        left,
        top,
        left + w,
        top + h
    );

    blueGradient.addColorStop(0, "#159DDB");
    blueGradient.addColorStop(0.45, "#0784CA");
    blueGradient.addColorStop(1, "#0065A5");

    macroCtx.fillStyle = blueGradient;

    macroCtx.fillRect(
        left + w * 0.045,
        top + h * 0.07,
        w * 0.91,
        h * 0.84
    );

    // ĐƯỜNG VIỀN TRẮNG MỎNG
    macroCtx.strokeStyle = "#FFFFFF";
    macroCtx.lineWidth = 1;

    macroCtx.strokeRect(
        left + w * 0.045,
        top + h * 0.07,
        w * 0.91,
        h * 0.84
    );

    // HÌNH CHIM BỒ CÂU TRẮNG
    drawBirdLogo(
        macroCtx,
        -w * 0.015,
        -h * 0.055,
        h * 0.42
    );

    // NGÔI SAO ĐỎ NHỎ
    macroCtx.fillStyle = "#E23B35";

    macroCtx.beginPath();

    const starX = w * 0.30;
    const starY = -h * 0.12;
    const outerR = h * 0.075;
    const innerR = h * 0.033;

    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 === 0 ? outerR : innerR;

        const sx = starX + Math.cos(a) * r;
        const sy = starY + Math.sin(a) * r;

        if (i === 0) {
            macroCtx.moveTo(sx, sy);
        } else {
            macroCtx.lineTo(sx, sy);
        }
    }

    macroCtx.closePath();
    macroCtx.fill();

    // CHỮ TRÊN MẶT HỘP
    macroCtx.fillStyle = "#E74A38";
    macroCtx.textAlign = "center";
    macroCtx.textBaseline = "middle";
    macroCtx.font = `bold ${Math.max(5, h * 0.16)}px Arial`;

    macroCtx.fillText(
        "DIÊM THỐNG NHẤT",
        0,
        h * 0.34
    );

    macroCtx.restore();

    // =================================================
    // 4. VẼ QUE DIÊM BÊN TRÁI HỘP
    // =================================================

    const matchX = matchPosition
        ? matchPosition.x
        : layout.matchCenterX;

    const matchY = matchPosition
        ? matchPosition.y
        : layout.matchCenterY;

    macroCtx.save();

    macroCtx.translate(matchX, matchY);
    macroCtx.rotate(layout.matchAngle);

    // Thân que diêm màu gỗ sáng
    const stickGradient = macroCtx.createLinearGradient(
        -layout.matchThickness / 2,
        0,
        layout.matchThickness / 2,
        0
    );

    stickGradient.addColorStop(0, "#C38B43");
    stickGradient.addColorStop(0.45, "#FFE0A0");
    stickGradient.addColorStop(1, "#C9954C");

    macroCtx.fillStyle = stickGradient;

    roundedRect(
        macroCtx,
        -layout.matchThickness / 2,
        -layout.matchLength / 2,
        layout.matchThickness,
        layout.matchLength,
        layout.matchThickness / 2
    );

    macroCtx.fill();

    // Đầu que diêm màu nâu
    macroCtx.fillStyle = "#68400C";

    macroCtx.beginPath();

    macroCtx.ellipse(
        0,
        layout.matchLength / 2,
        layout.matchThickness * 1.5,
        layout.matchThickness * 1.6,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fill();

macroCtx.restore();

// Vẽ ngọn lửa phía trên đầu que diêm
drawMatchFlame();
}

// =========================================================
// 5. KIỂM TRA VỊ TRÍ QUE DIÊM
// =========================================================

function isPointerOnMatch(px, py) {
    const layout = getMatchLayout();

    const cx = matchPosition
        ? matchPosition.x
        : layout.matchCenterX;

    const cy = matchPosition
        ? matchPosition.y
        : layout.matchCenterY;

    const dx = px - cx;
    const dy = py - cy;

    const cosA = Math.cos(layout.matchAngle);
    const sinA = Math.sin(layout.matchAngle);

    const localX = dx * cosA + dy * sinA;
    const localY = -dx * sinA + dy * cosA;

    return (
        Math.abs(localX) < layout.matchThickness * 3 &&
        Math.abs(localY) < layout.matchLength / 2 + 8
    );
}


// =========================================================
// 6. KÉO QUE DIÊM
// =========================================================

macroCanvas.addEventListener("pointerdown", function (e) {
    const rect = macroCanvas.getBoundingClientRect();

    const px = (e.clientX - rect.left) * macroW / rect.width;
    const py = (e.clientY - rect.top) * macroH / rect.height;

    if (!isPointerOnMatch(px, py)) return;

    matchDragging = true;

    if (!matchPosition) {
        const layout = getMatchLayout();

        matchPosition = {
            x: layout.matchCenterX,
            y: layout.matchCenterY
        };
    }

    macroCanvas.setPointerCapture(e.pointerId);
});


macroCanvas.addEventListener("pointermove", function (e) {
    const rect = macroCanvas.getBoundingClientRect();

    const px = (e.clientX - rect.left) * macroW / rect.width;
    const py = (e.clientY - rect.top) * macroH / rect.height;

    if (matchDragging) {
        const layout = getMatchLayout();

        // Đưa đầu que diêm đến đúng vị trí con trỏ.
        matchPosition = {
            x: px + Math.sin(layout.matchAngle) * layout.matchLength / 2,
            y: py - Math.cos(layout.matchAngle) * layout.matchLength / 2
        };

                // Kiểm tra vị trí đầu que diêm.
        matchTipNearLamp = isMatchTipNearLamp();
        // Bật hiệu ứng ngọn lửa đèn cồn trong mô phỏng.
        if (matchTipNearLamp) {
            if (!alcoholLampFlameActive) {
                playFlameIgniteSound();
            }
            alcoholLampFlameActive = true;
        }


drawMacro();
    } else {
        matchHovered = isPointerOnMatch(px, py);

        macroCanvas.style.cursor = matchHovered
            ? "grab"
            : "default";
    }
});


function stopDraggingMatch(e) {
    if (!matchDragging) return;

    matchDragging = false;
    matchTipNearLamp = false;

    macroCanvas.style.cursor = "default";

    if (
        e.pointerId !== undefined &&
        macroCanvas.hasPointerCapture(e.pointerId)
    ) {
        macroCanvas.releasePointerCapture(e.pointerId);
    }

    drawMacro();
}

macroCanvas.addEventListener("pointerup", stopDraggingMatch);
macroCanvas.addEventListener("pointercancel", stopDraggingMatch);

// =========================================================
// NHẤN CHUỘT ĐỂ BẬT HIỆU ỨNG LỬA MINH HỌA
// =========================================================

macroCanvas.addEventListener("click", function (e) {
    const rect = macroCanvas.getBoundingClientRect();

    const px = (e.clientX - rect.left) * macroW / rect.width;
    const py = (e.clientY - rect.top) * macroH / rect.height;

    const layout = getMatchLayout();

    const dx = px - layout.boxCenterX;
    const dy = py - layout.boxCenterY;

    const cosA = Math.cos(layout.boxAngle);
    const sinA = Math.sin(layout.boxAngle);

    const localX = dx * cosA + dy * sinA;
    const localY = -dx * sinA + dy * cosA;

    const onBox =
        Math.abs(localX) < layout.boxW / 2 + 8 &&
        Math.abs(localY) < layout.boxH / 2 + 8;

    if (!onBox) return;

    startMatchFlame();
});


/* =========================================================
   ĐÈN CỒN
   Giữ hàm để không làm mất cấu trúc code.
   Không gọi hàm này khi vẽ cảnh.
========================================================= */

function isPointerOnLampWick(px, py) {
    const centerX = macroW * 0.47;

    const bodyWidth = macroW * 0.07;
    const bodyHeight = macroH * 0.07;
    const bodyTop = macroH * 0.80;

    const neckHeight = bodyHeight * 0.34;
    const neckTop = bodyTop - neckHeight;

    const capHeight = bodyHeight * 0.15;
    const capY = neckTop - capHeight * 0.35;

    const wickTop = capY - bodyHeight * 0.30;

    return (
        Math.abs(px - centerX) < bodyWidth * 0.18 &&
        py >= wickTop - 12 &&
        py <= capY + capHeight
    );
}

function drawAlcoholLamp() {
    const centerX = macroW * 0.47;

    // KÍCH THƯỚC THÂN ĐÈN: dài hơn theo chiều ngang
    const bodyWidth = macroW * 0.07;
    const bodyHeight = macroH * 0.07;
    const bodyTop = macroH * 0.80;
    const bodyBottom = bodyTop + bodyHeight;

    // CỔ ĐÈN: ngắn hơn, nằm phía trên thân bình
    const neckWidth = bodyWidth * 0.25;
    const neckHeight = bodyHeight * 0.34;

    // NẮP ĐÈN VÀ BẤC
    const capWidth = bodyWidth * 0.38;
    const capHeight = bodyHeight * 0.15;
    const wickWidth = Math.max(2, bodyWidth * 0.035);

    const neckTop = bodyTop - neckHeight;
    const capY = neckTop - capHeight * 0.35;
    const wickTop = capY - bodyHeight * 0.30;

    macroCtx.save();

    // 1. BÓNG ĐỔ DƯỚI THÂN ĐÈN
    macroCtx.fillStyle = "rgba(35, 55, 48, 0.18)";
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        bodyBottom + bodyHeight * 0.06,
        bodyWidth * 0.56,
        bodyHeight * 0.10,
        0, 0, Math.PI * 2
    );
    macroCtx.fill();

    // 2. HÌNH DÁNG THÂN BÌNH THỦY TINH
    function drawBodyPath() {
        macroCtx.beginPath();

        macroCtx.moveTo(
            centerX - bodyWidth * 0.50,
            bodyTop + bodyHeight * 0.43
        );

        macroCtx.bezierCurveTo(
            centerX - bodyWidth * 0.50,
            bodyTop + bodyHeight * 0.15,
            centerX - bodyWidth * 0.32,
            bodyTop,
            centerX - bodyWidth * 0.17,
            bodyTop
        );

        macroCtx.lineTo(
            centerX + bodyWidth * 0.17,
            bodyTop
        );

        macroCtx.bezierCurveTo(
            centerX + bodyWidth * 0.34,
            bodyTop,
            centerX + bodyWidth * 0.50,
            bodyTop + bodyHeight * 0.15,
            centerX + bodyWidth * 0.50,
            bodyTop + bodyHeight * 0.43
        );

        macroCtx.lineTo(
            centerX + bodyWidth * 0.50,
            bodyTop + bodyHeight * 0.70
        );

        macroCtx.quadraticCurveTo(
            centerX + bodyWidth * 0.50,
            bodyBottom,
            centerX + bodyWidth * 0.25,
            bodyBottom
        );

        macroCtx.lineTo(
            centerX - bodyWidth * 0.25,
            bodyBottom
        );

        macroCtx.quadraticCurveTo(
            centerX - bodyWidth * 0.50,
            bodyBottom,
            centerX - bodyWidth * 0.50,
            bodyTop + bodyHeight * 0.70
        );

        macroCtx.closePath();
    }

    // Màu thủy tinh
    const glass = macroCtx.createLinearGradient(
        centerX - bodyWidth / 2, 0,
        centerX + bodyWidth / 2, 0
    );

    glass.addColorStop(0, "rgba(112, 161, 158, 0.88)");
    glass.addColorStop(0.16, "rgba(190, 224, 220, 0.78)");
    glass.addColorStop(0.48, "rgba(239, 250, 246, 0.88)");
    glass.addColorStop(0.82, "rgba(193, 226, 221, 0.78)");
    glass.addColorStop(1, "rgba(105, 153, 151, 0.88)");

    drawBodyPath();
    macroCtx.fillStyle = glass;
    macroCtx.fill();

    macroCtx.strokeStyle = "#789e9b";
    macroCtx.lineWidth = Math.max(2, macroW * 0.002);
    macroCtx.stroke();

    // 3. DUNG DỊCH CỒN BÊN TRONG
    macroCtx.save();
    drawBodyPath();
    macroCtx.clip();

    const fuelTop = bodyTop + bodyHeight * 0.57;

    const fuel = macroCtx.createLinearGradient(
        0, fuelTop, 0, bodyBottom
    );

    fuel.addColorStop(0, "rgba(235, 250, 242, 0.88)");
    fuel.addColorStop(1, "rgba(164, 202, 192, 0.72)");

    macroCtx.fillStyle = fuel;
    macroCtx.fillRect(
        centerX - bodyWidth,
        fuelTop,
        bodyWidth * 2,
        bodyHeight
    );

    // Mặt thoáng dung dịch
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        fuelTop,
        bodyWidth * 0.39,
        bodyHeight * 0.075,
        0, 0, Math.PI * 2
    );

    macroCtx.fillStyle = "rgba(244, 255, 251, 0.9)";
    macroCtx.fill();

    macroCtx.strokeStyle = "rgba(255,255,255,0.9)";
    macroCtx.lineWidth = 1.5;
    macroCtx.stroke();

    // Bấc nằm bên trong dung dịch cồn
    macroCtx.beginPath();
    macroCtx.moveTo(
        centerX,
        bodyTop + bodyHeight * 0.12
    );
    macroCtx.lineTo(
        centerX,
        bodyTop + bodyHeight * 0.84
    );

    macroCtx.strokeStyle = "#493b2e";
    macroCtx.lineWidth = wickWidth;
    macroCtx.lineCap = "round";
    macroCtx.stroke();

    macroCtx.restore();

    // 4. CỔ ĐÈN NGẮN, DỰNG TRÊN ĐỈNH THÂN BÌNH
    const neckGradient = macroCtx.createLinearGradient(
        centerX - neckWidth / 2, 0,
        centerX + neckWidth / 2, 0
    );

    neckGradient.addColorStop(0, "#35433e");
    neckGradient.addColorStop(0.35, "#68746e");
    neckGradient.addColorStop(0.7, "#4b5953");
    neckGradient.addColorStop(1, "#303d37");

    macroCtx.fillStyle = neckGradient;
    macroCtx.beginPath();
    macroCtx.roundRect(
        centerX - neckWidth / 2,
        neckTop,
        neckWidth,
        neckHeight + bodyHeight * 0.04,
        neckWidth * 0.22
    );
    macroCtx.fill();

    // 5. NẮP KIM LOẠI NGANG TRÊN CỔ ĐÈN
    macroCtx.fillStyle = "#35443e";
    macroCtx.beginPath();
    macroCtx.roundRect(
        centerX - capWidth / 2,
        capY,
        capWidth,
        capHeight,
        capHeight * 0.45
    );
    macroCtx.fill();

    macroCtx.strokeStyle = "rgba(255,255,255,0.22)";
    macroCtx.lineWidth = 1;
    macroCtx.stroke();

    // 6. BẤC ĐÈN NHÔ LÊN TRÊN NẮP
    macroCtx.beginPath();
    macroCtx.moveTo(
        centerX,
        capY + capHeight * 0.12
    );
    macroCtx.lineTo(
        centerX,
        wickTop
    );

    macroCtx.strokeStyle = "#493b2e";
    macroCtx.lineWidth = wickWidth;
    macroCtx.lineCap = "round";
    macroCtx.stroke();

    // Đầu bấc
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        wickTop,
        wickWidth * 0.55,
        wickWidth * 0.35,
        0, 0, Math.PI * 2
    );

    macroCtx.fillStyle = "#302820";
    macroCtx.fill();

   // HIỆU ỨNG ÁNH SÁNG KHI QUE DIÊM ĐẾN GẦN BẤC
if (matchTipNearLamp) {
    const glow = macroCtx.createRadialGradient(
        centerX, wickTop, 1,
        centerX, wickTop, 30
    );

    glow.addColorStop(0, "rgba(255, 220, 100, 0.95)");
    glow.addColorStop(0.35, "rgba(255, 160, 40, 0.65)");
    glow.addColorStop(1, "rgba(255, 120, 20, 0)");

    macroCtx.save();
    macroCtx.fillStyle = glow;
    macroCtx.beginPath();
    macroCtx.arc(centerX, wickTop, 30, 0, Math.PI * 2);
    macroCtx.fill();
    macroCtx.restore();
}

    // 7. VỆT SÁNG TRÊN THÂN THỦY TINH
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        fuelTop,
        bodyWidth * 0.39,
        bodyHeight * 0.075,
        0, Math.PI, Math.PI * 2
    );

    macroCtx.strokeStyle = "rgba(255,255,255,0.82)";
    macroCtx.lineWidth = 2;
    macroCtx.stroke();

    macroCtx.beginPath();
    macroCtx.moveTo(
        centerX - bodyWidth * 0.40,
        bodyTop + bodyHeight * 0.35
    );

    macroCtx.quadraticCurveTo(
        centerX - bodyWidth * 0.46,
        bodyTop + bodyHeight * 0.62,
        centerX - bodyWidth * 0.37,
        bodyTop + bodyHeight * 0.82
    );

    macroCtx.strokeStyle = "rgba(255,255,255,0.65)";
    macroCtx.lineWidth = 2;
    macroCtx.stroke();

    // 8. NGỌN LỬA KHI BẮT ĐẦU ĐUN
    // 8. NGỌN LỬA ĐÈN CỒN
if (alcoholLampFlameActive || heatingProgress > 0) {
    const flameBaseY = wickTop;

    const flicker1 = Math.sin(time * 10) * 1.8;
    const flicker2 = Math.cos(time * 7) * 1.2;

    const flameHeight = macroH * 0.065 *
        Math.max(0.5, heatingProgress);

    const flameWidth = bodyWidth * 0.19;

    // Ánh sáng tỏa xung quanh ngọn lửa
    const glow = macroCtx.createRadialGradient(
        centerX,
        flameBaseY - flameHeight * 0.35,
        1,
        centerX,
        flameBaseY - flameHeight * 0.35,
        flameHeight * 1.15
    );

    glow.addColorStop(0, "rgba(255, 190, 65, 0.34)");
    glow.addColorStop(0.45, "rgba(255, 135, 35, 0.15)");
    glow.addColorStop(1, "rgba(255, 100, 20, 0)");

    macroCtx.fillStyle = glow;
    macroCtx.beginPath();
    macroCtx.arc(
        centerX,
        flameBaseY - flameHeight * 0.35,
        flameHeight * 1.15,
        0,
        Math.PI * 2
    );
    macroCtx.fill();

    // Lớp lửa ngoài
    macroCtx.beginPath();

    macroCtx.moveTo(centerX, flameBaseY - flameHeight);

    macroCtx.bezierCurveTo(
        centerX - flameWidth * 0.15 + flicker1,
        flameBaseY - flameHeight * 0.72,
        centerX - flameWidth * 1.05,
        flameBaseY - flameHeight * 0.28,
        centerX - flameWidth * 0.55,
        flameBaseY
    );

    macroCtx.quadraticCurveTo(
        centerX,
        flameBaseY + 2,
        centerX + flameWidth * 0.55,
        flameBaseY
    );

    macroCtx.bezierCurveTo(
        centerX + flameWidth * 1.05,
        flameBaseY - flameHeight * 0.28,
        centerX + flameWidth * 0.15 + flicker2,
        flameBaseY - flameHeight * 0.72,
        centerX,
        flameBaseY - flameHeight
    );

    const outerFlame = macroCtx.createLinearGradient(
        0,
        flameBaseY - flameHeight,
        0,
        flameBaseY
    );

    outerFlame.addColorStop(0, "#fff8c9");
    outerFlame.addColorStop(0.28, "#ffe66d");
    outerFlame.addColorStop(0.65, "#ff9d2e");
    outerFlame.addColorStop(1, "#f15b24");

    macroCtx.fillStyle = outerFlame;
    macroCtx.fill();

    // Lớp lửa bên trong
    macroCtx.beginPath();

    macroCtx.moveTo(
        centerX,
        flameBaseY - flameHeight * 0.70
    );

    macroCtx.bezierCurveTo(
        centerX - flameWidth * 0.48,
        flameBaseY - flameHeight * 0.42,
        centerX - flameWidth * 0.30,
        flameBaseY - flameHeight * 0.08,
        centerX,
        flameBaseY
    );

    macroCtx.bezierCurveTo(
        centerX + flameWidth * 0.30,
        flameBaseY - flameHeight * 0.08,
        centerX + flameWidth * 0.48,
        flameBaseY - flameHeight * 0.42,
        centerX,
        flameBaseY - flameHeight * 0.70
    );

    const innerFlame = macroCtx.createLinearGradient(
        0,
        flameBaseY - flameHeight * 0.70,
        0,
        flameBaseY
    );

    innerFlame.addColorStop(0, "#fffde6");
    innerFlame.addColorStop(0.6, "#fff3a6");
    innerFlame.addColorStop(1, "#ffd45b");

    macroCtx.fillStyle = innerFlame;
    macroCtx.fill();

    // Điểm sáng tại chân ngọn lửa
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        flameBaseY - 1,
        flameWidth * 0.23,
        flameHeight * 0.07,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fillStyle = "rgba(255,255,220,0.95)";
    macroCtx.fill();
}
}
/* =========================================================
   CỐC LÒNG TRẮNG TRỨNG
========================================================= */

function drawEggWhiteCup() {
    // Thu hẹp cốc và dịch sang trái một chút.
    const centerX = macroW * 0.70;
const top = macroH * 0.72;
const width = macroW * 0.088;
const height = macroH * 0.18;

    // Lòng trắng trứng trong cốc.
    const eggGradient = macroCtx.createLinearGradient(
        0,
        top + height * 0.42,
        0,
        top + height
    );

    eggGradient.addColorStop(0, "#fefae2");
    eggGradient.addColorStop(1, "#f8f2cf");

    macroCtx.fillStyle = eggGradient;
    macroCtx.beginPath();

    macroCtx.moveTo(
        centerX - width * 0.43,
        top + height * 0.43
    );

    macroCtx.lineTo(
        centerX + width * 0.43,
        top + height * 0.43
    );

    macroCtx.lineTo(
        centerX + width * 0.40,
        top + height - 6
    );

    macroCtx.quadraticCurveTo(
        centerX,
        top + height + 2,
        centerX - width * 0.40,
        top + height - 6
    );

    macroCtx.closePath();
    macroCtx.fill();

    // Thành cốc thủy tinh.
    const glass = macroCtx.createLinearGradient(
        centerX - width / 2,
        0,
        centerX + width / 2,
        0
    );

    glass.addColorStop(0, "rgba(110,190,225,0.16)");
    glass.addColorStop(0.3, "rgba(255,255,255,0.52)");
    glass.addColorStop(0.5, "rgba(220,245,250,0.22)");
    glass.addColorStop(0.72, "rgba(255,255,255,0.5)");
    glass.addColorStop(1, "rgba(100,180,220,0.18)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "rgba(70,175,220,0.68)";
    macroCtx.lineWidth = 2;

    macroCtx.beginPath();
    macroCtx.moveTo(centerX - width / 2, top);
    macroCtx.lineTo(centerX - width * 0.43, top + height);

    macroCtx.quadraticCurveTo(
        centerX,
        top + height + 4,
        centerX + width * 0.43,
        top + height
    );

    macroCtx.lineTo(centerX + width / 2, top);
    macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    // Miệng cốc.
    macroCtx.fillStyle = "rgba(225,245,250,0.42)";
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        top,
        width / 2,
        5,
        0,
        0,
        Math.PI * 2
    );
    macroCtx.fill();
    macroCtx.stroke();

    // Nhãn cốc.
    macroCtx.fillStyle = "rgba(252, 252, 252, 0.94)";

    roundedRect(
        macroCtx,
        centerX - width * 0.42,
        top + height * 0.55,
        width * 0.84,
        height * 0.27,
        4
    );

    macroCtx.fill();

    macroCtx.fillStyle = "#35443e";
    macroCtx.textAlign = "center";
    macroCtx.textBaseline = "middle";
    macroCtx.font = `bold ${Math.max(10, macroW * 0.011)}px Arial`;

    macroCtx.fillText(
        "Lòng trắng",
        centerX,
        top + height * 0.65
    );

    macroCtx.fillText(
        "trứng",
        centerX,
        top + height * 0.75
    );
}

/* =========================================================
   VẼ PIPETTE - BẦU CAO SU MÀU ĐỎ
========================================================= */

function drawPipette() {
    macroCtx.save();

    macroCtx.translate(pipette.x, pipette.y);

macroCtx.rotate(pipette.angle);

// Thu ngắn dọc theo thân pipette, giữ nguyên chiều ngang.
macroCtx.scale(1, 0.72);

    addShadow(macroCtx, 9, 0.18);

    // Bầu cao su màu đỏ.
    const bulb = macroCtx.createLinearGradient(-12, 0, 12, 0);

    bulb.addColorStop(0, "#b51e2b");
    bulb.addColorStop(0.45, "#f34b59");
    bulb.addColorStop(1, "#b51e2b");

    macroCtx.fillStyle = bulb;
    macroCtx.beginPath();
    macroCtx.roundRect(-12, -6, 24, 43, 12);
    macroCtx.fill();


    removeShadow(macroCtx);

    // Cổ nối bầu cao su với thân.
    macroCtx.fillStyle = "#a91f2d";
    macroCtx.fillRect(-8, 35, 16, 9);

    // Thân thủy tinh thẳng.
    const glass = macroCtx.createLinearGradient(-7, 0, 7, 0);

    glass.addColorStop(0, "rgba(165,215,205,0.45)");
    glass.addColorStop(0.45, "rgba(255,255,255,0.8)");
    glass.addColorStop(1, "rgba(165,210,202,0.45)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "rgba(65,105,96,0.75)";
    macroCtx.lineWidth = 2;

    macroCtx.beginPath();
    macroCtx.moveTo(-7, 41);
    macroCtx.lineTo(-7, 116);
    macroCtx.lineTo(-2, 143);
    macroCtx.lineTo(2, 143);
    macroCtx.lineTo(7, 116);
    macroCtx.lineTo(7, 41);
    macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    // Lòng trắng trong thân pipette.
    if (pipetteEggWhite > 0) {
        const liquidHeight = 62 * (pipetteEggWhite / 0.4);

        macroCtx.fillStyle = "#fbf5d7";
        macroCtx.beginPath();
        macroCtx.roundRect(
            -5,
            114 - liquidHeight,
            10,
            liquidHeight,
            3
        );
        macroCtx.fill();
    }

    // Đầu pipette phẳng, không nhọn.

macroCtx.stroke();


    macroCtx.restore();
}

/* =========================================================
   TẠO PROTEIN VÀ HẠT NƯỚC VI MÔ
========================================================= */

function createProteins() {
    proteins.length = 0;
    proteinLinks.length = 0;

    for (let i = 0; i < 14; i++) {
        proteins.push({
            x: 25 + Math.random() * Math.max(1, microW - 50),
            y: 25 + Math.random() * Math.max(1, microH - 50),

            vx: (Math.random() - 0.5) * 0.18,
            vy: (Math.random() - 0.5) * 0.18,

            phase: Math.random() * Math.PI * 2,
            unfold: 0,
            radius: 10 + Math.random() * 3,
            angle: Math.random() * Math.PI * 2,
            // Các liên kết bị phân cắt theo từng vị trí.
// Cứ khoảng 2–3 hạt sẽ có một vị trí còn liên kết
// trong giai đoạn phân hủy nhiệt.
breakThresholds: Array.from(
    { length: 12 },
    (_, k) => {
        return k % 3 === 2
            ? 0.9
            : 0.35 + Math.random() * 0.2;
    }
),

            hitByH: false,
            hitTime: null,

            driftAngle: Math.random() * Math.PI * 2,

            // Tốc độ chuyển động riêng của từng protein.
            driftSpeed: 0.25 + Math.random() * 0.45,

            // Giữ các protein ở những vị trí khác nhau.
            networkOffsetX: (Math.random() - 0.5) * 30,
            networkOffsetY: (Math.random() - 0.5) * 30
        });
    }
}
/* =========================================================
   TẠO CÁC PHÂN TỬ NƯỚC
========================================================= */

function createWaterParticles() {
    waterParticles.length = 0;

    for (let i = 0; i < 20; i++) {
        waterParticles.push({
            x: 5 + Math.random() * Math.max(1, microW - 10),
            y: 5 + Math.random() * Math.max(1, microH - 10),

            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.2,

            // Mỗi phân tử có một ngưỡng bắt đầu bay hơi riêng.
            evaporationThreshold: Math.random(),

            // Trạng thái phân tử nước đã bắt đầu bay hơi.
            evaporating: false
        });
    }
}
/* =========================================================
   MỨC VI MÔ: ALBUMIN - HCl - ĐÔNG TỤ
========================================================= */

function drawMicro() {
    microCtx.clearRect(0, 0, microW, microH);
    // Chỉ khi đã xong vĩ mô và bấm nút QUAN SÁT VI MÔ mới vẽ lên bảng trắng
    if (!isObservingMicro || eggWhiteAmount <= 0) return;

    const isHeating = isObservingMicro;
    const reactionTime = microHeatingTime;

    // 0s -> 9.5s: Protein duỗi ra và tạo mạng lưới đông tụ
    const microCoag = Math.min(1, Math.max(0, (microHeatingTime - 1.5) / 6.5));
    // Sau 9.5s (sau khi dừng 5s cho HS đọc): Nước mới bắt đầu bay hơi
    const microEvap = Math.min(1, Math.max(0, (microHeatingTime - 9.5) / 7));
    const microBrown = Math.min(1, Math.max(0, (microHeatingTime - 13) / 6));
    // Sau 16s -> 24s: Protein đứt gãy và tạo nhiều cặn than đen
    const microBurn = Math.min(1, Math.max(0, (microHeatingTime - 16) / 8));

    const denaturation = isHeating ? microCoag : 0;
    const aggregation = isHeating
        ? Math.max(0, Math.min(1, (microCoag - 0.2) / 0.8))
        : 0;

proteinDenaturation = denaturation;
proteinAggregation = aggregation;

    microCtx.save();

    microCtx.beginPath();
    microCtx.rect(0, 0, microW, microH);
    microCtx.clip();

    /* -----------------------------------------
   NỀN NƯỚC VÀ CÁC PHÂN TỬ H2O
----------------------------------------- */

for (let i = waterParticles.length - 1; i >= 0; i--) {

    const p = waterParticles[i];

    // Khi mức bay hơi đạt ngưỡng riêng,
    // phân tử bắt đầu rời khỏi vùng dung dịch.
        if (
        isHeating &&
        microEvap >= p.evaporationThreshold
    ) {
        p.evaporating = true;
    }
    // Chuyển động nhiệt của phân tử nước.
    p.x += p.vx * (isHeating ? 1.5 : 0.7);
    p.y += p.vy * (isHeating ? 1.5 : 0.7);
    // Phân tử đã bay hơi chuyển động lên phía trên.
    if (p.evaporating) {
        p.y -= 0.8 + microEvap * 1.8;

        p.x += Math.sin(time * 0.8 + i) * 0.15;

        // Khi ra khỏi vùng quan sát thì loại bỏ phân tử.
        if (p.y < -10) {
            waterParticles.splice(i, 1);
            continue;
        }

    } else {

        // Các phân tử chưa bay hơi vẫn chuyển động
        // trong vùng dung dịch.
        if (p.x < 3 || p.x > microW - 3) {
            p.vx *= -1;
        }

        if (p.y < 3 || p.y > microH - 3) {
            p.vy *= -1;
        }
    }

    // Nguyên tử oxy.
    microCtx.beginPath();
    microCtx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    microCtx.fillStyle = "rgba(235, 80, 95, 0.88)";
    microCtx.fill();

    // Hai nguyên tử hydro.
    microCtx.beginPath();

    microCtx.arc(
        p.x - 3.5,
        p.y - 2.5,
        2,
        0,
        Math.PI * 2
    );

    microCtx.arc(
        p.x + 3.5,
        p.y - 2.5,
        2,
        0,
        Math.PI * 2
    );

    microCtx.fillStyle = "rgba(240, 250, 255, 0.96)";
    microCtx.fill();

    // Liên kết trong phân tử nước.
    microCtx.beginPath();

    microCtx.moveTo(p.x, p.y);
    microCtx.lineTo(p.x - 3.5, p.y - 2.5);

    microCtx.moveTo(p.x, p.y);
    microCtx.lineTo(p.x + 3.5, p.y - 2.5);

    microCtx.strokeStyle = "rgba(210, 230, 245, 0.65)";
    microCtx.lineWidth = 1;
    microCtx.stroke();
}
    /* -----------------------------------------
   VỊ TRÍ PROTEIN KHI BIẾN TÍNH VÀ ĐÔNG TỤ
----------------------------------------- */

// 1. Mỗi protein chỉ bắt đầu bung sau khi ion H+
// thực sự tiến đến gần protein đó.
for (const p of proteins) {
    p.phase += 0.008;

    if (isHeating) {
        // Mỗi phân tử cần thời gian riêng để bung.
        const elapsedSinceHit = reactionTime;

const targetUnfold = Math.min(1, microCoag / 0.7);


p.unfold += (targetUnfold - p.unfold) * 0.025;
    }

    // 2. Protein chuyển động riêng lẻ khi chưa bung.
    if (p.unfold < 0.55) {
        p.x += p.vx * 0.5;
        p.y += p.vy * 0.5;

        p.x += Math.sin(time * 0.65 + p.phase) * 0.10;
        p.y += Math.cos(time * 0.58 + p.phase) * 0.10;

        if (p.x < 15 || p.x > microW - 15) p.vx *= -1;
        if (p.y < 15 || p.y > microH - 15) p.vy *= -1;
    }
}

// 3. Protein đã bung tiến lại gần nhau từ từ.
// Lực hút yếu và tăng dần theo mức độ tập hợp.
for (let i = 0; i < proteins.length; i++) {
    const a = proteins[i];
    if (a.unfold < 0.55) continue;
if (microBurn >= 0.25) continue;
    for (let j = i + 1; j < proteins.length; j++) {
        const b = proteins[j];
        if (b.unfold < 0.55) continue;
if (microBurn >= 0.25) continue;


        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.001;

        // Chỉ tương tác khi hai protein ở trong phạm vi này.
        if (distance < 100) {
            const unfoldingLevel = Math.min(
                a.unfold,
                b.unfold
            );

            // Lực hút rất nhỏ, tăng dần khi mức độ tập hợp tăng.
            const attraction =
                0.000012 * aggregation * unfoldingLevel;

            // Không ép các chuỗi chồng lên nhau.
            const gap = distance - 38;

            if (gap > 0) {
                const force = Math.min(
                    gap * attraction,
                    0.008
                );

                a.x += (dx / distance) * force;
                a.y += (dy / distance) * force;

                b.x -= (dx / distance) * force;
                b.y -= (dy / distance) * force;
            }

            // Chuyển động lệch nhẹ để các chuỗi không xếp thành hàng.
            const weave =
                0.0015 * aggregation * unfoldingLevel;

            const direction =
                (i + j) % 2 === 0 ? 1 : -1;

            a.x += (-dy / distance) * weave * direction;
            a.y += ( dx / distance) * weave * direction;

            b.x -= (-dy / distance) * weave * direction;
            b.y -= ( dx / distance) * weave * direction;
        }
    }

    // Protein vẫn dao động nhẹ sau khi tập hợp.
    const mobility = 1 - aggregation * 0.30;

    a.phase += 0.018;

    a.x += Math.sin(time * 0.7 + a.driftAngle) *
        a.driftSpeed * 0.045 * mobility;

    a.y += Math.cos(time * 0.63 + a.driftAngle) *
        a.driftSpeed * 0.045 * mobility;

    // Dao động nhỏ, không đều.
    a.x += (Math.random() - 0.5) * 0.025 * mobility;
    a.y += (Math.random() - 0.5) * 0.025 * mobility;

    // Giữ protein trong khung trắng.
    a.x = Math.max(12, Math.min(microW - 12, a.x));
    a.y = Math.max(12, Math.min(microH - 12, a.y));
}

    /* -----------------------------------------
       VẼ CẤU TRÚC ALBUMIN
       Ban đầu: cuộn chặt.
       Có HCl: bung thành chuỗi.
    ----------------------------------------- */

    for (let proteinIndex = 0; proteinIndex < proteins.length; proteinIndex++) {

    const p = proteins[proteinIndex];

    // Tỷ lệ hạt chuyển sang màu than khi mẫu bị phân hủy nhiệt.
    // Đạt tối đa 75% khi burningAmount = 1.
    const charFraction = Math.min(
        0.75,
        Math.max(0, (microBurn - 0.3) / 0.7 * 0.75)
    );
        const r = p.radius;
        const wobble = isHeating
    ? Math.sin(p.phase * 2) * denaturation * 3.5
    : Math.sin(p.phase) * 0.5;

        if (p.unfold < 0.15) {
            // Lõi kị nước màu đỏ nằm bên trong.
            microCtx.beginPath();
            microCtx.arc(p.x, p.y, r * 0.48, 0, Math.PI * 2);
            microCtx.fillStyle = "#e75d75";
            microCtx.fill();

            // Các hạt màu xanh bao quanh, tạo cuộn protein.
            for (let k = 0; k < 18; k++) {
                const a = k * Math.PI * 2 / 18;
                const ring = r * (0.48 + (k % 2) * 0.18);

                const bx = p.x + Math.cos(a) * ring;
                const by = p.y + Math.sin(a) * ring;

                microCtx.beginPath();
                microCtx.arc(bx, by, 3.2, 0, Math.PI * 2);
                microCtx.fillStyle = k % 3 === 0
                    ? "#5a9ee8"
                    : "#8875df";
                microCtx.fill();
            }

            // Viền ngoài của khối cầu cuộn.
            microCtx.beginPath();
            microCtx.arc(p.x, p.y, r, 0, Math.PI * 2);
            microCtx.strokeStyle = "rgba(100, 155, 230, 0.75)";
            microCtx.lineWidth = 1.5;
            microCtx.stroke();
        } else {
            // Chuỗi polypeptide duỗi dài dần.
            const length = r * (1.5 + p.unfold * 3.5);
            const segments = 12;

            const points = [];

            for (let k = 0; k <= segments; k++) {
                const t = k / segments;

                const along = (t - 0.5) * length;

                const wave = Math.sin(
                    t * Math.PI * 4 + p.phase
                ) * (2 + p.unfold * 5);

                const x = (
                    p.x +
                    Math.cos(p.angle) * along -
                    Math.sin(p.angle) * wave +
                    wobble
                );

                const y = (
                    p.y +
                    Math.sin(p.angle) * along +
                    Math.cos(p.angle) * wave
                );

                points.push({ x, y });
            }

            
// Đường nối chuỗi polypeptide.
// Khi phân hủy nhiệt mạnh, chuỗi bị chia thành
// những đoạn rất ngắn và các hạt riêng lẻ.

microCtx.strokeStyle = "#8a70df";
microCtx.lineWidth = 3.5;
microCtx.lineCap = "round";
microCtx.lineJoin = "round";

for (let k = 1; k < points.length; k++) {

    if (microBurn >= 0.25) {

        // Chỉ giữ lại một liên kết trong mỗi ba vị trí.
        // Mỗi đoạn chỉ gồm hai hạt, không tạo thành chuỗi dài.
        if ((k - 1) % 3 !== 0) {
            continue;
        }

    } else {

        const breakThreshold =
            p.breakThresholds[k - 1] ?? 1;

        if (microBurn >= breakThreshold) {
            continue;
        }
    }

    microCtx.beginPath();

    microCtx.moveTo(
        points[k - 1].x,
        points[k - 1].y
    );

    microCtx.lineTo(
        points[k].x,
        points[k].y
    );

    microCtx.stroke();
}


            // Các hạt trên chuỗi protein.
// Khi phân hủy nhiệt mạnh, phần lớn hạt chuyển sang màu than.
for (let k = 0; k < points.length; k++) {

    const pt = points[k];

    const hydrophobic = (
        k % 3 === 0 ||
        k % 3 === 1
    );

    // Tạo tỷ lệ hạt chuyển màu ổn định,
    // không thay đổi ngẫu nhiên qua từng khung hình.
    const charScore = (
        (proteinIndex * 17 + k * 7) % 100
    ) / 100;

    const isCharred = charScore < charFraction;

    microCtx.beginPath();

    microCtx.arc(
        pt.x,
        pt.y,
        isCharred ? 3.2 : (hydrophobic ? 3 : 2.7),
        0,
        Math.PI * 2
    );

    microCtx.fillStyle = isCharred
        ? "#292724"
        : hydrophobic
            ? "#e95772"
            : "#54a4ee";

    microCtx.fill();
}
            
        }
    }

    /* -----------------------------------------
   MẠNG LƯỚI PROTEIN ĐAN XEN VÔ ĐỊNH HÌNH
----------------------------------------- */


// Chỉ tạo mạng lưới khi protein còn ở giai đoạn đông tụ.
// Khi bắt đầu phân hủy nhiệt, mạng lưới biến mất.
if (
    aggregation > 0 &&
    burningAmount < 0.25
) {

    // Chỉ nối khi hai vị trí trên chuỗi protein cách nhau rất gần.
    const linkDistance = 16;

    for (let i = 0; i < proteins.length; i++) {

        const a = proteins[i];
        if (a.unfold < 0.7) continue;

        const pointsA = [];
        const lengthA = a.radius * (1.5 + a.unfold * 3.5);

        for (let k = 0; k <= 12; k++) {
            const t = k / 12;
            const along = (t - 0.5) * lengthA;
            const wave = Math.sin(t * Math.PI * 4 + a.phase) *
                (2 + a.unfold * 5);

            pointsA.push({
                x: a.x + Math.cos(a.angle) * along -
                    Math.sin(a.angle) * wave +
                    Math.sin(a.phase * 2) * denaturation * 3.5,
                y: a.y + Math.sin(a.angle) * along +
                    Math.cos(a.angle) * wave
            });
        }

        for (let j = i + 1; j < proteins.length; j++) {

            const b = proteins[j];
            if (b.unfold < 0.7) continue;

            const pointsB = [];
            const lengthB = b.radius * (1.5 + b.unfold * 3.5);

            for (let k = 0; k <= 12; k++) {
                const t = k / 12;
                const along = (t - 0.5) * lengthB;
                const wave = Math.sin(t * Math.PI * 4 + b.phase) *
                    (2 + b.unfold * 5);

                pointsB.push({
                    x: b.x + Math.cos(b.angle) * along -
                        Math.sin(b.angle) * wave +
                        Math.sin(b.phase * 2) * denaturation * 3.5,
                    y: b.y + Math.sin(b.angle) * along +
                        Math.cos(b.angle) * wave
                });
            }

            let bestA = null;
            let bestB = null;
            let bestDistance = Infinity;

            // Tìm vị trí gần nhau nhất trên hai chuỗi.
            for (let m = 0; m < pointsA.length; m++) {
                for (let n = 0; n < pointsB.length; n++) {

                    if (m % 3 === 2 || n % 3 === 2) continue;

                    const dx = pointsB[n].x - pointsA[m].x;
                    const dy = pointsB[n].y - pointsA[m].y;
                    const distance = Math.hypot(dx, dy);

                    if (distance < bestDistance) {
                        bestDistance = distance;
                        bestA = pointsA[m];
                        bestB = pointsB[n];
                    }
                }
            }

            // Hai chuỗi còn xa thì tuyệt đối không nối.
            if (!bestA || bestDistance >= linkDistance || bestDistance < 1) {
                continue;
            }

            const proximity = (linkDistance - bestDistance) / linkDistance;
            const strength = aggregation * proximity;

            // Đường nối cong rất nhẹ.
            const dx = bestB.x - bestA.x;
            const dy = bestB.y - bestA.y;

            const controlX = (bestA.x + bestB.x) / 2 - dy * 0.08;
            const controlY = (bestA.y + bestB.y) / 2 + dx * 0.08;

            microCtx.beginPath();
            microCtx.moveTo(bestA.x, bestA.y);
            microCtx.quadraticCurveTo(
                controlX,
                controlY,
                bestB.x,
                bestB.y
            );

            microCtx.strokeStyle =
    `rgba(145, 105, 190, ${0.35 + strength * 0.3})`;

microCtx.lineWidth = 0.9;
            microCtx.lineCap = "round";
            microCtx.stroke();
        }
    }
}

    // Mạng lưới trở nên ổn định dần nhưng vẫn giữ
    // các đường cong bất quy tắc.
    if (aggregation > 0.85) {
        microCtx.fillStyle =
            `rgba(150, 130, 195, ${(aggregation - 0.85) * 0.18})`;

        microCtx.fillRect(0, 0, microW, microH);
    }

        // ==========================================
    // CÁC HẠT KHÍ MINH HỌA SẢN PHẨM PHÂN HỦY NHIỆT
    // ==========================================
    if (isHeating && microBurn > 0.25) {
        // Tạo thêm các hạt khí khi mẫu bắt đầu chuyển nâu.
        if (Math.random() < (microBurn - 0.25) * 0.12) {
            microGasParticles.push({
                x: microW * (0.2 + Math.random() * 0.6),
                y: microH * (0.65 + Math.random() * 0.2),
                vx: (Math.random() - 0.5) * 0.35,
                vy: -(0.25 + Math.random() * 0.35),
                life: 1
            });
        }
    }
    for (let i = microGasParticles.length - 1; i >= 0; i--) {
        const gas = microGasParticles[i];
        gas.x += gas.vx;
        gas.y += gas.vy;
        gas.life -= 0.004;
        if (gas.life <= 0 || gas.y < 0) {
            microGasParticles.splice(i, 1);
            continue;
        }
        microCtx.beginPath();
        microCtx.arc(gas.x, gas.y, 2.2, 0, Math.PI * 2);
        microCtx.fillStyle =
            `rgba(130, 130, 130, ${gas.life * microBrown * 0.65})`;
        microCtx.fill();
    }

    // ==========================================
// CẶN THAN ĐEN TẬP TRUNG Ở PHÍA DƯỚI
// ==========================================


// ==========================================
// CẶN THAN ĐEN TẬP TRUNG THÀNH CÁC CỤM KHÔNG ĐỀU Ở ĐÁY
// ==========================================

if (microBurn > 0.35) {
    const residueProgress = Math.min(
        1,
        (microBurn - 0.35) / 0.65
    );


    microCtx.save();

    // Tâm của các cụm cặn than.
    // Các cụm có vị trí và độ cao khác nhau, không tạo thành dải ngang.
    const residueClusters = [
        { x: 0.08, y: 0.94, count: 20 },
        { x: 0.27, y: 0.91, count: 24 },
        { x: 0.48, y: 0.96, count: 22 },
        { x: 0.70, y: 0.92, count: 25 },
        { x: 0.91, y: 0.95, count: 19 }
    ];

    for (let c = 0; c < residueClusters.length; c++) {

        const cluster = residueClusters[c];

        const centerX = microW * cluster.x;
        const centerY = microH * cluster.y;

        for (let i = 0; i < cluster.count; i++) {

            const seed = c * 137 + i * 19.73;

            // Phân bố hạt không đều quanh tâm từng cụm.
            const angle = seed * 2.399;

            const distanceX =
                (0.25 + (Math.sin(seed * 4.7) * 0.5 + 0.5)) *
                microW * (0.025 + residueProgress * 0.025);

            const distanceY =
                (0.2 + (Math.cos(seed * 3.9) * 0.5 + 0.5)) *
                microH * (0.012 + residueProgress * 0.035);

            const x = centerX + Math.cos(angle) * distanceX;
            const y = centerY + Math.sin(angle) * distanceY;

            const radius =
                1.4 + (Math.sin(seed * 5.3) * 0.5 + 0.5) * 2.2;

            microCtx.beginPath();
            microCtx.arc(x, y, radius, 0, Math.PI * 2);

            microCtx.fillStyle =
                i % 5 === 0 ? "#625d57" : "#242321";

            microCtx.globalAlpha = residueProgress * 0.95;
            microCtx.fill();
        }
    }

    microCtx.restore();
}



    // ==========================================
    // CẶN SẪM MÀU SAU KHI MẪU BỊ CHÁY
    // ==========================================

            

    // Đóng microCtx.save() ở đầu hàm drawMicro()
    microCtx.restore();
}

// =========================================================
// KIỂM TRA VỊ TRÍ PIPETTE
// =========================================================

/* =========================================================
   KIỂM TRA VỊ TRÍ PIPETTE
========================================================= */

function getPipetteTipPosition() {
    // Khớp với đầu hút ở tọa độ 158 trong drawPipette().
    const localY = 158 * 0.72;
    const cos = Math.cos(pipette.angle);
    const sin = Math.sin(pipette.angle);

    return {
        x: pipette.x - localY * sin,
        y: pipette.y + localY * cos
    };
}

/* Vùng nhận diện cốc: giữ nguyên tọa độ hiện tại. */
function isPipetteOverCup() {
    const tip = getPipetteTipPosition();

    const cupX = macroW * 0.70;
const cupTop = macroH * 0.75;
const cupWidth = macroW * 0.105;
const cupHeight = macroH * 0.18;

    return (
        tip.x > cupX - cupWidth * 0.6 &&
        tip.x < cupX + cupWidth * 0.6 &&
        tip.y > cupTop - 15 &&
        tip.y < cupTop + cupHeight + 20
    );
}

/* Vùng nhận diện ống nghiệm: giữ nguyên tọa độ hiện tại. */
function isPipetteOverTube() {
    const tip = getPipetteTipPosition();

    const tubeX = macroW * 0.47;
    const tubeWidth = macroW * 0.043;
    const tubeTop = macroH * 0.45;
    const tubeHeight = macroH * 0.18;

    return (
        tip.x > tubeX - tubeWidth * 0.7 &&
        tip.x < tubeX + tubeWidth * 0.7 &&
        tip.y > tubeTop - 20 &&
        tip.y < tubeTop + tubeHeight + 15
    );
}

/* =========================================================
   THAO TÁC HÚT VÀ CHUYỂN LÒNG TRẮNG
========================================================= */

function suckEggWhite() {
    if (!isPipetteOverCup()) return;
    pipetteEggWhite = Math.min(
        0.4,
        pipetteEggWhite + 0.08
    );
    playSuckSound();
}
function releaseEggWhite() {
    if (pipetteEggWhite <= 0) return;
    if (!isPipetteOverTube()) return;
    eggWhiteAmount = Math.min(
        0.65,
        eggWhiteAmount + pipetteEggWhite
    );
    pipetteEggWhite = 0;
    playDropSound();
    drawMacro();
    drawMicro();
}


/* =========================================================
   KÉO PIPETTE BẰNG CHUỘT
========================================================= */

function getPointerPosition(event) {
    const rect = macroCanvas.getBoundingClientRect();

    return {
        x: (event.clientX - rect.left) * macroW / rect.width,
        y: (event.clientY - rect.top) * macroH / rect.height
    };
}

macroCanvas.addEventListener("pointerdown", event => {
    const point = getPointerPosition(event);



    // Giữ nguyên thao tác kéo pipette lòng trắng trứng.
    if (
        Math.hypot(
            point.x - pipette.x,
            point.y - pipette.y
        ) > 40
    ) {
        return;
    }

    pipette.dragging = true;
    pipette.offsetX = point.x - pipette.x;
    pipette.offsetY = point.y - pipette.y;

    macroCanvas.setPointerCapture(event.pointerId);
});

macroCanvas.addEventListener("pointermove", event => {
    const point = getPointerPosition(event);


    if (pipette.dragging) {
        pipette.x = point.x - pipette.offsetX;
        pipette.y = point.y - pipette.offsetY;
        drawMacro();
    }
});


macroCanvas.addEventListener("pointerdown", event => {
    const point = getPointerPosition(event);

    if (
        Math.hypot(
            point.x - pipette.x,
            point.y - pipette.y
        ) > 40
    ) {
        return;
    }

    pipette.dragging = true;

    pipette.offsetX = point.x - pipette.x;
    pipette.offsetY = point.y - pipette.y;

    macroCanvas.setPointerCapture(event.pointerId);
});

macroCanvas.addEventListener("pointermove", event => {
    if (!pipette.dragging) return;

    const point = getPointerPosition(event);

    pipette.x = point.x - pipette.offsetX;
    pipette.y = point.y - pipette.offsetY;

    drawMacro();
});


/* KÉO PIPETTE LÒNG TRẮNG TRỨNG */

macroCanvas.addEventListener("pointerdown", event => {
    const point = getPointerPosition(event);

    if (
        Math.hypot(
            point.x - pipette.x,
            point.y - pipette.y
        ) > 40
    ) {
        return;
    }

    pipette.dragging = true;

    pipette.offsetX = point.x - pipette.x;
    pipette.offsetY = point.y - pipette.y;

    macroCanvas.setPointerCapture(event.pointerId);
});

macroCanvas.addEventListener("pointermove", event => {
    if (!pipette.dragging) return;

    const point = getPointerPosition(event);

    pipette.x = point.x - pipette.offsetX;
    pipette.y = point.y - pipette.offsetY;

    drawMacro();
});

function finishPipetteDrag() {
    if (!pipette.dragging) return;

    pipette.dragging = false;

    if (isPipetteOverCup()) {
        suckEggWhite();
    } else if (isPipetteOverTube()) {
        releaseEggWhite();
    }

    drawMacro();
    drawMicro();
}

macroCanvas.addEventListener("pointerup", finishPipetteDrag);

macroCanvas.addEventListener("pointercancel", () => {
    pipette.dragging = false;
});



function drawSmoke() {
    if (burningAmount < 0.35) return;

    const centerX = macroW * 0.47;
    const tubeTop = macroH * 0.35;

    const strength = Math.min(
        1,
        (burningAmount - 0.35) / 0.65
    );

    macroCtx.save();


    const smokeHeight = macroH * 0.19;

    // Các lớp khói nối tiếp nhau, chuyển động chậm và nhẹ
    for (let i = 0; i < 9; i++) {
        const phase = time * 0.45 + i * 0.75;

        const rise =
            (time * 7 + i * smokeHeight / 9) % smokeHeight;

        const y = tubeTop - 5 - rise;

        const spread = macroW * (0.012 + i * 0.0022);

        const x =
            centerX +
            Math.sin(phase) * macroW * (0.008 + i * 0.0015);

        const radiusX = spread * (1.2 + i * 0.12);
        const radiusY = radiusX * 0.85;

        const alpha =
            strength * 0.11 * (1 - i / 11);

        // Một đám khói gồm nhiều vùng mềm hòa vào nhau
        macroCtx.globalAlpha = 1;

        const gradient = macroCtx.createRadialGradient(
            x,
            y,
            1,
            x,
            y,
            radiusX * 1.5
        );

        gradient.addColorStop(
            0,
            `rgba(115, 112, 108, ${alpha})`
        );

        gradient.addColorStop(
            0.55,
            `rgba(145, 142, 138, ${alpha * 0.65})`
        );

        gradient.addColorStop(
            1,
            "rgba(160, 158, 154, 0)"
        );

        macroCtx.fillStyle = gradient;

        macroCtx.beginPath();
        macroCtx.ellipse(
            x,
            y,
            radiusX * 1.5,
            radiusY * 1.5,
            Math.sin(phase) * 0.15,
            0,
            Math.PI * 2
        );
        macroCtx.fill();

        // Tạo phần khói lệch nhẹ hai bên để làn khói tự nhiên hơn
        for (let j = -1; j <= 1; j += 2) {
            macroCtx.beginPath();
            macroCtx.ellipse(
                x + j * radiusX * 0.45,
                y + radiusY * 0.1,
                radiusX * 0.85,
                radiusY * 0.8,
                j * 0.12,
                0,
                Math.PI * 2
            );

            macroCtx.fillStyle =
                `rgba(135, 132, 128, ${alpha * 0.45})`;

            macroCtx.fill();
        }
    }

    macroCtx.restore();
}

function drawMacro() {
    macroCtx.clearRect(0, 0, macroW, macroH);

    drawBackground();

    drawTestTube();
    drawStand();

    // Đèn cồn nằm ngay bên dưới ống nghiệm.
    drawAlcoholLamp();

    drawEggWhiteCup();
drawMatchbox();
drawPipette();
drawSmoke();
}

/* =========================================================
   LÀM LẠI THÍ NGHIỆM
========================================================= */
// Hủy lời thoại đang chờ và ẩn bong bóng.
if (speechTimer !== null) {
    clearTimeout(speechTimer);
    speechTimer = null;
}

const bubble = document.getElementById("speechBubble");

if (bubble) {
    bubble.style.display = "none";
    bubble.textContent = "Một thời gian sau...";
}
function resetExperiment() {
    hideSpeechBubble();
    time = 0;
    eggWhiteAmount = 0;
    pipetteEggWhite = 0;
    foamAmount = 0;
    internalBubbleAmount = 0;
    coagulationAmount = 0;
    heatingProgress = 0;
    heatingStartTime = null;
    evaporationAmount = 0;
    browningAmount = 0;
    burningAmount = 0;
    smokeParticles.length = 0;
    microGasParticles.length = 0;

    isObservingMacro = false;
    isObservingMicro = false;
    macroPhase = 0;
    microPhase = 0;
    microHeatingTime = 0;
    observationTime = 0;


    const microLegend = document.getElementById("microLegend");
    if (microLegend) microLegend.hidden = true;
    const proteinBoard = document.getElementById("proteinBoard");
    if (proteinBoard) proteinBoard.hidden = true;
    const closeBtn = document.getElementById("closeMicroBtn");
    if (closeBtn) closeBtn.hidden = true;
    const microCallout = document.getElementById("microCallout");
    if (microCallout) {
        microCallout.hidden = true;
        microCallout.style.display = "none";
    }

    internalBubbles.length = 0;
    alcoholLampFlameActive = false;
    matchFlameActive = false;
    matchTipNearLamp = false;
    matchDragging = false;
    matchPosition = null;
    if (matchFlameFrame !== null) {
        cancelAnimationFrame(matchFlameFrame);
        matchFlameFrame = null;
    }
    proteinDenaturation = 0;
    proteinAggregation = 0;
    resetPipette();
    createProteins();
    createWaterParticles();
    drawMacro();
    drawMicro();
}

// 1. Nút QUAN SÁT VĨ MÔ: Bắt đầu đun nóng giai đoạn 1 (Đông tụ)
if (observeMacroButton) {
    observeMacroButton.addEventListener("click", () => {
        if (eggWhiteAmount <= 0 || macroPhase !== 0) return;
        isObservingMacro = true;
        macroPhase = 1;
        heatingStartTime = time;
        heatingProgress = 0;
        evaporationAmount = 0;
        browningAmount = 0;
        burningAmount = 0;
        coagulationAmount = 0;
        foamAmount = 0;
        internalBubbleAmount = 0;

        const bubble = document.getElementById("speechBubble");
        if (bubble) {
            bubble.hidden = false;
            bubble.style.display = "block";
            bubble.textContent = "Đun nóng nhẹ lòng trắng trứng...";
        }
        drawMacro();
    });
}

// 2. Nút QUAN SÁT VI MÔ: Mở khung trắng tương ứng với giai đoạn Vĩ mô vừa hoàn thành
if (observeButton) {
    observeButton.addEventListener("click", () => {
        // Chỉ cho phép bấm khi Vĩ mô đã dừng ở mốc Đông tụ (macroPhase === 2)
        // HOẶC khi Vĩ mô đã chạy xong giai đoạn Cháy khét (macroPhase === 4)
        if (isObservingMicro) return;
        if (macroPhase !== 2 && macroPhase !== 4) return;

        isObservingMicro = true;

        // Hiện khung trắng, bảng chú thích và đo lại kích thước canvas
        const proteinBoard = document.getElementById("proteinBoard");
        if (proteinBoard) proteinBoard.hidden = false;
        const closeBtn = document.getElementById("closeMicroBtn");
        if (closeBtn) closeBtn.hidden = false;
        resizeCanvases();

        const microLegend = document.getElementById("microLegend");
        if (microLegend) microLegend.hidden = false;

        const microCallout = document.getElementById("microCallout");

        // Nếu đang ở chặng 1 (Đông tụ): Khởi tạo từ đầu (protein cuộn tròn -> mạng lưới)
        if (macroPhase === 2 && microPhase === 0) {
            microPhase = 1;
            microHeatingTime = 0;
            if (microCallout) {
                microCallout.hidden = true;
                microCallout.style.display = "none";
            }
            createProteins();
            createWaterParticles();
            microGasParticles.length = 0;
        }
        // Nếu đang ở chặng 2 (Phân hủy nhiệt): Tiếp nối ngay từ mạng lưới đông tụ (microHeatingTime = 9.5)
        else if (macroPhase === 4 && microPhase === 2) {
            microPhase = 3;
            microHeatingTime = 9.5;
            if (microCallout) {
                microCallout.hidden = true;
                microCallout.style.display = "none";
            }
        }

        drawMacro();
        drawMicro();
    });
}

// 3. Nút X màu đỏ trên khung trắng: Tắt khung trắng và cho ống nghiệm tiếp tục đun cháy khét
const closeMicroBtn = document.getElementById("closeMicroBtn");
if (closeMicroBtn) {
    closeMicroBtn.addEventListener("click", () => {
    closeMicroBtn.hidden = true;
        isObservingMicro = false;

        const proteinBoard = document.getElementById("proteinBoard");
        if (proteinBoard) proteinBoard.hidden = true;

        const microLegend = document.getElementById("microLegend");
        if (microLegend) microLegend.hidden = true;

        const microCallout = document.getElementById("microCallout");
        if (microCallout) {
            microCallout.hidden = true;
            microCallout.style.display = "none";
        }

        // Nếu vừa xem xong Vi mô 1 (đông tụ) thì chuyển ống nghiệm sang chặng 3 (đun tiếp đến cháy khét)
        if (macroPhase === 2) {
            macroPhase = 3;
            const bubble = document.getElementById("speechBubble");
            if (bubble) {
                bubble.textContent = "Tiếp tục đun nóng mạnh ống nghiệm...";
            }
        }
    });
}

if (resetButton) {
    resetButton.addEventListener("click", resetExperiment);
}
function hideSpeechBubble() {
    if (speechTimer !== null) {
        clearTimeout(speechTimer);
        speechTimer = null;
    }

    const bubble = document.getElementById("speechBubble");

    if (bubble) {
        bubble.hidden = true;
        bubble.style.display = "none";
    }
}
/* =========================================================
   VÒNG LẶP HOẠT ẢNH
========================================================= */
function updateObservation() {
    const bubble = document.getElementById("speechBubble");
    const callout = document.getElementById("microCallout");

    // 1. TIẾN TRÌNH VĨ MÔ (ỐNG NGHIỆM)
    if (isObservingMacro) {
        // Chặng 1: Đun nóng nhẹ đến khi lòng trắng trứng đông tụ
        if (macroPhase === 1) {
            observationTime += 0.016;
            heatingProgress = Math.min(0.45, observationTime / 25);
            internalBubbleAmount = Math.min(0.85, observationTime / 6);
            coagulationAmount = Math.min(1, Math.max(0, (observationTime - 3.5) / 7.5));
            foamAmount = coagulationAmount * 0.45;

            // Khi đông tụ hoàn toàn -> Dừng tiến trình ở trạng thái đông tụ, hiện lời thoại cậu bé
            if (coagulationAmount >= 1) {
                macroPhase = 2;
                if (bubble) {
                    bubble.hidden = false;
                    bubble.style.display = "block";
                    bubble.innerHTML = "Protein bị đông tụ dưới tác dụng của nhiệt độ!";
                }
            }
        }
        // Chặng 2: Đang giữ nguyên trạng thái đông tụ (bọt sôi nhẹ) chờ học sinh bấm Quan sát vi mô
        else if (macroPhase === 2) {
            internalBubbleAmount = 0.65;
        }
        // Chặng 3: Sau khi bấm dấu X tắt bảng trắng -> Đun tiếp đến khi cháy đen, bốc khói
        else if (macroPhase === 3) {
            observationTime += 0.010;
            heatingProgress = Math.min(1, 0.45 + observationTime / 30);

            const remainingWater = Math.max(0, 1 - evaporationAmount);
            internalBubbleAmount = 0.85 * Math.pow(remainingWater, 1.5);

            evaporationAmount = Math.min(1, Math.max(0, (observationTime - 11) / 10));
            browningAmount = Math.min(1, Math.max(0, (observationTime - 16) / 8));
            burningAmount = Math.min(1, Math.max(0, (observationTime - 23) / 7));

            if (burningAmount >= 0.9) {
                macroPhase = 4;
                if (bubble) {
                    bubble.hidden = false;
                    bubble.style.display = "block";
                    bubble.innerHTML = "Đun nóng mạnh, protein bị phân hủy thành màu đen và có mùi khét!";
                }
            }
        }
    }

    // 2. TIẾN TRÌNH VI MÔ (BẢNG TRẮNG)
    if (isObservingMicro) {
        // Vi mô chặng 1: Chạy từ protein cuộn tròn -> bung ra -> tạo mạng lưới đông tụ
        if (microPhase === 1) {
            microHeatingTime += 0.016;
            if (microHeatingTime >= 9.5) {
                microHeatingTime = 9.5; // Giữ cố định ở mức mạng lưới đông tụ (chưa bay hơi nước)
                microPhase = 2;
                if (callout) {
                    callout.hidden = false;
                    callout.style.display = "block";
                    callout.innerHTML = "1. Đông tụ protein: Nhiệt độ phá vỡ cấu trúc không gian làm các chuỗi protein duỗi ra, liên kết lại tạo mạng lưới rắn.";
                }
            }
        }
        // Vi mô chặng 2 (microPhase === 2): Mạng lưới vẫn dao động nhẹ cho đến khi bấm nút X màu đỏ

        // Vi mô chặng 3: Tiếp tục từ mạng lưới đông tụ -> nước bay hơi -> đứt gãy tạo cặn than đen
        else if (microPhase === 3) {
            microHeatingTime += 0.016;
            const currentMicroBurn = Math.min(1, Math.max(0, (microHeatingTime - 16) / 8));
            if (currentMicroBurn >= 0.9) {
                microPhase = 4;
                if (callout) {
                    callout.hidden = false;
                    callout.style.display = "block";
                    callout.innerHTML = "2. Phân hủy nhiệt: Nhiệt độ cao làm đứt gãy các liên kết peptide, protein bị phân hủy thành cặn than đen và chất khí.";
                }
            }
        }
    }
}

function animate() {
    time += 0.016;
    updateObservation();
    drawMacro();
    if (isObservingMicro) {
        drawMicro();
    }
    requestAnimationFrame(animate);
}



/* =========================================================
   KHỞI TẠO
========================================================= */

resizeCanvases();
resetPipette();
createProteins();
createWaterParticles();

drawMacro();
drawMicro();
animate();

window.addEventListener("resize", () => {
    resizeCanvases();
    createProteins();
    createWaterParticles();

    drawMacro();
    drawMicro();
});

/* =========================================================
   BỘ TẠO ÂM THANH MÔ PHỎNG (WEB AUDIO API)
========================================================= */
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
    }
}

function playSuckSound() {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(260, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(620, audioCtx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
}

function playDropSound() {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(750, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(310, audioCtx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.13);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.13);
}

function playClickSound() {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.07);
}
// Tiếng quẹt que diêm ("xẹt" ngắn)
function playMatchSound() {
    initAudio();
    if (!audioCtx) return;
    const duration = 0.16;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, audioCtx.currentTime);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.32, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
}

// Tiếng bén lửa đèn cồn ("bùng" trầm ấm)
function playFlameIgniteSound() {
    initAudio();
    if (!audioCtx) return;
    const duration = 0.25;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, audioCtx.currentTime);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.38, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
}

document.addEventListener("click", event => {
    if (event.target.closest("button")) {
        playClickSound();
    }
});

/* =========================================================
   NỘI DUNG TIẾN TRÌNH DẠY HỌC (CHUẨN KIẾN THỨC SGK KHTN 9)
========================================================= */
const lessonContent = {
    predict: {
        title: "1. Dự đoán trước thí nghiệm",
        html: `
            <p><strong>Tình huống:</strong> Khi đun nóng ống nghiệm chứa dung dịch lòng trắng trứng (albumin) trên ngọn lửa đèn cồn từ nhẹ đến mạnh, theo em hiện tượng gì sẽ lần lượt xảy ra?</p>
            <button type="button" class="quiz-option" data-correct="false">A. Lòng trắng trứng sôi lên rồi bay hơi hết, không còn cặn.</button>
            <button type="button" class="quiz-option" data-correct="true">B. Ban đầu lòng trắng trứng đông tụ thành khối rắn màu trắng đục; tiếp tục đun mạnh sẽ cháy đen và có mùi khét.</button>
            <button type="button" class="quiz-option" data-correct="false">C. Lòng trắng trứng chuyển sang màu xanh tím rồi tan hết.</button>
            <button type="button" class="quiz-option" data-correct="false">D. Không có hiện tượng gì xảy ra ở cả hai giai đoạn.</button>
            <div class="quiz-feedback" id="quizFeedback" hidden></div>
        `,
        feedbackCorrect: "✅ Chính xác! Hãy tiến hành thí nghiệm đun nóng và bấm <strong>QUAN SÁT VĨ MÔ</strong> với <strong>QUAN SÁT VI MÔ</strong> để kiểm chứng nhé.",
        feedbackWrong: "💡 Chưa chính xác! Hãy tự tay thực hiện thí nghiệm và bấm <strong>QUAN SÁT VĨ MÔ</strong> với <strong>QUAN SÁT VI MÔ</strong> để quan sát cả 2 giai đoạn nhé."
    },
    guide: {
        title: "2. Hướng dẫn tiến hành thí nghiệm",
        html: `
            <p>Thực hiện lần lượt theo 5 bước sau:</p>
            <ol>
                <li>Lấy lòng trắng trứng: Kéo ống nhỏ giọt vào cốc <em>Lòng trắng trứng</em> để hút dung dịch, sau đó kéo lên miệng ống nghiệm để nhỏ vào.</li>
                <li>Châm lửa đèn cồn: Kéo que diêm vào hộp diêm rồi nhấp chuột vào hộp diêm để đánh lửa, sau đó kéo que diêm đang cháy chạm vào bấc đèn cồn.</li>
                <li>Quan sát vi mô giai đoạn 1: Nhấn nút <strong>QUAN SÁT VĨ MÔ</strong> để xem lòng trắng trứng đông tụ, sau đó nhấn <strong>QUAN SÁT VI MÔ</strong> để xem mô hình phân tử trên bảng.</li>
                <li>Chuyển sang giai đoạn 2: Nhấn nút <strong>✕ màu đỏ</strong> ở góc trên bảng trắng để tắt mô hình vi mô và tiếp tục đun nóng mạnh ống nghiệm đến khi cháy đen.</li>
                <li>Quan sát vi mô giai đoạn 2: Nhấn lại nút <strong>QUAN SÁT VI MÔ</strong> để xem quá trình phân hủy nhiệt của protein thành cặn than đen.</li>
            </ol>
                <div class="quiz-feedback" style="display: block; margin-top: 12px;">
                            <div class="quiz-feedback" style="display: block; margin-top: 12px;">
                <strong>⚠️ Nguyên tắc an toàn và hóa học xanh:</strong><br>
                - Khi làm thí nghiệm thực tế cần đeo kính bảo hộ, kiểm tra lượng cồn trong đèn trước khi đốt và không dùng đèn cồn đang cháy để châm lửa cho đèn khác.<br>
                - Hơ nóng đều dọc thân ống nghiệm trước khi tập trung đun ở đáy ống; khi tắt đèn phải dùng nắp chụp, tuyệt đối không dùng miệng thổi.<br>
                - Sử dụng lượng nhỏ mẫu thử (quy mô ống nghiệm) để tiết kiệm nguyên liệu và hạn chế khói khí thải ra môi trường.
            </div>

        `
    },
    conclude: {
        title: "3. Giải thích và kết luận",
        html: `
            <p><strong> Giai đoạn 1 – Sự đông tụ protein:</strong> Khi đun nóng nhẹ, nhiệt độ phá vỡ cấu trúc không gian của phân tử albumin làm các chuỗi polypeptide duỗi ra và liên kết lại thành khối rắn màu trắng đục (đông tụ).</p>
            <p><strong> Giai đoạn 2 – Phản ứng phân hủy nhiệt:</strong> Khi tiếp tục đun nóng mạnh, nước bay hơi hết, các liên kết peptide bị đứt gãy làm protein bị phân hủy hoàn toàn thành cặn than đen, chất khí và có mùi khét đặc trưng (như mùi tóc cháy).</p>
            <div class="key-box">
                <strong>📌 Kết luận trọng tâm:</strong><br>
                1. Protein bị đông tụ khi đun nóng (hoặc khi gặp acid, base, muối kim loại nặng).<br>
                2. Khi đốt cháy (đun nóng mạnh), protein bị phân hủy tạo ra chất khí và có mùi khét đặc trưng.
            </div>
               <p style="font-size: 0.9em; color: #546e7a; margin-top: 10px;">
                <em>* Giả định mô hình hóa: Kích thước và tốc độ chuyển động của phân tử nước, chuỗi protein, khí thoát ra và hạt cặn than được phóng đại, làm chậm lại so với thực tế để trực quan hóa quá trình đông tụ và phân hủy nhiệt.</em>
            </p>


        `
    },
    apply: {
        title: "4. Vận dụng thực tiễn",
        html: `
            <p><strong>Câu hỏi vận dụng:</strong> Hiện nay trên thị trường có loại vải dệt từ <em>tơ tằm tự nhiên</em> (thành phần chính là protein) và vải dệt từ <em>tơ nhân tạo</em> (như tơ visco, nylon). Cách đơn giản nhất để phân biệt nhanh hai mẫu vải này là gì?</p>
            <button type="button" class="quiz-option" data-correct="false">A. Ngâm cả hai mẫu vải vào nước lạnh xem mẫu nào tan.</button>
            <button type="button" class="quiz-option" data-correct="true">B. Đốt cháy mẫu thử: tơ tằm có mùi khét như mùi tóc cháy và tạo muội than giòn, còn tơ nhân tạo không có mùi khét này.</button>
            <button type="button" class="quiz-option" data-correct="false">C. Nhỏ giấm ăn vào xem mẫu nào sủi bọt khí mạnh.</button>
            <div class="quiz-feedback" id="quizFeedback" hidden></div>
        `,
        feedbackCorrect: "✅ Hoàn toàn chính xác! Tơ tằm, len lông cừu, tóc và móng sừng đều có bản chất là protein nên khi đốt cháy đều có mùi khét đặc trưng không lẫn với các loại sợi khác.",
        feedbackWrong: "❌ Chưa đúng rồi! Gợi ý: Hãy nhớ lại hiện tượng vừa xảy ra ở giai đoạn cuối khi đun nóng mạnh lòng trắng trứng."
    }
};

const lessonModal = document.getElementById("lessonModal");
const lessonTitle = document.getElementById("lessonTitle");
const lessonBody = document.getElementById("lessonBody");
const lessonClose = document.getElementById("lessonClose");
const navButtons = document.querySelectorAll(".nav-btn");

navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        const step = btn.getAttribute("data-step");
        const data = lessonContent[step];
        if (!data || !lessonModal) return;

        navButtons.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");

        lessonTitle.textContent = data.title;
        lessonBody.innerHTML = data.html;
        lessonModal.hidden = false;

        const options = lessonBody.querySelectorAll(".quiz-option");
        const feedback = lessonBody.querySelector("#quizFeedback");
        options.forEach(opt => {
            opt.addEventListener("click", () => {
                options.forEach(o => o.classList.remove("correct", "wrong"));
                const isCorrect = opt.getAttribute("data-correct") === "true";
                opt.classList.add(isCorrect ? "correct" : "wrong");
                if (feedback) {
                    feedback.innerHTML = isCorrect ? data.feedbackCorrect : data.feedbackWrong;
                    feedback.hidden = false;
                }
            });
        });
    });
});

if (lessonClose && lessonModal) {
    lessonClose.addEventListener("click", () => {
        lessonModal.hidden = true;
        navButtons.forEach(b => b.classList.remove("active"));
    });
    lessonModal.addEventListener("click", event => {
        if (event.target === lessonModal) {
            lessonModal.hidden = true;
            navButtons.forEach(b => b.classList.remove("active"));
        }
    });
}

/* =========================================================
   NÚT LƯU Ý CHỈNH THU PHÓNG 150%
========================================================= */
const zoomTipBtn = document.getElementById("zoomTipBtn");

if (zoomTipBtn && lessonModal) {
    zoomTipBtn.addEventListener("click", () => {
        navButtons.forEach(b => b.classList.remove("active"));
        lessonTitle.textContent = "* Lưu ý trước khi sử dụng mô phỏng";
        lessonBody.innerHTML = `
            <p>Để khung thí nghiệm hiển thị <strong>vừa khít toàn màn hình</strong>, các dụng cụ thí nghiệm đúng vị trí và dễ kéo thả dụng cụ nhất, Thầy/Cô và các em hãy chỉnh mức "Thu phóng (Zoom)" của trình duyệt lên 150% bằng một trong hai cách sau:</p>
            
            <div class="zoom-step-box">
                <strong>Cách 1 – Dùng chuột:</strong><br>
                1. Nhìn lên góc trên bên phải trình duyệt, bấm vào biểu tượng dấu ba chấm (⋮).<br>
                2. Tìm dòng "Thu phóng", bấm dấu cộng (+) cho đến khi hiện đúng số 150% và bấm nút tải lại trang.
            </div>

            <div class="zoom-step-box">
                <strong>Cách 2 – Dùng phím tắt nhanh:</strong><br>
                Giữ phím <span class="kbd-badge">Ctrl</span> và bấm phím <span class="kbd-badge">+</span> vài lần cho tới khi góc thanh địa chỉ hiện 150% và bấm nút tải lại trang <em>(trên máy Mac dùng <span class="kbd-badge">Cmd</span> + <span class="kbd-badge">+</span>)</em>.
            </div>
        `;
        lessonModal.hidden = false;
    });
}
