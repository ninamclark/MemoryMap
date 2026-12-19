import * as vscode from "vscode";
let currentPanel: vscode.WebviewPanel | undefined;

// Opens the MemoryMap panel beside the code
export function showPanel() {
    if (currentPanel){
        currentPanel.reveal()
    } else{
        currentPanel = vscode.window.createWebviewPanel("memorymap", "MemoryMap", vscode.ViewColumn.Beside, { enableScripts: true })
        currentPanel.webview.html = "<h1>Hello from MemoryMap</h1>"
        currentPanel.onDidDispose(() => { currentPanel = undefined });
    }
}

export function getPanel(): vscode.WebviewPanel | undefined {
  return currentPanel;
}