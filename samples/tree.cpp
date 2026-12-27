//Make a tree
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
};

int main() {
    TreeNode* head = new TreeNode{4, nullptr};
    head->left = new TreeNode{2, nullptr};
    head->right = new TreeNode{6, nullptr};
    head->left->left = new TreeNode{1, nullptr};
    head->left->right = new TreeNode{3, nullptr};
    head->right->left = new TreeNode{5, nullptr};
    head->right->right = new TreeNode{7, nullptr};
    return 0;
}