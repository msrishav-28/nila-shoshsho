FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl ffmpeg \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN set -eu; mkdir models; \
    download() { \
      model="$1"; sha="$2"; \
      if ! (curl -fsSL --max-time 90 "https://alphacephei.com/vosk/models/${model}.zip" -o /tmp/model.zip \
          && echo "$sha  /tmp/model.zip" | sha256sum -c -); then \
        curl -fsSL --max-time 180 "https://huggingface.co/localstack/vosk-models/resolve/main/${model}.zip?download=true" -o /tmp/model.zip; \
        echo "$sha  /tmp/model.zip" | sha256sum -c -; \
      fi; \
      python -m zipfile -e /tmp/model.zip models; rm /tmp/model.zip; \
    }; \
    download vosk-model-small-hi-0.22 7c50a10866889f0ac21d912c20537a055a597ed09fc1d3e5bcd798f9f0017e48; \
    download vosk-model-small-en-in-0.4 20663dcac4d5cb783a579c54d98339344a688e4ec6e1b4a4b059fd1235454cc7
COPY app.py .
COPY web/ web/
USER 65534:65534
EXPOSE 3000
CMD ["python", "app.py", "--host", "0.0.0.0"]
