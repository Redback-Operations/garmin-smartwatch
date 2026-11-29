# This script tests the database tables in schema.sql.
# It makes a small database file, creates the tables,
# and adds the sample runs from the web/sample-data folder.
#
# Run it from the main folder of the repo:
# python3 web/database/load_sample_data.py

import json
import os
import sqlite3

# File names
schema_file = "web/database/schema.sql"
database_file = "web/database/sample.db"
sample_files = ["web/sample-data/R001_run1.json", "web/sample-data/R001_run2.json"]

# Delete the old test database if it is there
if os.path.exists(database_file):
    os.remove(database_file)

# Make a new database and connect to it
connection = sqlite3.connect(database_file)
cursor = connection.cursor()

# Read schema.sql and create the tables
file = open(schema_file)
schema_text = file.read()
file.close()
cursor.executescript(schema_text)
print("Tables created")

# Add each sample run to the database
for sample_file in sample_files:

    # Open the JSON file
    file = open(sample_file)
    run = json.load(file)
    file.close()

    # Add the run summary to the runs table
    cursor.execute(
        "INSERT INTO runs (runner_id, device_model, start_time, duration_s, distance_m, "
        "avg_cadence_spm, avg_heart_rate, height_m, body_mass_kg) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (run["runner_id"], run["device_model"], run["start_time"], run["duration_s"],
         run["distance_m"], run["avg_cadence_spm"], run["avg_heart_rate"],
         run["height_m"], run["body_mass_kg"])
    )

    # Get the id of the run we just added
    run_id = cursor.lastrowid

    # Add every point of the run to the run_points table
    for point in run["points"]:
        cursor.execute(
            "INSERT INTO run_points (run_id, elapsed_s, cadence_spm, speed_mps, heart_rate, "
            "distance_m, altitude_m, stride_length_m, vertical_oscillation_cm, ground_contact_ms) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (run_id, point["elapsed_s"], point["cadence_spm"], point["speed_mps"],
             point["heart_rate"], point["distance_m"], point["altitude_m"],
             point["stride_length_m"], point["vertical_oscillation_cm"],
             point["ground_contact_ms"])
        )

    print("Added", sample_file, "with", len(run["points"]), "points")

# Save everything
connection.commit()

# Check that the data is in the database
print()
print("Checking the database:")

cursor.execute("SELECT id, runner_id, start_time, avg_cadence_spm FROM runs")
runs = cursor.fetchall()

for row in runs:
    run_id = row[0]

    # Count how many points this run has
    cursor.execute("SELECT COUNT(*) FROM run_points WHERE run_id = ?", (run_id,))
    number_of_points = cursor.fetchone()[0]

    print("Run", run_id, "| runner:", row[1], "| start:", row[2],
          "| avg cadence:", row[3], "| points:", number_of_points)

connection.close()
