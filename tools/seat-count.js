// The home and team pages must quote the same price for the same order.
export const MAX = 100000, MOST = 10000;
export const STOPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000];
export const many = n => n.toLocaleString("en-US");
export const dollars = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const price = n => (Math.min(n, 100) * 199 + Math.max(0, n - 100) * 100) / 100;
export const entryHint = "Enter a whole number from 1 to 100,000.";

// Accept our own formatted output, plain digits and space-grouped thousands.
// A minus, decimal, exponent or stray text must never turn into a different order.
export function seatCount(value) {
  const input = String(value).trim();
  if (!/^(?:[0-9]+|[1-9][0-9]{0,2}[, \u00a0\u202f][0-9]{3})$/.test(input)) return 0;
  const count = Number(input.replace(/[, \u00a0\u202f]/g, ""));
  return Number.isSafeInteger(count) && count >= 1 && count <= MAX ? count : 0;
}

export function place(n) {
  if (n <= 1) return 0;
  for (let i = 1; i < STOPS.length; i++) {
    if (n <= STOPS[i]) return i - 1 + Math.log(n / STOPS[i - 1]) / Math.log(STOPS[i] / STOPS[i - 1]);
  }
  return STOPS.length - 1;
}

export function trialTerms(n) {
  return "Card required. $0 today, then " + dollars(price(n)) + " USD a month after 14 days. Cancel during the trial to pay nothing.";
}

export function clearOrder(box, slide, go) {
  box.setAttribute("aria-invalid", "true");
  slide.value = "0";
  slide.style.setProperty("--k", "0");
  slide.setAttribute("aria-valuetext", "Choose a seat count");
  go.removeAttribute("href");
  go.removeAttribute("data-do");
  go.setAttribute("aria-disabled", "true");
  go.textContent = "Enter a seat count";
}
