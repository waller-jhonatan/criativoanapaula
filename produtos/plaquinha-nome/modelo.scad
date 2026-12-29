/* Plaquinha com nome — largura e altura livres, o texto se ajusta sozinho. */
nome      = "Ana Paula";
fonte     = "Lilita One";
largura   = 90;    // mm (mínima; nomes longos alargam a placa)
altura    = 35;    // mm
espessura = 3.2;   // mm (camadas inteiras em 0,16 e 0,20)
relevo    = 1.2;   // mm
cantos    = 6;     // raio dos cantos, mm
moldura   = true;  // borda em relevo
furos     = "nenhum"; // "nenhum" | "laterais"
part      = "all";

$fn = 72;
d_furo   = 4;
recuo    = furos == "laterais" ? d_furo + 5 : 0;
margem   = max(3.5, altura * 0.14) + (moldura ? 2 : 0);
tm       = textmetrics(nome, size = 10, font = fonte);
// Escala do texto: cabe na altura e, se possível, na largura pedida. Nunca
// menor que 8 mm de letra (traços finos demais para o bico de 0,4): nesse
// caso a placa alarga para o nome caber.
k_altura = (altura - 2 * margem) / tm.size[1];
k_larg   = (largura - 2 * margem - 2 * recuo) / tm.size[0];
k        = min(k_altura, max(k_larg, 0.8));
larg     = max(largura, tm.size[0] * k + 2 * margem + 2 * recuo);
r        = min(cantos, min(larg, altura) / 2 - 0.5);
traco    = 1.68;  // moldura = 4 passadas de 0,42 mm

module placa2d() {
    offset(r = r) square([larg - 2 * r, altura - 2 * r], center = true);
}

// Chanfro de 0,4 mm na primeira camada: evita a rebarba ("pé de elefante")
// e deixa a borda de baixo limpa. Use no lugar de linear_extrude na base.
module erguer(h) {
    linear_extrude(0.2) offset(delta = -0.4) children();
    translate([0, 0, 0.2]) linear_extrude(0.2) offset(delta = -0.2) children();
    translate([0, 0, 0.4]) linear_extrude(h - 0.4) children();
}

module furos2d() {
    if (furos == "laterais")
        for (s = [-1, 1]) translate([s * (larg / 2 - d_furo / 2 - 3.5), 0]) circle(d = d_furo);
}

module base() {
    erguer(espessura) difference() { placa2d(); furos2d(); }
}

module letters() {
    translate([0, 0, espessura]) linear_extrude(relevo) {
        scale(k) translate([-tm.position[0] - tm.size[0] / 2, -tm.position[1] - tm.size[1] / 2])
            text(nome, size = 10, font = fonte);
        if (moldura) difference() { placa2d(); offset(delta = -traco) placa2d(); }
    }
}

if (part == "base") base();
else if (part == "letters") letters();
else { base(); letters(); }
