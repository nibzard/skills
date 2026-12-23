---
name: marimo
description: Create, edit, debug, or convert marimo reactive Python notebooks. Use when a task involves marimo or a Python file that contains `marimo.App`.
---

# marimo notebooks

A marimo notebook is a Python file. marimo builds a graph from the variables that each cell defines and reads, then reruns dependent cells when a value changes.

## File format

```python
import marimo

app = marimo.App(width="medium")


@app.cell
def _():
    import marimo as mo
    import pandas as pd

    return mo, pd


@app.cell
def _(pd):
    df = pd.DataFrame({"x": range(100)})
    return (df,)


@app.cell
def _(mo):
    limit = mo.ui.slider(1, 100, value=50, label="Rows")
    limit
    return (limit,)


@app.cell
def _(df, limit):
    df.head(limit.value)
    return


if __name__ == "__main__":
    app.run()
```

## Rules that cause most errors

- Define each global name in one cell only. Prefix cell-local names with `_`.
- Function arguments are the names that a cell reads. The return tuple is the names that it defines. A single name needs the comma: `return (df,)`.
- The last expression before `return` is the cell's output. A returned value is not displayed.
- Read `element.value` in a different cell from the one that creates the element.
- marimo does not track mutation. Change an object in the cell that creates it, or make a new object.
- Cells must not form a cycle. To break one, merge the cells or move the shared value to its own cell.

Use `mo.stop(condition, output)` to halt a cell, `mo.sql(...)` for SQL, and `@mo.cache` or `@mo.persistent_cache` for expensive functions. To gate slow work, use `mo.ui.run_button()`.

## Commands

```bash
uvx marimo check --fix notebook.py                    # lint and format
uvx marimo convert notebook.ipynb -o notebook.py      # convert from Jupyter
uv run --with marimo --with pandas python notebook.py # run every cell headless
marimo edit notebook.py                               # interactive editor
marimo run notebook.py                                # read-only app
```

A converted Jupyter notebook often redefines names across cells. Expect to rename or merge cells.

The work is done when `marimo check` reports no errors and the notebook runs as a script. For an API that you are not sure about, read the installed version's documentation instead of guessing.
