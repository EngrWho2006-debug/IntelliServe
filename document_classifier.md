## document_classifier

SYNTHETIC keyword templates; the score only shows the pipeline works. Retrain on real documents.

Accuracy: 1.0000

```
              precision    recall  f1-score   support

    contract      1.000     1.000     1.000        80
     invoice      1.000     1.000     1.000        80
     receipt      1.000     1.000     1.000        80
      report      1.000     1.000     1.000        80

    accuracy                          1.000       320
   macro avg      1.000     1.000     1.000       320
weighted avg      1.000     1.000     1.000       320

Confusion matrix (rows=true, cols=predicted), labels=["contract", "invoice", "receipt", "report"]
[[80  0  0  0]
 [ 0 80  0  0]
 [ 0  0 80  0]
 [ 0  0  0 80]]
```
