#!/usr/bin/env python3
"""Tests autonomes du traitement documentaire, sans réseau."""
import hashlib
import importlib.util
import tempfile
import unittest
from pathlib import Path
from PIL import Image

spec = importlib.util.spec_from_file_location("photo_web", Path(__file__).with_name("phototheque-web.py"))
photo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(photo)

class PhotoTest(unittest.TestCase):
    def test_variants_integrity(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            original = root / "portrait.jpg"
            im = Image.new("RGB", (960, 1280), "gray")
            exif = Image.Exif()
            exif[274] = 6
            im.save(original, exif=exif)
            sha = hashlib.sha256(original.read_bytes()).hexdigest()
            row = {"path": original.name, "bytes": original.stat().st_size, "sha256": sha}
            self.assertEqual(photo.verified_original(root, row), original.resolve())
            self.assertEqual(photo.variants(original, "photo-test", root / "out"), [640, 1280])
            with Image.open(root / "out/photo-test-w1280.webp") as result:
                self.assertEqual(result.size, (1280, 960))
                self.assertFalse(result.getexif())
            self.assertEqual(hashlib.sha256(original.read_bytes()).hexdigest(), sha)
            row["sha256"] = "0" * 64
            with self.assertRaises(ValueError):
                photo.verified_original(root, row)

    def test_no_upscale(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            original = root / "small.jpg"
            Image.new("RGB", (400, 300)).save(original)
            self.assertEqual(photo.variants(original, "small", root / "out"), [400])
            self.assertEqual(len(list((root / "out").glob("*.webp"))), 1)

if __name__ == "__main__":
    unittest.main()
