struct Node {
    int val;
    Node* next;
};

int main() {
    Node* head = new Node{1, nullptr};
    Node* curr = head;
    curr->next = new Node{2, nullptr};   // add 2
    curr = curr->next;
    curr->next = new Node{3, nullptr};   // add 3
    head = new Node{0, head};            // insert 0 at the front
    return 0;
}