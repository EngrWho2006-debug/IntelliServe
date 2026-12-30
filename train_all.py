from ai_modules.document_processing import train as documents
from ai_modules.fraud_detection import train as fraud
from ai_modules.query_classifier import train as queries
from ai_modules.sentiment_analysis import train as sentiment

for module in (sentiment, queries, fraud, documents):
    module.main()
