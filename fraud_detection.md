## fraud_detection

Isolation Forest trained on synthetic normal transactions only; threshold picked on a validation set. SYNTHETIC data: these numbers do not show real-world fraud performance.

Accuracy: 0.9921

```
              precision    recall  f1-score   support

      normal      0.996     0.996     0.996      4000
  suspicious      0.920     0.915     0.917       200

    accuracy                          0.992      4200
   macro avg      0.958     0.956     0.957      4200
weighted avg      0.992     0.992     0.992      4200

Confusion matrix (rows=true, cols=predicted), labels=["normal", "suspicious"]
[[3984   16]
 [  17  183]]
```
