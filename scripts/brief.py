"""Generate an editable campaign draft using a local model only."""

import json, os, sys, urllib.request
from pathlib import Path

product = json.loads(Path(sys.argv[1]).read_text())
shape = {
    "type": "object",
    "required": ["beats"],
    "properties": {
        "beats": {
            "type": "array",
            "minItems": 3,
            "maxItems": 3,
            "items": {
                "type": "object",
                "required": ["title", "caption"],
                "properties": {
                    "title": {"type": "string", "maxLength": 28},
                    "caption": {"type": "string", "maxLength": 72},
                },
            },
        }
    },
}
request = dict(
    model=os.getenv("LOCAL_MODEL", "qwen3:4b-instruct"),
    stream=False,
    format=shape,
    system="Write three concise campaign scenes. Two or three words per title, under ten words per caption. Use supplied facts only. Cover the problem, action and call to action. No invented claims or quotes.",
    prompt=json.dumps(product),
    options={"temperature": 0.2, "num_predict": 450},
)
for attempt in range(3):
    res = urllib.request.urlopen(
        urllib.request.Request(
            "http://127.0.0.1:11434/api/generate",
            json.dumps(request).encode(),
            {"Content-Type": "application/json"},
        ),
        timeout=90,
    )
    beats = json.loads(json.load(res)["response"])["beats"]
    if len(beats) == 3 and all(
        0 < len(b["title"]) <= 32 and 0 < len(b["caption"]) <= 80 for b in beats
    ):
        break
    request["system"] += " Shorten each phrase further."
else:
    raise ValueError("Draft outside layout constraints")
product["beats"] = [{"title": b["title"], "caption": b["caption"]} for b in beats]
with open(sys.argv[2], "x") as out:
    json.dump(product, out, indent=2)
