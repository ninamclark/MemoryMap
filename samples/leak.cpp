// Leaks a whole list by losing the only pointer to it
struct Node {
    int val;
    Node* next;
};

int main() {
    // Build 1 -> 2 -> 3
    Node* head = new Node{1, nullptr};
    head->next = new Node{2, nullptr};
    head->next->next = new Node{3, nullptr};

    // Oops: nothing points to the list anymore
    head = nullptr;

    return 0;
}