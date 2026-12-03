// پاک‌کردن .next تا dev و build همدیگر را خراب نکنند
const fs = require("node:fs");
const path = require("node:path");
const target = path.join(__dirname, "..", ".next");
fs.rmSync(target, { recursive: true, force: true });
console.log("removed .next");
