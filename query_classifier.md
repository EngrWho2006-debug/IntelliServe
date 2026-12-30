## query_classifier

Bitext support data + synthetic Technical examples, 1000 per class, 80/20 split. Both are template-generated, so this score is optimistic.

Accuracy: 1.0000

```
              precision    recall  f1-score   support

     Account      1.000     1.000     1.000       200
     Billing      1.000     1.000     1.000       200
     General      1.000     1.000     1.000       200
      Refund      1.000     1.000     1.000       200
   Technical      1.000     1.000     1.000       200

    accuracy                          1.000      1000
   macro avg      1.000     1.000     1.000      1000
weighted avg      1.000     1.000     1.000      1000

Confusion matrix (rows=true, cols=predicted), labels=["Account", "Billing", "General", "Refund", "Technical"]
[[200   0   0   0   0]
 [  0 200   0   0   0]
 [  0   0 200   0   0]
 [  0   0   0 200   0]
 [  0   0   0   0 200]]
```
