# import os
# import re
# import shutil

# import pandas as pd
# from openpyxl import load_workbook


# def generate_files(input_file, job_folder):

#     BASE_DIR = os.path.dirname(os.path.abspath(__file__))

#     TEMPLATE_FILE = os.path.join(
#         BASE_DIR,
#         "templates",
#         "Template.xlsx"
#     )

#     OUTPUT_FOLDER = os.path.join(
#         BASE_DIR,
#         "output",
#         "temp",
#         job_folder
#     )

#     os.makedirs(OUTPUT_FOLDER, exist_ok=True)

#     print("Template:", TEMPLATE_FILE)
#     print("Exists:", os.path.exists(TEMPLATE_FILE))
#     print("Output:", OUTPUT_FOLDER)

#     # Read uploaded Excel
#     df = pd.read_excel(input_file, dtype=object)

#     df = df.fillna("")

#     # Clean headers
#     df.columns = [
#         str(col).strip().lower()
#         for col in df.columns
#     ]

#     SKILL_COLUMN = "skills"

#     if SKILL_COLUMN not in df.columns:
#         raise Exception(
#             f"'{SKILL_COLUMN}' column not found."
#         )

#     # Remove rows where Skills is empty
#     df = df[
#         df[SKILL_COLUMN].astype(str).str.strip() != ""
#     ]

#     grouped = df.groupby(SKILL_COLUMN)

#     generated_files = []

#     for skill, data in grouped:

#         data = data.drop(
#             columns=[SKILL_COLUMN]
#         )

#         safe_name = re.sub(
#             r'[\\/*?:"<>|]',
#             "_",
#             str(skill)
#         )

#         output_file = os.path.join(
#             OUTPUT_FOLDER,
#             f"{safe_name}.xlsx"
#         )

#         # Copy template
#         shutil.copy(
#             TEMPLATE_FILE,
#             output_file
#         )

#         # Open copied template
#         wb = load_workbook(output_file)

#         ws = wb["Questions"]

#         # Write question data
#         for row_index, (_, row) in enumerate(
#             data.iterrows(),
#             start=2
#         ):

#             for col_index, value in enumerate(
#                 row,
#                 start=1
#             ):

#                 ws.cell(
#                     row=row_index,
#                     column=col_index,
#                     value=value
#                 )

#         wb.save(output_file)

#         generated_files.append({
#             "qb_name": str(skill),
#             "file_name": f"{safe_name}.xlsx"
#         })

#     print("Files Generated Successfully")

#     return {
#         "job_id": job_folder,
#         "files": generated_files
#     }
import os
import re
import shutil

import pandas as pd
from openpyxl import load_workbook


MAX_QUESTIONS_PER_FILE = 100


def generate_files(input_file, job_folder):

    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

    TEMPLATE_FILE = os.path.join(
        BASE_DIR,
        "templates",
        "Template.xlsx"
    )

    OUTPUT_FOLDER = os.path.join(
        BASE_DIR,
        "output",
        "temp",
        job_folder
    )

    os.makedirs(OUTPUT_FOLDER, exist_ok=True)

    print("Template:", TEMPLATE_FILE)
    print("Exists:", os.path.exists(TEMPLATE_FILE))
    print("Output:", OUTPUT_FOLDER)

    # Read uploaded Excel
    df = pd.read_excel(input_file, dtype=object)

    df = df.fillna("")

    # Clean headers
    df.columns = [
        str(col).strip().lower()
        for col in df.columns
    ]

    SKILL_COLUMN = "skills"

    if SKILL_COLUMN not in df.columns:
        raise Exception(
            f"'{SKILL_COLUMN}' column not found."
        )

    # Remove rows where Skills is empty
    df = df[
        df[SKILL_COLUMN].astype(str).str.strip() != ""
    ]

    grouped = df.groupby(SKILL_COLUMN)

    generated_files = []

    for skill, data in grouped:

        data = data.drop(
            columns=[SKILL_COLUMN]
        )

        safe_name = re.sub(
            r'[\\/*?:"<>|]',
            "_",
            str(skill)
        )

        total_questions = len(data)

        total_batches = (
            total_questions +
            MAX_QUESTIONS_PER_FILE - 1
        ) // MAX_QUESTIONS_PER_FILE

        for batch_index in range(total_batches):

            start_index = (
                batch_index *
                MAX_QUESTIONS_PER_FILE
            )

            end_index = (
                start_index +
                MAX_QUESTIONS_PER_FILE
            )

            batch_data = data.iloc[
                start_index:end_index
            ]

            if batch_index == 0:

                file_name = (
                    f"{safe_name}.xlsx"
                )

            else:

                file_name = (
                    f"{safe_name}__batch_{batch_index + 1}.xlsx"
                )

            output_file = os.path.join(
                OUTPUT_FOLDER,
                file_name
            )

            # Copy template
            shutil.copy(
                TEMPLATE_FILE,
                output_file
            )

            # Open copied template
            wb = load_workbook(output_file)

            ws = wb["Questions"]

            # Write question data
            for row_index, (_, row) in enumerate(
                batch_data.iterrows(),
                start=2
            ):

                for col_index, value in enumerate(
                    row,
                    start=1
                ):

                    ws.cell(
                        row=row_index,
                        column=col_index,
                        value=value
                    )

            wb.save(output_file)

            generated_files.append({
                "qb_name": str(skill),
                "file_name": file_name
            })

    print("Files Generated Successfully")

    return {
        "job_id": job_folder,
        "files": generated_files
    }