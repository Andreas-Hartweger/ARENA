"""Verify Batch 03B task ownership, traceability and recorded acceptance."""
import csv
from graphlib import TopologicalSorter
from pathlib import Path

repo = Path(__file__).resolve().parents[2]
root = repo / "docs/profiles-tracks"
spec = root / "specification"


def indexed(path, column, expected):
    with path.open(encoding="utf-8-sig", newline=None) as source:
        rows = list(csv.DictReader(source))
    items = {row[column]: row for row in rows}
    if len(rows) != expected or len(items) != expected or "" in items:
        raise ValueError(f"{path}: duplicate, missing or unexpected IDs")
    return items


def require(condition, context):
    if not condition:
        raise ValueError(context)


tasks = indexed(spec / "tasks.csv", "ID", 23)
decisions = indexed(spec / "decisions.csv", "ID", 141)
tests = indexed(spec / "tests.csv", "Test ID", 195)
matrix = indexed(spec / "matrix.csv", "Decision", 141)
working = indexed(root / "ACCEPTANCE_RESULTS.csv", "Test ID", 195)
graph = {}
for key, task in tasks.items():
    dependencies = set(task["Depends"].split()) - {"—"}
    require(dependencies <= tasks.keys() and bool(task["Owner"].strip()), key)
    graph[key] = dependencies
    expected = {i for i, t in tests.items() if t["Task"] == key}
    require(expected == set(task["Tests"].split(", ")), f"{key}: test ownership")

order = tuple(TopologicalSorter(graph).static_order())
require(order[:2] == ("PRE-03B01", "ORG-B01"), "preflight order")
require(matrix.keys() == decisions.keys(), "decision matrix")
for key, decision in decisions.items():
    row = matrix[key]
    links = {i for i, t in tests.items() if t["Decision"] == key}
    require(row["Task"] == decision["Task"] in tasks, f"{key}: decision owner")
    require(bool(links) and links == set(row["Tests"].split(", ")), f"{key}: tests")

require(working.keys() == tests.keys(), "acceptance registry")
for key, test in tests.items():
    row = working[key]
    for field in ("Decision", "Task", "Test", "Expected", "Gate"):
        require(row[field] == test[field], f"{key}: changed {field}")
    require(row["Task"] in tasks and row["Decision"] in decisions, key)
    require(row["Status"] in {"Offen", "Teilbelegt", "Bedingt dokumentiert", "Belegt", "Verfehlt"}, key)
    if row["Status"] != "Offen":
        require(bool(row["Evidence"]) and (repo / row["Evidence"]).is_file(), f"{key}: missing evidence")

print(f"{len(order)} tasks, {len(decisions)} decisions and {len(tests)} checks verified")
