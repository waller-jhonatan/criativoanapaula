# Criativo Ana Paula · catálogo 3D

Catálogo de peças impressas em 3D que o cliente personaliza na tela (nome, medidas, cores),
vê em 3D e pede pelo WhatsApp. O modelo é gerado no próprio navegador — não há servidor.

## Rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a pasta dist/ (site estático, hospede em qualquer lugar)
```

## Como funciona

- Cada produto personalizável é um arquivo **OpenSCAD** (`.scad`). O site roda o OpenSCAD
  em WebAssembly e troca as variáveis do arquivo pelas escolhas do cliente.
- O pedido abre o WhatsApp da loja com a mensagem pronta: produto, todas as escolhas,
  tamanho final e um **link do pedido**.
- Ao abrir o link do pedido, a loja vê o mesmo modelo e baixa o **.3mf** (projeto no formato do
  Bambu Studio: base no filamento 1 e letras no filamento 2) ou o **.stl**, um arquivo só com base e letras
  em corpos separados (STL não guarda cor: no Bambu Studio, botão direito → Dividir → Em peças,
  e escolha o filamento das letras).
- No celular, depois de enviar a mensagem, o cliente também pode anexar o `.3mf` na conversa
  (botão "Anexar o arquivo 3D"). Desligue em `loja.config.json` → `anexarArquivo: false`.

> **Arquivo chegou como `.3mf.zip`?** Todo 3MF é um zip por dentro, e o WhatsApp às vezes acrescenta
> `.zip` ao nome. O arquivo está inteiro: apague o `.zip` do final do nome (não descompacte) ou
> baixe o `.3mf` direto pelo link do pedido.
>
> O WhatsApp não permite anexar arquivo automaticamente por link. Por isso o pedido leva o
> link que recria o modelo. Para o arquivo chegar sozinho na conversa seria preciso a API do
> WhatsApp Business ou um armazenamento de arquivos.

## Configuração da loja — `loja.config.json`

| Campo | O que é |
| --- | --- |
| `whatsapp` | Número que recebe os pedidos, com DDI e DDD (`5531999048276`) |
| `prefixoPedido` | Prefixo do código do pedido (`CAP-7F3K`) |
| `filamentos` | Cores disponíveis (id, nome, hex). Tire ou acrescente conforme o estoque |
| `fontes` | Fontes oferecidas. O arquivo `.ttf` fica em `public/fonts/` |

## Adicionar um produto

Crie uma pasta em `produtos/` (o nome da pasta vira o endereço) com um `produto.json`.
O catálogo encontra a pasta sozinho.

### Produto personalizável (OpenSCAD)

```
produtos/meu-produto/
  produto.json
  modelo.scad
```

```json
{
  "nome": "Meu produto",
  "resumo": "Frase curta do cartão.",
  "descricao": "Texto da página.",
  "categoria": "Decoração",
  "tipo": "parametrico",
  "modelo": "modelo.scad",
  "ordem": 5,
  "preco": 25,
  "partes": [
    { "id": "base", "rotulo": "Base", "cor": "cor_base" },
    { "id": "letters", "rotulo": "Letras", "cor": "cor_letras" }
  ],
  "parametros": [
    { "id": "nome", "tipo": "texto", "rotulo": "Nome", "padrao": "Ana", "max": 12 },
    { "id": "fonte", "tipo": "fonte", "rotulo": "Estilo da letra", "padrao": "Pacifico" },
    { "id": "largura", "tipo": "numero", "rotulo": "Largura", "min": 30, "max": 90, "passo": 1, "unidade": "mm", "padrao": 55 },
    { "id": "furos", "tipo": "opcao", "rotulo": "Furos", "padrao": "nenhum",
      "opcoes": [ { "valor": "nenhum", "rotulo": "Sem furos" }, { "valor": "laterais", "rotulo": "Dois furos" } ] },
    { "id": "moldura", "tipo": "booleano", "rotulo": "Moldura", "padrao": true },
    { "id": "cor_base", "tipo": "cor", "rotulo": "Cor da base", "padrao": "azul" },
    { "id": "cor_letras", "tipo": "cor", "rotulo": "Cor das letras", "padrao": "branco" }
  ]
}
```

Regras:

- O `id` de cada parâmetro é o **nome da variável no `.scad`**. O site sobrescreve o valor.
  Parâmetros do tipo `cor` não vão para o modelo (só pintam a prévia e entram no pedido).
- `partes` é opcional e serve para peças de mais de uma cor. O `.scad` precisa ter a variável
  `part` e desenhar só aquela parte quando `part == "<id>"` (e tudo quando `part == "all"`).
  Veja `produtos/chaveiro-nome-tema/modelo.scad`.
- `preco` é opcional. Sem ele aparece "Combinado no WhatsApp".
- `fotos` é opcional: fotos reais da peça, na mesma pasta (ex.: `"fotos": ["foto1.jpg", "foto2.jpg"]`,
  em `.jpg`, `.png` ou `.webp`). A primeira vira a capa do cartão na home e todas aparecem na galeria
  da tela de detalhes, ao lado do modelo 3D. Sem fotos, o cartão mostra a imagem gerada do modelo.
- `textmetrics()` está ligado: dá para medir o texto e fazê-lo caber numa largura/altura
  (veja `produtos/chaveiro-nome-tema/modelo.scad`).

### Produto pronto (sem personalização de forma)

```json
{
  "nome": "Porta-lápis espiral",
  "tipo": "fixo",
  "arquivo": "modelo.stl",
  "parametros": [ { "id": "cor", "tipo": "cor", "rotulo": "Cor", "padrao": "verde" } ]
}
```

Coloque o `.stl` (binário) na pasta. `parametros` pode ficar vazio.

### Personalizar em cima de um STL pronto

Para gravar um nome sobre um modelo que você já tem em STL, use um `.scad` que importa o STL
e liste o arquivo em `arquivos`:

```json
{ "tipo": "parametrico", "modelo": "modelo.scad", "arquivos": ["base.stl"] }
```

```scad
nome = "Ana"; fonte = "Lilita One";
import("/base.stl");
translate([0, 0, 10]) linear_extrude(1.2) text(nome, size = 8, font = fonte, halign = "center");
```

## Impressão: Bambu Lab A1, bico 0,4 mm

Os modelos de exemplo foram dimensionados para essa máquina, priorizando acabamento:

- **Alturas em camadas inteiras.** A base tem altura múltipla de 0,8 mm (12,8 mm no topo de lápis,
  3,2 mm no chaveiro e na plaquinha), então as letras começam exatamente numa troca de camada
  tanto em 0,16 mm quanto em 0,20 mm. As duas cores ficam separadas por altura: é **uma troca
  de filamento só**, com AMS lite ou com pausa na camada.
- **Relevo** em passos de 0,4 mm (0,8 a 2,4 mm).
- **Traços mínimos.** As letras nunca ficam menores que 9 mm (chaveiro) ou 8 mm (plaquinha);
  se o nome é longo, a peça alarga em vez de encolher a letra. A moldura da plaquinha tem
  1,68 mm (4 passadas de 0,42 mm) e o contorno mínimo é 1,8 mm.
- **Primeira camada chanfrada** em 0,4 mm, contra o "pé de elefante".
- **Sem suporte.** O túnel do lápis tem teto em gota.

Ao abrir um link de pedido, o painel mostra a altura da troca de cor (Z e número da camada)
e as cores de cada parte.

Ponto de partida no Bambu Studio (ajuste depois da primeira peça de teste): perfil
*0.16mm Optimal @BBL A1*, 3 paredes, costura alinhada, sem suporte e sem aba.

Ao criar um modelo novo, siga as mesmas regras: alturas múltiplas de 0,8 mm, paredes
múltiplas de 0,42 mm e nenhum detalhe mais fino que 0,45 mm.

## Testar um link de pedido

Qualquer página de produto com `&pedido=TESTE` no endereço mostra os botões de download:
`#/p/chaveiro-nome-tema/personalizar?nome=Ana&pedido=TESTE`

## Créditos e licenças

- Os quatro modelos de exemplo em `produtos/` são próprios do projeto.
- [OpenSCAD WASM](https://github.com/openscad/openscad-wasm) (GPL-2.0-or-later), usado sem modificações.
- Fontes em `public/fonts/`: Comic Neue, Lilita One, Pacifico, Titan One, Lobster (SIL OFL) e Chewy (Apache 2.0).
## Produtos com arquivo original (`"tipo": "original"`)

Para peças que já existem como projeto do Bambu Studio (`.3mf`) e devem ser impressas exatamente como
estão. O arquivo **não entra no site nem no repositório**: fica com a loja (pasta `originais/`, ignorada
pelo Git). No site o produto aparece com um desenho (`ilustracao.svg`) que muda de cor conforme a escolha.

Quando a loja abre o link do pedido, clica em **Abrir o arquivo original (.3mf)**, escolhe o arquivo e
recebe de volta o mesmo projeto com apenas:

- a cor do filamento indicado em `original.cores` (`filament_colour` do projeto);
- a peça de texto indicada em `original.textos`, gerada com o nome e a letra escolhidos, no mesmo
  lugar, tamanho e placa da peça que ela substitui (com `"unir": true` o nome sai numa peça só).

Placas, posições, suportes e configurações de impressão não são tocados. As miniaturas das placas
dentro do arquivo continuam com as cores antigas até o projeto ser fatiado de novo.

A vista 360° também aceita duas cores e um nome que acompanha o giro (porta-retrato): `"mascaras"` são duas folhas que marcam o que recebe cada cor (`"cor"` e `"cor2"`), e `giro.json` guarda, quadro a quadro, os quatro cantos onde o texto de `"texto"` é desenhado. Mais quadros deixam o giro mais lento e suave.

`"video": "video.mp4"` toca um vídeo do produto na página de detalhes, no lugar das fotos (a primeira foto continua sendo a capa do cartão). `"videoCapa"` é a imagem parada do vídeo (miniatura); sem ela, usa a primeira foto.

`"fotoInteira": true` mostra a foto inteira, sem cortar (para artes com texto); `"fotoFundo"` é a cor que preenche as laterais.

**Vista 360° (`"giro"`)**: no lugar da prévia 3D, o produto pode mostrar a peça girando. É uma folha de
imagens (`giro.webp`, 24 quadros em 6 colunas) renderizada em branco a partir do arquivo original; o site
tinge com a cor escolhida e o cliente arrasta para girar. Só as imagens vão para o site, não o modelo.
`"inicio"` é o quadro mostrado no cartão.

Um campo de texto com `"opcional": true` pode ficar em branco no pedido.

Campos com `"quando": { "outro_campo": ["valor"] }` só aparecem (e só valem) se a outra escolha tiver
um dos valores listados.

> Estes modelos são de outros designers (o crédito aparece na página do produto). Vender as peças
> depende da licença de cada um; por isso os arquivos ficam fora do site.


- Campo `opcao` com `"estilo": "grade"` mostra as opções como quadradinhos com `icone` (emoji). Campo `texto` com `"imagem": true` ganha o botão "Enviar uma imagem": a imagem não é guardada pelo site, segue pela conversa do WhatsApp.
