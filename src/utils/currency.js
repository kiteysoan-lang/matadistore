export function formatMoney(amountUsd, currency = 'USD', rate = 2850) {
  const amount = currency === 'CDF' ? amountUsd * rate : amountUsd;
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'CDF' ? 0 : 2
  }).format(amount);
}
