# Inspeção 360° · Laboratório SST

Simulador de vistoria em um galpão de manutenção com cinco situações de segurança do trabalho. O projeto usa HTML, CSS e JavaScript, sem instalação de dependências nem etapa de compilação.

## Cenários realistas

### Interação com o olhar

Os comandos do espaço confinado ficam em uma faixa central da visão: Avançar à esquerda, Recuar ou a ação contextual à direita e comunicação acima, quando necessária. A postura inicial e a centralização mantêm a visão nivelada. Pequenos movimentos laterais da cabeça conduzem a mira; manter o olhar no comando por 1,5 segundo confirma a seleção. Volte ao espaço central entre os botões para preparar outra ação. Manter o olhar no mesmo botão não repete a caminhada nem aciona automaticamente outro comando após a escada.

Ao olhar para outra direção e estabilizar a cabeça, o menu se reposiciona sem alterar a câmera. A direção da caminhada é a referência do menu, evitando que o pequeno movimento usado para selecionar Avançar desvie o percurso. Centralizar preserva a direção atual e recalibra o nível do olhar.

Nos panoramas, os botões de inspeção ficam elevados para a mesma faixa central, com linhas que apontam para a localização real dos riscos. As alternativas das perguntas aparecem lado a lado. A seleção tem indicador de progresso e uma pequena tolerância para oscilações da mira. O galpão 3D original também usa confirmação com bloqueio de repetição. As configurações precisam ser validadas quanto a leitura e conforto no aparelho e nos óculos utilizados.

### Sons dos ambientes

Todos os módulos incluem áudio sintetizado localmente pela Web Audio API, sem gravações externas, CDN ou acesso ao microfone. Galpão e oficina têm motores e ventilação com perfis diferentes; a obra usa ruído de máquinas pulsante. No espaço confinado há ventilação, eco variável com a profundidade, passos sincronizados à caminhada, degraus metálicos, rádio, interruptor da lanterna e um aviso curto ao reduzir a iluminação. As perguntas também têm sinais de seleção, resposta e conclusão.

O áudio começa após uma interação do usuário. No galpão 3D original, use **Ativar som** na lateral; nos demais módulos ele é iniciado pelo botão de início da prática. Há controles de volume e silenciamento, com preferência salva no navegador. Pausar o espaço confinado silencia o áudio; sair interrompe as fontes, e abas ocultas ficam sem som. Avisos visuais permanecem disponíveis, inclusive se o navegador não oferecer áudio. Os sons são representações didáticas e não reproduzem sinais de alarme de uma instalação específica.

### Espaço confinado com movimentação em 3D

Abra `public/confinado.html` pelo servidor local ou site publicado. O cenário oferece acesso vertical de oito metros, escada, corredor e câmara de inspeção com concreto texturizado, estruturas metálicas, tubulações, sombras e lanterna. O operário é representado pela câmera em primeira pessoa. Existem deslocamento real em três dimensões, colisões contra paredes e proteção contra caminhada sobre a abertura.

Na tela comum, WASD move o operário; arrastar muda o olhar; as setas movem/giram. E aciona a descida, subida ou saída quando próximo do acesso; C comunica ao vigia; L alterna a lanterna; P pausa. No celular há controles de toque. No modo Shinecon, mire por 1,5 segundo nos marcadores de deslocamento, escada, comunicação e saída. A caminhada com teclado, toque ou gamepad ocorre a 2,1 m/s. Cada avanço virtual pelo olhar percorre até 1,8 m a 2,1 m/s, parando antes em caso de obstáculo. Um controle Bluetooth compatível com o mapeamento padrão de gamepad também pode ser usado.

A luz ambiente diminui com a profundidade e o afastamento da entrada. Ao alcançar a câmara, ocorre uma redução simulada da iluminação de trabalho: o avanço é interrompido e o exercício orienta comunicar ao vigia, retornar, subir e sair. O retorno antecipado também está disponível. A interface permanece legível, a pausa interrompe os movimentos e há um comando permanente para encerrar a simulação. O relatório registra o percurso e as etapas realizadas.

O percentual de luz é apenas um efeito visual, sem equivalência com lux, condições atmosféricas ou limites de exposição. Autorização de entrada, vigia, comunicação, monitoramento atmosférico e resgate são premissas simuladas, não avaliações realizadas pelo aplicativo. Referência didática: [NR-33 — Ministério do Trabalho e Emprego](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-33-nr-33). O módulo deve ser revisado por responsável técnico antes de uso profissional e não constitui certificação.

Este módulo requer WebGL 2 e usa Three.js 0.180.0, incluído localmente em `public/vendor` com sua licença MIT; nenhuma CDN é necessária. A textura sintética de concreto está em `public/assets/concreto-confinado.png` e seu prompt em `PROMPT-CONFINADO.txt`. Faça o exercício sentado: todo deslocamento é virtual. A compatibilidade dos sensores e o conforto precisam ser validados no Xiaomi utilizado.

### Galpão, obra e oficina em 360°

A página inicial também oferece três ambientes em `public/treinamento.html`, com nove situações de risco e perguntas específicas:

- Galpão logístico: passagem obstruída, derramamento desconhecido e cabo danificado.
- Canteiro de obras: abertura sem proteção, entulho na circulação e escada instável.
- Oficina de manutenção: esmeril sem proteção, óleo no piso e acesso ao extintor obstruído.

Selecione um ambiente na página inicial ou no módulo de treinamento. No computador, arraste ou use as setas para olhar em qualquer direção e clique em um ponto. No modo de tela dividida, mantenha a mira sobre uma opção por 1,5 segundo; nas perguntas, mova a cabeça suavemente para conduzir a mira. O último resultado é salvo apenas no navegador, sem envio de dados.

As imagens foram expandidas por IA em panoramas equiretangulares 2:1 de 360° × 180°, incluindo piso, teto e laterais. O visualizador WebGL projeta cada panorama em uma esfera e permite rotação horizontal completa e inclinação vertical. Os nove pontos de inspeção usam coordenadas esféricas alinhadas aos riscos. É uma visão de um ponto fixo, sem deslocamento pelo ambiente nem profundidade estereoscópica; as duas lentes mostram a mesma vista. Podem existir pequenas imperfeições de geração nas emendas e nos polos. A inspeção 3D original permanece disponível na página inicial. Os prompts das imagens iniciais estão em `public/assets/PROMPTS.txt`; os prompts completos de expansão esférica estão em `public/assets/PROMPTS-360.txt`. Os panoramas são `galpao-360.png`, `obra-360.png` e `oficina-360.png` na mesma pasta.

O módulo não usa dependências externas: `panorama.js` faz a projeção, `scenes.js` contém as perguntas e coordenadas e `training360.js` controla a interação. É necessário suporte a WebGL. O panorama selecionado é carregado sob demanda, com aviso de carregamento e mensagem em caso de falha. No celular, os sensores dependem de HTTPS, permissões e hardware compatível. O botão de sensores permite desligar o movimento automático para usar toque.

### Verificação local

Execute `node --test` para verificar a projeção, a volta completa, o alinhamento dos marcadores, as proporções das imagens e os arquivos referenciados. A suíte também cobre colisões e acesso contextual no espaço confinado, iluminação progressiva, pausa, retorno antecipado e percurso completo até a saída. Um teste aciona os handlers reais da página com adaptadores de DOM e renderização; a geometria e o caminho livre pelo poço/corredor são verificados com a biblioteca Three.js. Esses testes não executam a GPU nem substituem a validação visual e dos sensores no aparelho.

O treinamento precisa ser revisado pelo responsável de segurança antes de uso profissional. Não substitui treinamentos obrigatórios, procedimentos da organização ou certificação. Faça a prática sentado, em área livre de obstáculos, e interrompa em caso de desconforto. A orientação pelos sensores precisa ser validada no modelo de Xiaomi utilizado.

## Testar no computador

Na pasta do projeto, execute `node serve.cjs` e abra `http://127.0.0.1:4173`. Não é necessário instalar pacotes. Encerre com Ctrl+C. O servidor aceita conexões apenas do próprio computador. Os panoramas usam texturas WebGL e devem ser abertos por HTTP/HTTPS, pois os navegadores podem bloquear imagens carregadas diretamente por `file://`.

No módulo 360°, arraste a cena ou use as setas. A inspeção 3D original também permite selecionar pontos na lista lateral. Para o Xiaomi, use o endereço HTTPS do site publicado.

## Enviar para um repositório Git

Crie um repositório vazio no GitHub, GitLab ou Bitbucket. Após extrair o ZIP, abra o terminal na pasta `inspecao-360` e execute os comandos abaixo. Substitua `URL_DO_REPOSITORIO` pela URL de clonagem do seu repositório.

```bash
git init -b main
git add .
git commit -m "Adiciona simulador Inspeção 360"
git remote add origin URL_DO_REPOSITORIO
git push -u origin main
```

## Publicar na Vercel

1. No painel da Vercel, selecione **Add New** e **Project**.
2. Importe o repositório Git e mantenha a raiz do repositório como **Root Directory**. O arquivo `vercel.json` configura o projeto estático e a pasta `public`.
3. Clique em **Deploy** e abra o endereço HTTPS gerado.

Também é possível publicar diretamente da pasta do projeto com `npx vercel --prod`. A CLI solicitará autenticação ou vinculação ao projeto quando necessário.

## Usar com o VR Shinecon

1. Abra o endereço HTTPS no navegador do celular. Segure o celular na horizontal.
2. Toque em **Modo VR · Shinecon** e permita o acesso aos sensores de orientação.
3. Olhe para a frente, toque em **Centralizar** e encaixe o celular. Faça a prática sentado.
4. Mantenha a mira sobre um marcador ou botão por 1,5 segundo. O relatório detalhado aparece ao sair do VR após concluir a vistoria.

O modo VR depende dos sensores e da compatibilidade do navegador do celular.
