import type { Variable } from "./types";

// True if v is a pointer to follow, ignoring chars
export function isPointer(v: Variable): boolean {
    const type = v.type.trim()
    if(type.includes("char ") || type.includes("char*") || type.includes("string")){
        return false;
    }
    if(type.endsWith("*") && !type.endsWith("**")){
        return true;
    }
    return false;
}

// Address a pointer value points to, or null for nullptr/0x0.
export function pointerTarget(value: string): string | null {
    // Searches for the address, "0x..." and stops at the space
    const match = value.match(/0x[0-9a-fA-F]+/);
    // If there was no address found, (e.g. nullptr), return null
    if (match === null) {
        return null;
    }
    // Extracts address
    const addr = match[0];
    // If all zeros (in the case of a null pointer), return null
    if (/^0x0+$/.test(addr)) {
        return null;
    }
    // Otherwise return the address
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
   address = address.replace(/^0x0+/, "0x")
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