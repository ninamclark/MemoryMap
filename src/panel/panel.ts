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
            window.addEventListener("message", (event) => {
            if (event.data.type === "graph") {
                out.textContent = JSON.stringify(event.data.graph, null, 2);
                const canvas = document.getElementById("canvas");
                canvas.innerHTML = "";
                for (const root of event.data.graph.roots) {
                    const line = document.createElement("div");
                    line.textContent = root.name + " → " + (root.to ?? "nullptr");
                    line.style.fontWeight = "bold";
                    canvas.appendChild(line);
                }
                const row = document.createElement("div");
                row.style.display = "flex";
                row.style.alignItems = "flex-start";
                row.style.gap = "60px";
                canvas.appendChild(row);
                const boxes = new Map();
                for (const node of event.data.graph.nodes) {
                    const box = document.createElement("div");
                    box.textContent = node.type + " " + Object.entries(node.fields).map(([k, v]) => k + "=" + v).join(", ");
                    box.style.border = "1px solid gray"; box.style.padding = "6px"; box.style.margin = "6px";
                    if (node.status === "invalid"){
                        box.style.borderColor = "red";
                    }
                    row.appendChild(box);
                    boxes.set(node.id, box);
                }
            }
            });
        </script>
        </body></html>`;
        
    } 