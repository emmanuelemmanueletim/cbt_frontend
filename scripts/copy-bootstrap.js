const fs = require("node:fs");
const path = require("node:path");

const source = require.resolve("bootstrap/dist/css/bootstrap.min.css");
const destination = path.join(__dirname, "..", "static", "css", "bootstrap.min.css");

const css = fs.readFileSync(source, "utf8")
  .replace(/\s*\/\*# sourceMappingURL=bootstrap\.min\.css\.map \*\/\s*$/, "");

fs.writeFileSync(destination, css);
