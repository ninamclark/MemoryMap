import type { Variable } from "./types";

// True if v is a pointer to follow, ignoring chars
export function isPointer(v: Variable): boolean {
    const type = v.type.trim();
    if(type.includes("char ") || type.includes("char*") || type.includes("string")){
        return false;
    }
    if(type.endsWith("*") && !type.endsWith("**")){
        return true;
    }
    return false;
}

// Address a pointer value points to, or null for nullptr/0x0.
export function pointerTarget(v: Variable): string | null {
    // No children means nothing to follow (e.g. nullptr)
    if (v.variablesReference === 0) {
        return null;
    }
    // If memoryreference exists, use it, if not use the 0x data
    const addr = v.memoryReference ?? v.value.match(/0x[0-9a-fA-F]+/)?.[0];
    if (!addr || /^0x0+$/.test(addr)) {
        return null;
    }
    return addr;
}

// Type a pointer points to: "Node *" -> "Node".
export function pointeeType(type: string): string {
    let t = type.slice(0, -1).trim().replace(/^const\s+/, "");
    return t;
}

// One standard form per address, so 0x00001000 and 0x1000 match.
export function normalizeAddress(addr: string): string {
   let address = addr.toLowerCase();
   address = address.replace(/^0x0+/, "0x");
   if(address === "0x"){
    return "0x0";
   } else{
    return address;
   }
}

// True if v is a struct held by value (has children, not a pointer or string).
export function isStruct(v: Variable): boolean {
    const kids = v.variablesReference;
    if(kids>0 && !isPointer(v)){
        if(v.type.includes("std::") || v.type.endsWith("*")){
            return false;
        } else{
            return true;
        }
    }
    return false;
}