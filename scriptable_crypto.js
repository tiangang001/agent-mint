// ==== Scriptable 小组件：BTC / ETH 实时价格（复制到 Scriptable 新建脚本）====
// 用法：
//   1) App Store 安装免费的 "Scriptable"
//   2) 打开 Scriptable → 右上角 + → 粘贴本脚本 → 命名为 "币价"
//   3) 长按主屏 → 添加小组件 → Scriptable → 选 Medium/Large → 长按组件 → 编辑 → Script = 币价
// 说明：iOS 系统对小组件刷新有节流（约 15 分钟），点组件会打开本脚本即时刷新。
// 数据源：Gate.io（直连）；失败自动切 Binance。

const SYMBOLS = [
  { pair: "BTC_USDT", binance: "BTCUSDT", name: "BTC", title: "Bitcoin", color: new Color("#f7931a") },
  { pair: "ETH_USDT", binance: "ETHUSDT", name: "ETH", title: "Ethereum", color: new Color("#627eea") },
];

async function getGate(pair) {
  const req = new Request(`https://api.gateio.ws/api/v4/spot/tickers?currency_pair=${pair}`);
  req.timeoutInterval = 10;
  const j = await req.loadJSON();
  return { price: parseFloat(j[0].last), chg: parseFloat(j[0].change_percentage), src: "Gate.io" };
}

async function getBinance(sym) {
  const req = new Request(`https://data-api.binance.vision/api/v3/ticker/24hr?symbol=${sym}`);
  req.timeoutInterval = 10;
  const j = await req.loadJSON();
  return { price: parseFloat(j.lastPrice), chg: parseFloat(j.priceChangePercent), src: "Binance" };
}

async function quote(s) {
  try { return await getGate(s.pair); } catch (e) { }
  try { return await getBinance(s.binance); } catch (e) { }
  return { price: NaN, chg: NaN, src: "离线" };
}

function fmt(v) {
  if (!isFinite(v)) return "--";
  if (v >= 1000) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return v.toFixed(3);
}

function pct(v) {
  if (!isFinite(v)) return "";
  return (v >= 0 ? "▲ +" : "▼ ") + v.toFixed(2) + "%";
}

const results = [];
for (const s of SYMBOLS) results.push({ s, q: await quote(s) });

const w = new ListWidget();
w.backgroundColor = new Color("#0b0d12");
w.setPadding(12, 14, 12, 14);
w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);

const head = w.addText("BTC / ETH · USDT");
head.font = Font.mediumSystemFont(10);
head.textColor = new Color("#7d8798");
w.addSpacer(6);

for (let i = 0; i < results.length; i++) {
  const { s, q } = results[i];

  const row = w.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();

  const sym = row.addText(s.name);
  sym.font = Font.boldSystemFont(13);
  sym.textColor = new Color("#eef2f8");
  row.addSpacer(8);

  const price = row.addText(isFinite(q.price) ? "$" + fmt(q.price) : "--");
  price.font = Font.boldMonospacedSystemFont(18);
  price.textColor = new Color("#eef2f8");
  price.lineLimit = 1;
  price.minimumScaleFactor = 0.6;

  row.addSpacer();

  const chg = row.addText(pct(q.chg));
  chg.font = Font.semiboldMonospacedSystemFont(12);
  chg.textColor = new Color(q.chg >= 0 ? "#2ecc71" : "#e74c3c");

  if (i === 0) w.addSpacer(4);
}

w.addSpacer(4);
const foot = w.addText(
  (results[0].q.src === "离线" && results[1].q.src === "离线" ? "离线" : results[0].q.src) +
  " · " + new Date().toLocaleTimeString("zh-CN", { hour12: false })
);
foot.font = Font.systemFont(9);
foot.textColor = new Color("#7d8798");

Script.setWidget(w);
if (!config.runsInWidget) w.presentMedium();
Script.complete();
