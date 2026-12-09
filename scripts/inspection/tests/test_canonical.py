import subprocess
import unittest

from test_structural import frozen

from inspection_core import (
    MAX_BYTES, Failure, canonical, check_local_refs, digest, ledger_digest, runtime, strict_json,
    time_key,
)


NODE = r"""
const data = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
function scalarOrder(a, b) {
    const left = Array.from(a, c => c.codePointAt(0));
    const right = Array.from(b, c => c.codePointAt(0));
    for (let i = 0; i < Math.min(left.length, right.length); i++) {
        if (left[i] !== right[i]) return left[i] - right[i];
    }
    return left.length - right.length;
}
function encode(x) {
    if (Array.isArray(x)) return '[' + x.map(encode).join(',') + ']';
    if (x !== null && typeof x === 'object') {
        return '{' + Object.keys(x).sort(scalarOrder).map(k =>
            JSON.stringify(k) + ':' + encode(x[k])).join(',') + '}';
    }
    return JSON.stringify(x);
}
const result = encode(data);
process.stdout.write(result + '\n' + require('node:crypto').createHash('sha256').update(result).digest('hex'));
"""


class Canonical(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()

    def test_sv08_c208_cross_runtime_order_escaping_and_measurements(self):
        node = subprocess.check_output(["node", "--version"]).strip()
        self.assertEqual(node, b"v26.14.0", "Approved Node runtime is required")
        vectors = [
            {"😀": "astral", "\ue000": "private", "2": "two", "10": "ten"},
            {"value": "é", "different": "e\u0301"},
            {"escape": '"\\/\b\f\n\r\t\0\x1f'},
            {"strings": ["9007199254740992", "1.005 V", "0.0"]},
            {"ints": [-9007199254740991, 0, 9007199254740991]},
            [True, None, False, {"a": {"x": "\u2028\u2029"}, "A": []}],
            {"preserved": ["a", "b"], "empty": {}},
        ]
        for value in vectors:
            with self.subTest(value=value):
                data = canonical(value)
                result = subprocess.check_output(["node", "-e", NODE], input=data)
                self.assertEqual(result, data + b"\n" + digest(value).encode("ascii"))
        self.assertEqual(digest({"a": 1, "z": 2}), digest({"z": 2, "a": 1}))
        self.assertNotEqual(digest([1, 2]), digest([2, 1]))

    def test_sv08_c209_strict_json_rejections(self):
        for data in (b'{"a":0,"a":1}', b'{"a":0,"\\u0061":1}', b"-0", b"1.0", b"1e0",
                     b"9007199254740992", b"-9007199254740992", b'"\\ud800"', b'{"\\udfff":0}',
                     b"NaN", b"Infinity", b"\xef\xbb\xbf{}", b'"\xff"', b"{}\n[]",
                     b"[" * 65 + b"0" + b"]" * 65, b'{"attempts":[' + b"0," * 10000 + b"0]}",
                     b'{"rows":[' + b"0," * 100000 + b"0]}"):
            with self.subTest(data=data[:30]), self.assertRaises(Failure):
                strict_json(data)
        self.assertEqual(strict_json(b'"\\ud83d\\ude00"'), "😀")

    def test_sv08_only_final_self_field_removed(self):
        run = frozen(True)
        run["finalization"] = {"ledgerDigest": "a" * 64, "rationale": "synthetic"}
        expected = ledger_digest(run)
        run["finalization"]["ledgerDigest"] = "b" * 64
        self.assertEqual(expected, ledger_digest(run))
        self.assertNotEqual(expected, digest(run))
        run["finalization"]["rationale"] = "changed"
        self.assertNotEqual(expected, ledger_digest(run))

    def test_parser_size_and_calendar_boundaries(self):
        for raw in (b" " * (MAX_BYTES + 1), b"[" + b"0," * 1_000_000 + b"0]"):
            with self.assertRaises(Failure) as raised:
                strict_json(raw)
            self.assertEqual(raised.exception.rule, "LIMIT")
        self.assertEqual(time_key("2024-02-29T00:00:00+03:30"),
                         time_key("2024-02-28T20:30:00Z"))
        self.assertLess(time_key("2024-02-29T00:00:00.0000001Z"),
                        time_key("2024-02-29T00:00:00.0000002Z"))
        for stamp in ("2026-02-29T00:00:00Z", "2024-02-29T00:00:00+00:60"):
            with self.assertRaises(ValueError):
                time_key(stamp)

    def test_remote_schema_resolution_rejected(self):
        with self.assertRaises(Failure) as raised:
            check_local_refs({"$defs": {"bad": {"$ref": "https://example.invalid/schema"}}})
        self.assertEqual(raised.exception.code, 4)
