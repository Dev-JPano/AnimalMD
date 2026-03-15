from flask import Flask, jsonify, request, render_template, send_file
from datetime import datetime
import json
import os

# ==========================================
# INITIALIZE FLASK
# ==========================================

app = Flask(__name__)

# File used to store terminal logs
LOG_FILE = "logs.json"


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def get_client_ip():
    """Detect client IP (works with proxies like Render)"""
    if request.headers.get("X-Forwarded-For"):
        return request.headers.get("X-Forwarded-For").split(",")[0]
    return request.remote_addr


def load_logs():
    """Load logs from file"""
    if not os.path.exists(LOG_FILE):
        return []
    with open(LOG_FILE, "r") as f:
        return json.load(f)


def save_logs(logs):
    """Save logs to file"""
    with open(LOG_FILE, "w") as f:
        json.dump(logs, f, indent=4)


def write_log(action):
    """Write a new terminal log"""
    logs = load_logs()

    entry = {
        "time": datetime.now().strftime("%H:%M:%S"),
        "ip": get_client_ip(),
        "action": action
    }

    logs.append(entry)

    # Limit logs to last 200 entries
    logs = logs[-200:]

    save_logs(logs)


# ==========================================
# DEFAULT DATABASE
# ==========================================

default_animals = [
    {
        "id": 1,
        "name": "Tonieu",
        "species": "Lion",
        "age": 5,
        "gender": "M",
        "habitat": "Savannah",
        "diet": "Carnivore",
        "notes": "Healthy, very active during mornings"
    },
    {
        "id": 2,
        "name": "Alexa",
        "species": "Parrot",
        "age": 2,
        "gender": "F",
        "habitat": "Rainforest",
        "diet": "Herbivore",
        "notes": "Talkative, enjoys social interaction"
    },
    {
        "id": 3,
        "name": "Bulchukoy",
        "species": "Dog",
        "age": 3,
        "gender": "M",
        "habitat": "Domestic",
        "diet": "Omnivore",
        "notes": "Friendly and playful"
    },
    {
        "id": 4,
        "name": "Ella",
        "species": "Elephant",
        "age": 10,
        "gender": "F",
        "habitat": "Forest",
        "diet": "Herbivore",
        "notes": "Calm and intelligent"
    },
    {
        "id": 5,
        "name": "Nemo",
        "species": "Clownfish",
        "age": 1,
        "gender": "M",
        "habitat": "Coral Reef",
        "diet": "Omnivore",
        "notes": "Active swimmer"
    },
]

animals_db = default_animals.copy()


# ==========================================
# ID GENERATOR
# ==========================================

def generate_id():
    existing_ids = sorted([a["id"] for a in animals_db])
    i = 1

    for aid in existing_ids:
        if aid != i:
            return i
        i += 1

    return i


# ==========================================
# ROUTES
# ==========================================

@app.route("/")
def home():
    return render_template("index.html")


# ------------------------------------------
# ANIMAL API
# ------------------------------------------

@app.route("/animals", methods=["GET"])
def get_animals():
    return jsonify(animals_db)


@app.route("/animal/<int:animal_id>", methods=["GET"])
def get_animal(animal_id):
    animal = next((a for a in animals_db if a["id"] == animal_id), None)

    if animal:
        return jsonify(animal)

    return jsonify({"error": "Animal not found"}), 404


@app.route("/animal", methods=["POST"])
def add_animal():

    data = request.json

    new_id = data.get("id")

    if new_id:
        if any(a["id"] == new_id for a in animals_db):
            return jsonify({"error": "Animal ID already exists"}), 400
    else:
        new_id = generate_id()

    animal = {
        "id": new_id,
        "name": data.get("name"),
        "species": data.get("species"),
        "age": data.get("age"),
        "gender": data.get("gender"),
        "habitat": data.get("habitat"),
        "diet": data.get("diet"),
        "notes": data.get("notes")
    }

    animals_db.append(animal)

    write_log(f"Animal added ID {new_id} Name {animal['name']}")

    return jsonify({
        "message": "Animal added",
        "animal": animal
    })


@app.route("/animal/<int:animal_id>", methods=["DELETE"])
def delete_animal(animal_id):

    global animals_db

    animals_db = [a for a in animals_db if a["id"] != animal_id]

    write_log(f"Animal deleted ID {animal_id}")

    return jsonify({"message": "Animal deleted"})


@app.route("/reset", methods=["POST"])
def reset_animals():

    global animals_db

    animals_db = default_animals.copy()

    write_log("Database reset")

    return jsonify({"message": "Database reset"})


# ------------------------------------------
# TERMINAL LOG API
# ------------------------------------------

@app.route("/logs", methods=["GET"])
def get_logs():
    return jsonify(load_logs())


@app.route("/logs/clear", methods=["POST"])
def clear_logs():

    save_logs([])

    write_log("Terminal cleared")

    return jsonify({"message": "Logs cleared"})


# ------------------------------------------
# DOWNLOAD SOURCE
# ------------------------------------------

@app.route("/download")
def download_source():

    write_log("Source code downloaded")

    return send_file(
        "src.rar",
        as_attachment=True
    )


@app.route("/download-log", methods=["POST"])
def log_download():

    write_log("Download button clicked")

    return jsonify({"status": "logged"})


# ==========================================
# RUN SERVER
# ==========================================

if __name__ == "__main__":
    app.run(debug=True)