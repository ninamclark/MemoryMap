import * as vscode from "vscode";
import { showPanel } from "./panel/panel";
import { registerTracker } from "./debug/tracker";

// Runs when the extension starts
export function activate(context: vscode.ExtensionContext) {
    // Watch the debugger for pauses
    registerTracker(context);

    // "MemoryMap: Show Panel" in the Command Palette
    const disposable = vscode.commands.registerCommand("memorymap.show", () => {
        showPanel();
    });
    context.subscriptions.push(disposable);
}

// Runs when the extension shuts down
export function deactivate() {}