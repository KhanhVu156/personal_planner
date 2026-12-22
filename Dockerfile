FROM python:3.11-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --system planner && mkdir /data && chown planner /data
USER planner
CMD ["gunicorn", "-c", "gunicorn.conf.py", "run:app"]
