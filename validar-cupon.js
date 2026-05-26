const ARTEBAN_COUPON_API_URL = "";

const couponCode = document.querySelector("#couponCode");
const couponCustomer = document.querySelector("#couponCustomer");
const couponOrder = document.querySelector("#couponOrder");
const validateButton = document.querySelector("#validateButton");
const redeemButton = document.querySelector("#redeemButton");
const validatorResult = document.querySelector("#validatorResult");

async function sendCouponAction(action) {
  if (!ARTEBAN_COUPON_API_URL) {
    validatorResult.textContent = "Falta pegar la URL del Web App de Google Apps Script en validar-cupon.js.";
    return;
  }

  const payload = {
    action,
    code: couponCode.value,
    customer: couponCustomer.value,
    order: couponOrder.value
  };

  validatorResult.textContent = "Consultando Google Sheets...";

  try {
    const response = await fetch(ARTEBAN_COUPON_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    validatorResult.textContent = formatResult(data);
  } catch (error) {
    validatorResult.textContent = "No se pudo conectar con Google Sheets.";
  }
}

function formatResult(data) {
  if (!data.ok) return data.message || "No valido.";
  if (data.record) {
    return [
      data.message,
      `Codigo: ${data.record.code}`,
      `Descuento: ${data.record.discount}`,
      `Minimo: RD$${data.record.minOrder}`,
      `Estado: ${data.record.status}`,
      `Expira: ${data.record.expires}`
    ].join("\n");
  }
  return data.message || "Operacion completada.";
}

validateButton.addEventListener("click", () => sendCouponAction("validate"));
redeemButton.addEventListener("click", () => sendCouponAction("redeem"));
