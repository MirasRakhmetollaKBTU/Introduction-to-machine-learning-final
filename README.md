# ⚛ Cleveland Heart Disease Classifier

Team 68 · KBTU · Introduction to Machine Learning · Week 5

Use the analog console to classify one record or import up to 500 records from a CSV. The app predicts whether the Cleveland dataset would record heart disease. Use sample data for demonstrations. This educational project cannot diagnose a patient.

[How the pipeline works](PIPELINE.md) · [Example CSV](public/sample.csv)

## Run on Windows

1. Install 64-bit Python 3.14. The project was tested with Python 3.14.6. If using Anaconda, use a Python 3.14 environment.
2. Extract the entire project ZIP, or clone the repository and open the folder containing `app.py`. Keep `model.joblib` and the entire `public` folder together with it. Only load a trusted copy of the model.
3. Double-click **Start.cmd**. On first launch it creates a local environment in `.venv` and installs the dependencies over the internet. Leave the window open.
4. Once the server starts, open [http://127.0.0.1:8056/](http://127.0.0.1:8056/). Press **Ctrl+C** in the terminal to stop it. On subsequent runs, double-click **Start.cmd** again.

The repository includes the trained model and compiled interface. Running the app requires no notebooks, training dataset, Node.js, Docker or database.

### Windows manual setup (PowerShell)

Run these commands from the project folder if you prefer to see each step. In a Python 3.14 Anaconda Prompt, use `python` in place of `py -3.14`.

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

### macOS or Linux

Install Python 3.14 with venv support. Open a terminal in the project folder.

```sh
python3.14 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Use the same local address as on Windows. The server listens only on this computer.

## Check the installation

| Action | Expected result |
| --- | --- |
| Sample A → Predict | No disease recorded |
| Sample B → Predict | Disease recorded |
| Import CSV → select `public/sample.csv` | Two rows in the same order as the file |
| Export PDF | A report with input values and predictions |

Drag a lever or type a value. Left-click a dial to advance and right-click to go back. In Settings, use ↑ and ↓ to choose an option and ← and → to change it. Enter saves and Esc cancels. Switching the console off preserves the current inputs while the page stays open.

For CSV input, keep the template header, comma separators and numeric codes. Use a decimal point for `oldpeak`. Omit the target and derived features. Try changing the first age to 85 for a warning or 111 for an invalid row. In the PDF, `*` marks a warning and `!` marks an error.

## Troubleshooting

- **Python cannot be found** — Run `python --version` from your Python 3.14 Anaconda Prompt and start `Start.cmd` there, or install Python 3.14 with its launcher.
- **Missing packages or incompatible model** — Stop the app, rename the local `.venv` folder and run the launcher again with internet access. Never copy another teammate's virtual environment.
- **Port 8056 is busy** — Stop the previous instance with Ctrl+C. Open the local URL rather than opening `index.html` directly.
- **Interface looks outdated** — Refresh with Ctrl+F5. If you edited JavaScript, rebuild first.

## Change the interface

Use Node.js with npm for development. After changing `main.js`, `metal.js` or `fields.json`, run the following commands and commit the updated `public/app.js` with the source. Restart Python after changing the schema.

```sh
npm ci
npm run build
```

## Deploy on Render

Use the folder containing `app.py` as the Python web service root. Keep the compiled assets and model in the repository. Set the build command to `pip install -r requirements.txt` and the start command to the following.

```sh
gunicorn app:application --bind 0.0.0.0:$PORT --workers 1 --threads 2
```

For a custom domain, set `APP_HOSTS` to a comma-separated list of allowed hostnames without spaces. Use demonstration records only on shared servers.
