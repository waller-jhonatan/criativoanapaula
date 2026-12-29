/* Chaveiro com nome — o nome é ajustado para a largura escolhida. */
nome      = "Ana";
fonte     = "Pacifico";
largura   = 55;    // largura do nome, mm
espessura = 3;     // mm
relevo    = 1.2;   // mm
contorno  = 2.4;   // mm
part      = "all";

$fn = 48;
d_furo = 4.5;
r_ext  = d_furo / 2 + 2.2;
tm     = textmetrics(nome, size = 10, font = fonte);
k      = largura / tm.size[0];
h      = tm.size[1] * k;
uniao  = 3.5 * k;
cx     = -contorno - d_furo / 2 - 0.4;

module texto() {
    scale(k) translate([-tm.position[0], -tm.position[1]]) text(nome, size = 10, font = fonte);
}

module base() {
    linear_extrude(espessura) difference() {
        union() {
            // engorda e encolhe de volta: fecha o vão entre palavras (peça única)
            offset(r = -uniao) offset(r = uniao + contorno) texto();
            hull() {
                translate([cx, h / 2]) circle(r = r_ext);
                translate([min(h * 0.3, largura * 0.2), h / 2]) circle(r = min(r_ext, h / 3));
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
