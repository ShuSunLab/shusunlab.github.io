"""Explore a MiSAIL recording or try the channel equation. Python 3.10+, standard library.

python MiSAIL-start.py sea0__rain_l2__night_buoy_uav.zip
python MiSAIL-start.py --demo
python MiSAIL-start.py --paths paths.csv > response.csv

For --paths, prepare a CSV for one frame, link, carrier and antenna pair.
Use columns real,imag,delay_s. This is an example interchange format, not
a native dataset schema. Gains include carrier phase. Delays are absolute.
The example grid has 800 offsets at 0.5 MHz spacing in a 400 MHz band.
"""
import argparse
from collections import Counter
import cmath
import csv
from pathlib import Path
import sys
import tarfile
import zipfile


def members(path):
    """List files without writing or opening individual members."""
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            for item in archive.infolist():
                if not item.is_dir():
                    yield item.filename
    else:
        with tarfile.open(path, "r|*") as archive:
            for item in archive:
                if item.isfile():
                    yield item.name


def inventory(path):
    counts = Counter()
    for index, name in enumerate(members(path)):
        counts[Path(name).suffix.lower() or "(no extension)"] += 1
        if index < 10:
            print(ascii(name))
    total = sum(counts.values())
    print(f"{total} {'file' if total == 1 else 'files'} in {path.name}")
    for suffix, count in counts.most_common():
        print(f"{ascii(suffix):18} {count:>8}")


def response(paths, offset_hz):
    """Equation 2. The argument is an offset from the carrier in Hz."""
    return sum((gain * cmath.exp(-2j * cmath.pi * offset_hz * delay_s)
                for gain, delay_s in paths), 0j)


def spectrum(paths):
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["offset_hz", "real", "imag", "magnitude"])
    for k in range(-400, 400):
        offset = k * 500_000
        value = response(paths, offset)
        writer.writerow([offset, value.real, value.imag, abs(value)])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options = parser.add_mutually_exclusive_group(required=True)
    options.add_argument("archive", nargs="?", type=Path, help="A local ZIP or TAR recording")
    options.add_argument("--paths", type=Path, help="A prepared CSV of complex gains and delays")
    options.add_argument("--demo", action="store_true", help="Run a synthetic two-path example")
    args = parser.parse_args()
    try:
        if args.archive:
            inventory(args.archive)
        elif args.demo:
            print("Synthetic example only. These paths are not MiSAIL observations.", file=sys.stderr)
            spectrum([(1 + 0j, 5e-7), (-0.9 + 0j, 5.5e-7)])
        else:
            with args.paths.open(encoding="utf-8-sig", newline="") as f:
                paths = [(complex(float(r["real"]), float(r["imag"])), float(r["delay_s"]))
                         for r in csv.DictReader(f)]
            if not paths:
                parser.error("Supply at least one path.")
            spectrum(paths)
    except (OSError, KeyError, ValueError, csv.Error, zipfile.BadZipFile, tarfile.TarError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
