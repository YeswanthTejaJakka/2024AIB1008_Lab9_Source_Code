import numpy as np
from sklearn.linear_model import LinearRegression
import joblib

X = np.array([[1], [2], [3], [4], [5], [6], [7], [8], [9], [10]])
y = np.array([10, 20, 32, 44, 55, 63, 75, 84, 92, 98])

model = LinearRegression()
model.fit(X, y)

joblib.dump(model, 'student_model.pkl')