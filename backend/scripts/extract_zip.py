"""Extrae un ZIP a un directorio. Uso: python extract_zip.py <zip> <destino>."""
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as archive:
    archive.extractall(sys.argv[2])
