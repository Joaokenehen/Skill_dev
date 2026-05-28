# ProjectDoc AI

ProjectDoc AI é uma skill/protótipo para VS Code que analisa a estrutura de um projeto aberto, identifica tecnologias, padrões arquiteturais, regras de negócio e gera documentação técnica organizada.

## Funcionalidades

- Escaneia arquivos e diretórios do workspace
- Detecta linguagens, frameworks e módulos
- Extrai regras de negócio explícitas e inferidas a partir do código
- Gera documentação com foco em arquitetura, qualidade e manutenção
- Sugere estrutura de diagramas C4
- Protótipo com análise heurística local e base para futura integração com IA

## Uso

1. Abra o workspace de um projeto no VS Code.
2. Execute o comando `ProjectDoc AI: Analyze this project and generate technical documentation`.
3. A documentação gerada será aberta em um novo editor dentro do VS Code.

## Arquitetura da skill

- `src/extension.ts`: registra o comando e gerencia a apresentação
- `src/analyzer.ts`: executa a análise do workspace
- `docs/`: contém documentação de uso, justificativa e exemplo de saída
- `examples/sample-app/`: projeto simulado para demonstrar a skill
