/* =====================================================
   Topo de lápis com nome — Criativo Ana Paula
   Modelo próprio. O nome vira um bloco com contorno
   arredondado e um túnel por onde o lápis passa.
   As variáveis abaixo são sobrescritas pelo catálogo.
   Medidas pensadas para Bambu Lab A1, bico 0,4 mm:
   alturas em múltiplos de 0,8 mm (camadas inteiras em 0,16 e 0,20).
   ===================================================== */
nome     = "Ana";
fonte    = "Comic Neue:style=Bold";
contorno = 2.3;   // quanto o bloco passa das letras, mm
relevo   = 1.6;   // altura das letras sobre o bloco, mm
part     = "all"; // "all" | "base" | "letters"

// Medidas fixas da peça
tamanho_letra  = 12;    // mm
diametro_lapis = 7.8;   // lápis comum, com folga
piso_e_teto    = 2.5;   // material abaixo e acima do túnel, mm (bloco = 12,8 mm)

$fn = 72;
bloco = diametro_lapis + 2 * piso_e_teto;
uniao = tamanho_letra * 0.35; // fecha vãos de até ~2x este valor entre letras

// O túnel fica no meio da faixa das letras minúsculas da fonte escolhida
faixa = textmetrics("x", size = tamanho_letra, font = fonte).size[1];
medida = textmetrics(nome, size = tamanho_letra, font = fonte);
tunel_y = faixa / 2;

module letras2d() {
    text(nome, size = tamanho_letra, font = fonte);
}

// Contorno da base. Engorda além do contorno e depois encolhe de volta:
// isso fecha o vão entre palavras e a peça sai sempre em um bloco só.
module contorno2d() {
    offset(r = -uniao) offset(r = uniao + contorno) letras2d();
}

// Chanfro de 0,4 mm na primeira camada: evita a rebarba ("pé de elefante")
// e deixa a borda de baixo limpa. Use no lugar de linear_extrude na base.
module erguer(h) {
    linear_extrude(0.2) offset(delta = -0.4) children();
    translate([0, 0, 0.2]) linear_extrude(0.2) offset(delta = -0.2) children();
    translate([0, 0, 0.4]) linear_extrude(h - 0.4) children();
}

// Perfil em gota: o teto inclinado imprime sem suporte
module perfil_tunel() {
    r = diametro_lapis / 2;
    hull() {
        circle(r = r);
        translate([0, r * 1.08]) square([r * 0.55, 0.01], center = true);
    }
}

module tunel() {
    comprimento = medida.size[0] + 2 * contorno + 4;
    translate([medida.position[0] - contorno - 2, tunel_y, bloco / 2])
        rotate([90, 0, 90]) linear_extrude(comprimento) perfil_tunel();
}

module base() {
    difference() {
        erguer(bloco) contorno2d();
        tunel();
    }
}

module letters() {
    translate([0, 0, bloco]) linear_extrude(relevo) letras2d();
}

if (part == "base") base();
else if (part == "letters") letters();
else { base(); letters(); }
