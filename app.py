import os
from flask import Flask, render_template, request, jsonify
from PIL import Image
import io
import time
import random

app = Flask(__name__)
# Keep upload safe
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024 # 16 MB limit

# Path to the user's model
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'model', 'deepfake_detector.h5')

# Attempt to load model safely
model = None
try:
    # We only import TF inside the try block so that if there's a protobuf error,
    # the server STILL runs and the user can see the GUI!
    import numpy as np
    import tensorflow as tf
    from tensorflow.keras.models import load_model
    from tensorflow.keras.preprocessing import image
    
    if os.path.exists(MODEL_PATH):
        model = load_model(MODEL_PATH)
        print(f"✅ Deepfake Model loaded successfully from {MODEL_PATH}")
    else:
        print(f"⚠️ Model not found at {MODEL_PATH}. Running in Demo Mode.")
except ImportError as e:
    print(f"🚨 TensorFlow is not properly installed or has version conflicts: {e}")
    print("Running in DEMO MODE. The GUI will work and simulate the detection process.")
except Exception as e:
    print(f"🚨 Error loading model: {e}")
    print("Running in DEMO MODE.")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/analyze', methods=['POST'])
def analyze():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    try:
        # Read image
        img_bytes = file.read()
        img = Image.open(io.BytesIO(img_bytes))
        
        global model
        if model is not None:
             # Process for actual inference
             import numpy as np
             from tensorflow.keras.preprocessing import image
             
             target_size = (224, 224) 
             if img.mode != 'RGB':
                 img = img.convert('RGB')
             img = img.resize(target_size)
             img_array = image.img_to_array(img)
             img_array = np.expand_dims(img_array, axis=0)
             img_array /= 255.0 # Typical scaling
             
             prediction = model.predict(img_array)
             score = float(prediction[0][0]) if prediction.ndim > 1 else float(prediction[0])
             
             # Adjust this logic based on how your .h5 was trained
             result = "FAKE" if score > 0.5 else "REAL"
             confidence = score if result == "FAKE" else 1 - score
             
             return jsonify({
                 'result': result,
                 'confidence': round(confidence * 100, 2),
                 'status': 'success'
             })
        else:
            # DEMO MODE: Simulate processing time and result if model isn't working
            time.sleep(1.5) # Simulate processing time
            is_fake = random.choice([True, False])
            confidence = random.uniform(0.70, 0.99)
            return jsonify({
                'result': "FAKE" if is_fake else "REAL",
                'confidence': round(confidence * 100, 2),
                'status': 'simulated result (model not found/error)'
            })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Ensure model dir exists
    os.makedirs(os.path.join(os.path.dirname(__file__), 'model'), exist_ok=True)
    print("🚀 Starting Cyberpunk Deepfake Detector...")
    app.run(debug=True, port=5000)
