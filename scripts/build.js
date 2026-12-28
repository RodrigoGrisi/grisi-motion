const fs = require("node:fs");
const source = ["core", "captions", "motion", "host", "panel"].map(name =>
    fs.readFileSync("src/" + name + ".js", "utf8").replace(/\r\n/g, "\n")
).join("\n");
fs.mkdirSync("dist", { recursive: true });
function bundle(name, entry, ae = false) {
    const adapter = ae ? fs.readFileSync("src/after-effects.js", "utf8").replace(/\r\n/g, "\n") : "";
    const init = ae ? "afterEffectsAdapter()" : "null";
    const header = ae ? "\uFEFF#target aftereffects\n" : "";
    fs.writeFileSync("dist/" + name + ".jsx", header + "(function(root) {\n" + adapter +
        "\nvar adobe = " + init + ";\n" + source + "\n" + entry + "\n})(this);\n");
}
bundle("GrisiMotion", "showPanel(root);");
bundle("GrisiMotion-AE", "showPanel(root);", true);
bundle("smoke-AE", fs.readFileSync("tests/after-effects.jsx", "utf8"), true);
bundle("smoke", fs.readFileSync("tests/smoke.jsx", "utf8"));
