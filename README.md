# Portfólio

Site de Kleberson Duarte, publicado em [klebersonduarte.github.io](https://klebersonduarte.github.io). Um mapa de metrô em que cada linha é uma área e cada estação é um projeto público.

HTML, CSS e JavaScript, sem framework e sem dependências.

## Como os projetos aparecem sozinhos

1. A publicação lê os repositórios públicos do GitHub e grava `data/projects.json`. Isso acontece a cada mudança no `main` e uma vez por dia.
2. Quando alguém abre o site, a página confere de novo na API pública. Projeto novo entra na hora, e o que deixou de ser público sai.
3. Se o GitHub não responder, a lista gravada continua valendo.

Repositórios privados nunca aparecem, porque nenhuma das duas leituras tem acesso a eles.

A linha de um projeto novo vem dos tópicos do repositório, depois do nome e da descrição e, por último, da linguagem. Sem descrição, o site usa o primeiro parágrafo do README.

| Para | Faça |
|---|---|
| escolher a linha, o texto e a ordem | adicione o projeto em `content/curated.json` |
| esconder um repositório | use o tópico `hide-from-portfolio` ou a lista `hidden` |
| incluir um projeto de equipe | adicione em `team`, no mesmo arquivo |

## Rodar no computador

```bash
GITHUB_TOKEN=$(gh auth token) node scripts/build-projects.mjs
python -m http.server 8000
```

Testes: `node --test tests/*.test.mjs`

## Licença

O código está sob a [Apache License 2.0](LICENSE). A fonte Overpass tem a [SIL Open Font License](assets/fonts/LICENSE.txt).
