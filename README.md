# Inspeção 360° · Laboratório SST

Simulador de vistoria em um galpão de manutenção com cinco situações de segurança do trabalho. O projeto usa HTML, CSS e JavaScript, sem instalação de dependências nem etapa de compilação.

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
