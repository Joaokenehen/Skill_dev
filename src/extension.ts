import * as vscode from 'vscode';
import { analyzeWorkspace } from './analyzer';

export async function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand('projectdoc-ai.analyzeProject', async () => {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      vscode.window.showErrorMessage('Abra um projeto antes de executar a análise do ProjectDoc AI.');
      return;
    }

    const root = workspaceFolders[0].uri;

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'ProjectDoc AI: analisando o projeto',
        cancellable: false
      },
      async () => {
        const analysis = await analyzeWorkspace(root);
        const doc = await vscode.workspace.openTextDocument({ content: analysis, language: 'markdown' });
        await vscode.window.showTextDocument(doc, { preview: false });
      }
    );
  });

  context.subscriptions.push(disposable);
}

export function deactivate() {}
