"""Build a standalone, offline two-stage observation viewer from the evidence CSVs."""
import argparse
import csv
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
EVIDENCE = HERE / "evidence" / "step07r3e"


def read_rows(stage, table, source=None):
    with (EVIDENCE / f"stage{stage}-{table}.csv").open(encoding="utf-8-sig", newline="") as stream:
        return [row for row in csv.DictReader(stream) if source is None or row["source"] == source]


def build():
    tracks = json.loads((EVIDENCE / "observed-layout.json").read_text("utf-8"))["stages"]
    for track in tracks:
        stage = track["stage"]
        samples = sorted(read_rows(stage, "samples", "N03"), key=lambda r: float(r["video_s"]))
        track["samples"] = []
        for row in samples:
            box = [row.get(k) for k in ("x_min", "x_max", "y_min", "y_max")]
            # Some stage-two samples give one shared x and several y values.
            # Leave prose descriptions and approximate regions as text.
            position = row.get("screen_xy", "")
            points = []
            if re.fullmatch(r"(?:0?\.\d+),(?:0?\.\d+)(?:/0?\.\d+)*", position):
                x, ys = position.split(",")
                points = [[float(x), float(y)] for y in ys.split("/")]
            track["samples"].append({
                "video": float(row["video_s"]), "text": row.get("observation") or row["observed"],
                "box": list(map(float, box)) if all(box) else None,
                "position": position, "points": points,
            })
        times = [s["video"] - track["t0"] for s in track["samples"]]
        # Check the entire declared clock including its first and final sample.
        in_road = [t for t in times if 0 < t < track["end"]]
        times = [0, *in_road, track["end"]]
        assert max(b-a for a, b in zip(times, times[1:])) <= 2.01, (stage, times)
        assert abs(track["end"] + track["t0"] - sum(track["bossShadowVideoRange"])/2) < .01
        track["events"] = read_rows(stage, "events")
        assert track["events"], stage
        if stage == 1:
            owls = json.loads((EVIDENCE / "stage1-owl-tracks.json").read_text("utf-8"))
            t0 = sum(owls["sources"]["N01"]["t0RangeS"]) / 2
            track["owlSamples"] = [[[t-t0, x, y] for t, x, y in group["points"]]
                                   for group in owls["tracks"] if group["source"] == "N01"]
    return tracks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path, help="Path for the generated self-contained viewer")
    args = parser.parse_args()
    tracks = build()
    template = (HERE / "stage-observation-view.html").read_text("utf-8")
    payload = json.dumps(tracks, ensure_ascii=False).replace("<", r"\u003c")
    args.html.write_text(template.replace("/*TRACKS*/[]", payload), encoding="utf-8")
    for t in tracks:
        print(f"Stage {t['stage']}: {t['end']}s, {len(t['samples'])} N03 samples, {len(t['events'])} source events")


if __name__ == "__main__":
    main()
