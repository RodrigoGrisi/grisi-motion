# Grisi Motion em português

Projeto da Grisicode para criar composições de tipografia cinética no EffectCraft. Estamos na fase de planejamento. Ainda não há painel instalável nem versão do editor homologada.

## Fluxo proposto

**Escrever → Escolher → Gerar**

1. Digite uma frase curta, como “Ideias ganham movimento”.
2. Escolha um estilo. Se quiser, ajuste duração, fonte e cores.
3. Clique em **Generate Motion**.

O painel deverá formar blocos de até quatro palavras, destacar termos automaticamente e ajustar o texto à área segura. As camadas e os keyframes continuarão editáveis. A proposta inicial é usar cinco segundos por padrão e destacar a palavra mais longa de cada bloco, com opção de desligar o destaque.

Roteiros longos, [SRT](../examples/intro.srt), pré-visualização, presets personalizados e variações ficam para etapas futuras.

## Arquitetura e validação

O painel ScriptUI coleta os dados. Módulos JavaScript calculam blocos, tempos, estilos, posições e animações. Um adaptador concentra as chamadas ao EffectCraft e mede o texto. A proposta é distribuir um único JSX sem dependências externas.

A [análise técnica](effectcraft.md) registra o suporte documentado. Precisamos testar medição, fontes, acentuação, persistência e desfazer no editor. As margens propostas são ajustáveis e precisam de validação em aparelhos reais.

## Entregas e colaboração

A primeira versão proposta inclui Viral e Minimal. Cinematic, Technology e Bauhaus entram na etapa seguinte. Veja as [decisões pendentes](../PROJECT_CONTEXT.md), os [critérios de aceite](../ROADMAP.md) e o [plano de testes](../tests/README.md).

Use inglês no código e nos commits convencionais. Inclua exemplos sintéticos, testes e resultados reproduzíveis em cada contribuição. A licença MIT proposta cobre os arquivos originais do projeto.
