import pickle
from sklearn.linear_model import LinearRegression
import numpy as np

# Create a simple dummy model so you can finish the lab
X = np.array([[1], [2], [3], [4], [5]])
y = np.array([10, 20, 30, 40, 50])
model = LinearRegression().fit(X, y)

# Save it properly as a binary pickle file
with open('student_model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("✅ student_model.pkl has been repaired!")