# Inspeção 360° · Laboratório SST

Simulador de vistoria em um galpão de manutenção com cinco situações de segurança do trabalho. O projeto usa HTML, CSS e JavaScript, sem instalação de dependências nem etapa de compilação.

## Cenários realistas

A página inicial também oferece três ambientes em `public/treinamento.html`, com nove situações de risco e perguntas específicas:

- Galpão logístico: passagem obstruída, derramamento desconhecido e cabo danificado.
- Canteiro de obras: abertura sem proteção, entulho na circulação e escada instável.
- Oficina de manutenção: esmeril sem proteção, óleo no piso e acesso ao extintor obstruído.

Selecione um ambiente na página inicial ou no módulo de treinamento. No computador, arraste ou use as setas para olhar em qualquer direção e clique em um ponto. No modo de tela dividida, mantenha a mira sobre uma opção por dois segundos; nas perguntas, mova a cabeça suavemente para conduzir a mira. O último resultado é salvo apenas no navegador, sem envio de dados.

As imagens foram expandidas por IA em panoramas equiretangulares 2:1 de 360° × 180°, incluindo piso, teto e laterais. O visualizador WebGL projeta cada panorama em uma esfera e permite rotação horizontal completa e inclinação vertical. Os nove pontos de inspeção usam coordenadas esféricas alinhadas aos riscos. É uma visão de um ponto fixo, sem deslocamento pelo ambiente nem profundidade estereoscópica; as duas lentes mostram a mesma vista. Podem existir pequenas imperfeições de geração nas emendas e nos polos. A inspeção 3D original permanece disponível na página inicial. Os prompts das imagens iniciais estão em `public/assets/PROMPTS.txt`; os prompts completos de expansão esférica estão em `public/assets/PROMPTS-360.txt`. Os panoramas são `galpao-360.png`, `obra-360.png` e `oficina-360.png` na mesma pasta.

O módulo não usa dependências externas: `panorama.js` faz a projeção, `scenes.js` contém as perguntas e coordenadas e `training360.js` controla a interação. É necessário suporte a WebGL. O panorama selecionado é carregado sob demanda, com aviso de carregamento e mensagem em caso de falha. No celular, os sensores dependem de HTTPS, permissões e hardware compatível. O botão de sensores permite desligar o movimento automático para usar toque.

### Verificação local

Execute `node --test tests/*.test.cjs` para verificar a projeção, a volta completa, o alinhamento dos marcadores, as proporções das imagens e os arquivos referenciados. Os testes não substituem a validação visual e dos sensores no aparelho.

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
4. Mantenha a mira sobre um marcador ou botão por 1,3 segundo. O relatório detalhado aparece ao sair do VR após concluir a vistoria.

O modo VR depende dos sensores e da compatibilidade do navegador do celular.
