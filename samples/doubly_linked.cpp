struct Node {
    int val;
    Node* next;
    Node* prev;
};

int main() {
    Node* head = new Node{1, nullptr, nullptr};
    Node* middle = new Node{2, nullptr, nullptr};
    Node* tail = new Node{3, nullptr, nullptr};
    head->next = middle;
    middle->prev = head;
    middle->next = tail;
    tail->prev = middle;
    head = new Node{0, head};            // insert 0 at the front
    head->next->prev = head;
    return 0;
}