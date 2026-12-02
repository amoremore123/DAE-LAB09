const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export function formatPrice(value) {
  return currency.format(Number(value));
}
