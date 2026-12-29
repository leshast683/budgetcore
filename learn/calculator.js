// Compound interest calculator for /learn/compound-interest-calculator/.
// Monthly compounding; contributions at the end of each month; the yearly
// fee is subtracted from the yearly return (net rate). "Lost to fees" is
// the gap between the same plan with and without that fee.
const $ = id => document.getElementById(id);
const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const num = (id, min, max) => {
  const v = parseFloat($(id).value);
  return Number.isFinite(v) ? Math.min(Math.max(v, min), max) : min;
};

function simulate(initial, monthly, annualPct, years) {
  const r = annualPct / 100 / 12;
  let balance = initial;
  const yearly = [];
  for (let m = 1; m <= years * 12; m++) {
    balance = balance * (1 + r) + monthly;
    if (m % 12 === 0) yearly.push(balance);
  }
  return yearly;
}

function update() {
  const initial = num('calc-initial', 0, 1e9);
  const monthly = num('calc-monthly', 0, 1e7);
  const rate = num('calc-rate', 0, 30);
  const years = Math.round(num('calc-years', 1, 60));
  const fee = num('calc-fee', 0, 5);

  const net = simulate(initial, monthly, rate - fee, years);
  const gross = simulate(initial, monthly, rate, years);
  const total = net[net.length - 1];
  const contributed = initial + monthly * 12 * years;
  const growth = total - contributed;

  $('calc-total').textContent = money(total);
  $('calc-contrib').textContent = money(contributed);
  $('calc-growth').textContent = money(growth);
  $('calc-fees').textContent = money(gross[gross.length - 1] - total);
  $('calc-bar-contrib').style.width = `${total > 0 ? Math.min(100, (contributed / total) * 100) : 100}%`;

  const step = years > 30 ? 5 : years > 15 ? 2 : 1;
  $('calc-rows').innerHTML = net
    .map((bal, i) => ({ year: i + 1, bal }))
    .filter(row => row.year % step === 0 || row.year === years)
    .map(row => `<tr><td>${row.year}</td><td>${money(initial + monthly * 12 * row.year)}</td><td>${money(row.bal)}</td></tr>`)
    .join('');
}

$('calc').addEventListener('input', update);
$('calc').addEventListener('submit', e => e.preventDefault());
update();
