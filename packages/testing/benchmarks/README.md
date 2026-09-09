# @dortdb/benchmarks

A harness for comparing [DortDB](https://github.com/filipjezek/dortdb) against
other databases, and for trying out different query optimization strategies.

Two benchmarks are wired up: **TPC-H** (relational) and **Unibench**
(multi-model, the one that exercises SQL, Cypher, and XQuery together).
Datasets are loaded through [`@dortdb/dataloaders`](../dataloaders). Supported
databases: `dortdb`, `alasql`, `sqlite`, `arango`, `orient`.

Private and not published.

## Setup

### Build

From the root of the project:

```bash
npm install
npx nx build benchmarks
```

### Python

Run:

```bash
cd packages/testing/benchmarks/experiments
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

The `source .venv/bin/activate` command needs to be run every time you open a new terminal window and want to run the experiments.

### Databases

The JS libraries (including DortDB) download their own data automatically. Other databases (ArangoDB, OrientDB) need to be installed manually. The [measure_queries](./experiments/measure_queries.py) script contains connection strings with the expected credentials for each database. The Unibench files (see the download links in the script) contain scripts for loading the data into each database (however, you will probably need to modify them a bit as they assume the default credentials for each database).

## Running a single benchmark

The built harness is a CLI. `package.json` wraps the common query sets, but
none of them include the **required** `-u` (data URL or connection string), so
always append it:

```bash
# Unibench, DortDB, queries 1-10
npm run unibench -w @dortdb/benchmarks -- -u <data-url>
# TPC-H, DortDB, queries 1-22
npm run tpch -w @dortdb/benchmarks -- -u <data-url>
# the same against SQLite / AlaSQL
npm run tpch:sqlite -w @dortdb/benchmarks -- -u <data-url>
npm run tpch:alasql -w @dortdb/benchmarks -- -u <data-url>
```

Without it the CLI exits with `Missing required argument: data-url`. To vary
anything else, call the unwrapped script:

```bash
npm run benchmark -w @dortdb/benchmarks -- \
  -b unibench -d dortdb -u <data-url> -q 1 -q 2 -r 5 -T 14400
```

Key flags (`--help` lists them all): `-b` benchmark, `-d` database, `-u` data
URL or connection string, `-q` query id (repeatable), `-r` runs per query, `-T`
soft timeout, `-o` output path. The Node flags in the wrapper scripts
(`--max-old-space-size`, `--expose-gc`) matter: the larger datasets do not fit
in the default heap, and the harness forces GC between runs.

The `measure_queries.py` script below holds the data URLs and connection
strings actually used for each database, and is the easiest place to copy one
from.

## Experiments

The Python scripts drive the CLI above across every database and query, then
aggregate. To measure the query times, run:

```bash
python -m measure_queries
```

Keep in mind that this might take a long time (several days). Feel free to comment out some of the commands to run only a subset of the experiments. The script will write logs to `dist/logs` directory. The logs are appended to existing files, so if you want to start fresh, delete the old logs first.

Export the logs to a more convenient format:

```bash
python -m export_logs
```

This will create a `outputs/results.jsonl` file with one line for each benchmark/database/query combination.

Finally, you can plot the results:

```bash
python -m plot_results
```

The plots will be, again, written to the `outputs` directory.

You can also inspect plot individual queries and further inspect the results in a Jupyter notebook. In VS Code, select the Python interpreter for the experiments folder. Press `Ctrl+Shift+P` and search for "Python: Select Interpreter", press "Enter interpreter path" and paste `packages/testing/benchmarks/experiments/.venv/bin/python`. Then, open [plots.ipynb](./experiments/plots.ipynb) and run the cells.
