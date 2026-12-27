import * as vscode from "vscode";
import { buildGraph } from "../graph/buildGraph";
import { getPanel, sendGraph, resetPanel } from "../panel/panel";

//Where MemoryMap writes its logs (Output tab → "MemoryMap" in the dropdown)
const output = vscode.window.createOutputChannel("MemoryMap");

async function updateGraph(session: vscode.DebugSession, threadId: number){
    const trace = await session.customRequest("stackTrace", { threadId, startFrame: 0, levels: 1 });
    const frameId = trace.stackFrames[0].id;    
    const scopes = await session.customRequest("scopes", { frameId });
    const locals = scopes.scopes.find((s: any) => s.presentationHint === "locals" || s.name.startsWith("Local"));
    const variablesReference = locals.variablesReference;
    const variables = await session.customRequest("variables", { variablesReference });
    
    // Ask the debugger for a variable's children
    const fetch = async (ref: number) => {
        const resp = await session.customRequest("variables", { variablesReference: ref });
        return resp.variables;
    };

    // Turn the locals into a graph
    const graph = await buildGraph(variables.variables, fetch);
    graph.functionName = trace.stackFrames[0].name;
    output.appendLine(JSON.stringify(graph, null, 2));

    // Send it to the panel, if it's open
    sendGraph(graph);
}

// VS Code calls the factory once for each debug session to get a tracker
const factory = {
  createDebugAdapterTracker(session: vscode.DebugSession) {
    // The tracker listens in on messages between VS Code and the debugger
    return {
        // Runs for every message VS Code sends to the debugger
        onWillReceiveMessage(message: any) {
            // A new run is starting, so forget the old one
            if (message.command === "launch" || message.command === "restart") {
                resetPanel();
            }
        },
        // Runs for every message the debugger sends (events and responses)
        onDidSendMessage(message: any) {
            if(message.type === "event" && message.event === "stopped"){
                const threadId = message.body.threadId;
                updateGraph(session, threadId).catch(err => output.appendLine(String(err)));
                output.appendLine(JSON.stringify(message, null, 2));
            }
        }
    };
  }
};

// Registers the tracker for every debugger ("*"). Pushing it into
// context.subscriptions means VS Code cleans it up when the extension stops.
export function registerTracker(context: vscode.ExtensionContext) {
  context.subscriptions.push(vscode.debug.registerDebugAdapterTrackerFactory("*", factory));
} 