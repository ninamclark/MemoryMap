// Makes a circular list: the last node points back to the first
struct Node {
    int val;
    Node* next;
};

int main() {
    // Build 1 -> 2 -> 3
    Node* head = new Node{1, nullptr};
    head->next = new Node{2, nullptr};
    head->next->next = new Node{3, nullptr};

    // Circle
    head->next->next->next = head;

    return 0;
}