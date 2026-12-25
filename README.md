# MemoryMap

🚧 **Work in progress.** Not on the VS Code Marketplace yet, but you can run it from source.

MemoryMap is a VS Code extension that draws your C++ data structures while you debug. Structs become boxes, pointers become labeled arrows, and the picture updates every time you step.

<!-- Demo GIF goes here -->

## Why

Pointer bugs are hard to see. A debugger shows you addresses like `0x1005dde40` and leaves you to draw the boxes and arrows on paper. MemoryMap draws them for you, from your program's real memory, with nothing to add to your code.

It's built with University of Michigan EECS 280 and 281 students in mind.

## Features

- **Singly and doubly linked lists**, drawn in order with `next` and `prev` stacked between nodes
- **Variable tags** that show which of your pointers point to each node
- **Change highlighting:** nodes that are new or changed since the last step turn orange
- **Null pointers** shown inside the node
- **Unreadable memory** outlined in red
- **Theme colors** that match your VS Code theme

## Try it

You'll need a Mac, [Node.js](https://nodejs.org), an up-to-date VS Code (1.150 or newer), and two VS Code extensions: [CodeLLDB](https://marketplace.visualstudio.com/items?itemName=vadimcn.vscode-lldb) and [esbuild Problem Matchers](https://marketplace.visualstudio.com/items?itemName=connor4312.esbuild-problem-matchers).

1. Get the code and build a sample program:
   ```
   git clone https://github.com/ninamclark/MemoryMap.git
   cd MemoryMap
   npm install
   clang++ -std=c++17 -g samples/doubly_linked.cpp -o samples/doubly_linked
   ```
2. Open the `MemoryMap` folder in VS Code and choose **Run → Start Debugging**. A second VS Code window opens with the extension loaded.
3. In that second window, open the `samples` folder and set a breakpoint in `doubly_linked.cpp`.
4. Open the Command Palette and run **MemoryMap: Show Panel**.
5. Start debugging, then step through the program and watch the list change.

To try another sample, build it the same way and change `program` in `samples/.vscode/launch.json`.

## How it works

1. **Listen.** A debug adapter tracker notices each time the debugger pauses.
2. **Read.** MemoryMap asks the debugger for the current function's local variables.
3. **Build.** `buildGraph` follows the pointers with a breadth-first search. Nodes are keyed by memory address, so each one is only visited once, even in a circular list.
4. **Draw.** The graph is sent to a webview panel, which lays it out and compares it with the last pause to find what changed.

| Path | What it does |
| --- | --- |
| `src/debug/tracker.ts` | Watches the debugger and reads variables |
| `src/graph/` | Turns variables into a graph of nodes and pointers |
| `src/panel/panel.ts` | Draws the graph |
| `samples/` | Small C++ programs to try it on |

Built with TypeScript, the VS Code Extension API and the Debug Adapter Protocol.

## Current limits

- Only tested with CodeLLDB on macOS
- Everything is drawn in one row, so trees and other branching structures aren't laid out properly yet
- Standard library containers like `std::vector` and `std::list` aren't drawn
- Stops at 200 nodes and tells you when it does

## Coming next

- Testing on real course projects
- VS Code Marketplace release
- Proper layouts for trees and cycles
- Warnings for nodes that become unreachable