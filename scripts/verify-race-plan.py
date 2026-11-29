"""Audit the published 03A plan and its working acceptance register offline."""
import csv
from graphlib import TopologicalSorter
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "docs/racing-game-modes"
spec = root / "specification"


def indexed(path, column, count):
    with path.open(encoding="utf-8-sig", newline="") as source:
        rows = list(csv.DictReader(source))
    result = {row[column]: row for row in rows}
    if len(result) != len(rows) or len(rows) != count or "" in result:
        raise ValueError(f"{path}: duplicate, missing or unexpected IDs")
    return result


def matches(actual, expected, context):
    if actual != expected:
        raise ValueError(f"{context}: {actual!r} differs from {expected!r}")


def ids(value):
    return set(value.replace(",", " ").split())


tasks = indexed(spec / "tasks.csv", "ID", 24)
decisions = indexed(spec / "decisions.csv", "ID", 192)
checks = indexed(spec / "tests.csv", "Test ID", 226)
matrix = indexed(spec / "matrix.csv", "Decision", 192)
working = indexed(root / "ACCEPTANCE_RESULTS.csv", "Test ID", 226)
matches(set(checks), set(working), "working register")
matches(set(decisions), set(matrix), "traceability matrix")

graph = {}
for key, row in tasks.items():
    dependencies = set() if row["Depends"] == "—" else ids(row["Depends"])
    if dependencies - tasks.keys() or not row["Owner"].strip():
        raise ValueError(f"{key}: missing dependency or owner")
    graph[key] = dependencies
    matches(ids(row["Tests"]), {i for i, c in checks.items() if c["Task"] == key}, key)
order = tuple(TopologicalSorter(graph).static_order())
for key, decision in decisions.items():
    owner_task = decision["Task"]
    matches(matrix[key]["Task"], owner_task, key)
    linked = {i for i, c in checks.items() if c["Decision"] == key}
    if not linked or owner_task not in tasks:
        raise ValueError(f"{key}: missing tests or owner")
    matches(ids(matrix[key]["Tests"]), linked, key)
    # Integration checks can exercise a decision in a different delivery package.
    for i in linked:
        if checks[i]["Task"] not in tasks:
            raise ValueError(f"{i}: missing test owner")
for key, check in checks.items():
    if check["Decision"] not in decisions:
        raise ValueError(f"{key}: unknown decision")
    for column in ("Decision", "Task", "Test", "Expected", "Gate"):
        matches(working[key][column], check[column], key)
print(f"{len(order)} tasks, {len(decisions)} decisions, {len(checks)} checks verified")
