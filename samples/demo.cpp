struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
};

int main() {
    TreeNode* root = new TreeNode{4, nullptr, nullptr};
    root->left = new TreeNode{2, nullptr, nullptr};
    root->right = new TreeNode{6, nullptr, nullptr};
    root->left->left = new TreeNode{1, nullptr, nullptr};
    root->left->right = new TreeNode{3, nullptr, nullptr};
    root->right = nullptr;  // oops, we lost 6!
    return 0;
}
