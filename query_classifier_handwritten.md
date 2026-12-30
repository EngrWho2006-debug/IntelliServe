## query_classifier_handwritten

20 hand-written queries not used in training.

Accuracy: 0.8000

```
              precision    recall  f1-score   support

     Account      1.000     0.750     0.857         4
     Billing      1.000     0.750     0.857         4
     General      0.571     1.000     0.727         4
      Refund      1.000     0.750     0.857         4
   Technical      0.750     0.750     0.750         4

    accuracy                          0.800        20
   macro avg      0.864     0.800     0.810        20
weighted avg      0.864     0.800     0.810        20

Confusion matrix (rows=true, cols=predicted), labels=["Account", "Billing", "General", "Refund", "Technical"]
[[3 0 1 0 0]
 [0 3 1 0 0]
 [0 0 4 0 0]
 [0 0 0 3 1]
 [0 0 1 0 3]]
```
