import json
import math
import random
from datetime import datetime, timezone
from pathlib import Path

QUESTIONS = [
    "They use charm strategically to get outcomes.",
    "They feel entitled to special treatment.",
    "They lie or hide facts when it benefits them.",
    "They show very low empathy for people they hurt.",
    "They pressure me to move too fast emotionally.",
    "They become hostile when criticized.",
    "They enjoy controlling conversations and decisions.",
    "They shift blame even when clearly at fault.",
    "They treat boundaries as obstacles to overcome.",
    "They use guilt, fear, or confusion to influence me.",
    "They show patterns of impulsive harmful behavior.",
    "They isolate me from trusted people.",
]

TRAITS = ["machiavellianism", "narcissism", "psychopathy"]

TRAIT_PROTOTYPE = {
    "machiavellianism": [5, 3, 5, 2, 4, 2, 5, 5, 5, 5, 2, 5],
    "narcissism": [3, 5, 3, 3, 4, 5, 5, 5, 4, 4, 3, 4],
    "psychopathy": [2, 2, 4, 5, 4, 4, 3, 4, 4, 5, 5, 4],
}

MODEL_PATH = Path(__file__).with_name("model.json")


def clamp(value, low, high):
    return max(low, min(high, value))


def softmax(logits):
    max_logit = max(logits)
    exps = [math.exp(x - max_logit) for x in logits]
    total = sum(exps)
    return [x / total for x in exps]


def make_example(trait):
    base = TRAIT_PROTOTYPE[trait]
    x = [clamp(v + random.randint(-1, 1), 1, 5) for v in base]
    if random.random() < 0.2:
        idx = random.randint(0, len(x) - 1)
        x[idx] = clamp(x[idx] + random.randint(-2, 2), 1, 5)
    return {"x": x, "y": trait}


def generate_dataset(per_trait=450):
    rows = []
    for trait in TRAITS:
        for _ in range(per_trait):
            rows.append(make_example(trait))
    random.shuffle(rows)
    return rows


def predict_probs(sample, weights, bias):
    logits = []
    for class_idx in range(len(TRAITS)):
        score = bias[class_idx]
        for feat_idx in range(len(sample)):
            score += sample[feat_idx] * weights[class_idx][feat_idx]
        logits.append(score)
    return softmax(logits)


def evaluate(rows, weights, bias):
    correct = 0
    for row in rows:
        probs = predict_probs(row["x"], weights, bias)
        pred = TRAITS[probs.index(max(probs))]
        if pred == row["y"]:
            correct += 1
    return round(correct / len(rows), 4)


def train(rows, epochs=320, lr=0.012, l2=0.0008):
    n_features = len(QUESTIONS)
    weights = [
        [(random.random() - 0.5) * 0.02 for _ in range(n_features)]
        for _ in range(len(TRAITS))
    ]
    bias = [0.0 for _ in TRAITS]

    for _ in range(epochs):
        for row in rows:
            x = row["x"]
            y = row["y"]
            y_vec = [1 if label == y else 0 for label in TRAITS]
            probs = predict_probs(x, weights, bias)

            for class_idx in range(len(TRAITS)):
                grad_common = probs[class_idx] - y_vec[class_idx]
                bias[class_idx] -= lr * grad_common
                for feat_idx in range(n_features):
                    grad = grad_common * x[feat_idx] + l2 * weights[class_idx][feat_idx]
                    weights[class_idx][feat_idx] -= lr * grad

    return weights, bias


def to_model(weights, bias, metrics):
    return {
        "modelType": "multiclass-logistic-regression",
        "version": "1.1.0-python",
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "labelOrder": TRAITS,
        "questionCount": len(QUESTIONS),
        "features": QUESTIONS,
        "normalization": {"scale": "likert_1_to_5"},
        "coefficients": weights,
        "intercepts": bias,
        "metrics": metrics,
        "trainer": {"language": "python", "algorithm": "softmax_regression"},
    }


def main():
    random.seed(42)
    all_rows = generate_dataset(450)
    split = int(len(all_rows) * 0.8)
    train_rows = all_rows[:split]
    test_rows = all_rows[split:]

    weights, bias = train(train_rows)
    train_acc = evaluate(train_rows, weights, bias)
    test_acc = evaluate(test_rows, weights, bias)

    model = to_model(
        weights,
        bias,
        {
            "trainAccuracy": train_acc,
            "testAccuracy": test_acc,
            "samplesTrain": len(train_rows),
            "samplesTest": len(test_rows),
        },
    )

    MODEL_PATH.write_text(json.dumps(model, indent=2) + "\n", encoding="utf-8")
    print(f"Model written to {MODEL_PATH}")
    print(f"Train accuracy: {train_acc} | Test accuracy: {test_acc}")


if __name__ == "__main__":
    main()
