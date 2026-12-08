# Inspeção 360° · Laboratório SST

Simulador de vistoria em um galpão de manutenção com cinco situações de segurança do trabalho. O projeto usa HTML, CSS e JavaScript, sem instalação de dependências nem etapa de compilação.

## Cenários realistas

A página inicial também oferece três ambientes em `public/treinamento.html`, com nove situações de risco e perguntas específicas:

- Galpão logístico: passagem obstruída, derramamento desconhecido e cabo danificado.
- Canteiro de obras: abertura sem proteção, entulho na circulação e escada instável.
- Oficina de manutenção: esmeril sem proteção, óleo no piso e acesso ao extintor obstruído.

Selecione um ambiente na página inicial ou no módulo de treinamento. No computador, arraste a imagem e clique em um ponto. No modo de tela dividida, mantenha a mira sobre uma opção por dois segundos. O último resultado é salvo apenas no navegador, sem envio de dados.

As imagens foram geradas por IA e representam situações fictícias com aparência fotográfica. São vistas planas com deslocamento, sem geometria 3D, profundidade estereoscópica ou panorama de 360°. A inspeção 3D original permanece disponível na página inicial. Os prompts usados estão em `public/assets/PROMPTS.txt`.

O treinamento precisa ser revisado pelo responsável de segurança antes de uso profissional. Não substitui treinamentos obrigatórios, procedimentos da organização ou certificação. Faça a prática sentado, em área livre de obstáculos, e interrompa em caso de desconforto. A orientação pelos sensores precisa ser validada no modelo de Xiaomi utilizado.

## Testar no computador

Abra `public/index.html` no navegador. Arraste a cena ou selecione um ponto na lista lateral.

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
