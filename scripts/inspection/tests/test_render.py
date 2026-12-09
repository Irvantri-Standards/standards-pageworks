import os
import tempfile
import unittest
from pathlib import Path

from fixtures import Synthetic
from inspection_core import Failure, runtime, sha
from render import COLUMNS, metrics, plain, project, ratio, write_new
from validate import check


class Rendering(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()

    def test_sv09_c213_exact_ratios_and_zero_strata(self):
        rows = [{"disposition": result} for result in
                ("Pass", "Pass", "Fail", "Blocked", "Pending", "Pending", "N/A", "N/A")]
        self.assertEqual(metrics(rows), (2, 1, 1, 2, 2, 8, 6, "3/6=50.0%", "2/3=66.7%",
                                         "3/6=50.0%", "2/8=25.0%"))
        self.assertEqual(metrics([])[7:], ("N/A (0/0)",) * 4)
        self.assertEqual(metrics([{"disposition": "N/A"}])[7:],
                         ("N/A (0/0)", "N/A (0/0)", "N/A (0/0)", "1/1=100.0%"))
        self.assertEqual(metrics([{"disposition": "Pending"}])[7:],
                         ("0/1=0.0%", "N/A (0/0)", "1/1=100.0%", "0/1=0.0%"))
        self.assertEqual(ratio(1, 16), "1/16=6.3%")

    def test_sv10_c215_escapes_and_redacts(self):
        output = plain('<b> & ` | (x) [a]\n\x1b[31m')
        self.assertEqual(output, "&#60;b&#62; &#38; &#96; &#124; &#40;x&#41; &#91;a&#93;&#10;&#65533;&#91;31m")
        self.assertEqual(plain("https://example.invalid/?secret=synthetic"), "Redacted")

    def test_sv10_c215_projection_is_stable_and_input_is_immutable(self):
        if os.name != "nt" and not hasattr(os, "O_NOFOLLOW"):
            self.skipTest("Descriptor-relative no-follow operations unavailable")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            bundle = Synthetic(root)
            bundle.execute()
            bundle.finalize()
            inputs = bundle.write("finalized")
            saved = inputs.ledger.read_bytes()
            first, model = check(inputs)
            self.assertEqual(first.code, 0, first.document())
            view = project(model)
            second, repeated = check(inputs)
            self.assertEqual(second.code, 0, second.document())
            self.assertEqual(view, project(repeated))
            self.assertEqual(sha(view), sha(project(repeated)))
            self.assertEqual(len(COLUMNS), 18)
            table_line = "| " + " | ".join(COLUMNS) + " |"
            self.assertIn(table_line.encode(), view)
            self.assertTrue(view.endswith(b"\n"))
            self.assertFalse(view.endswith(b"\n\n"))
            self.assertNotIn(b"\r", view)
            self.assertNotIn(b"evidence.data", view)
            result = root / "view.md"
            write_new(result, view, inputs, model.resolver)
            self.assertEqual(view, result.read_bytes())
            with self.assertRaises(Failure):
                write_new(inputs.ledger, view, inputs, model.resolver)
            alias = root / "alias"
            alias.symlink_to(inputs.ledger)
            with self.assertRaises(OSError):
                write_new(alias, view, inputs, model.resolver)
            self.assertEqual(inputs.ledger.read_bytes(), saved)

    def test_frozen_failure_has_no_success_projection(self):
        if os.name != "nt" and not hasattr(os, "O_NOFOLLOW"):
            self.skipTest("Descriptor-relative no-follow operations unavailable")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            bundle = Synthetic(root)
            bundle.execute()
            bundle.finalize()
            config = bundle.write("finalized")

            from render import main
            from unittest.mock import patch

            out = root / "view.md"
            argv = ["--mode", "finalized", "--output", str(out)]
            for name in ("schema", "catalog", "ledger", "root", "resolver", "trust", "trust_sha256"):
                argv.extend(("--" + name.replace("_", "-"), str(getattr(config, name))))
            (root / "evidence.data").unlink()
            with tempfile.TemporaryFile() as diagnostics, patch("render.sys.stderr") as stderr:
                stderr.buffer = diagnostics
                self.assertEqual(main(argv), 3)
            self.assertFalse(out.exists())
