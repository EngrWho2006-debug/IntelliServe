import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

from ai_modules.common import download, evaluate, save

URL = "https://raw.githubusercontent.com/satyajeetkrjha/kaggle-Twitter-US-Airline-Sentiment-/master/Tweets.csv"


def main():
    df = pd.read_csv(download(URL, "airline_tweets.csv")).drop_duplicates("text")
    text = df["text"].str.replace(r"@\w+|https?://\S+", " ", regex=True)
    x_tr, x_te, y_tr, y_te = train_test_split(
        text, df["airline_sentiment"], test_size=0.2, stratify=df["airline_sentiment"], random_state=42)
    model = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True),
        LogisticRegression(C=2, max_iter=2000, class_weight="balanced"))
    model.fit(x_tr, y_tr)
    evaluate("sentiment_analysis", y_te, model.predict(x_te),
             f"Twitter US Airline Sentiment, {len(df)} unique tweets, stratified 80/20 split. TF-IDF + Logistic Regression.")
    save(model, "sentiment")


if __name__ == "__main__":
    main()
