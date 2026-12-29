/* Plaquinha com nome — largura e altura livres, o texto se ajusta sozinho. */
nome      = "Ana Paula";
fonte     = "Lilita One";
largura   = 90;    // mm
altura    = 35;    // mm
espessura = 3;     // mm
relevo    = 1.2;   // mm
cantos    = 6;     // raio dos cantos, mm
moldura   = true;  // borda em relevo
furos     = "nenhum"; // "nenhum" | "laterais"
part      = "all";

$fn = 48;
r        = min(cantos, min(largura, altura) / 2 - 0.5);
d_furo   = 4;
recuo    = furos == "laterais" ? d_furo + 5 : 0;
margem   = max(3.5, altura * 0.14) + (moldura ? 2 : 0);
tm       = textmetrics(nome, size = 10, font = fonte);
k        = min((largura - 2 * margem - 2 * recuo) / tm.size[0], (altura - 2 * margem) / tm.size[1]);

module placa2d() {
    offset(r = r) square([largura - 2 * r, altura - 2 * r], center = true);
}

module furos2d() {
    if (furos == "laterais")
        for (s = [-1, 1]) translate([s * (largura / 2 - d_furo / 2 - 3.5), 0]) circle(d = d_furo);
}

module base() {
    linear_extrude(espessura) difference() { placa2d(); furos2d(); }
}

module letters() {
    translate([0, 0, espessura]) linear_extrude(relevo) {
        scale(k) translate([-tm.position[0] - tm.size[0] / 2, -tm.position[1] - tm.size[1] / 2])
            text(nome, size = 10, font = fonte);
        if (moldura) difference() { placa2d(); offset(delta = -1.6) placa2d(); }
    }
}

if (part == "base") base();
else if (part == "letters") letters();
else { base(); letters(); }
