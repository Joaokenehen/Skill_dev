import * as vscode from 'vscode';

interface AnalysisContext {
  root: vscode.Uri;
  files: Map<string, string>;
}

interface ProjectSummary {
  technologies: string[];
  architecture: string[];
  businessRules: string[];
  components: string[];
  qualityNotes: string[];
  risks: string[];
  c4: string[];
}

const KNOWN_TECHNOLOGIES = [
  'Node.js', 'TypeScript', 'JavaScript', 'React', 'Vue', 'Angular',
  'Python', 'Django', 'Flask', 'Java', 'Spring', 'C#', '.NET', 'Docker'
];

const DIRECTORY_PATTERNS = [
  { pattern: '/src/', label: 'Camada de aplicação / código-fonte' },
  { pattern: '/app/', label: 'Camada de aplicação' },
  { pattern: '/lib/', label: 'Biblioteca compartilhada' },
  { pattern: '/tests/', label: 'Testes automatizados' },
  { pattern: '/spec/', label: 'Testes automatizados' },
  { pattern: '/docs/', label: 'Documentação' }
];

export async function analyzeWorkspace(root: vscode.Uri): Promise<string> {
  const ctx: AnalysisContext = { root, files: new Map() };
  await collectFiles(ctx);

  const summary = buildSummary(ctx);
  return renderOutput(summary, ctx);
}

async function collectFiles(ctx: AnalysisContext): Promise<void> {
  const fileUris = await vscode.workspace.findFiles('**/*', '**/node_modules/**');
  const rootPath = ctx.root.fsPath;

  for (const uri of fileUris) {
    if (uri.scheme !== 'file') {
      continue;
    }
    const relativePath = uri.fsPath.replace(rootPath, '').replace(/^[\\/]+/, '');
    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      const content = Buffer.from(bytes).toString('utf8');
      ctx.files.set(relativePath, content);
    } catch {
      // ignore unreadable files
    }
  }
}

function detectTechnologies(ctx: AnalysisContext): string[] {
  const tech = new Set<string>();
  for (const fileName of ctx.files.keys()) {
    if (fileName.endsWith('package.json')) {
      tech.add('Node.js');
      tech.add('npm');
      const content = ctx.files.get(fileName) || '';
      if (/"typescript"/i.test(content)) tech.add('TypeScript');
      if (/"react"/i.test(content)) tech.add('React');
      if (/"vue"/i.test(content)) tech.add('Vue');
      if (/"next"/i.test(content)) tech.add('Next.js');
    }
    if (/\.py$/i.test(fileName)) tech.add('Python');
    if (/\.java$/i.test(fileName)) tech.add('Java');
    if (/\.cs$/i.test(fileName)) tech.add('C#');
    if (/Dockerfile$/i.test(fileName)) tech.add('Docker');
    if (/\.md$/i.test(fileName)) tech.add('Markdown');
    if (/\.json$/i.test(fileName)) tech.add('JSON');
  }

  for (const known of KNOWN_TECHNOLOGIES) {
    for (const content of ctx.files.values()) {
      if (new RegExp(`\\b${known.replace('.', '\\.') }\\b`, 'i').test(content)) {
        tech.add(known);
      }
    }
  }

  return Array.from(tech).sort();
}

function detectArchitecture(ctx: AnalysisContext): string[] {
  const architecture = new Set<string>();
  for (const [path] of ctx.files) {
    const normalized = `/${path.replace(/\\\\/g, '/')}/`;
    for (const pattern of DIRECTORY_PATTERNS) {
      if (normalized.includes(pattern.pattern)) {
        architecture.add(pattern.label);
      }
    }
  }

  if (ctx.files.has('package.json')) {
    architecture.add('Aplicação baseada em projeto Node.js/NPM');
  }

  if (architecture.size === 0) {
    architecture.add('Estrutura de diretórios menos convencional; análise por padrões nomeados');
  }

  return Array.from(architecture);
}

function extractBusinessRules(ctx: AnalysisContext): string[] {
  const rules = new Set<string>();
  const KEYWORDS = [
    'must', 'should', 'required', 'necessário', 'obrigatório',
    'cliente', 'ordem', 'pedido', 'pagamento', 'autenticação', 'login', 'cadastro'
  ];

  for (const [path, content] of ctx.files) {
    const lower = content.toLowerCase();
    for (const word of KEYWORDS) {
      if (lower.includes(word)) {
        const lines = lower.split(/\r?\n/);
        for (const line of lines) {
          if (line.includes(word) && line.length < 200) {
            const candidate = line.trim().replace(/\s+/g, ' ');
            rules.add(`Extraído de ${path}: ${candidate}`);
          }
        }
      }
    }

    const matches = Array.from(content.matchAll(/(?:if|when|should|must|require|validate|validation)[^\n]{0,120}/gi));
    for (const match of matches) {
      const text = match[0].trim();
      if (text.length > 20) {
        rules.add(`Inferido de ${path}: ${text}`);
      }
    }
  }

  if (rules.size === 0) {
    rules.add('Nenhuma regra de negócio explícita encontrada; recomenda-se documentar requisitos e fluxos do domínio.');
  }

  return Array.from(rules).slice(0, 12);
}

function detectComponents(ctx: AnalysisContext): string[] {
  const components = new Set<string>();
  for (const [path] of ctx.files) {
    const lower = path.toLowerCase();
    if (lower.includes('controller')) components.add('Controlador / rota de API: ' + path);
    if (lower.includes('service')) components.add('Serviço de domínio / regras de negócio: ' + path);
    if (lower.includes('model')) components.add('Modelo de dados: ' + path);
    if (lower.includes('repository')) components.add('Repositório de dados: ' + path);
    if (lower.includes('handler')) components.add('Handler / manipulador de evento: ' + path);
  }
  if (components.size === 0) {
    for (const [path] of ctx.files) {
      if (path.startsWith('src/') || path.startsWith('app/')) {
        components.add('Módulo de código relevante: ' + path);
      }
    }
  }
  return Array.from(components).slice(0, 12);
}

function detectQualityNotes(ctx: AnalysisContext): { quality: string[]; risks: string[] } {
  const quality: string[] = [];
  const risks: string[] = [];
  const fileCount = ctx.files.size;
  const hasTests = Array.from(ctx.files.keys()).some(name => /tests?|spec/i.test(name));
  const hasReadme = ctx.files.has('README.md') || ctx.files.has('readme.md');

  if (hasReadme) quality.push('Documentação inicial presente em README.md.');
  else risks.push('Não há documentação de alto nível detectada no workspace.');

  if (hasTests) quality.push('Há arquivos de teste no projeto, indicando atenção à validação.');
  else risks.push('Ausência de testes automatizados detectada; escreva testes para cobertura de regras de negócio e regressão.');

  if (fileCount > 50) quality.push('Projeto com porte significativo; modularidade e organização são importantes.');
  if (fileCount < 10) quality.push('Projeto enxuto; pode ser um protótipo inicial ou ainda em desenvolvimento.');

  const usesAnyTs = Array.from(ctx.files.keys()).some(name => name.endsWith('.ts'));
  if (usesAnyTs) quality.push('Uso de TypeScript sugere tentativa de tipagem e controle de erros em tempo de desenvolvimento.');
  
  const usesJs = Array.from(ctx.files.keys()).some(name => name.endsWith('.js'));
  if (usesJs && !usesAnyTs) risks.push('Projeto usa apenas JavaScript; avalie adotar padrões de tipagem ou análise estática.');

  return { quality, risks };
}

function detectC4Suggestions(ctx: AnalysisContext): string[] {
  const suggestions: string[] = [];
  suggestions.push('Contexto: identifique atores externos, sistemas integrados e objetivos do produto.');
  suggestions.push('Componente: mapeie os módulos principais, camadas de interface, serviço e persistência.');
  if (Array.from(ctx.files.keys()).some(path => /service|controller|repository/i.test(path))) {
    suggestions.push('Código: descreva classes/serviços e como cada componente implementa responsabilidades específicas.');
  } else {
    suggestions.push('Código: se o projeto tiver classes ou módulos bem definidos, gerar um diagrama de componentes detalhado.');
  }
  return suggestions;
}

function buildSummary(ctx: AnalysisContext): ProjectSummary {
  const technologies = detectTechnologies(ctx);
  const architecture = detectArchitecture(ctx);
  const businessRules = extractBusinessRules(ctx);
  const components = detectComponents(ctx);
  const { quality, risks } = detectQualityNotes(ctx);
  const c4 = detectC4Suggestions(ctx);

  return {
    technologies,
    architecture,
    businessRules,
    components,
    qualityNotes: quality,
    risks,
    c4
  };
}

function renderOutput(summary: ProjectSummary, ctx: AnalysisContext): string {
  const lines: string[] = [];
  lines.push('# Documentação técnica gerada pelo ProjectDoc AI');
  lines.push('');
  lines.push('## Visão geral do sistema');
  lines.push('');
  lines.push('- Caminho analisado: `' + ctx.root.fsPath.replace(/\\\\/g, '/') + '`');
  lines.push('- Arquivos analisados: `' + ctx.files.size + '`');
  lines.push('');
  lines.push('## Tecnologias identificadas');
  lines.push('');
  if (summary.technologies.length) {
    for (const tech of summary.technologies) {
      lines.push('- ' + tech);
    }
  } else {
    lines.push('- Tecnologias não identificadas automaticamente.');
  }
  lines.push('');
  lines.push('## Arquitetura e organização');
  lines.push('');
  for (const item of summary.architecture) {
    lines.push('- ' + item);
  }
  lines.push('');
  lines.push('## Regras de negócio identificadas');
  lines.push('');
  for (const rule of summary.businessRules) {
    lines.push('- ' + rule);
  }
  lines.push('');
  lines.push('## Componentes principais');
  lines.push('');
  for (const comp of summary.components) {
    lines.push('- ' + comp);
  }
  lines.push('');
  lines.push('## Boas práticas observadas');
  lines.push('');
  if (summary.qualityNotes.length) {
    for (const note of summary.qualityNotes) {
      lines.push('- ' + note);
    }
  } else {
    lines.push('- Nenhuma boa prática automaticamente detectada; revise padrões de organização e codificação.');
  }
  lines.push('');
  lines.push('## Pontos de atenção e riscos');
  lines.push('');
  if (summary.risks.length) {
    for (const risk of summary.risks) {
      lines.push('- ' + risk);
    }
  } else {
    lines.push('- Sem riscos técnicos detectados automaticamente.');
  }
  lines.push('');
  lines.push('## Sugestão de diagramas C4');
  lines.push('');
  for (const suggestion of summary.c4) {
    lines.push('- ' + suggestion);
  }
  lines.push('');
  lines.push('## Recomendações técnicas');
  lines.push('');
  lines.push('- Documente requisitos e regras de negócio em artefatos dedicados.');
  lines.push('- Adote padrões de separação de responsabilidades (controllers, services, repositories).');
  lines.push('- Implemente ou expanda testes automatizados para cobrir regras de negócio.');
  lines.push('- Utilize arquivos de configuração e documentação de projeto para facilitar manutenção.');
  lines.push('');
  lines.push('## Conclusão técnica da análise');
  lines.push('');
  lines.push('A análise foi gerada automaticamente com base em padrões de arquivos, conteúdos de projeto e heurísticas de leitura. Esta documentação deve ser complementada com informações de domínio, requisitos funcionais e decisões arquiteturais explícitas.');
  lines.push('');
  return lines.join('\n');
}
