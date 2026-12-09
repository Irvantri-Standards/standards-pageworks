"""Read supplied loose Git objects directly, with bounded decompression."""

import hashlib
import re
import zlib
from pathlib import Path

from inspection_core import MAX_BYTES, MAX_ENTRIES, Failure
from local_files import material_bytes

HEX = re.compile(r"[0-9a-f]+")


class Objects:
    def __init__(self, root, commit):
        self.root = Path(root)
        self.commit = commit
        self.algorithm = "sha1" if len(commit) == 40 else "sha256"

    def read(self, object_id, required_kind):
        if len(object_id) != len(self.commit) or not HEX.fullmatch(object_id):
            raise Failure("IDENTITY")
        try:
            encoded = material_bytes(self.root / object_id[:2] / object_id[2:])
        except (FileNotFoundError, PermissionError):
            raise Failure("IDENTITY", 3) from None
        except OSError:
            raise Failure("IDENTITY") from None
        try:
            inflater = zlib.decompressobj()
            object_bytes = inflater.decompress(encoded, MAX_BYTES + 257)
            if len(object_bytes) > MAX_BYTES + 256 or inflater.unconsumed_tail:
                raise Failure("LIMIT")
            if not inflater.eof or inflater.unused_data:
                raise Failure("IDENTITY")
        except zlib.error:
            raise Failure("IDENTITY") from None
        if hashlib.new(self.algorithm, object_bytes).hexdigest() != object_id:
            raise Failure("IDENTITY")
        header, separator, data = object_bytes.partition(b"\0")
        expected = f"{required_kind} {len(data)}".encode("ascii")
        if not separator or header != expected:
            raise Failure("IDENTITY")
        if len(data) > MAX_BYTES:
            raise Failure("LIMIT")
        return data

    def root_tree(self):
        commit = self.read(self.commit, "commit")
        first = commit.split(b"\n", 1)[0]
        if not first.startswith(b"tree "):
            raise Failure("IDENTITY")
        try:
            return first[5:].decode("ascii")
        except UnicodeError:
            raise Failure("IDENTITY") from None

    def children(self, key):
        data = self.read(key, "tree")
        offset = 0
        width = len(self.commit) // 2
        result = {}
        while offset < len(data):
            space = data.find(b" ", offset)
            end = data.find(b"\0", space + 1) if space >= 0 else -1
            if space < 0 or end < 0 or end + width + 1 > len(data):
                raise Failure("IDENTITY")
            mode = data[offset:space]
            name = data[space + 1:end]
            if (name in (b"", b".", b"..") or b"/" in name or name in result
                    or mode not in (b"40000", b"100644", b"100755", b"120000", b"160000")):
                raise Failure("IDENTITY")
            result[name] = (mode, data[end + 1:end + 1 + width].hex())
            if len(result) > MAX_ENTRIES:
                raise Failure("LIMIT")
            offset = end + 1 + width
        return result

    def file(self, parts):
        key = self.root_tree()
        for index, part in enumerate(parts):
            entry = self.children(key).get(part.encode("utf-8"))
            if entry is None:
                raise Failure("IDENTITY")
            mode, key = entry
            if index + 1 < len(parts) and mode != b"40000":
                raise Failure("IDENTITY")
        if mode not in (b"100644", b"100755"):
            raise Failure("IDENTITY")
        return self.read(key, "blob")

    def paths(self):
        result = set()
        pending = [(b"", self.root_tree(), 0)]
        visited = 0
        while pending:
            prefix, key, depth = pending.pop()
            if depth > 64:
                raise Failure("LIMIT")
            for name, (mode, child) in self.children(key).items():
                visited += 1
                if visited > MAX_ENTRIES:
                    raise Failure("LIMIT")
                path = prefix + name
                if mode == b"40000":
                    pending.append((path + b"/", child, depth + 1))
                else:
                    try:
                        result.add(path.decode("utf-8"))
                    except UnicodeError:
                        raise Failure("IDENTITY") from None
        return result
