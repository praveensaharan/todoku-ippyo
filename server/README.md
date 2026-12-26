# server/: the site and its JSON API on Cloud Run

One small container serves the static site (the same files GitHub Pages serves) and a read-only API.
Nothing is stored and there is no AI. Lookups use POST, so coordinates stay out of URLs and request logs.

## Run locally

```sh
pip install -r server/requirements.txt
uvicorn server.app:app --port 8080
# http://localhost:8080/          the site
# http://localhost:8080/api/docs  the API, with a form to try each call
```

## API

| Call | What it answers |
|---|---|
| `POST /api/answer` `{"lat": 35.1344, "lon": 137.3119, "year": 2040, "plan": "rural"}` | Minutes to the election-day station and to early voting without a car, the next station if yours closes, the time if Sunday buses ran, the nearest mobile stop, and people aged 75+ in that 250 m cell for the year |
| `GET /api/closure/9?year=2035` | What happens if polling station 9 closes: people aged 75+ pushed over 20 minutes that year (and the estimate without a licence), where they would go, and the median extra minutes |
| `GET /api/stops?k=12&year=2050` | People still over 45 minutes from early voting with k mobile stops (k from 0 to the end of the curve, 30 today) |
| `GET /api/years` | Totals for 2020 to 2050 and the districts that grow most |
| `GET /api/plans/rural` | The 3-day, 12-stop mobile polling plan (`rural`, `time` or `reach`) |
| `GET /api/health` | Status and data build date |

## Deploy (Google Cloud Run)

```sh
gcloud auth login --no-launch-browser
gcloud config set project <PROJECT_ID>
gcloud run deploy todoku-ippyo --source . --region asia-northeast1 --allow-unauthenticated
```

`--source .` builds the Dockerfile with Cloud Build. `.gcloudignore` leaves out `pipeline/` and `.git`. To refresh the
data, rerun `python -m pipeline.run`, then deploy again.
