/* Chaveiro com nome — o nome é ajustado para a largura escolhida. */
nome      = "Ana";
fonte     = "Pacifico";
largura   = 55;    // largura do nome, mm
espessura = 3.2;   // mm (camadas inteiras em 0,16 e 0,20)
relevo    = 1.2;   // mm
contorno  = 2.4;   // mm
part      = "all";

$fn = 72;
d_furo = 4.5;
r_ext  = d_furo / 2 + 2.2;
tm     = textmetrics(nome, size = 10, font = fonte);
// Letras nunca menores que 9 mm: abaixo disso os traços finos
// ficam mais estreitos que o bico de 0,4. Nomes longos alargam a peça.
k      = max(largura / tm.size[0], 0.9);
h      = tm.size[1] * k;
uniao  = 3.5 * k;
cx     = -contorno - d_furo / 2 - 0.4;

// Chanfro de 0,4 mm na primeira camada: evita a rebarba ("pé de elefante")
// e deixa a borda de baixo limpa. Use no lugar de linear_extrude na base.
module erguer(h) {
    linear_extrude(0.2) offset(delta = -0.4) children();
    translate([0, 0, 0.2]) linear_extrude(0.2) offset(delta = -0.2) children();
    translate([0, 0, 0.4]) linear_extrude(h - 0.4) children();
}

module texto() {
    scale(k) translate([-tm.position[0], -tm.position[1]]) text(nome, size = 10, font = fonte);
}

module base() {
    erguer(espessura) difference() {
        union() {
            // engorda e encolhe de volta: fecha o vão entre palavras (peça única)
            offset(r = -uniao) offset(r = uniao + contorno) texto();
            hull() {
                translate([cx, h / 2]) circle(r = r_ext);
                translate([min(h * 0.3, tm.size[0] * k * 0.2), h / 2]) circle(r = min(r_ext, h / 3));
            }
        }
        translate([cx, h / 2]) circle(d = d_furo);
    }
}

module letters() {
    translate([0, 0, espessura]) linear_extrude(relevo) texto();
}

if (part == "base") base();
else if (part == "letters") letters();
else { base(); letters(); }
