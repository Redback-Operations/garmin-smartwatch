import json
import math


def is_valid_number(value):
    # Use the same rules as the dashboard when averaging readings.
    if isinstance(value, bool):
        return False
    if isinstance(value, (int, float)):
        return math.isfinite(value) and value > 0
    return False


def get_average(values):
    total = 0
    count = 0

    for value in values:
        if is_valid_number(value):
            total += value
            count += 1

    if count == 0:
        return None

    average = total / count
    return average


def check_run(filename):
    file = open("web/sample-data/" + filename, "r")
    data = json.load(file)
    file.close()

    # The dashboard only uses points that have a numeric distance.
    points = []
    for point in data["points"]:
        distance = point.get("distance_m")
        if isinstance(distance, (int, float)) and not isinstance(distance, bool):
            points.append(point)

    print("\nChecking:", filename)

    start = 0
    km = 1

    for i in range(1, len(points)):
        # Check if we have reached the next kilometre
        distance = points[i]["distance_m"]

        if distance >= km * 1000:
            cadence_values = []
            heart_rate_values = []

            # Collect all readings for this kilometre
            for j in range(start, i + 1):
                cadence_values.append(points[j].get("cadence_spm"))
                heart_rate_values.append(points[j].get("heart_rate"))

            # Calculate averages
            avg_cadence = get_average(cadence_values)
            avg_heart_rate = get_average(heart_rate_values)

            # Print the totals used for the TC09 manual calculation
            if filename == "R001_run2.json" and km == 1:
                total_cadence = 0
                total_heart_rate = 0

                for value in cadence_values:
                    if is_valid_number(value):
                        total_cadence += value

                for value in heart_rate_values:
                    if is_valid_number(value):
                        total_heart_rate += value

                print("Total cadence:", total_cadence)
                print("Total heart rate:", total_heart_rate)
                print("Number of readings:", len(cadence_values))

            # Round the positive averages like JavaScript Math.round()
            if avg_cadence is not None:
                avg_cadence = int(avg_cadence + 0.5)

            if avg_heart_rate is not None:
                avg_heart_rate = int(avg_heart_rate + 0.5)

            print("Kilometre:", km)
            print("Average cadence:", avg_cadence, "SPM")
            print("Average heart rate:", avg_heart_rate, "BPM")
            print("Number of readings:", len(cadence_values))
            print("-------------------------")

            # Move to the next kilometre
            start = i
            km += 1


# Check both sample runs
check_run("R001_run1.json")
check_run("R001_run2.json")
