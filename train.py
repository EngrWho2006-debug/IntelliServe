"""Document type classifier on SYNTHETIC text templates."""
import random

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

from ai_modules.common import evaluate, save

WORDS = {
    "invoice": ["invoice number", "bill to", "due date", "amount due", "payment terms", "subtotal", "tax", "quantity", "unit price", "purchase order"],
    "receipt": ["receipt", "thank you for shopping", "cash", "change", "paid", "card ending", "cashier", "store", "total", "transaction approved"],
    "contract": ["agreement", "the parties", "hereby", "terms and conditions", "termination", "liability", "governing law", "signature", "effective date", "confidentiality"],
    "report": ["report", "summary", "quarterly", "analysis", "findings", "revenue growth", "introduction", "conclusion", "performance", "recommendations"],
}
NOISE = ["date", "name", "address", "company", "total", "services", "customer", "reference", "page", "email"]


def main():
    random.seed(42)
    texts, labels = [], []
    for label, words in WORDS.items():
        for _ in range(400):
            parts = random.sample(words, random.randint(2, 5)) + random.sample(NOISE, 4)
            random.shuffle(parts)
            texts.append(" ".join(parts))
            labels.append(label)
    x_tr, x_te, y_tr, y_te = train_test_split(texts, labels, test_size=0.2, stratify=labels, random_state=42)
    model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression(C=5, max_iter=2000)).fit(x_tr, y_tr)
    evaluate("document_classifier", y_te, model.predict(x_te),
             "SYNTHETIC keyword templates; the score only shows the pipeline works. Retrain on real documents.")
    save(model, "document_classifier")


if __name__ == "__main__":
    main()
