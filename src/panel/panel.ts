import * as vscode from "vscode";

// Opens the MemoryMap panel beside the code
export function showPanel() {
    const panel = vscode.window.createWebviewPanel("memorymap", "MemoryMap", vscode.ViewColumn.Beside, { enableScripts: true })
    panel.webview.html = "<h1>Hello from MemoryMap</h1>"
}