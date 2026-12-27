import * as vscode from "vscode";
import type { Graph } from "../graph/types";

// The one open panel, or undefined if it's closed
let currentPanel: vscode.WebviewPanel | undefined;

// The last graph we drew, so a new panel can show it
let latestGraph: Graph | undefined;

// Saves the graph and sends it to the panel if it's open
export function sendGraph(graph: Graph) {
    latestGraph = graph;
    currentPanel?.webview.postMessage({ type: "graph", graph });
}

// Clears the panel's memory when a new debug run starts
export function resetPanel() {
    latestGraph = undefined;
    currentPanel?.webview.postMessage({ type: "reset" });
}

// Opens the MemoryMap panel beside the code
export function showPanel() {
    if (currentPanel) {
        currentPanel.reveal();
    } else {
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

// Lets other files get the open panel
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
    <script>
        const out = document.getElementById("graph");
        // Node snapshots from the last pause
        let previous = new Map();
        let previousNodes = [];
        let previousFunction = "";

        // Runs each time the debugger pauses
        window.addEventListener("message", (event) => {
            if(event.data.type === "reset"){
                previous = new Map();
                previousNodes = [];
                previousFunction = "";
            }
            if (event.data.type === "graph") {
                out.textContent = JSON.stringify(event.data.graph, null, 2);

                // Clear the old drawing
                const canvas = document.getElementById("canvas");
                canvas.innerHTML = "";
                // Grow with wide trees so you can scroll to every node
                canvas.style.width = "max-content";
                canvas.style.minWidth = "100%";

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
                row.style.alignItems = "center";
                row.style.gap = "12px";
                canvas.appendChild(row);
                const boxes = new Map();     // node id -> its box
                const current = new Map();   // node id -> its snapshot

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
                // True if an edge connects two boxes that sit side by side
                function isNeighbor(edge) {
                    const from = ordered.findIndex(n => n.id === edge.from);
                    const to = ordered.findIndex(n => n.id === edge.to);
                    return Math.abs(from - to) === 1;
                }
                // True if following one field from this edge leads back to its start
                function isLoop(edge) {
                    let id = edge.to;
                    for (let i = 0; i < nodes.length; i++) {
                        if (id === edge.from){
                            return true;
                        }      
                        const next = edges.find(e => e.from === id && e.field === edge.field);
                        if (!next){
                            return false;
                        }
                        id = next.to;
                    }
                    return false;
                }
                let depth = new Map();
                let queue = [];
                for(const front of fronts){
                    depth.set(front.id, 0)
                    queue.push(front.id);
                }
                for(const item of queue){
                    for(const edge of edges){
                        if(edge.from != item || !nodes.some(n => n.id === edge.to) || depth.has(edge.to)){
                            continue;
                        } else{
                            let parentRow = depth.get(item);
                            depth.set(edge.to, parentRow + 1);
                            queue.push(edge.to);
                        }
                    }
                }

                const isTree = fronts.length > 0 && queue.length === nodes.length
                && nodes.every(n => edges.filter(e => e.to === n.id).length <= 1)
                && nodes.some(n => edges.filter(e => n.id === e.from).length >= 2);
                
                // One row per level of the tree
                const treeRows = [];
                if (isTree) {
                    const deepest = Math.max(...depth.values());
                    for (let i = 0; i <= deepest; i++) {
                        const level = document.createElement("div");
                        level.style.display = "flex";
                        level.style.justifyContent = "center";
                        level.style.gap = "24px";
                        level.style.marginTop = "24px";
                        canvas.appendChild(level);
                        treeRows.push(level);
                    }
                }
                let leftGap = document.createElement("div");
                row.append(leftGap);

                // Trees draw level by level, lists draw in list order
                const drawOrder = isTree ? queue.map(id => nodes.find(n => 
                n.id === id)) : ordered;

                // Draw each node
                for (const node of drawOrder) {
                    // Box with the type and fields
                    const box = document.createElement("div");
                    // Small type label
                    const label = document.createElement("div");
                    label.textContent = node.type;
                    label.style.opacity = "0.6";
                    label.style.fontSize = "11px";
                    box.appendChild(label);

                    // One line per field
                    for (const [name, value] of Object.entries(node.fields)) {
                        const field = document.createElement("div");
                        field.textContent = name + " = " + value;
                        box.appendChild(field);
                    }
                    // Tag it with variables that point here
                    for (const root of event.data.graph.roots) {
                        if (root.to === node.id) {
                            const tag = document.createElement("div");
                            tag.textContent = root.name;
                            tag.style.fontWeight = "bold";
                            tag.style.color = "var(--vscode-charts-green)";
                            box.prepend(tag);
                        }
                    }

                    for (const edge of edges) {
                        if (edge.to === node.id && (!isNeighbor(edge) || isTree) && !isLoop(edge)) {
                            const tag = document.createElement("div");
                            tag.textContent = edge.field;
                            tag.style.fontWeight = "bold";
                            tag.style.color = "var(--vscode-charts-green)";
                            box.prepend(tag);
                        }
                    }

                    // Colors come from the user's VS Code theme
                    box.style.border = "1px solid var(--vscode-charts-blue)";
                    box.style.borderRadius = "4px";
                    box.style.padding = "8px 12px";
                    box.style.background = "var(--vscode-editorWidget-background)";
                    box.style.fontFamily = "var(--vscode-editor-font-family)";
                    box.style.whiteSpace = "nowrap";

                    // Red = the debugger couldn't read this node
                    if (node.status === "invalid") {
                        box.style.borderColor = "var(--vscode-charts-red)";
                    }

                    // Trees go in rows by level, lists go in one row
                    if (isTree) {
                        treeRows[depth.get(node.id)].appendChild(box);
                    } else {
                        row.appendChild(box);
                    }
                    boxes.set(node.id, box);

                    let rightGap = document.createElement("div");
                    row.append(rightGap);


                    // Arrow to the next node, or to null
                    const edgeList = edges.filter(e => e.from === node.id);
                    if(edgeList.length > 0){
                        for(const edge of edgeList){
                            // Pick the arrow: null, backward or forward
                            const arrow = document.createElement("div");
                            arrow.style.whiteSpace = "nowrap";
                            if (!edge.to) {
                                const prev = document.createElement("div");
                                prev.textContent = edge.field + " = " + "null";
                                box.appendChild(prev);
                                continue;
                            } else if (!isNeighbor(edge) || isTree){
                                continue;
                            }else if (boxes.has(edge.to)) {
                                arrow.textContent = "← " + edge.field;
                                leftGap.appendChild(arrow);
                            } else {
                                arrow.textContent = edge.field + " →";
                                rightGap.appendChild(arrow);
                            }
                        }
                    }

                    // Orange = new or changed since the last pause
                    const snapshot = JSON.stringify(node.fields) + edgeList.map(edge => edge.to);
                    if (previous.size > 0 && previous.get(node.id) !== snapshot) {
                        box.style.borderColor = "var(--vscode-charts-orange)";
                        box.style.background = "color-mix(in srgb, var(--vscode-charts-orange) 20%, transparent)";
                    }
                    current.set(node.id, snapshot);
                    leftGap = rightGap;
                }

                // Clear sheet over the page to draw lines on
                const svgNS = "http://www.w3.org/2000/svg";
                const svg = document.createElementNS(svgNS, "svg");
                svg.style.position = "absolute";
                svg.style.left = "0";
                svg.style.top = "0";
                svg.style.overflow = "visible";
                svg.style.pointerEvents = "none";
                canvas.appendChild(svg);
                            
                function drawLines() {
                    svg.innerHTML = '';
                    for(const edge of edges){
                        if(!isTree || !boxes.has(edge.to)){
                            continue;
                        }
                        const parent = boxes.get(edge.from);
                        const child = boxes.get(edge.to);
                        const line = document.createElementNS(svgNS, "line");
                        line.setAttribute("x1", parent.offsetLeft + parent.offsetWidth / 2);
                        line.setAttribute("x2", child.offsetLeft + child.offsetWidth / 2);
                        line.setAttribute("y1", parent.offsetTop + parent.offsetHeight);
                        line.setAttribute("y2", child.offsetTop);
                        line.style.stroke = "var(--vscode-charts-blue)";
                        svg.appendChild(line);
                    }                
                }
                drawLines()
                window.onresize = drawLines;
                document.querySelector("details").ontoggle = drawLines;

                // Say so if a field loops back around
                for(const edge of edges){
                    if (!isLoop(edge) || isNeighbor(edge)) continue;
                    // Middle of a box, measured from the left of the canvas
                    const middle = box => box.offsetLeft + box.offsetWidth / 2 - canvas.offsetLeft;
                    const from = middle(boxes.get(edge.from));
                    const to = middle(boxes.get(edge.to));

                    // A box with no top and round corners looks like a curve
                    const curve = document.createElement("div");
                    curve.style.position = "relative";
                    curve.style.boxSizing = "border-box";
                    curve.style.marginTop = "14px";
                    curve.style.marginLeft = Math.min(from, to) + "px";
                    curve.style.width = Math.abs(from - to) + "px";
                    curve.style.height = "24px";
                    curve.style.border = "2px solid var(--vscode-charts-green)";
                    curve.style.borderTop = "none";
                    curve.style.borderRadius = "0 0 16px 16px";
                    canvas.appendChild(curve);

                    // Arrowhead on the end it points to
                    const head = document.createElement("div");
                    head.textContent = "▲";
                    head.style.position = "absolute";
                    head.style.top = "-12px";
                    head.style.color = "var(--vscode-charts-green)";
                    head.style[to < from ? "left" : "right"] = "-5.5px";
                    curve.appendChild(head);
                    const msg = document.createElement("div");
                    msg.textContent = edge.field + " goes in a circle";
                    msg.style.marginLeft = curve.style.marginLeft;
                    msg.style.width = curve.style.width;
                    msg.style.textAlign = "center";
                    msg.style.fontSize = "11px";
                    canvas.appendChild(msg);
                }
                
                // Say so if there were too many nodes to show
                if (event.data.graph.truncated) {
                    const notice = document.createElement("div");
                    notice.textContent = "Too many nodes to show them all";
                    notice.style.opacity = "0.6";
                    canvas.appendChild(notice);
                }
                // Only compare pauses in the same function
                if (previousFunction === event.data.graph.functionName && !event.data.graph.truncated) {
                    // Nodes from the last pause that we can't reach anymore
                    const gone = previousNodes.filter(n => !current.has(n.id));
                    // Row for nodes we lost
                    const goneRow = document.createElement("div");
                    goneRow.style.display = "flex";
                    goneRow.style.gap = "12px";
                    goneRow.style.marginTop = "16px";
                    canvas.appendChild(goneRow);
                    for (const n of gone) {
                        const box = document.createElement("div");
                        box.style.border = "1px dashed var(--vscode-charts-red)";
                        box.style.borderRadius = "4px";
                        box.style.padding = "8px 12px";
                        box.style.fontFamily = "var(--vscode-editor-font-family)";

                        // Red label
                        const label = document.createElement("div");
                        label.textContent = "no longer reachable";
                        label.style.color = "var(--vscode-charts-red)";;
                        box.appendChild(label);

                        // One line per field
                        for (const [name, value] of Object.entries(n.fields)) {
                            const field = document.createElement("div");
                            field.textContent = name + " = " + value;
                            box.appendChild(field);
                        }

                        goneRow.appendChild(box);
                    }
                }

                // Save for comparing at the next pause
                previous = current;
                previousNodes = nodes;
                previousFunction = event.data.graph.functionName;
            }
        });

        // Tell the extension we're listening
        acquireVsCodeApi().postMessage({ type: "ready" });
    </script>
    </body></html>`;
}
