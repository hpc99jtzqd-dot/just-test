/* 알라미 QR을 만들어 src/alarm-qr.js에 적는다(한 번 만들면 다시 돌릴 일이 거의 없다).
   QR 내용은 고정이다. 알라미는 처음 등록한 코드와 내용이 같은지만 보므로, 내용을 바꾸면 알라미에 다시 등록해야 한다.
   페이지에는 QR 인코더를 넣지 않고 모듈 행렬만 넣는다(외부 스크립트 없음, 함정 5).

   준비: npm install --no-save qrcode@1.5.4   (또는 NODE_PATH=<qrcode가 있는 node_modules>)
   실행: node tools/make-alarm-qr.cjs [내용]   기본 내용은 지금 파일에 적힌 ALARM_QR.text */
const fs = require("fs"), path = require("path");
const QR = require("qrcode");
const out = path.join(__dirname, "..", "src", "alarm-qr.js");
let text = process.argv[2];
if (!text && fs.existsSync(out)) text = (/text:\s*"([^"]+)"/.exec(fs.readFileSync(out, "utf8")) || [])[1];
if (!text) { console.error("내용을 인자로 준다. 예: node tools/make-alarm-qr.cjs EUPHORION-AM-XXXX"); process.exit(1); }
const q = QR.create(text, { errorCorrectionLevel: "M" });
const n = q.modules.size, rows = [];
for (let y = 0; y < n; y++) { let r = ""; for (let x = 0; x < n; x++) r += q.modules.get(x, y) ? "1" : "0"; rows.push(r); }
const js = `/* (자동 생성: tools/make-alarm-qr.cjs) 알라미 QR · 아침 계획을 세워야 화면에 나온다(morning.js).
   내용을 바꾸면 알라미에 다시 등록해야 한다. 행렬은 1 = 검은 칸, 둘레 여백(4칸)은 그릴 때 더한다. */
const ALARM_QR = { text: ${JSON.stringify(text)}, ecc: "M", version: ${q.version}, rows: [
${rows.map(r => '  "' + r + '"').join(",\n")}
] };
`;
fs.writeFileSync(out, js);
console.log(out, `${n}×${n}, version ${q.version}`);
