// Adobe-only bindings. No plug-ins or filesystem permissions required.
function afterEffectsAdapter() {
    var names = {};
    function fonts(fallback) {
        names = {};
        var families = app.fonts.allFonts;
        var choices = [];
        for (var i = 0; i < families.length; i++) {
            for (var j = 0; j < families[i].length; j++) {
                var face = families[i][j];
                if (face.isSubstitute || !face.postScriptName) continue;
                var label = face.fullName || face.postScriptName;
                if (names["$" + label]) continue;
                names["$" + label] = face.postScriptName;
                choices.push(label);
            }
        }
        return choices.length ? choices.sort() : fallback;
    }
    function transform(group) {
        return { property: function (name) {
            var prop = group.property(name);
            var current = prop.value;
            function dimensions(value) {
                return typeof current === "number" ? value : value.slice(0, current.length);
            }
            return {
                setValue: function (value) { prop.setValue(dimensions(value)); },
                setValueAtTime: function (time, value) { prop.setValueAtTime(time, dimensions(value)); }
            };
        } };
    }
    return {
        fonts: fonts,
        fontName: function (label) { return names["$" + label] || label; },
        transform: transform,
        prepare: function (doc) {
            doc.applyFill = true;
            doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        }
    };
}
