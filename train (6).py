import itertools
import random

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline, make_union

from ai_modules.common import download, evaluate, save

URL = ("https://raw.githubusercontent.com/bitext/customer-support-llm-chatbot-training-dataset/main/"
       "data/Bitext_Sample_Customer_Support_Training_Dataset_27K_responses-v11.csv")
MAP = {"REFUND": "Refund", "INVOICE": "Billing", "PAYMENT": "Billing", "ACCOUNT": "Account"}

# Bitext has no technical-support class, so these examples are synthetic.
PREFIX = ["", "hi, ", "hello team, ", "please help, ", "urgent: ", "since yesterday ", "after the update "]
SUBJECT = ["the app", "the website", "the dashboard", "your API", "the mobile app", "the webhook",
           "the report page", "the export button", "the chatbot", "the file upload", "the server", "my screen"]
PROBLEM = ["keeps crashing", "is not loading", "shows an error", "is very slow", "returns a 500 error",
           "is broken", "freezes", "stopped working", "times out", "shows a blank page", "has a bug", "is down"]


def build_data():
    random.seed(42)
    df = pd.read_csv(download(URL, "bitext_support.csv"))
    real = pd.DataFrame({"text": df["instruction"], "label": df["category"].map(MAP).fillna("General")})
    combos = [f"{p}{s} {v}" for p, s, v in itertools.product(PREFIX, SUBJECT, PROBLEM)]
    tech = pd.DataFrame({"text": random.sample(combos, 1000), "label": "Technical"})
    data = pd.concat([real, tech]).drop_duplicates("text")
    return data.groupby("label").sample(n=1000, random_state=42, replace=False)


# Hand-written sentences, never used in training: a better estimate of real performance.
MANUAL = [
    ("I was charged twice this month", "Billing"), ("Where can I download my invoice", "Billing"),
    ("my card payment keeps failing", "Billing"), ("why is my bill higher than last time", "Billing"),
    ("I want my money back", "Refund"), ("refund has not arrived yet", "Refund"),
    ("please reimburse the duplicate order", "Refund"), ("how long do refunds take", "Refund"),
    ("the dashboard takes forever to open", "Technical"), ("getting error 502 from your API", "Technical"),
    ("app closes on its own when I upload a photo", "Technical"), ("charts are not showing up", "Technical"),
    ("I forgot my password", "Account"), ("how do I delete my account", "Account"),
    ("I am locked out after changing my phone", "Account"), ("update the email on my profile", "Account"),
    ("what are your working hours", "General"), ("when will my order be delivered", "General"),
    ("I want to talk to a human agent", "General"), ("do you ship to Kolkata", "General"),
]


def main():
    data = build_data()
    x_tr, x_te, y_tr, y_te = train_test_split(
        data.text, data.label, test_size=0.2, stratify=data.label, random_state=42)
    model = make_pipeline(
        make_union(TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True),
                   TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
        LogisticRegression(C=5, max_iter=3000))
    model.fit(x_tr, y_tr)
    evaluate("query_classifier", y_te, model.predict(x_te),
             "Bitext support data + synthetic Technical examples, 1000 per class, 80/20 split. "
             "Both are template-generated, so this score is optimistic.")
    xm, ym = zip(*MANUAL)
    evaluate("query_classifier_handwritten", ym, model.predict(xm), "20 hand-written queries not used in training.")
    save(model, "query_classifier")


if __name__ == "__main__":
    main()
