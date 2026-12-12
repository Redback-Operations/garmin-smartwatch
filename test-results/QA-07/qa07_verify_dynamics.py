import json
import math


def is_valid_number(value):
    # Ignore missing, invalid, zero and negative readings.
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

    points = data["points"]

    stride_values = []
    vertical_values = []
    contact_values = []
    ratio_values = []
    balance_values = []

    for point in points:
        stride = point.get("stride_length_m")
        vertical = point.get("vertical_oscillation_cm")
        contact = point.get("ground_contact_ms")
        balance = point.get("ground_contact_balance_pct")

        stride_values.append(stride)
        vertical_values.append(vertical)
        contact_values.append(contact)
        balance_values.append(balance)

        # Calculate vertical ratio for valid readings
        if is_valid_number(stride) and is_valid_number(vertical):
            ratio_values.append(vertical / stride)

    avg_stride = get_average(stride_values)
    avg_vertical = get_average(vertical_values)
    avg_contact = get_average(contact_values)
    avg_ratio = get_average(ratio_values)
    avg_balance = get_average(balance_values)

    valid_strides = []
    for value in stride_values:
        if is_valid_number(value):
            valid_strides.append(value)

    if filename == "R001_run1.json":
        print("Total stride length:", sum(valid_strides))
        print("Valid stride readings:", len(valid_strides))

    print("\nChecking:", filename)
    print("Cadence:", data["avg_cadence_spm"], "SPM")

    if avg_stride is not None:
        print("Stride length:", round(avg_stride, 2), "m")
    else:
        print("Stride length: No data")

    if avg_vertical is not None:
        print("Vertical oscillation:", round(avg_vertical, 1), "cm")
    else:
        print("Vertical oscillation: No data")

    if avg_ratio is not None:
        print("Vertical ratio:", round(avg_ratio, 1), "%")
    else:
        print("Vertical ratio: No data")

    if avg_contact is not None:
        print("Ground contact time:", round(avg_contact), "ms")
    else:
        print("Ground contact time: No data")

    if avg_balance is not None:
        print("Ground contact balance:", round(avg_balance, 1), "% L")
    else:
        print("Ground contact balance: No data")


# Check both sample runs
check_run("R001_run1.json")
check_run("R001_run2.json")

# TC11 testing: Uncomment the line below when testing.
# Change the filename if you named your copied JSON differently.
# check_run("R001_run1_missing.json")
