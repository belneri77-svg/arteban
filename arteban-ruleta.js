const artebanDiscounts = [
  { name: "5% OFF", details: "Descuento para pedidos desde RD$750.", weight: 20, color: "#d2a04f", minOrder: 750 },
  { name: "10% OFF", details: "Descuento para pedidos desde RD$1,200.", weight: 15, color: "#66856e", minOrder: 1200 },
  { name: "Envio gratis", details: "Aplica en zonas participantes desde RD$1,500.", weight: 8, color: "#b86a57", minOrder: 1500 },
  { name: "RD$150 OFF", details: "Rebaja fija en pedidos desde RD$2,000.", weight: 6, color: "#6c8194", minOrder: 2000 },
  { name: "Sigue intentando", details: "No hubo descuento en este giro.", weight: 48, color: "#61574b", minOrder: 0 },
  { name: "15% OFF", details: "Descuento especial para pedidos desde RD$2,500.", weight: 2, color: "#b47a3d", minOrder: 2500 },
  { name: "Giro extra", details: "Una oportunidad promocional adicional.", weight: 1, color: "#d9c8aa", minOrder: 0 }
];

const artebanWheel = document.querySelector("#artebanWheel");
const artebanSpinButton = document.querySelector("#artebanSpinButton");
const artebanTickets = document.querySelector("#artebanTickets");
const artebanStatus = document.querySelector("#artebanStatus");
const artebanResultTitle = document.querySelector("#artebanResultTitle");
const artebanResultCopy = document.querySelector("#artebanResultCopy");
const artebanCoupon = document.querySelector("#artebanCoupon");
const artebanClaimLink = document.querySelector("#artebanClaimLink");
const artebanDiscountList = document.querySelector("#artebanDiscountList");
const artebanCouponApiUrl = window.ARTEBAN_COUPON_API_URL || "";

const artebanDefaultTickets = 2;
const artebanTicketsStorageKey = "artebanDiscountTicketsV2";

function artebanReadTickets() {
  try {
    return Number(localStorage.getItem(artebanTicketsStorageKey) || String(artebanDefaultTickets));
  } catch (error) {
    return artebanDefaultTickets;
  }
}

function artebanSaveTickets(value) {
  try {
    localStorage.setItem(artebanTicketsStorageKey, String(value));
  } catch (error) {
    return;
  }
}

const artebanState = {
  tickets: artebanReadTickets(),
  spinning: false,
  rotation: 0
};

const artebanTotalWeight = artebanDiscounts.reduce((sum, discount) => sum + discount.weight, 0);
const artebanArc = (Math.PI * 2) / artebanDiscounts.length;

function artebanRandomUnit() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] / 0xffffffff;
}

function artebanPickDiscount() {
  let roll = artebanRandomUnit() * artebanTotalWeight;
  for (const discount of artebanDiscounts) {
    roll -= discount.weight;
    if (roll <= 0) return discount;
  }
  return artebanDiscounts[artebanDiscounts.length - 1];
}

function artebanDrawWheel() {
  const ctx = artebanWheel.getContext("2d");
  const size = artebanWheel.width;
  const radius = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(radius, radius);
  ctx.rotate(-Math.PI / 2);

  artebanDiscounts.forEach((discount, index) => {
    const start = index * artebanArc;
    const end = start + artebanArc;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius - 20, start, end);
    ctx.closePath();
    ctx.fillStyle = discount.color;
    ctx.fill();
    ctx.strokeStyle = "rgba(8, 8, 7, 0.74)";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.save();
    ctx.rotate(start + artebanArc / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = index === 4 ? "#fff7e8" : "#14120f";
    ctx.font = "900 34px Inter, Arial, sans-serif";
    artebanWrapText(ctx, discount.name, radius - 54, 12, 150, 34);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(0, 0, radius - 20, 0, Math.PI * 2);
  ctx.strokeStyle = "#d2a04f";
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.fillStyle = "#080807";
  ctx.fill();
  ctx.strokeStyle = "#d2a04f";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#d2a04f";
  ctx.font = "900 27px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ARTEBAN", 0, -5);
  ctx.fillText("GIRO", 0, 28);
  ctx.restore();
}

function artebanWrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = test;
    }
  }

  ctx.fillText(line, x, y);
}

function artebanCreateCouponCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "ARTEBAN-";
  for (let index = 0; index < 8; index += 1) {
    code += alphabet[Math.floor(artebanRandomUnit() * alphabet.length)];
  }
  return code;
}

async function artebanSendCouponAction(payload) {
  if (!artebanCouponApiUrl) {
    return { ok: false, offline: true, message: "Google Sheets no esta configurado." };
  }

  try {
    const response = await fetch(artebanCouponApiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return await response.json();
  } catch (error) {
    return { ok: false, message: "No se pudo conectar con Google Sheets." };
  }
}

async function artebanRegisterCoupon(discount, code) {
  return artebanSendCouponAction({
    action: "create",
    code,
    discount: discount.name,
    minOrder: discount.minOrder,
    details: discount.details,
    source: "arteban.github.io"
  });
}

function artebanRenderDiscounts() {
  artebanDiscountList.innerHTML = artebanDiscounts.map((discount) => {
    const minOrder = discount.minOrder ? ` Min. RD$${discount.minOrder.toLocaleString("es-DO")}` : "";

    return `
      <li>
        <span class="discount-swatch" style="background:${discount.color}"></span>
        <span>${discount.name}<small>${minOrder}</small></span>
      </li>
    `;
  }).join("");
}

function artebanRenderState() {
  artebanTickets.textContent = artebanState.tickets;
  artebanSpinButton.disabled = artebanState.spinning || artebanState.tickets <= 0;
  artebanSpinButton.textContent = artebanState.spinning ? "Girando" : artebanState.tickets > 0 ? "Girar" : "Sin giros";
  artebanSaveTickets(artebanState.tickets);
}

function artebanSpin() {
  if (artebanState.spinning || artebanState.tickets <= 0) return;

  const discount = artebanPickDiscount();
  const discountIndex = artebanDiscounts.indexOf(discount);
  const segmentCenter = discountIndex * (360 / artebanDiscounts.length) + (180 / artebanDiscounts.length);
  const targetAtPointer = 360 - segmentCenter;
  const turns = 6 + Math.floor(artebanRandomUnit() * 3);
  const jitter = (artebanRandomUnit() - 0.5) * 18;

  artebanState.spinning = true;
  artebanState.tickets -= 1;
  artebanStatus.textContent = "Girando";
  artebanResultTitle.textContent = "Buscando descuento...";
  artebanResultCopy.textContent = "Validando tu cupon promocional.";
  artebanCoupon.hidden = true;
  artebanClaimLink.hidden = true;
  artebanRenderState();

  artebanState.rotation += turns * 360 + targetAtPointer + jitter;
  artebanWheel.style.setProperty("--arteban-wheel-rotation", `${artebanState.rotation}deg`);

  window.setTimeout(async () => {
    if (discount.name === "Giro extra") artebanState.tickets += 1;

    artebanState.spinning = false;
    artebanStatus.textContent = discount.name === "Sigue intentando" ? "Sin descuento" : "Cupon listo";
    artebanResultTitle.textContent = discount.name;
    artebanResultCopy.textContent = discount.details;

    if (discount.name !== "Sigue intentando" && discount.name !== "Giro extra") {
      const code = artebanCreateCouponCode();
      const registration = await artebanRegisterCoupon(discount, code);
      const message = `Hola ArteBan, gane este cupon en la ruleta: ${code} (${discount.name}). Quiero usarlo en mi pedido.`;
      artebanCoupon.textContent = code;
      artebanCoupon.hidden = false;
      artebanClaimLink.href = `https://wa.me/18495256528?text=${encodeURIComponent(message)}`;
      artebanClaimLink.hidden = false;
      artebanResultCopy.textContent = registration.ok
        ? `${discount.details} Codigo registrado y valido por 24 horas.`
        : `${discount.details} Codigo generado. Pendiente de activar validacion en Google Sheets.`;
    }

    artebanRenderState();
  }, 5000);
}

if (artebanWheel) {
  artebanSpinButton.addEventListener("click", artebanSpin);
  artebanDrawWheel();
  artebanRenderDiscounts();
  artebanRenderState();
}
