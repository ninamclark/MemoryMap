import * as vscode from "vscode";

//Where MemoryMap writes its logs (Output tab → "MemoryMap" in the dropdown)
const output = vscode.window.createOutputChannel("MemoryMap");

async function dumpLocals(session: vscode.DebugSession, threadId: number){
    const trace = await session.customRequest("stackTrace", { threadId, startFrame: 0, levels: 1 });
    const frameId = trace.stackFrames[0].id;    
    const scopes = await session.customRequest("scopes", { frameId });
    const locals = scopes.scopes.find((s: any) => s.presentationHint === "locals" || s.name.startsWith("Local"));
    const variablesReference = locals.variablesReference;
    const variables = await session.customRequest("variables", { variablesReference });
    output.appendLine(JSON.stringify(variables.variables, null, 2));

    // Peek one level down: ask for head's children
    const head = variables.variables[0];
    const children = await session.customRequest("variables", { variablesReference: head.variablesReference });
    output.appendLine("children of " + head.name + ":");
    output.appendLine(JSON.stringify(children.variables, null, 2));
}

// VS Code calls the factory once for each debug session to get a tracker
const factory = {
  createDebugAdapterTracker(session: vscode.DebugSession) {
    // The tracker listens in on messages between VS Code and the debugger
    return {
        // Runs for every message the debugger sends (events and responses)
        onDidSendMessage(message: any) {
            if(message.type === "event" && message.event === "stopped"){
                const threadId = message.body.threadId;
                dumpLocals(session, threadId).catch(err => output.appendLine(String(err)));
                output.appendLine(JSON.stringify(message, null, 2));
            }
        }
    };
  }
};

// Registers the tracker for every debugger ("*"). Pushing it into
// context.subscriptions means VS Code cleans it up when the extension stops.
export function registerTracker(context: vscode.ExtensionContext) {
  context.subscriptions.push(vscode.debug.registerDebugAdapterTrackerFactory("*", factory))
} 