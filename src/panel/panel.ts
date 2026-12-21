    import * as vscode from "vscode";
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
        currentPanel.webview.html = getHtml();
        currentPanel.onDidDispose(() => { currentPanel = undefined; });    
        }
    }

    export function getPanel(): vscode.WebviewPanel | undefined {
    return currentPanel;
    }

    function getHtml(): string {
    return `<!DOCTYPE html>
        <html><body>
        <details>
        <summary>Raw JSON</summary>
        <pre id="graph">waiting...</pre>
        </details>
        <div id="canvas"></div>
        <script>
            const out = document.getElementById("graph");
            let previous = new Map();
            window.addEventListener("message", (event) => {
            if (event.data.type === "graph") {
                out.textContent = JSON.stringify(event.data.graph, null, 2);
                const canvas = document.getElementById("canvas");
                canvas.innerHTML = "";
                for (const root of event.data.graph.roots) {
                    if (root.to) continue;
                    const line = document.createElement("div");
                    line.textContent = root.name + " → " + (root.to ?? "nullptr");
                    line.style.fontWeight = "bold";
                    canvas.appendChild(line);
                }
                const row = document.createElement("div");
                row.style.display = "flex";
                canvas.appendChild(row);
                const boxes = new Map();
                const current = new Map();
                row.style.alignItems = "center";
                row.style.gap = "12px";
                for (const node of event.data.graph.nodes) {
                    const box = document.createElement("div");
                    box.textContent = node.type + " " + Object.entries(node.fields).map(([k, v]) => k + "=" + v).join(", ");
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
                    if (node.status === "invalid"){
                        box.style.borderColor = "red";
                    }
                    row.appendChild(box);
                    boxes.set(node.id, box);
                    const edge = event.data.graph.edges.find(e => e.from === node.id);
                    if(edge){
                        const arrow = document.createElement("div");
                        arrow.textContent = edge.to ? "→" : "→ null";
                        row.appendChild(arrow);
                    }
                    const snapshot = JSON.stringify(node.fields) + (edge ? edge.to : "");
                    if (previous.size > 0 && previous.get(node.id) !== snapshot) {
                        box.style.borderColor = "orange";
                    }
                    current.set(node.id, snapshot);
                }
                previous = current;
            }
            });
        </script>
        </body></html>`;
        
    } 