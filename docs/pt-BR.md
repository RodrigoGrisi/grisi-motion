# Grisi Motion em português

O Grisi Motion da Grisicode transforma frases curtas em texto animado editável para vídeos verticais. Este protótipo foi testado na CLI do EffectCraft 0.27.0 no Windows.

## Adobe After Effects 2026 (experimental)

Baixe [GrisiMotion-AE.jsx](../dist/GrisiMotion-AE.jsx). Para testar sem reiniciar, use **Arquivo → Scripts → Executar arquivo de script…**. Para acoplar o painel, copie o arquivo para `Support Files/Scripts/ScriptUI Panels` dentro da instalação do After Effects 2026. Salve o trabalho, reinicie o editor e abra **Janela → GrisiMotion-AE.jsx**. A versão Adobe consulta o catálogo do próprio editor. O utilitário de fontes do Windows é exclusivo da versão EffectCraft.

A geração e a fixação do painel no After Effects 26.0 ainda precisam de validação visual.

## Instalação no EffectCraft

Você precisa do [EffectCraft Desktop](https://github.com/storytold/effectcraft) e de um único arquivo JSX. Pode pular a instalação do Node.js, do Git e das ferramentas de desenvolvimento.

1. **Baixe o painel.** Abra [GrisiMotion.jsx](../dist/GrisiMotion.jsx) no GitHub e clique em **Download raw file** acima do código. Se você já baixou o ZIP do repositório, extraia o conteúdo e abra a pasta `dist`.
2. **Instale o arquivo.** No EffectCraft, acesse **File → Scripts → Install ScriptUI Panel…**. Selecione `GrisiMotion.jsx` na pasta de downloads ou na pasta `dist` extraída e confirme.
3. **Abra o painel.** Acesse **Window → GrisiMotion.jsx**. Procure o campo **Script** e o botão **Generate Motion**.

### Se o painel não aparecer no Windows

Confira se o nome do arquivo é `GrisiMotion.jsx`, sem `.txt` ou `.html` no final. Salve seu trabalho e feche o EffectCraft. Pressione **Win + R**, cole o caminho abaixo e pressione **Enter**.

```text
%APPDATA%\EffectCraft\Scripts\ScriptUI Panels
```

Se a pasta existir e o arquivo estiver faltando, copie `GrisiMotion.jsx` para ela. Abra o EffectCraft novamente e confira o menu **Window**.

## Primeira animação

**Escrever → Escolher → Gerar**

1. Digite uma frase curta, como “Ideias ganham movimento”.
2. Escolha Viral (amarelo com escala e opacidade) ou Minimal (branco com opacidade). Mantenha Auto ou informe a duração em segundos (até 3600).
3. Escolha **1 font** para todas as palavras (padrão), **2 fonts** para destaque e apoio ou **3 fonts** para alternar duas fontes de apoio. Só aparecem os campos necessários. O destaque vai para o termo mais longo do bloco. Digite parte do nome da fonte no campo ao lado da lista. O editor pode substituir fontes ausentes.
4. Clique em **Generate Motion**.

Com a frase do exemplo, o estilo Viral e cinco segundos, você deverá ver uma nova composição chamada **Grisi Motion - Viral** com três camadas de texto. Avance até um segundo na linha do tempo para ver o texto amarelo. O primeiro quadro é transparente.

Cada clique cria uma composição nova de 1080 × 1920 a 30 fps com uma camada por linha animada. A escala se adapta a margens fixas. A personalização das cores está prevista. A fixação do painel e o comando Desfazer precisam de teste manual.

Cole o roteiro no campo abaixo dos controles. O painel indica palavras, cenas e duração automática estimada. Cada linha não vazia conta como um parágrafo. Com dois ou mais parágrafos, a timeline principal mostra uma pré-composição por parágrafo. Abra cada uma para editar as palavras. Com um único parágrafo, as palavras ficam na composição principal. Acima de 12 palavras, o texto se alinha à esquerda e a última palavra de cada cena tem ao menos um segundo em tela, incluindo a entrada. Se a duração for curta demais, o aviso informa o mínimo.

## Legendar um vídeo

1. Abra a composição com o vídeo. Confira qual está ativa, principalmente após uma prévia de fontes.
2. Em **Captions**, cole o conteúdo de um [SRT](../examples/intro.srt) para manter os tempos e as pausas. Com **Plain text**, o painel estima os tempos pela duração da composição. Nenhum desses modos escuta o áudio.
3. Escolha a fonte e a margem inferior. Clique em **Generate Captions**. A nova composição inclui a original e as legendas editáveis em branco com contorno preto. Para gerar outra versão, reabra a original.

Use intervalos sem sobreposição e dentro da duração do vídeo. Cada trecho é redistribuído em até duas linhas. Divida trechos longos demais. A [transcrição local](transcription.md) está em estudo.

Por padrão, **um plano de ação!** vira duas linhas, **um plano** e **de ação!**. Marque **Separate short words and punctuation** para animar palavras e sinais finais separadamente. Pontos e vírgulas entre algarismos permanecem no número.

Marque **Equal line width** para alinhar as duas bordas das linhas de cada cena. As linhas curtas crescem proporcionalmente. Para obter quatro linhas com **Não deixe que esses**, marque também **Separate short words and punctuation**.

**ALL CAPS** é opcional e independente em Compose e Captions. Converte o texto gerado e a prévia de fontes para maiúsculas. O roteiro e o rascunho editável em Scenes preservam a escrita original.

## Cores do texto

Em Compose, mantenha **Style colors** ou escolha uma cor para tudo, duas para destaque e apoio ou três para destaque e dois apoios alternados. A quantidade de fontes é independente. Escolha uma cor da lista ou digite um código HEX como #00CCFF. Em Captions, as cores se alternam entre legendas consecutivas. O contorno continua preto.

## Revisar a divisão das cenas

Cole o roteiro em **Compose**, abra **Scenes** e clique em **Preview Scenes**. Edite a prévia e clique em **Apply to Compose** para substituir o texto do painel e ativar os cortes manuais. **Generate Motion** cria uma nova composição.

- **Smart grouping** usa regras de português e prioriza 2 a 6 palavras por cena. Finais de frase e expressões que precisam ficar juntas podem fugir dessa faixa.
- Reserve uma cena com colchetes, como em `problemas atrapalhem [o crescimento da sua empresa]`.
- Com `problemas atrapalhem | o crescimento da sua empresa`, você define todos os cortes daquele parágrafo. Em **Manual scenes**, um parágrafo sem barras vira uma cena.
- **Literal text** mantém colchetes e barras no texto exibido. Em **Captions**, esses caracteres são sempre literais.

## Combinar efeitos

Escreva o roteiro e escolha a tipografia em **Compose**. Em **Effects**, escolha Punch (impacto e redução), Editorial (lados alternados e saída para cima) ou Signal (deslocamentos horizontais rápidos). Ajuste movimento, escala, velocidade da entrada, saída e fade. Alterar um controle ativa a combinação para todas as cenas. Desmarque **Use custom effects** para recuperar a animação original de Viral ou Minimal. Use os botões superiores para alternar entre Compose, Effects e Captions. Gere a animação em Compose ou Effects.

## Fontes do Windows e prévia

O painel portátil inclui sete opções. Para listar as fontes locais, extraia o ZIP do repositório, execute `scripts\windows-fonts.cmd` e instale o arquivo gerado em `dist/windows/GrisiMotion.jsx`. Repita após instalar novas fontes. O utilitário combina a lista do System.Drawing com as fontes da pasta do usuário do Windows. A busca usa o nome da família (por exemplo, Montserrat), sem o nome completo do arquivo. Algumas podem não estar disponíveis no EffectCraft.

Cole o roteiro, clique em **Preview** ao lado da fonte e mude a seleção. O visualizador do EffectCraft mostra um trecho da primeira linha. **Stop** pausa as atualizações. A composição de prévia é reutilizada durante a sessão do painel e permanece no projeto. Você pode removê-la manualmente quando terminar.

## Arquitetura e validação

O painel ScriptUI coleta os dados. Módulos JavaScript calculam blocos, tempos, estilos, posições e animações. Um adaptador concentra as chamadas ao EffectCraft e mede o texto. Para compilar e testar no Windows com Node.js 26.15.0 e a CLI do EffectCraft, execute `scripts\verify.cmd` na raiz.

A [análise técnica](effectcraft.md) registra o suporte documentado. Precisamos testar medição, fontes, acentuação, persistência e desfazer no editor. As margens propostas são ajustáveis e precisam de validação em aparelhos reais.

## Entregas e colaboração

A primeira versão proposta inclui Viral e Minimal. Cinematic, Technology e Bauhaus entram na etapa seguinte. Veja as [decisões pendentes](../PROJECT_CONTEXT.md), os [critérios de aceite](../ROADMAP.md) e o [plano de testes](../tests/README.md).

Use inglês no código e nos commits convencionais. Inclua exemplos sintéticos, testes e resultados reproduzíveis em cada contribuição. A licença MIT proposta cobre os arquivos originais do projeto.
