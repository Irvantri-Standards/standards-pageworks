"""Open filesystem inputs and publish output without following aliases."""

import os
import secrets
import stat
from contextlib import ExitStack, contextmanager
from pathlib import Path

from inspection_core import MAX_BYTES, Failure


def _open_directory(path, *, dir_fd=None):
    return os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=dir_fd)


@contextmanager
def posix_directory(path):
    absolute = Path(os.path.abspath(path))
    fd = _open_directory(absolute.anchor)
    try:
        for part in absolute.parts[1:]:
            child = _open_directory(part, dir_fd=fd)
            os.close(fd)
            fd = child
        yield fd
    finally:
        os.close(fd)


def _windows_lock(path, stack):
    import ctypes
    from ctypes import wintypes

    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    open_file = kernel.CreateFileW
    open_file.argtypes = (wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD, wintypes.LPVOID,
                          wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE)
    open_file.restype = wintypes.HANDLE
    close = kernel.CloseHandle
    close.argtypes = (wintypes.HANDLE,)
    close.restype = wintypes.BOOL
    # OPEN_REPARSE_POINT | BACKUP_SEMANTICS, FILE_SHARE_READ | FILE_SHARE_WRITE.
    # Holding a handle without FILE_SHARE_DELETE protects the checked path.
    handle = open_file(str(path), 0, 3, None, 3, 0x02200000, None)
    if handle == ctypes.c_void_p(-1).value:
        raise ctypes.WinError(ctypes.get_last_error())
    stack.callback(close, handle)
    info = path.lstat()
    if info.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        raise OSError("Reparse point")
    return info


@contextmanager
def windows_directory(path):
    absolute = Path(os.path.abspath(path))
    if absolute.drive.startswith("\\\\") or not absolute.drive:
        raise OSError("Unsupported local path")
    current = Path(absolute.anchor)
    with ExitStack() as stack:
        for part in ("", *absolute.parts[1:]):
            if part:
                current = current / part
            if not stat.S_ISDIR(_windows_lock(current, stack).st_mode):
                raise NotADirectoryError
        yield current


def material_bytes(path):
    absolute = Path(os.path.abspath(path))
    if os.name == "nt":
        with windows_directory(absolute.parent), ExitStack() as stack:
            if not stat.S_ISREG(_windows_lock(absolute, stack).st_mode):
                raise OSError("Not a regular file")
            with absolute.open("rb") as stream:
                return bounded_read(stream)
    with posix_directory(absolute.parent) as directory:
        handle = os.open(absolute.name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
        with os.fdopen(handle, "rb") as stream:
            return bounded_read(stream)


def bounded_read(stream):
    if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
        raise OSError("Not a regular file")
    data = stream.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise Failure("LIMIT")
    return data


def _finish(stream, data):
    stream.write(data)
    stream.flush()
    os.fsync(stream.fileno())


def publish(path, data):
    name = ".inspection-" + secrets.token_hex(16)
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_BINARY", 0)
    if os.name == "nt":
        with windows_directory(path.parent) as parent, ExitStack() as stack:
            temporary = parent / name
            fd = os.open(temporary, flags, 0o600)
            try:
                with os.fdopen(fd, "wb") as stream:
                    _windows_lock(temporary, stack)
                    _finish(stream, data)
                    os.link(temporary, path)
            finally:
                stack.close()
                temporary.unlink()
        return
    with posix_directory(path.parent) as parent:
        os.mkdir(name, 0o700, dir_fd=parent)
        temporary = _open_directory(name, dir_fd=parent)
        try:
            fd = os.open("view", flags, 0o600, dir_fd=temporary)
            try:
                with os.fdopen(fd, "wb") as stream:
                    _finish(stream, data)
                    os.link("view", path.name, src_dir_fd=temporary, dst_dir_fd=parent,
                            follow_symlinks=False)
            finally:
                os.unlink("view", dir_fd=temporary)
        finally:
            os.close(temporary)
            os.rmdir(name, dir_fd=parent)
