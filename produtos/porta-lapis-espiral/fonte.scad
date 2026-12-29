/* Porta-lápis espiral — produto pronto (sem personalização de forma). */
h = 95; raio = 38; parede = 2.4; torcao = 60;
difference() {
    linear_extrude(h, twist = torcao, slices = 80) offset(r = 5, $fn = 40) circle(r = raio - 5, $fn = 6);
    translate([0, 0, parede]) rotate(-torcao * parede / h)
        linear_extrude(h, twist = torcao * (h) / h, slices = 80) offset(r = 5 - parede * 0.6, $fn = 40) circle(r = raio - 5 - parede * 0.4, $fn = 6);
}
