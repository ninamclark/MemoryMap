// One variable as the debugger reports it (one row in the Variables pane).
export type Variable = {
    name: string,
    value: string,
    type: string,
    variablesReference: number,
    memoryReference?: string;
};


// Asks for a variable's children by its variablesReference.
export type Fetch = (a: number) => Promise<Variable[]>;

// Graph node structure
export type GraphNode = {
    id: string,
    type: string,
    fields: Record<string, string>,
    status: "ok" | "invalid"
};

// One pointer field
export type GraphEdge = {
    from: string,
    field: string,
    to: string | null   // id it points to, or null for nullptr
};

// One local that points into the graph
export type Root = {
    name: string,
    to: string | null   // id it points to, or null for nullptr
}

// Everything to draw.
export type Graph = {
    nodes: GraphNode[],
    edges: GraphEdge[],
    roots: Root[],
    values: {name: string, value: string}[],
    truncated: boolean,
    functionName?: string   // function we're paused in
}