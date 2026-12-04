const karsaNumber = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 6 });
const rialNumber = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 });
export const zeroPrice = { min: 0, max: 0 };

export function catalogPrice(price) {
  if (!Number.isFinite(price?.min) || !Number.isFinite(price?.max) || price.min < 0 || price.max < price.min) return zeroPrice;
  return { min: price.min, max: price.max };
}

export function formatPrice(price, currencyPreference = 'KARSA', rateTomanPerKarsha = null) {
  const { min, max } = catalogPrice(price);
  if (currencyPreference === 'IRR') {
    const rate = Number(rateTomanPerKarsha);
    if (!Number.isFinite(rate) || rate <= 0) return 'نرخ ریالی در دسترس نیست';
    const toRial = value => Math.ceil(Math.round(value * 1e8) / 1e8 * rate * 10 - 1e-8);
    const lower = rialNumber.format(toRial(min));
    const upper = rialNumber.format(toRial(max));
    return (min === max ? lower : `${lower} تا ${upper}`) + ' ریال';
  }
  return (min === max ? karsaNumber.format(min) : `${karsaNumber.format(min)} تا ${karsaNumber.format(max)}`) + ' کارسا';
}

export function scalePrice(price, quantity) {
  const { min, max } = catalogPrice(price);
  return { min: Math.round(min * 1e6) * quantity / 1e6, max: Math.round(max * 1e6) * quantity / 1e6 };
}

export function sumPrices(prices) {
  const sum = prices.reduce((total, price) => ({
    min: total.min + Math.round(price.min * 1e6),
    max: total.max + Math.round(price.max * 1e6),
  }), zeroPrice);
  return { min: sum.min / 1e6, max: sum.max / 1e6 };
}
