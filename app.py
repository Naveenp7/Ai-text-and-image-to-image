import os
import json
import uuid
import torch
from datetime import datetime
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from diffusers import StableDiffusionPipeline, StableDiffusionImg2ImgPipeline, StableDiffusionInpaintPipeline
from PIL import Image
import numpy as np
import sqlite3

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configuration
app.config['OUTPUT_FOLDER'] = os.path.join('static', 'outputs')
app.config['ALLOWED_EXTENSIONS'] = {'png', 'jpg', 'jpeg'}
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload size

# Create output directory if it doesn't exist
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

# Initialize database
def init_db():
    conn = sqlite3.connect('database/image_history.db')
    cursor = conn.cursor()
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS images (
        id TEXT PRIMARY KEY,
        prompt TEXT,
        negative_prompt TEXT,
        width INTEGER,
        height INTEGER,
        steps INTEGER,
        guidance_scale REAL,
        seed INTEGER,
        timestamp TEXT,
        filename TEXT,
        user_id TEXT
    )
    ''')
    conn.commit()
    conn.close()

# Initialize models
def load_models():
    # Check if CUDA is available
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Using device: {device}")
    
    # Load text-to-image model
    text2img_model = StableDiffusionPipeline.from_pretrained(
        "runwayml/stable-diffusion-v1-5",
        torch_dtype=torch.float16 if device == "cuda" else torch.float32
    )
    text2img_model = text2img_model.to(device)
    
    # We'll load these models on demand to save memory
    img2img_model = None
    inpaint_model = None
    
    return {
        "text2img": text2img_model,
        "img2img": img2img_model,
        "inpaint": inpaint_model,
        "device": device
    }

# Global variables
models = None

# Helper functions
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

def save_image_metadata(image_id, prompt, negative_prompt, width, height, steps, guidance_scale, seed, filename, user_id=None):
    conn = sqlite3.connect('database/image_history.db')
    cursor = conn.cursor()
    timestamp = datetime.now().isoformat()
    
    cursor.execute(
        "INSERT INTO images VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (image_id, prompt, negative_prompt, width, height, steps, guidance_scale, seed, timestamp, filename, user_id)
    )
    
    # Also save as JSON file alongside the image
    metadata = {
        "id": image_id,
        "prompt": prompt,
        "negative_prompt": negative_prompt,
        "width": width,
        "height": height,
        "steps": steps,
        "guidance_scale": guidance_scale,
        "seed": seed,
        "timestamp": timestamp,
        "filename": filename,
        "user_id": user_id
    }
    
    json_path = os.path.join(app.config['OUTPUT_FOLDER'], f"{image_id}.json")
    with open(json_path, 'w') as f:
        json.dump(metadata, f, indent=2)
    
    conn.commit()
    conn.close()
    
    return metadata

# Safety filter function (basic implementation)
def is_prompt_safe(prompt):
    # List of unsafe keywords (this is a very basic implementation)
    unsafe_keywords = [
        "nude", "naked", "porn", "pornographic", "explicit", "sex", "sexual",
        "nsfw", "xxx", "adult", "offensive", "illegal"
    ]
    
    prompt_lower = prompt.lower()
    for keyword in unsafe_keywords:
        if keyword in prompt_lower:
            return False
    
    return True

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate():
    global models
    
    # Get parameters from request
    data = request.json
    prompt = data.get('prompt', '')
    negative_prompt = data.get('negative_prompt', '')
    width = int(data.get('width', 512))
    height = int(data.get('height', 512))
    steps = int(data.get('steps', 30))
    guidance_scale = float(data.get('guidance_scale', 7.5))
    seed = data.get('seed')
    
    # Safety check
    if not is_prompt_safe(prompt):
        return jsonify({
            "error": "Your prompt contains inappropriate content. Please modify it."
        }), 400
    
    # Set random seed if not provided
    if seed is None or seed == -1:
        seed = torch.randint(0, 2**32, (1,)).item()
    else:
        seed = int(seed)
    
    # Generate image
    try:
        generator = torch.Generator(device=models["device"]).manual_seed(seed)
        image = models["text2img"](
            prompt=prompt,
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            generator=generator
        ).images[0]
        
        # Save image
        image_id = str(uuid.uuid4())
        filename = f"{image_id}.png"
        image_path = os.path.join(app.config['OUTPUT_FOLDER'], filename)
        image.save(image_path)
        
        # Save metadata
        metadata = save_image_metadata(
            image_id, prompt, negative_prompt, width, height, steps, guidance_scale, seed, filename
        )
        
        return jsonify({
            "success": True,
            "image": f"/static/outputs/{filename}",
            "metadata": metadata
        })
    
    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500

@app.route('/img2img', methods=['POST'])
def img2img():
    global models
    
    # Load img2img model if not already loaded
    if models["img2img"] is None:
        models["img2img"] = StableDiffusionImg2ImgPipeline(
            vae=models["text2img"].vae,
            text_encoder=models["text2img"].text_encoder,
            tokenizer=models["text2img"].tokenizer,
            unet=models["text2img"].unet,
            scheduler=models["text2img"].scheduler,
            safety_checker=models["text2img"].safety_checker,
            feature_extractor=models["text2img"].feature_extractor,
        ).to(models["device"])
    
    # Get parameters from request
    prompt = request.form.get('prompt', '')
    negative_prompt = request.form.get('negative_prompt', '')
    width = int(request.form.get('width', 512))
    height = int(request.form.get('height', 512))
    steps = int(request.form.get('steps', 30))
    guidance_scale = float(request.form.get('guidance_scale', 7.5))
    strength = float(request.form.get('strength', 0.75))  # How much to transform the image
    seed = request.form.get('seed')
    
    # Safety check
    if not is_prompt_safe(prompt):
        return jsonify({
            "error": "Your prompt contains inappropriate content. Please modify it."
        }), 400
    
    # Check if image was uploaded
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "No image selected"}), 400
    
    if not allowed_file(file.filename):
        return jsonify({"error": "File type not allowed"}), 400
    
    # Set random seed if not provided
    if seed is None or seed == -1 or seed == '':
        seed = torch.randint(0, 2**32, (1,)).item()
    else:
        seed = int(seed)
    
    try:
        # Process the uploaded image
        init_image = Image.open(file.stream).convert("RGB")
        init_image = init_image.resize((width, height))
        
        # Generate image
        generator = torch.Generator(device=models["device"]).manual_seed(seed)
        image = models["img2img"](
            prompt=prompt,
            negative_prompt=negative_prompt,
            image=init_image,
            strength=strength,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            generator=generator
        ).images[0]
        
        # Save image
        image_id = str(uuid.uuid4())
        filename = f"{image_id}.png"
        image_path = os.path.join(app.config['OUTPUT_FOLDER'], filename)
        image.save(image_path)
        
        # Save metadata
        metadata = save_image_metadata(
            image_id, prompt, negative_prompt, width, height, steps, guidance_scale, seed, filename
        )
        
        return jsonify({
            "success": True,
            "image": f"/static/outputs/{filename}",
            "metadata": metadata
        })
    
    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500

@app.route('/inpaint', methods=['POST'])
def inpaint():
    global models
    
    # Load inpaint model if not already loaded
    if models["inpaint"] is None:
        models["inpaint"] = StableDiffusionInpaintPipeline.from_pretrained(
            "runwayml/stable-diffusion-inpainting",
            torch_dtype=torch.float16 if models["device"] == "cuda" else torch.float32
        ).to(models["device"])
    
    # Get parameters from request
    prompt = request.form.get('prompt', '')
    negative_prompt = request.form.get('negative_prompt', '')
    steps = int(request.form.get('steps', 30))
    guidance_scale = float(request.form.get('guidance_scale', 7.5))
    seed = request.form.get('seed')
    
    # Safety check
    if not is_prompt_safe(prompt):
        return jsonify({
            "error": "Your prompt contains inappropriate content. Please modify it."
        }), 400
    
    # Check if image and mask were uploaded
    if 'image' not in request.files or 'mask' not in request.files:
        return jsonify({"error": "Both image and mask must be uploaded"}), 400
    
    image_file = request.files['image']
    mask_file = request.files['mask']
    
    if image_file.filename == '' or mask_file.filename == '':
        return jsonify({"error": "Both image and mask must be selected"}), 400
    
    if not allowed_file(image_file.filename) or not allowed_file(mask_file.filename):
        return jsonify({"error": "File type not allowed"}), 400
    
    # Set random seed if not provided
    if seed is None or seed == -1 or seed == '':
        seed = torch.randint(0, 2**32, (1,)).item()
    else:
        seed = int(seed)
    
    try:
        # Process the uploaded image and mask
        init_image = Image.open(image_file.stream).convert("RGB")
        mask_image = Image.open(mask_file.stream).convert("RGB")
        
        width, height = init_image.size
        mask_image = mask_image.resize((width, height))
        
        # Generate image
        generator = torch.Generator(device=models["device"]).manual_seed(seed)
        image = models["inpaint"](
            prompt=prompt,
            negative_prompt=negative_prompt,
            image=init_image,
            mask_image=mask_image,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            generator=generator
        ).images[0]
        
        # Save image
        image_id = str(uuid.uuid4())
        filename = f"{image_id}.png"
        image_path = os.path.join(app.config['OUTPUT_FOLDER'], filename)
        image.save(image_path)
        
        # Save metadata
        metadata = save_image_metadata(
            image_id, prompt, negative_prompt, width, height, steps, guidance_scale, seed, filename
        )
        
        return jsonify({
            "success": True,
            "image": f"/static/outputs/{filename}",
            "metadata": metadata
        })
    
    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500

@app.route('/history', methods=['GET'])
def get_history():
    limit = request.args.get('limit', 20, type=int)
    user_id = request.args.get('user_id', None)
    
    conn = sqlite3.connect('database/image_history.db')
    cursor = conn.cursor()
    
    if user_id:
        cursor.execute(
            "SELECT * FROM images WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?",
            (user_id, limit)
        )
    else:
        cursor.execute(
            "SELECT * FROM images ORDER BY timestamp DESC LIMIT ?",
            (limit,)
        )
    
    rows = cursor.fetchall()
    conn.close()
    
    columns = ['id', 'prompt', 'negative_prompt', 'width', 'height', 'steps', 
               'guidance_scale', 'seed', 'timestamp', 'filename', 'user_id']
    
    results = []
    for row in rows:
        result = {columns[i]: row[i] for i in range(len(columns))}
        result['image_url'] = f"/static/outputs/{result['filename']}"
        results.append(result)
    
    return jsonify(results)

# Serve static files
@app.route('/static/outputs/<filename>')
def serve_image(filename):
    return send_from_directory(app.config['OUTPUT_FOLDER'], filename)

# Initialize app
if __name__ == '__main__':
    # Create database directory if it doesn't exist
    os.makedirs('database', exist_ok=True)
    
    # Initialize database
    init_db()
    
    # Load models
    models = load_models()
    
    # Run app
    app.run(host='0.0.0.0', port=7860, debug=True)