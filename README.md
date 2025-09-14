# AI Text-to-Image Generator

A modern web application for generating images from text prompts using Stable Diffusion. This application supports text-to-image generation, image-to-image transformation, and inpainting.

## Features

### Core Functionality
- **Text-to-Image**: Generate images from text descriptions
- **Image-to-Image**: Refine existing images with text prompts
- **Inpainting**: Edit specific areas of an image using a brush tool

### Advanced Features
- Adjustable settings (width, height, steps, guidance scale, seed)
- Image history and gallery
- Downloadable images
- Metadata viewing
- Safety filters for prompts

## Tech Stack

- **Backend**: Python with Flask, Hugging Face Diffusers, PyTorch
- **Frontend**: HTML, TailwindCSS, Vanilla JavaScript
- **Database**: SQLite for image history

## Installation

### Prerequisites

- Python 3.8 or higher
- CUDA-compatible GPU (recommended for faster generation)

### Setup

1. Clone the repository:
   ```
   git clone <repository-url>
   cd text-to-image-app
   ```

2. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

3. Run the application:
   ```
   python app.py
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:7860
   ```

## Usage

### Text-to-Image
1. Enter a text prompt describing the image you want to generate
2. Adjust settings as desired (optional)
3. Click "Generate Image"

### Image-to-Image
1. Select "Image to Image" mode
2. Upload a base image
3. Enter a text prompt to guide the transformation
4. Adjust the strength slider to control how much to change the original image
5. Click "Generate Image"

### Inpainting
1. Select "Inpainting" mode
2. Upload an image
3. Use the brush tool to paint over areas you want to change
4. Enter a text prompt describing what should replace the masked area
5. Click "Generate Image"

## Configuration

The application can be configured by modifying the following settings in `app.py`:

- `OUTPUT_FOLDER`: Where generated images are saved
- `ALLOWED_EXTENSIONS`: Allowed image file types
- `MAX_CONTENT_LENGTH`: Maximum upload file size

## Future Enhancements

- User authentication
- Cloud storage integration
- Additional model options
- Prompt templates and enhancers
- Multi-language support
- Dark/light theme toggle

## License

This project is licensed under the MIT License - see the LICENSE file for details.