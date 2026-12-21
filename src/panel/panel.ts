import * as vscode from "vscode";

import type { Graph } from "../graph/types";

// The last graph we drew, so a new panel can show it
let latestGraph: Graph | undefined;

// Saves the graph and sends it to the panel if it's open
export function sendGraph(graph: Graph) {
    latestGraph = graph;
    currentPanel?.webview.postMessage({ type: "graph", graph });
}

// The one open panel, or undefined if it's closed
let currentPanel: vscode.WebviewPanel | undefined;

// Opens the MemoryMap panel beside the code
export function showPanel() {
    if (currentPanel){
        currentPanel.reveal()
    } else{
        currentPanel = vscode.window.createWebviewPanel(
        "memorymap",
        "MemoryMap",
        vscode.ViewColumn.Beside,
        { enableScripts: true }
        );
    // When the page is ready, send it the latest graph
    currentPanel.webview.onDidReceiveMessage((msg) => {
        if (msg.type === "ready" && latestGraph) {
            sendGraph(latestGraph);
        }
    });
    currentPanel.webview.html = getHtml();
    // Forget the panel when the user closes it
    currentPanel.onDidDispose(() => { currentPanel = undefined; });
    }
}

// Lets the tracker send graphs to the panel
export function getPanel(): vscode.WebviewPanel | undefined {
    return currentPanel;
}

// Builds the web page shown inside the panel

    function getHtml(): string {
    return `<!DOCTYPE html>
        <html><body>
        <details>
        <summary>Raw JSON</summary>
        <pre id="graph">waiting...</pre>
        </details>
        <div id="canvas"></div>
        <script>const out = document.getElementById("graph");
        // Node snapshots from the last pause
        let previous = new Map();

        // Runs each time the debugger pauses
        window.addEventListener("message", (event) => {
        if (event.data.type === "graph") {
            out.textContent = JSON.stringify(event.data.graph, null, 2);

            // Clear the old drawing
            const canvas = document.getElementById("canvas");
            canvas.innerHTML = "";

            // List null pointer variables as text
            for (const root of event.data.graph.roots) {
                if (root.to) continue;
                const line = document.createElement("div");
                line.textContent = root.name + " → " + (root.to ?? "nullptr");
                line.style.fontWeight = "bold";
                canvas.appendChild(line);
            }

            // Row that holds the boxes and arrows
            const row = document.createElement("div");
            row.style.display = "flex";
            canvas.appendChild(row);
            const boxes = new Map();     // node id -> its box
            const current = new Map();   // node id -> its snapshot
            row.style.alignItems = "center";
            row.style.gap = "12px";

            // Find the list fronts (nodes nothing points to)
            const { nodes, edges } = event.data.graph;
            const targets = new Set(edges.map(e => e.to));
            const fronts = nodes.filter(n => !targets.has(n.id));

            // Follow next pointers to put nodes in list order
            const ordered = [];
            const seen = new Set();
            for (const start of [...fronts, ...nodes]) {
                let n = start;
                while (n && !seen.has(n.id)) {
                    seen.add(n.id);
                    ordered.push(n);
                    const next = edges.find(e => e.from === n.id);
                    n = next && nodes.find(m => m.id === next.to);
                }
            }

            // Draw each node
            for (const node of ordered) {
                // Box with the type and fields
                const box = document.createElement("div");
                box.textContent = node.type + " " + Object.entries(node.fields).map(([k, v]) => k + "=" + v).join(", ");

                // Tag it with variables that point here
                for (const root of event.data.graph.roots) {
                    if (root.to === node.id) {
                        const tag = document.createElement("div");
                        tag.textContent = root.name;
                        tag.style.fontWeight = "bold";
                        tag.style.color = "mediumaquamarine";
                        box.prepend(tag);
                    }
                }

                box.style.border = "1px solid gray";
                box.style.padding = "6px";
                box.style.margin = "6px";
                box.style.whiteSpace = "nowrap";
                // Red = the debugger couldn't read this node
                if (node.status === "invalid"){
                    box.style.borderColor = "red";
                }
                row.appendChild(box);
                boxes.set(node.id, box);

                // Arrow to the next node, or to null
                const edge = event.data.graph.edges.find(e => e.from === node.id);
                if(edge){
                    const arrow = document.createElement("div");
                    arrow.textContent = edge.to ? "→" : "→ null";
                    row.appendChild(arrow);
                }

                // Orange = new or changed since the last pause
                const snapshot = JSON.stringify(node.fields) + (edge ? edge.to : "");
                if (previous.size > 0 && previous.get(node.id) !== snapshot) {
                    box.style.borderColor = "orange";
                }
                current.set(node.id, snapshot);
            }

            // Save for comparing at the next pause
            previous = current;
        }
        });
        // Tell the extension we're listening
        acquireVsCodeApi().postMessage({ type: "ready" });
        </script>
        </body></html>`;
        
    } 
