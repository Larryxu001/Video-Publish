// 只在本机提供试用页：node serve.js，然后用 Chrome 打开 http://127.0.0.1:8765/
const fs = require("fs");
require("http").createServer((req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(fs.readFileSync(__dirname + "/index.html"));
}).listen(8765, "127.0.0.1", () => console.log("http://127.0.0.1:8765/"));
