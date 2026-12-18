# From Cleveland records to a prediction

Team 68 · [Setup and demo](README.md)

## What does the classifier predict?

The original Cleveland data contains 303 records. We mapped `num = 0` to **no disease recorded** and `num = 1–4` to **disease recorded**. This matches the project question and avoids dividing a small sample into several sparse groups. The model does not estimate disease subtype, severity or future risk.

## 1. Training and selection

The team trained and compared models in the Week 3 notebook. The web app loads the selected pipeline once at startup.

```mermaid
flowchart TD
    A["303 records · binary target"] --> B["Stratified 80/20 split · seed 42"]
    B --> C["242 training records"]
    B --> D["61 held-out test records"]
    C --> E["Five stratified folds · seven configurations"]
    E --> F["Compare mean disease-class F1"]
    F --> G["Refit Logistic Regression pipeline on all 242"]
    G --> H["Evaluate fixed pipeline"]
    D --> H
    G --> I["Save model.joblib"]
```

Stratification keeps the class proportions similar across splits. Each fold learns its own preprocessing parameters on four parts, then scores the fifth. A single scikit-learn Pipeline keeps the scaler, imputer, encoder and model together. Fitting them manually before cross-validation would let validation records influence those transformations.

### Why Logistic Regression?

F1 balances precision (how often a positive prediction is correct) and recall (how many recorded positives the model finds). We compared all configurations on the same five folds, using class 1 as positive.

| Configuration | Mean CV F1 ± standard deviation | Test F1 |
| --- | ---: | ---: |
| Logistic Regression | **0.821 ± 0.015** | 0.847 |
| Linear SVM | 0.813 ± 0.024 | 0.867 |
| Decision Tree, depth 3 | 0.775 ± 0.038 | 0.772 |
| RBF SVM | 0.768 ± 0.022 | **0.947** |
| KNN, 5 neighbors | 0.748 ± 0.070 | 0.900 |
| Polynomial SVM, degree 2 | 0.742 ± 0.050 | 0.857 |
| Decision Tree, depth 5 | 0.738 ± 0.052 | 0.780 |

Logistic Regression had the highest mean CV F1 and the smallest variation across folds. The narrow lead over Linear SVM does not establish a decisive advantage. RBF SVM led on the 61 test records. Choosing a model by that score would turn the test set into another selection step.

Logistic Regression adds up weighted features and an intercept. A sigmoid converts the sum into a score between 0 and 1. We used `C=1.0` as a starting regularization setting and `max_iter=2000` to allow the solver enough iterations to converge. These were fixed settings, with no claim of optimality.

On the test set, the selected model correctly classified 27 negatives and 25 positives. It produced 6 false alarms and missed 3 positives. Accuracy was 52/61 (85.2%) and recall was 25/28 (89.3%).

## 2. Prediction in the app

```mermaid
flowchart TD
    A["Angular console · Three.js controls"] --> B["One JSON record or a CSV of up to 500 rows"]
    B --> C["Django POST /predict · validate each row"]
    C -->|Invalid| D["Return field errors and skip prediction"]
    C -->|Valid or warning| E["Add max_hr_pct and order the columns"]
    E --> F["Saved preprocessing → Logistic Regression"]
    F --> G["Class 1 score and predicted label"]
    D --> H["Combine rows in input order"]
    G --> H
    H --> I["JSON for the screen"]
    H --> J["PDF via /predict?pdf"]
```

The browser and server share `fields.json`. Django checks numeric values, allowed codes, limits and step sizes. A value outside the original dataset range can still pass the app's wider demo limits. For example, age 85 gets a warning because the original ages were 29–77. Age 111 exceeds the app limit of 110 and blocks that row. These limits are input checks, not medical reference ranges.

The server derives a 14th input, `max_hr_pct = thalach / (220 - age)`. Sample A gives 149 / (220 − 51) ≈ 0.882. The feature is stored as a ratio. The server then matches the column order expected by the saved model.

| Input group | Saved transformation | Reason |
| --- | --- | --- |
| age, trestbps, chol, thalach, oldpeak, max_hr_pct | StandardScaler | Put measurements with different units on comparable scales. |
| ca | Most frequent value, then scaling | Handle missing training values and preserve the vessel count. |
| cp, restecg, slope, thal | Most frequent value, then one-hot encoding | Use category indicators so numeric codes do not imply equal distances. |
| sex, fbs, exang | Pass through | These flags already use 0 and 1. |

The training data had missing values in `ca` and `thal`. The live interface requires all 13 fields so a user can correct omissions. The server calls `predict_proba` with the fitted pipeline. It never refits the scaler or classifier on an upload.

A class 1 score **above 0.5** gives “Disease recorded”. At or below 0.5 the result is “No disease recorded”. Sample A scores about 0.029 and Sample B about 0.999. These scores have not been validated as individual medical risks. Predictions outside the training range deserve extra caution.
