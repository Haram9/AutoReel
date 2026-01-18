from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
import os
import json
import random
from datetime import datetime
import google.generativeai as genai
from gtts import gTTS
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv('FLASK_SECRET_KEY', 'dev-secret-key')
CORS(app)

# Configuration
CONFIG = {
    "gemini_api_key": os.getenv('GEMINI_API_KEY'),
    "output_dir": "generated_videos",
    "temp_dir": "temp_files"
}

# Create directories
os.makedirs(CONFIG["output_dir"], exist_ok=True)
os.makedirs(CONFIG["temp_dir"], exist_ok=True)

# Initialize Gemini AI
if CONFIG["gemini_api_key"]:
    genai.configure(api_key=CONFIG["gemini_api_key"])
    model = genai.GenerativeModel('gemini-1.5-flash')
else:
    print("⚠️ WARNING: No Gemini API key found. Running in demo mode.")
    model = None

# Store active tasks (in-memory, use Redis in production)
active_tasks = {}

class SimpleVideoGenerator:
    def __init__(self):
        self.trending_topics = []
    
    def get_trending_topics(self):
        """Get trending topics - SIMPLIFIED VERSION"""
        topics = [
            {"title": "AI Tools Changing Content Creation", "source": "Tech", "score": 95, "emoji": "🤖"},
            {"title": "Mindfulness and Digital Detox", "source": "Wellness", "score": 88, "emoji": "🧘"},
            {"title": "Sustainable Living in 2024", "source": "Eco", "score": 85, "emoji": "🌱"},
            {"title": "Remote Work Productivity Hacks", "source": "Business", "score": 82, "emoji": "💼"},
            {"title": "Healthy Meal Prep Ideas", "source": "Food", "score": 78, "emoji": "🍎"},
            {"title": "Beginner's Guide to Investing", "source": "Finance", "score": 75, "emoji": "💰"},
            {"title": "Home Workout Routines", "source": "Fitness", "score": 72, "emoji": "🏋️"},
            {"title": "Future of Electric Vehicles", "source": "Auto", "score": 70, "emoji": "🚗"}
        ]
        
        # Shuffle for variety
        random.shuffle(topics)
        return topics[:6]
    
    def generate_script(self, topic):
        """Generate video script using Gemini AI or fallback"""
        if model:
            # Use Gemini AI if available
            prompt = f"""Create a 30-second short video script about: {topic}
            
            Requirements:
            - 3-4 short sentences
            - Add relevant emojis
            - Engaging and viral-worthy
            - End with a call to action
            
            Format each sentence on a new line with emoji."""
            
            try:
                response = model.generate_content(prompt)
                script_text = response.text
                
                # Parse into scenes
                scenes = [line.strip() for line in script_text.split('\n') if line.strip()][:4]
                
                return {
                    "success": True,
                    "full_script": script_text,
                    "scenes": scenes,
                    "hashtags": f"#{topic.replace(' ', '')} #trending #viral #shorts",
                    "is_ai_generated": True
                }
            except Exception as e:
                print(f"AI generation failed: {e}")
                # Fall through to fallback
                
        # Fallback script (no AI needed)
        fallback_scripts = [
            [
                f"Discover the power of {topic}! 🚀",
                f"This is changing everything! {random.choice(['✨', '⚡', '🔥'])}",
                f"Stay ahead of the curve! 📈",
                f"Follow for more insights! 👇"
            ],
            [
                f"Unlock the secrets of {topic}! 🔓",
                f"Transform your approach! 💫",
                f"Game-changing information! 🎯",
                f"Like and save for later! ❤️"
            ],
            [
                f"Master {topic} in minutes! ⏰",
                f"Pro tips you need to know! 💡",
                f"Revolutionary approach! 🌟",
                f"Share with a friend! 🔄"
            ]
        ]
        
        scenes = random.choice(fallback_scripts)
        
        return {
            "success": True,
            "full_script": " ".join(scenes),
            "scenes": scenes,
            "hashtags": f"#{topic.replace(' ', '')} #trending #viral #shorts #fyp",
            "is_ai_generated": False
        }
    
    def generate_voiceover(self, text, filename="voiceover.mp3"):
        """Generate TTS voiceover using gTTS (free)"""
        try:
            tts = gTTS(text=text, lang='en', slow=False)
            filepath = os.path.join(CONFIG["temp_dir"], filename)
            tts.save(filepath)
            return filepath
        except Exception as e:
            print(f"Voiceover generation failed: {e}")
            return None
    
    def simulate_video_creation(self, script_data, duration=30):
        """Simulate video creation (add moviepy later)"""
        # For now, just create a JSON file with video metadata
        # In Phase 2, replace with actual video creation
        
        video_data = {
            "id": f"video_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
            "topic": request.json.get('topic', 'Unknown'),
            "script": script_data,
            "duration": duration,
            "created_at": datetime.now().isoformat(),
            "status": "simulated",
            "video_path": f"/static/demo_video.mp4",  # Placeholder
            "message": "Video creation simulated. Install moviepy for real video generation."
        }
        
        # Save metadata
        metadata_file = os.path.join(CONFIG["output_dir"], f"{video_data['id']}.json")
        with open(metadata_file, 'w') as f:
            json.dump(video_data, f, indent=2)
        
        return video_data

# Initialize generator
video_gen = SimpleVideoGenerator()

# Flask Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/status', methods=['GET'])
def api_status():
    """Check API status"""
    return jsonify({
        "status": "online",
        "version": "1.0",
        "ai_enabled": model is not None,
        "features": ["trending_topics", "script_generation", "voiceover"],
        "video_generation": "simulated"
    })

@app.route('/api/trending', methods=['GET'])
def get_trending():
    """Get trending topics"""
    try:
        topics = video_gen.get_trending_topics()
        return jsonify({
            "success": True,
            "topics": topics,
            "count": len(topics)
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
            "topics": []
        }), 500

@app.route('/api/generate', methods=['POST'])
def generate_video():
    """Generate a video"""
    try:
        data = request.json
        topic = data.get('topic', 'AI Technology')
        duration = int(data.get('duration', 30))
        
        # Generate task ID
        task_id = f"task_{datetime.now().strftime('%Y%m%d%H%M%S')}"
        
        # Store as processing
        active_tasks[task_id] = {
            "status": "processing",
            "progress": 10,
            "topic": topic,
            "started_at": datetime.now().isoformat()
        }
        
        # Step 1: Generate script (immediate)
        script_data = video_gen.generate_script(topic)
        active_tasks[task_id]["progress"] = 40
        active_tasks[task_id]["script"] = script_data
        
        # Step 2: Generate voiceover
        voiceover_file = video_gen.generate_voiceover(script_data["full_script"])
        active_tasks[task_id]["progress"] = 60
        active_tasks[task_id]["voiceover"] = voiceover_file is not None
        
        # Step 3: Simulate video creation
        video_data = video_gen.simulate_video_creation(script_data, duration)
        active_tasks[task_id]["progress"] = 100
        active_tasks[task_id]["status"] = "completed"
        active_tasks[task_id]["video_data"] = video_data
        
        return jsonify({
            "success": True,
            "task_id": task_id,
            "message": "Video generation started",
            "data": video_data
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/task/<task_id>', methods=['GET'])
def get_task_status(task_id):
    """Get task status"""
    task = active_tasks.get(task_id, {"status": "not_found"})
    return jsonify(task)

@app.route('/api/videos', methods=['GET'])
def list_videos():
    """List generated videos"""
    try:
        videos = []
        for filename in os.listdir(CONFIG["output_dir"]):
            if filename.endswith('.json'):
                filepath = os.path.join(CONFIG["output_dir"], filename)
                with open(filepath, 'r') as f:
                    video_data = json.load(f)
                    videos.append(video_data)
        
        return jsonify({
            "success": True,
            "videos": videos,
            "count": len(videos)
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
            "videos": []
        }), 500

@app.route('/api/simulate-post', methods=['POST'])
def simulate_post():
    """Simulate social media posting"""
    data = request.json
    platform = data.get('platform', 'instagram')
    caption = data.get('caption', 'Check out this video!')
    
    return jsonify({
        "success": True,
        "platform": platform,
        "caption": caption,
        "message": f"Post to {platform} simulated successfully",
        "note": "Enable selenium and add credentials for real posting"
    })

@app.route('/api/schedule', methods=['POST'])
def schedule_automation():
    """Schedule automated video creation"""
    data = request.json
    frequency = data.get('frequency', 'daily')
    
    # In a real app, store in database
    schedule_id = f"schedule_{datetime.now().strftime('%Y%m%d%H%M%S')}"
    
    return jsonify({
        "success": True,
        "schedule_id": schedule_id,
        "frequency": frequency,
        "message": f"Scheduled for {frequency} automation",
        "next_run": "2024-01-01T09:00:00",  # Mock
        "note": "Install APScheduler for real scheduling"
    })

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    
    print("=" * 50)
    print("🚀 AutoReel AI Backend Started")
    print("=" * 50)
    print(f"📁 Output directory: {CONFIG['output_dir']}")
    print(f"🤖 AI Enabled: {model is not None}")
    print(f"🌐 Server running on: http://localhost:{port}")
    print("=" * 50)
    
    app.run(host='0.0.0.0', port=port, debug=True)