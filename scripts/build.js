const fs = require("node:fs");

function read(path) {
    return fs.readFileSync(path, "utf8").replace(/\r\n/g, "\n");
}

const source = ["after-effects", "core", "captions", "motion", "host", "panel"]
    .map(name => read("src/" + name + ".js")).join("\n");

fs.mkdirSync("dist", { recursive: true });
function bundle(name, entry) {
    const jsx = "\uFEFF#target aftereffects\n(function(root) {\n" + source +
        "\nvar adobe = afterEffectsAdapter();\n" + entry + "\n})(this);\n";
    fs.writeFileSync("dist/" + name + ".jsx", jsx);
}

bundle("GrisiMotion-AE", "showPanel(root);");
bundle("smoke-AE", read("tests/after-effects.jsx"));
