# Chatbot using Hugging Face API

This is a simple chatbot application that uses Hugging Face's Inference API to generate responses. It features a modern UI with **Sidebar Menu**, **Markdown Support**, and **Typing Animation**.

## Features
- User-friendly chat interface
- Real-time responses from Hugging Face models
- Markdown rendering (bold, italic, lists, links, code blocks)
- Typing animation for natural responses
- Dark mode support
- Responsive design for mobile and desktop
- Error handling and loading states

## Installation

### Prerequisites
- Python 3.7+
- Hugging Face API Token (Get one from [huggingface.co](https://huggingface.co/))  

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/chatbot-using-hugging-face-api.git
   cd chatbot-using-hugging-face-api
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Create a .env file**
   Copy the `.env.example` file to `.env` and add your Hugging Face token:
   ```bash
   cp .env.example .env
   ```

   Open `.env` and add your token:
   ```env
   HUGGINGFACE_API_TOKEN=your_huggingface_token_here
   ```

### Configuration

You can change the model and API endpoint in `app.py` if needed:

```python
HUGGINGFACE_API_URL = "https://api-inference.huggingface.co/models/gpt2"  # Default model
HUGGINGFACE_API_TOKEN = os.getenv("HUGGINGFACE_API_TOKEN")
```

## Usage

### Run the application

Start the development server:
```bash
uvicorn app:app --reload --host [IP_ADDRESS]
```

Open your browser and go to:
[http://localhost:8000](http://localhost:8000)

### Usage in Production

For production deployment, use a production-ready WSGI server like Gunicorn:
```bash
gunicorn app:app --workers 4 --bind [IP_ADDRESS]
```

## Project Structure

```
chatbot-using-hugging-face-api/
├── app.py                # Main FastAPI application
├── requirements.txt      # Project dependencies
├── templates/
│   └── index.html        # Main chat interface
├── static/
│   └── styles.css        # CSS styles
│   └── script.js         # JavaScript logic
└── .env.example          # Environment variable template
```

## Technology Stack

### Backend
- **FastAPI** - High-performance Python web framework
- **Uvicorn** - ASGI server
- **Requests** - HTTP library for API calls

### Frontend
- **HTML5** - Semantic structure
- **CSS3** - Modern styling and animations
- **Vanilla JavaScript** - Client-side logic and API integration

### AI/ML
- **Hugging Face Inference API** - Text generation
- **GPT-2 Model** - Default language model (customizable)

## Troubleshooting

### CORS errors
If you encounter CORS issues:
```python
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins (not recommended for production)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### API token not found
Ensure you have a `.env` file with:
```env
HUGGINGFACE_API_TOKEN=your_token
```

### Slow responses
- The first response may be slow as the model loads
- Check your internet connection speed
- Hugging Face API rate limits may apply

### Model not found
Verify the model name in `app.py` is correct and available:
```python
HUGGINGFACE_API_URL = "https://api-inference.huggingface.co/models/your-model"
```

## Customization

### Change model
To use a different Hugging Face model, update the `HUGGINGFACE_API_URL` in `app.py`:
```python
HUGGINGFACE_API_URL = "https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium"
```

### Add new features
- **Save chat history**: Store messages in a database or file
- **User authentication**: Add user accounts and login system
- **File upload**: Process PDFs or other documents
- **Multi-turn conversation**: Maintain context across multiple messages
- **Streaming responses**: Use streaming API for faster response display

## Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Hugging Face](https://huggingface.co/) - For the Inference API and models
- [FastAPI](https://fastapi.tiangolo.com/) - For the web framework
- [Tailwind CSS](https://tailwindcss.com/) - For the utility-first CSS framework
- [Heroicons](https://heroicons.com/) - For UI icons

## Support

If you encounter any issues or have questions, please:
1. Check the troubleshooting section above
2. Review the [Hugging Face API documentation](https://huggingface.co/docs/api-inference/)
3. Open an issue in the repository
4. Contact the maintainer at [your-email]

---

**Made with ❤️ for AI-powered conversations**
