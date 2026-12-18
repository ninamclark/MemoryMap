import { isPointer, pointerTarget, normalizeAddress, isStruct, pointeeType} from "./helpers";
import type { Variable, Graph, GraphEdge, GraphNode, Root, Fetch } from "./types";

export async function buildGraph(locals: Variable[], fetch: Fetch, maxNodes = 200): Promise<Graph>{
    let graph: Graph = {
        nodes: [],
        edges: [],
        roots: [],
        values: [],
        truncated: false
    }
    for(const v of locals){
        let name = v.name;
        if(isPointer(v)){
            let address = pointerTarget(v.value)
            let to: string | null = null;
            if(address){
                to = normalizeAddress(address);
            }
            let obj = {name, to};
            graph.roots.push(obj);
            if(to !== null){
                const kids = await fetch(v.variablesReference);
                let node: GraphNode = {
                    id: to,
                    type: pointeeType(v.type),
                    fields: {},
                    status: "ok"
                }
                for(const kid of kids){
                    if(isPointer(kid)){
                        let kidAddr = pointerTarget(kid.value);
                        let addy: string | null = null;
                        if(kidAddr){
                            addy = normalizeAddress(kidAddr);
                        }
                        graph.edges.push({from: node.id, field: kid.name, to: addy})
                    }else{
                        node.fields[kid.name] = kid.value
                    }
                }
                graph.nodes.push(node)
            }
        } else if(isStruct(v)){
            continue;
        }
        else{
            let value = v.value;
            graph.values.push({name, value});
        }
    }
    return graph;
}