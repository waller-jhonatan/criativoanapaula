// Gera a malha de um texto para entrar no lugar de uma peça de texto
// de um projeto original (nome do porta-retrato, plaquinha do chaveiro).
// Sai centrada na origem, dentro de largura × altura, com a espessura pedida.
l1 = "Ana"; l2 = ""; l3 = "";
fonte = "Lilita One";
largura = 91; altura = 21; espessura = 3;
espelhar = false;   // peça impressa com a frente para a mesa
unir = false;       // liga as letras pela base, para sair numa peça só
fecho = 0.085;      // quanto fechar as frestas (pingo do i, acentos), em relação à letra
ponte = 0.24;       // alcance da ligação pela base (entre letras e palavras)

T = 10;             // tamanho de trabalho; o texto é ajustado depois
passo = T * 1.25;
linhas = [for (l = [l1, l2, l3]) if (len(l) > 0) l];
n = len(linhas);
m = [for (l = linhas) textmetrics(l, size = T, font = fonte, halign = "center")];
L = max([for (x = m) x.size[0]]);
y0 = min([for (i = [0:n-1]) m[i].position[1] - i * passo]);
y1 = max([for (i = [0:n-1]) m[i].position[1] + m[i].size[1] - i * passo]);
A = y1 - y0;
k = min(largura / L, altura / A);

module linha(i) translate([0, -i * passo]) text(linhas[i], size = T, font = fonte, halign = "center");
module tudo() for (i = [0:n-1]) linha(i);
module unido() {
  // fecha frestas pequenas: prende o pingo do i e os acentos na letra
  if (unir) offset(r = -T * fecho) offset(r = T * fecho) tudo(); else tudo();
  if (unir) for (i = [0:n-1]) intersection() {
    offset(r = -T * ponte) offset(r = T * ponte) linha(i);
    translate([-L, -i * passo]) square([2 * L, T * 0.26]);
  }
}

translate([0, 0, -espessura / 2]) linear_extrude(espessura)
  mirror([espelhar ? 1 : 0, 0]) scale(k) translate([0, -(y0 + y1) / 2]) unido();
