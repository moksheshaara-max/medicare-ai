# ============================================
# 🏥 MEDICARE AI - ULTIMATE BACKEND
# ============================================

from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai
import os
from dotenv import load_dotenv
import json
from datetime import datetime
import base64

# Load secret keys
load_dotenv()

app = Flask(__name__)
CORS(app)

# Setup Gemini AI
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    model = genai.GenerativeModel('gemini-flash-latest')
    vision_model = genai.GenerativeModel('gemini-flash-latest')
    print("✅ Gemini AI Connected Successfully!")
else:
    print("⚠️ WARNING: No Gemini API key found!")
    model = None
    vision_model = None

# Language mapping
LANGUAGE_NAMES = {
    "hi-IN": "Hindi", "en-IN": "English", "ta-IN": "Tamil",
    "te-IN": "Telugu", "bn-IN": "Bengali", "mr-IN": "Marathi",
    "gu-IN": "Gujarati", "kn-IN": "Kannada", "ml-IN": "Malayalam",
    "pa-IN": "Punjabi"
}

# In-memory database (for hackathon demo)
chat_sessions = {}
patient_history = []
alerts_database = []


# ============================================
# 🏠 HOME
# ============================================
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "status": "running",
        "version": "2.0",
        "message": "🏥 MediCare AI Backend - Full Features Active!",
        "features": [
            "AI Triage", "Voice Response", "Photo Analysis",
            "Chat Mode", "GPS Location", "Emergency Alerts",
            "Health History", "Medicine Reminders"
        ]
    })


# ============================================
# 🩺 MAIN TRIAGE (Enhanced)
# ============================================
@app.route("/api/triage", methods=["POST"])
def triage():
    try:
        data = request.json
        symptoms = data.get("symptoms", "")
        age = data.get("age", 0)
        gender = data.get("gender", "unknown")
        language = data.get("language", "en-IN")
        
        lang_name = LANGUAGE_NAMES.get(language, "English")
        
        print(f"\n📩 Triage Request: {symptoms[:50]}...")
        
        if not symptoms:
            return jsonify({"error": "No symptoms provided"}), 400
        
        if not model:
            return jsonify({
                "severity": "Medium",
                "diagnosis": "AI not configured.",
                "remedies": "Consult a doctor.",
                "clinicInfo": "Visit nearest PHC."
            })
        
        prompt = f"""You are MediCare AI - an advanced medical triage assistant for rural India.

Patient: {age}yr {gender}
Symptoms: {symptoms}
Language: {lang_name}

Respond ONLY with valid JSON (no markdown, no extra text):
{{
    "severity": "Critical/High/Medium/Low",
    "diagnosis": "Concise medical assessment in {lang_name} only",
    "remedies": "Numbered home remedies in {lang_name} only",
    "clinicInfo": "Where to seek help in {lang_name} only",
    "speakText": "Brief 2-sentence summary in {lang_name} for text-to-speech",
    "possibleConditions": ["condition1", "condition2", "condition3"],
    "warningSigns": "Symptoms that need immediate doctor visit in {lang_name}",
    "preventionTips": "How to prevent recurrence in {lang_name}"
}}

RULES:
- Critical = Life threatening, call 108 NOW
- High = Doctor within hours
- Medium = Doctor within 1-2 days
- Low = Home care
- For children<5 or elderly>65: increase severity
- Include Ayurvedic remedies (Tulsi, Ginger, Turmeric)
- Be concise but informative
- Write ONLY in {lang_name} - no English unless language is English"""
        
        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        # Clean markdown
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        response_text = response_text.strip()
        
        try:
            result = json.loads(response_text)
            
            # Save to history
            patient_history.append({
                "timestamp": datetime.now().isoformat(),
                "symptoms": symptoms,
                "age": age,
                "gender": gender,
                "severity": result.get("severity"),
                "diagnosis": result.get("diagnosis", "")[:100]
            })
            
            print(f"✅ Severity: {result.get('severity')}")
            return jsonify(result)
            
        except json.JSONDecodeError:
            return jsonify({
                "severity": "Medium",
                "diagnosis": response_text[:500],
                "remedies": "Visit nearest health center.",
                "clinicInfo": "Contact ASHA worker.",
                "speakText": "Please consult a doctor for accurate diagnosis.",
                "possibleConditions": [],
                "warningSigns": "",
                "preventionTips": ""
            })

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return jsonify({
            "severity": "Medium",
            "diagnosis": f"Could not process: {str(e)[:100]}",
            "remedies": "Stay hydrated, rest.",
            "clinicInfo": "Visit PHC or call 108.",
            "speakText": "Please visit a doctor.",
            "possibleConditions": [],
            "warningSigns": "",
            "preventionTips": ""
        }), 500


# ============================================
# 📸 PHOTO ANALYSIS (NEW!)
# ============================================
@app.route("/api/analyze-image", methods=["POST"])
def analyze_image():
    try:
        data = request.json
        image_data = data.get("image", "")
        description = data.get("description", "")
        language = data.get("language", "en-IN")
        lang_name = LANGUAGE_NAMES.get(language, "English")
        
        if not image_data:
            return jsonify({"error": "No image provided"}), 400
        
        if not vision_model:
            return jsonify({"error": "AI not configured"}), 500
        
        # Remove data URL prefix
        if "," in image_data:
            image_data = image_data.split(",")[1]
        
        # Decode base64 image
        image_bytes = base64.b64decode(image_data)
        
        # Create image part for Gemini
        image_part = {
            "mime_type": "image/jpeg",
            "data": image_bytes
        }
        
        prompt = f"""You are a medical AI analyzing a health-related image.

Additional context: {description if description else "No description provided"}
Response language: {lang_name}

Analyze this image and respond with ONLY valid JSON:
{{
    "condition": "Identified condition or observation in {lang_name}",
    "severity": "Critical/High/Medium/Low",
    "description": "Detailed description in {lang_name}",
    "recommendations": "What to do in {lang_name}",
    "shouldSeeDoctor": true or false,
    "urgency": "How soon to see doctor in {lang_name}"
}}

IMPORTANT:
- This is for rural healthcare guidance
- Be informative but conservative
- Always recommend professional consultation for serious conditions
- Common skin conditions to recognize: rashes, infections, wounds, allergies
- Respond in {lang_name} only"""

        print("📸 Analyzing image...")
        response = vision_model.generate_content([prompt, image_part])
        response_text = response.text.strip()
        
        # Clean markdown
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        try:
            result = json.loads(response_text.strip())
            print(f"✅ Image analyzed: {result.get('condition', 'Unknown')}")
            return jsonify(result)
        except:
            return jsonify({
                "condition": "Analysis complete",
                "severity": "Medium",
                "description": response_text[:500],
                "recommendations": "Please consult a doctor.",
                "shouldSeeDoctor": True,
                "urgency": "Within 1-2 days"
            })
            
    except Exception as e:
        print(f"❌ Image Error: {str(e)}")
        return jsonify({
            "error": str(e),
            "condition": "Could not analyze",
            "severity": "Medium",
            "description": "Please consult a doctor for proper diagnosis.",
            "recommendations": "Visit a healthcare facility.",
            "shouldSeeDoctor": True,
            "urgency": "Soon"
        }), 500


# ============================================
# 💬 CHAT MODE (NEW!)
# ============================================
@app.route("/api/chat", methods=["POST"])
def chat():
    try:
        data = request.json
        session_id = data.get("sessionId", "default")
        message = data.get("message", "")
        language = data.get("language", "en-IN")
        lang_name = LANGUAGE_NAMES.get(language, "English")
        
        if not model:
            return jsonify({"reply": "AI not available", "isComplete": False})
        
        # Get or create chat session
        if session_id not in chat_sessions:
            chat_sessions[session_id] = {
                "messages": [],
                "patientInfo": {},
                "language": lang_name
            }
        
        session = chat_sessions[session_id]
        session["messages"].append({"role": "user", "content": message})
        
        # Build context
        history = "\n".join([
            f"{'Patient' if m['role']=='user' else 'Doctor'}: {m['content']}" 
            for m in session["messages"][-10:]
        ])
        
        prompt = f"""You are Dr. MediCare AI - a compassionate rural doctor assistant.
You're having a conversation with a patient in {lang_name}.

Conversation so far:
{history}

INSTRUCTIONS:
- Ask 1-2 follow-up questions to understand symptoms better
- Be warm, friendly, and reassuring
- Use simple language a villager can understand
- After 3-4 exchanges, provide a final assessment
- Respond ONLY in {lang_name}

Respond with valid JSON only:
{{
    "reply": "Your response in {lang_name}",
    "isComplete": false or true (true when ready to give final diagnosis),
    "suggestedQuestions": ["question1", "question2"] (optional follow-up suggestions),
    "finalDiagnosis": null or {{"severity": "...", "condition": "...", "advice": "..."}}
}}"""
        
        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        try:
            result = json.loads(response_text.strip())
            session["messages"].append({"role": "assistant", "content": result.get("reply", "")})
            return jsonify(result)
        except:
            return jsonify({
                "reply": response_text[:500],
                "isComplete": False,
                "suggestedQuestions": [],
                "finalDiagnosis": None
            })
            
    except Exception as e:
        print(f"❌ Chat Error: {str(e)}")
        return jsonify({"reply": "Sorry, I'm having trouble. Please try again.", "isComplete": False})


# ============================================
# 📍 NEARBY HOSPITALS (NEW!)
# ============================================
@app.route("/api/nearby-hospitals", methods=["POST"])
def nearby_hospitals():
    try:
        data = request.json
        lat = data.get("lat", 0)
        lng = data.get("lng", 0)
        
        # Mock data (in production, use Google Places API)
        # For hackathon demo, we generate realistic mock hospitals
        hospitals = [
            {
                "name": "Primary Health Center",
                "type": "PHC",
                "distance": "1.2 km",
                "address": "Village Main Road",
                "phone": "+91-9876543210",
                "lat": lat + 0.01,
                "lng": lng + 0.01,
                "rating": 4.2,
                "openNow": True,
                "services": ["General OPD", "Vaccination", "Maternity"]
            },
            {
                "name": "Community Health Center",
                "type": "CHC",
                "distance": "3.5 km",
                "address": "Block Headquarters",
                "phone": "+91-9876543211",
                "lat": lat + 0.02,
                "lng": lng - 0.01,
                "rating": 4.5,
                "openNow": True,
                "services": ["Emergency", "Surgery", "Lab Tests", "X-Ray"]
            },
            {
                "name": "District Hospital",
                "type": "District Hospital",
                "distance": "8.7 km",
                "address": "District Center",
                "phone": "108",
                "lat": lat - 0.03,
                "lng": lng + 0.02,
                "rating": 4.7,
                "openNow": True,
                "services": ["ICU", "Surgery", "Specialists", "24/7 Emergency"]
            },
            {
                "name": "Sub-Health Center",
                "type": "Sub-Center",
                "distance": "0.8 km",
                "address": "Local Panchayat",
                "phone": "+91-9876543212",
                "lat": lat + 0.005,
                "lng": lng + 0.005,
                "rating": 4.0,
                "openNow": True,
                "services": ["Basic Care", "ANC", "Immunization"]
            }
        ]
        
        return jsonify({
            "success": True,
            "hospitals": hospitals,
            "userLocation": {"lat": lat, "lng": lng}
        })
        
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ============================================
# 🚨 EMERGENCY ALERT
# ============================================
@app.route("/api/alert", methods=["POST"])
def send_alert():
    try:
        data = request.json
        alert_id = f"ALERT-{datetime.now().strftime('%Y%m%d%H%M%S')}"
        
        alert_record = {
            "alertId": alert_id,
            "timestamp": datetime.now().isoformat(),
            "symptoms": data.get("symptoms", ""),
            "age": data.get("age", ""),
            "gender": data.get("gender", ""),
            "location": data.get("location", "Unknown"),
            "status": "pending",
            "severity": data.get("severity", "High")
        }
        
        alerts_database.append(alert_record)
        
        print(f"🚨 ALERT: {alert_id}")
        
        return jsonify({
            "success": True,
            "alertId": alert_id,
            "message": "Emergency alert sent! Call 108 immediately.",
            "ashaContact": "+91-9876543210"
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ============================================
# 👨‍⚕️ ASHA DASHBOARD (NEW!)
# ============================================
@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    try:
        total_alerts = len(alerts_database)
        total_patients = len(patient_history)
        
        # Count severities
        severity_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        for record in patient_history:
            sev = record.get("severity", "Low")
            if sev in severity_counts:
                severity_counts[sev] += 1
        
        return jsonify({
            "stats": {
                "totalAlerts": total_alerts,
                "totalPatients": total_patients,
                "activeAlerts": len([a for a in alerts_database if a["status"] == "pending"]),
                "resolvedAlerts": len([a for a in alerts_database if a["status"] == "resolved"])
            },
            "severityBreakdown": severity_counts,
            "recentAlerts": alerts_database[-10:][::-1],
            "recentPatients": patient_history[-10:][::-1]
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================
# 📊 PATIENT HISTORY (NEW!)
# ============================================
@app.route("/api/history", methods=["GET"])
def get_history():
    return jsonify({
        "total": len(patient_history),
        "history": patient_history[-20:][::-1]
    })


# ============================================
# 💊 MEDICINE REMINDER (NEW!)
# ============================================
reminders = []

@app.route("/api/reminder", methods=["POST"])
def add_reminder():
    try:
        data = request.json
        reminder = {
            "id": f"REM-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "medicine": data.get("medicine"),
            "dosage": data.get("dosage"),
            "times": data.get("times", []),
            "duration": data.get("duration", 7),
            "createdAt": datetime.now().isoformat()
        }
        reminders.append(reminder)
        return jsonify({"success": True, "reminder": reminder})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/reminders", methods=["GET"])
def get_reminders():
    return jsonify({"reminders": reminders})


# ============================================
# 🚀 START SERVER
# ============================================
if __name__ == "__main__":
    print("=" * 60)
    print("🏥 MEDICARE AI - ULTIMATE BACKEND v2.0")
    print("=" * 60)
    print("📡 Server: http://localhost:5000")
    print("🎯 Features: 10+ Advanced Features")
    print("=" * 60)
    app.run(debug=True, host="0.0.0.0", port=5000)