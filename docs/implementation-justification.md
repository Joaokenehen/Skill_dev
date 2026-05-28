# Justificativa das decisões de implementação

## Escolha da solução
A skill foi implementada como uma extensão VS Code porque o objetivo é oferecer análise integrada ao ambiente de desenvolvimento e gerar documentação diretamente no editor.

## Separação de responsabilidades

- `src/extension.ts`: interface com o VS Code e apresentação da documentação.
- `src/analyzer.ts`: coleta de arquivos, inferência de tecnologias, análise de regras de negócio e geração de texto.

Essa separação permite evolução futura sem reescrever toda a solução.

## Estratégia de geração de documentação

A documentação é gerada em formato Markdown estruturado, garantindo clareza e compatibilidade com o VS Code. A saída contém seções padrão:

- Visão geral do sistema
- Tecnologias utilizadas
- Arquitetura e organização
- Regras de negócio
- Componentes
- Boas práticas
- Riscos
- Diagrama C4 sugerido
- Recomendações técnicas

## Estratégia para diagramas C4

A skill sugere diagramas C4 a partir de:

- identificação de atores e sistemas externos no contexto do projeto;
- enumeração de módulos e camadas para o diagrama de componente;
- presença de classes, serviços e repositórios para indicar quando o diagrama de código é aplicável.

A geração textual fornece a base necessária para criar os diagramas em ferramentas externas.
