from splitter import generate_files
from test_playwright import (
    run_platform_automation,
    get_stop_event
)

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

import os
import uuid
import threading
import time


app = Flask(__name__)

CORS(app)


BASE_DIR = os.path.dirname(
    os.path.abspath(__file__)
)

UPLOAD_FOLDER = os.path.join(
    BASE_DIR,
    "uploads"
)

OUTPUT_FOLDER = os.path.join(
    BASE_DIR,
    "output",
    "temp"
)


os.makedirs(
    UPLOAD_FOLDER,
    exist_ok=True
)

os.makedirs(
    OUTPUT_FOLDER,
    exist_ok=True
)


# ==================================================
# JOB STATUS
# ==================================================

job_status = {}


def update_job_status(
    job_id,
    message
):

    if job_id not in job_status:
        job_status[job_id] = {}

    job_status[job_id]["status"] = message
    job_status[job_id]["updated_at"] = time.time()

    print(
        f"[JOB {job_id}] {message}"
    )


# ==================================================
# HOME
# ==================================================

@app.route("/")
def home():

    return jsonify({
        "message":
            "Backend is running successfully 🚀"
    })


# ==================================================
# GENERATE FILES
# ==================================================

@app.route(
    "/upload",
    methods=["POST"]
)
def upload():

    if "file" not in request.files:

        return jsonify({
            "message":
                "No file received"
        }), 400


    file = request.files["file"]


    if not file.filename:

        return jsonify({
            "message":
                "No file selected"
        }), 400


    job_id = str(
        uuid.uuid4()
    )


    input_path = os.path.join(
        UPLOAD_FOLDER,
        f"{job_id}_{file.filename}"
    )


    file.save(
        input_path
    )


    try:

        result = generate_files(
            input_path,
            job_id
        )


        return jsonify(
            result
        )


    except Exception as error:

        print(
            "ERROR:",
            error
        )

        return jsonify({
            "message":
                str(error)
        }), 500


# ==================================================
# DOWNLOAD GENERATED FILE
# ==================================================

@app.route(
    "/download/<job_id>/<filename>",
    methods=["GET"]
)
def download_file(
    job_id,
    filename
):

    job_folder = os.path.join(
        OUTPUT_FOLDER,
        job_id
    )


    file_path = os.path.join(
        job_folder,
        filename
    )


    if not os.path.isfile(
        file_path
    ):

        return jsonify({
            "message":
                "File not found"
        }), 404


    return send_from_directory(
        job_folder,
        filename,
        as_attachment=True
    )


# ==================================================
# GET STATUS
# ==================================================

@app.route(
    "/status/<job_id>",
    methods=["GET"]
)
def get_status(
    job_id
):

    status = job_status.get(
        job_id
    )


    if not status:

        return jsonify({
            "message":
                "Job status not found"
        }), 404


    return jsonify({

        "job_id":
            job_id,

        "status":
            status["status"],

        "updated_at":
            status["updated_at"],

        "automation_result":
            status.get(
                "automation_result"
            )

    })


# ==================================================
# START UPLOAD
# ==================================================

@app.route(
    "/start-upload",
    methods=["POST"]
)
def start_upload():

    data = request.get_json()


    if not data:

        return jsonify({
            "message":
                "No upload details received"
        }), 400


    job_id = data.get(
        "job_id"
    )

    client_user_id = data.get(
        "client_user_id"
    )

    category = data.get(
        "category"
    )

    question_type = data.get(
        "question_type"
    )


    if not job_id:

        return jsonify({
            "message":
                "Job ID is required"
        }), 400


    if not client_user_id:

        return jsonify({
            "message":
                "Client/User ID is required"
        }), 400


    if not category:

        return jsonify({
            "message":
                "Category is required"
        }), 400


    if not question_type:

        return jsonify({
            "message":
                "Question Type is required"
        }), 400


    print(
        "\n--- Upload Job Received ---"
    )

    print(
        "Job ID:",
        job_id
    )

    print(
        "Client/User ID:",
        client_user_id
    )

    print(
        "Category:",
        category
    )

    print(
        "Question Type:",
        question_type
    )


    # ==================================================
    # RESET PAUSE STATE
    # ==================================================

    pause_event = get_stop_event(
        job_id
    )

    pause_event.clear()


    # ==================================================
    # INITIAL STATUS
    # ==================================================

    update_job_status(
        job_id,
        "Starting platform automation..."
    )


    print(
        "\nStarting platform automation..."
    )


    # ==================================================
    # BACKGROUND AUTOMATION
    # ==================================================

    def run_automation():

        try:

            automation_result = (
                run_platform_automation(

                    client_user_id,

                    job_id,

                    category,

                    lambda message:
                        update_job_status(
                            job_id,
                            message
                        )

                )
            )

            if automation_result["success"]:

                job_status[job_id]["automation_result"] = automation_result

                update_job_status(
                    job_id,
                    "Automation completed successfully."
                )

                print(
                    "\nPlatform automation completed."
                )

            else:

                job_status[job_id]["automation_result"] = automation_result

                message = (
                    automation_result.get(
                        "message",
                        "Unknown automation error"
                    )
                )

                if message == (
                    "Upload stopped by user."
                ):

                    update_job_status(
                        job_id,
                        "Upload stopped by user."
                    )

                else:

                    update_job_status(
                        job_id,
                        "Automation failed: "
                        + message
                    )

        except Exception as error:

            update_job_status(
                job_id,
                "Automation failed: "
                + str(error)
            )

            print(
                "\nPlatform automation exception:",
                error
            )

        except Exception as error:

            update_job_status(
                job_id,
                "Automation failed: "
                + str(error)
            )

            print(
                "\nPlatform automation exception:",
                error
            )


    automation_thread = threading.Thread(
        target=run_automation,
        daemon=True
    )


    automation_thread.start()


    return jsonify({

        "message":
            "Upload automation started",

        "job_id":
            job_id,

        "client_user_id":
            client_user_id,

        "category":
            category,

        "question_type":
            question_type,

        "status":
            "started"

    })


# ==================================================
# PAUSE UPLOAD
# ==================================================

@app.route(
    "/stop-upload",
    methods=["POST"]
)
def stop_upload():

    data = request.get_json()


    if not data:

        return jsonify({
            "message":
                "No stop request received"
        }), 400


    job_id = data.get(
        "job_id"
    )


    if not job_id:

        return jsonify({
            "message":
                "Job ID is required"
        }), 400


    try:

        pause_event = get_stop_event(
            job_id
        )

        pause_event.set()


        update_job_status(
            job_id,
            "Upload paused."
        )


        print(
            f"[JOB {job_id}] Upload paused."
        )


        return jsonify({

            "message":
                "Upload paused",

            "job_id":
                job_id

        })


    except Exception as error:

        return jsonify({
            "message":
                str(error)
        }), 500


# ==================================================
# RESUME UPLOAD
# ==================================================

@app.route(
    "/resume-upload",
    methods=["POST"]
)
def resume_upload():

    data = request.get_json()


    if not data:

        return jsonify({
            "message":
                "No resume request received"
        }), 400


    job_id = data.get(
        "job_id"
    )


    if not job_id:

        return jsonify({
            "message":
                "Job ID is required"
        }), 400


    try:

        pause_event = get_stop_event(
            job_id
        )

        pause_event.clear()


        update_job_status(
            job_id,
            "Resuming upload..."
        )


        print(
            f"[JOB {job_id}] Upload resumed."
        )


        return jsonify({

            "message":
                "Upload resumed",

            "job_id":
                job_id

        })


    except Exception as error:

        return jsonify({
            "message":
                str(error)
        }), 500


# ==================================================
# START FLASK
# ==================================================

if __name__ == "__main__":

    app.run(
        debug=False
    )