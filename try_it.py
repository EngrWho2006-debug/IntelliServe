"""Interactive tester: python -m ai_modules.try_it"""
from pathlib import Path

from ai_modules.document_processing.extractor import process_document
from ai_modules.fraud_detection.predictor import detect_fraud
from ai_modules.query_classifier.predictor import classify_query
from ai_modules.sentiment_analysis.predictor import analyze_sentiment


def main():
    while True:
        choice = input("\n1 Sentiment  2 Query  3 Fraud  4 Document  q Quit : ").strip().lower()
        try:
            if choice == "1":
                print(analyze_sentiment(input("Review: ")))
            elif choice == "2":
                print(classify_query(input("Query: ")))
            elif choice == "3":
                amount = float(input("Amount: "))
                age = int(input("Account age (days): "))
                moved = input("Location changed? (y/n): ").strip().lower() == "y"
                print(detect_fraud("TEST", amount, age, moved))
            elif choice == "4":
                path = input("File path: ").strip().strip('"')
                print(process_document(path, Path(path).name))
            elif choice == "q":
                break
        except ValueError as exc:
            print("Invalid input:", exc)


if __name__ == "__main__":
    main()
