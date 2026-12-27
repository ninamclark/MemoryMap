import { isPointer, pointerTarget, normalizeAddress, isStruct, pointeeType} from "./helpers";
import type { Variable, Graph, GraphEdge, GraphNode, Root, Fetch } from "./types";

type QueueItem = { id: string, ref: number, type: string };


async function expandNode(id: string, ref: number, type: string, fetch: Fetch, graph: Graph, queue: QueueItem[]): Promise<GraphNode>{
    let kids: Variable[];
    try {
        kids = await fetch(ref);
    } catch {
        let newnode: GraphNode = {
            id: id,
            type: type,
            fields: {},
            status: "invalid"
        };
        return newnode;
    }
    // Make an empty node for the struct
    let node: GraphNode = {
        id: id,
        type: type,
        fields: {},
        status: "ok"
    };
    // Go through each field of the struct
    for(const kid of kids){
        // If the field is a pointer, add an edge
        if(isPointer(kid)){
            let kidAddr = pointerTarget(kid);
            let addy: string | null = null;
            if(kidAddr){
                addy = normalizeAddress(kidAddr);
            }
            graph.edges.push({from: node.id, field: kid.name, to: addy});
            if(addy !== null){
                queue.push({ id: addy, ref: kid.variablesReference, type: pointeeType(kid.type) });
            }
        }else{
            node.fields[kid.name] = kid.value;
        }
    }
    // Return the finished node.
    return node;
}

export async function buildGraph(locals: Variable[], fetch: Fetch, maxNodes = 200): Promise<Graph>{
    // Start an empty graph
    let graph: Graph = {
        nodes: [],
        edges: [],
        roots: [],
        values: [],
        truncated: false
    };
    const queue: QueueItem[] = [];
    const nodesMap = new Map<string, GraphNode>();
    // Go through each local variable
    for(const v of locals){
        let name = v.name;
        if(isPointer(v)){
            // Get the address it points to or null
            let address = pointerTarget(v);
            let to: string | null = null;
            // If there is an address, normalize it
            if(address){
                to = normalizeAddress(address);
            }
            let obj = {name, to};
            graph.roots.push(obj);
            // If it isn't null, build the node it points to
            if(to !== null){
                queue.push({ id: to, ref: v.variablesReference, type: pointeeType(v.type) });
            }
        // If the local is a struct, make a node for it with a made-up id.
        } else if(isStruct(v)){
            let to = "local:" + name;
            graph.roots.push({name, to});
            queue.push({ id: to, ref: v.variablesReference, type: v.type });
        }
        else{
            let value = v.value;
            graph.values.push({name, value});
        }
    }
    // Visit nodes in BFS order until the queue is empty
    while(queue.length > 0){
        const item = queue.shift()!;
        // If we already built this node, skip it (handles cycles and shared nodes)
        if(nodesMap.has(item.id)){
            continue;
        }
        if(nodesMap.size >= maxNodes){
            graph.truncated = true;
            break;
        }
        // Build the node and queue up whatever it points to
        const node = await expandNode(item.id, item.ref, item.type, fetch, graph, queue);
        nodesMap.set(item.id, node);
        
    }
    for (const node of nodesMap.values()) {
        graph.nodes.push(node);
    }
    return graph;
}

