const fs = require("node:fs");
const source = ["core", "captions", "motion", "host", "panel"].map(name =>
    fs.readFileSync("src/" + name + ".js", "utf8").replace(/\r\n/g, "\n")
).join("\n");
fs.mkdirSync("dist", { recursive: true });
function bundle(name, entry) {
    fs.writeFileSync("dist/" + name + ".jsx", "(function(root) {\n" + source + "\n" + entry + "\n})(this);\n");
}
bundle("GrisiMotion", "showPanel(root);");
bundle("smoke", fs.readFileSync("tests/smoke.jsx", "utf8"));
