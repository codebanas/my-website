"""Train Vayn's original, small linear classifier entirely on local text.
Python standard library only. Deterministic output; no API requests.
"""
import collections
import json
import math
import pathlib
import re

HERE = pathlib.Path(__file__).parent
FRAMES = ["{}", "please {}", "i want to {}", "can you {}", "i would like to {}"]
CLASSES = ["signup", "profile", "payment", "plans", "help", "apps", "unknown"]

def features(text):
    words = re.findall(r"[a-z0-9]+", text.lower())
    counts = collections.Counter()
    for word in words:
        counts["w:" + word] += 2
        padded = "^" + word + "$"
        for n in (2, 3, 4):
            for i in range(len(padded) - n + 1):
                counts["c:" + padded[i:i+n]] += 1
    for a, b in zip(words, words[1:]):
        counts["b:" + a + "_" + b] += 1
    return counts

def vector(counts, idf):
    raw = {k: (1 + math.log(v)) * idf[k] for k,v in counts.items() if k in idf}
    norm = math.sqrt(sum(v*v for v in raw.values())) or 1
    return {k:v/norm for k,v in raw.items()}

def train(dataset):
    rows = [(label, frame.format(seed)) for label in CLASSES for seed in dataset[label] for frame in FRAMES]
    df = collections.Counter()
    counts = []
    for label,text in rows:
        f = features(text)
        df.update(f.keys())
        counts.append((label,f))
    idf = {k: 1 + math.log((len(rows)+1)/(v+1)) for k,v in sorted(df.items()) if v >= 3}
    vectors = [(CLASSES.index(label), vector(f,idf)) for label,f in counts]
    # Batch gradient descent with L2 regularization, multi-class softmax.
    weights = {k:[0.0]*len(CLASSES) for k in idf}
    bias = [0.0]*len(CLASSES)
    for epoch in range(160):
        grad = {k:[0.0]*len(CLASSES) for k in idf}
        gb = [0.0]*len(CLASSES)
        for target, x in vectors:
            scores = bias.copy()
            for k,v in x.items():
                for j in range(len(CLASSES)):
                    scores[j] += weights[k][j]*v
            e = [math.exp(s-max(scores)) for s in scores]
            total = sum(e)
            error = [p/total - (j==target) for j,p in enumerate(e)]
            for j,delta in enumerate(error):
                gb[j]+=delta
            for k,v in x.items():
                for j,delta in enumerate(error):
                    grad[k][j]+=v*delta
        lr = 3.0
        for k in weights:
            for j in range(len(CLASSES)):
                weights[k][j] -= lr*(grad[k][j]/len(rows) + 0.001*weights[k][j])
        for j in range(len(CLASSES)):
            bias[j] -= lr*gb[j]/len(rows)
    # Export IDF and learned coefficients for pure JS inference.
    scope_words = sorted({word for label in CLASSES if label != "unknown" for phrase in dataset[label] for word in re.findall(r"[a-z0-9]+", phrase.lower())})
    model = {"version":"1.0.0","classes":CLASSES,"examples":len(rows),"scopeWords":scope_words,
             "bias":[round(v,5) for v in bias],
             "features":{k:[round(idf[k],5),*[round(v,5) for v in w]] for k,w in weights.items()}}
    return model

if __name__ == "__main__":
    data = json.loads((HERE/"dataset.json").read_text())
    model=train(data)
    (HERE/"model.json").write_text(json.dumps(model,separators=(",",":"))+"\n")
    print(f"Trained {model['examples']} examples, {len(model['features'])} features; model.json = {(HERE/'model.json').stat().st_size} bytes")
