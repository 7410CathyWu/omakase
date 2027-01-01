import unittest
from src.rich_text_safety import sanitize_writing_state

class EditorTest(unittest.TestCase):
    def test_preserve_formatting_and_leave_original_alone(self):
        original = {"writingDraftHtml": {"a": "<strong>First</strong><script>ignored</script>"}}
        saved = sanitize_writing_state(original)
        self.assertEqual(saved["writingDraftHtml"]["a"], "<strong>First</strong>")
        self.assertIn("ignored", original["writingDraftHtml"]["a"])
