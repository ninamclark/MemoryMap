# MemoryMap: C++ Memory Visualizer

**See your linked lists and trees while you debug them.**

MemoryMap is a VS Code extension that draws your C++ data structures from your program's real memory. Structs become boxes, pointers become arrows, and the picture updates every time you step. There's nothing to add to your code.

![A tree being drawn step by step, then a lost node turning red](media/demo.gif)

## Why I made it

Pointer bugs are hard to see. A debugger gives you addresses like `0x1005dde40` and leaves you to draw the boxes and arrows on paper. I'm a computer science student at the University of Michigan, and I wanted something that would draw them for me. It's made with data structures classes like EECS 280 and 281 in mind.

## What it draws

- **Linked lists:** singly linked, doubly linked and circular
- **Trees:** parents on top, children below, with left and right labeled
- **Your variables:** green tags show which pointers point to each node
- **Changes:** nodes that are new or different since your last step turn orange
- **Lost nodes:** when nothing points to a node anymore, it shows up in red as "no longer reachable." If you didn't delete it, that's a memory leak!
- **Unreadable memory:** outlined in red

The colors match your VS Code theme.

## Get started

You'll need the [CodeLLDB](https://marketplace.visualstudio.com/items?itemName=vadimcn.vscode-lldb) extension to debug C++.

1. Install MemoryMap from the Extensions tab in VS Code.
2. Compile your program with debug info, using the `-g` flag: `clang++ -std=c++17 -g main.cpp -o main`
3. Set a breakpoint and start debugging with CodeLLDB.
4. Open the Command Palette (`Cmd+Shift+P`) and run **MemoryMap: Show Panel**.
5. Step through your code and watch the picture change.

Don't have a program handy? Try one from the [samples folder](https://github.com/ninamclark/MemoryMap/tree/main/samples).

## How it works

1. **Listen:** MemoryMap notices each time the debugger pauses.
2. **Read:** it asks the debugger for the current function's local variables.
3. **Build:** it follows the pointers with a breadth-first search. Nodes are tracked by memory address, so each one is only visited once, even in a circular list.
4. **Draw:** it lays the nodes out in a panel and compares them with the last pause to find what changed.

Built with TypeScript, the VS Code Extension API and the Debug Adapter Protocol.

## Good to know

- Only tested with CodeLLDB on macOS so far
- Standard library containers like `std::vector` and `std::list` aren't drawn yet
- Trees whose nodes also point back to their parent are drawn in one row
- It draws up to 200 nodes and tells you if there are more

## Coming next

- `std::vector` and `std::list`
- Windows and Linux testing
- Animations between steps

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/ninamclark/MemoryMap/issues). I'd love to hear what you're using it for!

## License

[MIT](https://github.com/ninamclark/MemoryMap/blob/main/LICENSE)
