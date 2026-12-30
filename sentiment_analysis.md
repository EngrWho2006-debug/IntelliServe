## sentiment_analysis

Twitter US Airline Sentiment, 14427 unique tweets, stratified 80/20 split. TF-IDF + Logistic Regression.

Accuracy: 0.8025

```
              precision    recall  f1-score   support

    negative      0.888     0.857     0.873      1816
     neutral      0.619     0.673     0.645       612
    positive      0.743     0.758     0.750       458

    accuracy                          0.802      2886
   macro avg      0.750     0.763     0.756      2886
weighted avg      0.808     0.802     0.805      2886

Confusion matrix (rows=true, cols=predicted), labels=["negative", "neutral", "positive"]
[[1557  200   59]
 [ 139  412   61]
 [  57   54  347]]
```
