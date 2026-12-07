"""
test_chatbot.py - Automated tests for AuraMind backend engine & security.
"""

import unittest
from server import (
    DEFAULT_KB,
    hash_pin,
    verify_pin,
    safe_eval_math,
    match_kb,
    generate_server_reply,
)


class TestAuraMindBackend(unittest.TestCase):
    def test_pin_hashing_and_verification(self):
        stored = hash_pin("9876")
        self.assertTrue(verify_pin("9876", stored))
        self.assertFalse(verify_pin("1234", stored))
        self.assertFalse(verify_pin("9876", {}))

    def test_safe_math_evaluator(self):
        self.assertEqual(safe_eval_math("calculate (45 * 12) + sqrt(144)"), 552)
        self.assertEqual(safe_eval_math("2^5"), 32)
        self.assertAlmostEqual(safe_eval_math("round(pi * 2)"), 6)
        self.assertEqual(safe_eval_math("10 / 0"), "Division by zero is undefined.")

    def test_math_evaluator_blocks_code_injection(self):
        # Ensure arbitrary python expressions or imports are rejected
        self.assertIsNone(safe_eval_math("__import__('os').system('echo pwn')"))
        self.assertIsNone(safe_eval_math("open('secret.txt').read()"))
        # Plain single numbers shouldn't trigger calculator
        self.assertIsNone(safe_eval_math("2026"))

    def test_knowledge_base_matching(self):
        hit = match_kb("Who is Naresh Behra?", DEFAULT_KB)
        self.assertIsNotNone(hit)
        self.assertIn("Naresh Behra", hit["answer"])

        miss = match_kb("completely unrelated random gibberish xyz", DEFAULT_KB)
        self.assertIsNone(miss)

    def test_server_reply_routing(self):
        cfg = {"kb": DEFAULT_KB, "allowWeatherLookup": False}
        kb_res = generate_server_reply("What projects has Naresh built?", cfg)
        self.assertIn("WeatherNow", kb_res["reply"])

        math_res = generate_server_reply("calculate 15 * 4", cfg)
        self.assertIn("60", math_res["reply"])

        chat_res = generate_server_reply("hey how r u", cfg)
        self.assertIn("doing great", chat_res["reply"].lower())


if __name__ == "__main__":
    unittest.main()
