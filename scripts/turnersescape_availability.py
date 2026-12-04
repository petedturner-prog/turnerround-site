#!/usr/bin/env python3
"""Build turnersescape/availability.json from a private iCal feed.

The feed URL is read from the AIRBNB_ICAL_URL environment variable (or a file
path passed as the first argument). Only date ranges are written: no guest
names, summaries or descriptions.
"""
import datetime as dt
import json
import os
import sys
import urllib.request

OUT = os.path.join(os.path.dirname(__file__), "..", "turnersescape", "availability.json")


def feed_url():
    if len(sys.argv) > 1:
        with open(sys.argv[1]) as fh:
            return fh.read().strip()
    url = os.environ.get("AIRBNB_ICAL_URL", "").strip()
    if not url:
        sys.exit("AIRBNB_ICAL_URL is not set")
    return url


def unfold(text):
    lines = []
    for raw in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        if raw[:1] in (" ", "\t") and lines:
            lines[-1] += raw[1:]
        else:
            lines.append(raw)
    return lines


def parse_date(value):
    value = value.strip()[:8]
    return dt.date(int(value[0:4]), int(value[4:6]), int(value[6:8]))


def parse(text):
    ranges, cur = [], None
    for line in unfold(text):
        if line == "BEGIN:VEVENT":
            cur = {}
        elif line == "END:VEVENT":
            if cur and "start" in cur:
                start = cur["start"]
                end = cur.get("end") or start + dt.timedelta(days=1)
                if end > start:
                    ranges.append((start, end))
            cur = None
        elif cur is not None and ":" in line:
            name, value = line.split(":", 1)
            key = name.split(";", 1)[0].upper()
            if key == "DTSTART":
                cur["start"] = parse_date(value)
            elif key == "DTEND":
                cur["end"] = parse_date(value)
    ranges.sort()
    merged = []
    for s, e in ranges:
        if merged and s <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], e)
        else:
            merged.append([s, e])
    today = dt.date.today()
    return [{"start": s.isoformat(), "end": e.isoformat()} for s, e in merged if e > today]


def main():
    req = urllib.request.Request(feed_url(), headers={"User-Agent": "turnersescape-availability"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        text = resp.read().decode("utf-8", "replace")
    if "BEGIN:VCALENDAR" not in text:
        sys.exit("Feed did not return a calendar")
    booked = parse(text)
    path = os.path.abspath(OUT)
    old = None
    if os.path.exists(path):
        with open(path) as fh:
            try:
                old = json.load(fh)
            except ValueError:
                old = None
    if old and old.get("booked") == booked:
        try:
            age = dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(old["updated"])
        except (KeyError, ValueError, TypeError):
            age = dt.timedelta(days=1)
        if age < dt.timedelta(hours=6) and not os.environ.get("FORCE"):
            print(f"No change ({len(booked)} ranges)")
            return
    data = {"updated": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(), "booked": booked}
    with open(path, "w") as fh:
        json.dump(data, fh, indent=1)
        fh.write("\n")
    print(f"Wrote {len(booked)} ranges")


if __name__ == "__main__":
    main()
