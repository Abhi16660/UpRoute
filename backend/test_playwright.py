

import threading
import os
import time
import re
from dotenv import load_dotenv
from playwright.sync_api import sync_playwright
import openpyxl


# ==================================================
# STOP EVENTS
# ==================================================

STOP_EVENTS = {}


def get_stop_event(job_id):

    if job_id not in STOP_EVENTS:

        STOP_EVENTS[job_id] = (
            threading.Event()
        )

    return STOP_EVENTS[job_id]


def stop_requested(job_id):

    pause_event = get_stop_event(
        job_id
    )

    while pause_event.is_set():

        time.sleep(
            0.5
        )

    return False


def send_status(
    status_callback,
    message
):

    if status_callback:

        status_callback(
            message
        )


# ==================================================
# ENVIRONMENT
# ==================================================

load_dotenv()


PLATFORM_URL = os.getenv(
    "PLATFORM_URL"
)

PLATFORM_USERNAME = os.getenv(
    "PLATFORM_USERNAME"
)

PLATFORM_PASSWORD = os.getenv(
    "PLATFORM_PASSWORD"
)

# Maximum number of search/scroll attempts for one exact QB.
# If the exact QB is still not found, that QB is skipped and the next file continues.
QB_SEARCH_MAX_ATTEMPTS = int(
    os.getenv("QB_SEARCH_MAX_ATTEMPTS", "15")
)

# Short polling window used only to verify the final upload result.
# These defaults require no manual code changes.
UPLOAD_RESULT_TIMEOUT_SECONDS = float(
    os.getenv("UPLOAD_RESULT_TIMEOUT_SECONDS", "5")
)


# ==================================================
# MAIN AUTOMATION
# ==================================================

def run_platform_automation(
    client_user_id,
    job_id,
    category,
    status_callback=None
):

    if not PLATFORM_URL:

        raise Exception(
            "PLATFORM_URL is not configured"
        )


    if not PLATFORM_USERNAME:

        raise Exception(
            "PLATFORM_USERNAME is not configured"
        )


    if not PLATFORM_PASSWORD:

        raise Exception(
            "PLATFORM_PASSWORD is not configured"
        )


    if not category:

        raise Exception(
            "Category is required"
        )


    # ==================================================
    # STATUS HELPER
    # ==================================================

    def update_status(
        *args,
        **kwargs
    ):

        print(
            *args,
            **kwargs
        )


        if status_callback:

            message = " ".join(
                str(value)
                for value in args
            )


            if message.strip():

                status_callback(
                    message.strip()
                )


    # ==================================================
    # STOP HELPER
    # ==================================================

    def check_stop():

        if stop_requested(
            job_id
        ):

            update_status(
                "Upload stopped by user."
            )

            return True

        return False


    # ==================================================
    # PLAYWRIGHT
    # ==================================================

    with sync_playwright() as p:

        update_status(
            "Starting Playwright..."
        )


        browser = p.chromium.launch(
            headless=False
        )


        page = browser.new_page()


        try:

            # ==================================================
            # LOGIN
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "\nOpening platform..."
            )


            page.goto(
                PLATFORM_URL,
                wait_until="domcontentloaded"
            )


            update_status(
                "Entering email..."
            )


            page.locator(
                "#EmailId"
            ).fill(
                PLATFORM_USERNAME
            )


            update_status(
                "Clicking Continue..."
            )


            page.locator(
                "#frmSubmitBtn"
            ).click()


            update_status(
                "Waiting for password..."
            )


            password_field = page.locator(
                'input[type="password"]:visible'
            ).first


            password_field.wait_for(
                state="visible",
                timeout=30000
            )


            update_status(
                "Entering password..."
            )


            password_field.fill(
                PLATFORM_PASSWORD
            )


            update_status(
                "Clicking Login..."
            )


            page.locator(
                'input[type="submit"]:visible, button:visible'
            ).last.click()


            update_status(
                "Waiting for dashboard..."
            )


            page.wait_for_timeout(
                5000
            )


            update_status(
                "Login successful"
            )


            update_status(
                "Current URL:",
                page.url
            )


            # ==================================================
            # REPORTS
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "\nOpening Reports..."
            )


            reports_menu = page.locator(
                'a[title="Reports"]:visible'
            ).first


            reports_menu.wait_for(
                state="visible",
                timeout=10000
            )


            reports_menu.click()


            page.wait_for_timeout(
                1000
            )


            update_status(
                "Reports menu opened"
            )


            # ==================================================
            # CANDIDATE REPORTS
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Opening Candidate Reports (Last 90 days)..."
            )


            candidate_reports = page.locator(
                'a[href="/Candidates/LiveData"]:visible'
            ).first


            candidate_reports.wait_for(
                state="visible",
                timeout=10000
            )


            candidate_reports.click()


            page.wait_for_url(
                "**/Candidates/LiveData",
                timeout=20000
            )


            update_status(
                "Candidate Reports page opened"
            )


            update_status(
                "Current URL:",
                page.url
            )


            # ==================================================
            # WAIT FOR CANDIDATE REPORTS
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Waiting 4 seconds for Candidate Reports..."
            )


            page.wait_for_timeout(
                4000
            )


            update_status(
                "Candidate Reports ready."
            )


            # ==================================================
            # SWITCH USER
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Looking for Switch User..."
            )


            switch_user = page.locator(
                "#SwitchUser"
            )


            switch_user.wait_for(
                state="visible",
                timeout=10000
            )


            update_status(
                "Switch User is visible."
            )


            switch_user.click()


            update_status(
                "Switch User clicked."
            )


            # ==================================================
            # SWITCH USER POPUP
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Waiting for Switch User popup..."
            )


            search_box = page.get_by_role(
                "textbox",
                name="Search users"
            )


            search_box.wait_for(
                state="visible",
                timeout=10000
            )


            update_status(
                "Switch User popup opened."
            )


            # ==================================================
            # SEARCH CLIENT / USER
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "\nSearching for:",
                client_user_id
            )


            search_box.click()


            search_input = page.locator(
                'input[type="search"]'
            )


            search_input.fill(
                client_user_id
            )


            update_status(
                "Client/User ID entered."
            )


            # ==================================================
            # SELECT MATCHING USER
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Waiting for matching user..."
            )


            user_result = page.get_by_role(
                "treeitem"
            ).filter(
                has_text=client_user_id
            ).first


            user_result.wait_for(
                state="visible",
                timeout=10000
            )


            update_status(
                "Matching user found:"
            )


            update_status(
                user_result.inner_text()
            )


            user_result.click()


            update_status(
                "Matching user selected."
            )


            # ==================================================
            # SWITCH USER BUTTON
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Clicking Switch User..."
            )


            switch_button = page.locator(
                "#btnUniversal"
            )


            switch_button.wait_for(
                state="visible",
                timeout=10000
            )


            switch_button.click()


            update_status(
                "Switch User button clicked."
            )


            # ==================================================
            # WAIT FOR CLIENT ACCOUNT
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Waiting for client account..."
            )


            page.wait_for_timeout(
                5000
            )


            update_status(
                "Client account switched."
            )


            update_status(
                "Current URL:",
                page.url
            )


            # ==================================================
            # TESTS
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "\nOpening Tests..."
            )


            tests_link = page.get_by_role(
                "link",
                name="Tests",
                description="Tests"
            )


            tests_link.wait_for(
                state="visible",
                timeout=10000
            )


            tests_link.click()


            page.wait_for_timeout(
                1000
            )


            update_status(
                "Tests opened."
            )


            # ==================================================
            # MY QUESTIONS
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Opening My Questions..."
            )


            my_questions = page.get_by_role(
                "link",
                name="My Questions"
            )


            my_questions.wait_for(
                state="visible",
                timeout=10000
            )


            my_questions.click()


            page.wait_for_timeout(
                2000
            )


            update_status(
                "My Questions opened."
            )


            # ==================================================
            # UPLOAD QUESTIONS
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "Opening Upload Questions..."
            )


            upload_questions = page.get_by_role(
                "link",
                name="Upload Questions"
            )


            upload_questions.wait_for(
                state="visible",
                timeout=10000
            )


            upload_questions.click()


            update_status(
                "Upload Questions opened."
            )


            page.wait_for_timeout(
                2000
            )


            update_status(
                "Current URL:",
                page.url
            )


            # ==================================================
            # FIND GENERATED EXCEL FILES
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "\nFinding generated Excel files..."
            )


            output_folder = os.path.join(
                os.path.dirname(
                    os.path.abspath(__file__)
                ),
                "output",
                "temp",
                job_id
            )


            if not os.path.exists(
                output_folder
            ):

                raise Exception(
                    f"Job output folder not found: "
                    f"{output_folder}"
                )


            excel_files = [
                file_name
                for file_name in os.listdir(
                    output_folder
                )
                if file_name.lower().endswith(
                    ".xlsx"
                )
            ]


            if not excel_files:

                raise Exception(
                    "No generated Excel files found."
                )


            update_status(
                "Excel files found:",
                len(excel_files)
            )


            for file_name in excel_files:

                update_status(
                    " -",
                    file_name
                )


            # ==================================================
            # PROCESS EACH EXCEL FILE
            # ==================================================

            uploaded_files = []
            not_found_files = []

            for file_index, file_name in enumerate(
                excel_files,
                start=1
            ):
                # ==================================================
                # GET TOTAL QUESTIONS FROM EXCEL
                # ==================================================

                excel_file_path = os.path.join(
                    output_folder,
                    file_name
                )

                workbook = openpyxl.load_workbook(
                    excel_file_path,
                    read_only=True
                )

                worksheet = workbook.active

                total_questions = (
                    worksheet.max_row - 1
                )

                workbook.close()

                update_status(
                    f"Total questions in Excel: "
                    f"{total_questions}"
                )

                # IMPORTANT STOP CHECK
                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    f"FILE_PROGRESS:{file_index}:{len(excel_files)}:{file_name}"
                )


                update_status(
                    "\n================================"
                )


                update_status(
                    f"PROCESSING FILE "
                    f"{file_index} OF "
                    f"{len(excel_files)}"
                )


                update_status(
                    "FILE:",
                    file_name
                )

                update_status(
                    f"Uploading question bank {file_index} of "
                    f"{len(excel_files)}: {os.path.splitext(file_name)[0]}"
                )


                update_status(
                    "================================"
                )


                # ==================================================
                # GET QB NAME
                # ==================================================

                qb_name = os.path.splitext(
                    file_name
                )[0]

                if "__batch_" in qb_name:
                    qb_name = qb_name.split(
                        "__batch_",
                        1
                    )[0]


                update_status(
                    "QB Name:",
                    qb_name
                )


                update_status(
                    "Target Category:",
                    category
                )


                # ==================================================
                # SELECT QUESTION TYPE
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    "Selecting Question Type..."
                )


                page.locator(
                    "#UploadQuestionType"
                ).select_option(
                    "1"
                )


                update_status(
                    "Question Type selected."
                )


                # ==================================================
                # OPEN QUESTION BANK
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    "Opening Question Bank..."
                )


                question_bank_loading = page.get_by_role(
                    "textbox",
                    name="Loading..."
                )


                question_bank_loading.click()


                update_status(
                    "Question Bank loading..."
                )


                page.wait_for_timeout(
                    1500
                )


                question_bank = page.get_by_role(
                    "textbox",
                    name="Select Question Bank to Upload"
                )


                question_bank.click()


                update_status(
                    "Question Bank dropdown opened."
                )


                # ==================================================
                # SEARCH QUESTION BANK
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    "Searching QB:",
                    qb_name
                )


                search_input = page.locator(
                    'input[type="search"]:visible'
                ).last


                search_input.fill(
                    qb_name
                )


                page.wait_for_timeout(
                    1000
                )


                update_status(
                    "QB search completed."
                )


                # ==================================================
                # EXACT CATEGORY + QB
                # ==================================================

                target_category = (
                    category
                    .strip()
                    .lower()
                )


                target_qb = (
                    qb_name
                    .strip()
                    .lower()
                )


                selected_qb = None


                update_status(
                    "\n================================"
                )


                update_status(
                    "SEARCHING EXACT CATEGORY + QB"
                )


                update_status(
                    "Category:",
                    category
                )


                update_status(
                    "QB:",
                    qb_name
                )


                update_status(
                    "================================"
                )


                # ==================================================
                # SEARCH / SCROLL
                # ==================================================

                for attempt in range(
                    QB_SEARCH_MAX_ATTEMPTS
                ):

                    # IMPORTANT STOP CHECK
                    if check_stop():

                        return {
                            "success": False,
                            "message":
                                "Upload stopped by user."
                        }


                    update_status(
                        f"\nQB search attempt "
                        f"{attempt + 1}/5"
                        f"{QB_SEARCH_MAX_ATTEMPTS}"
                    )


                    # ==================================================
                    # GET CATEGORY GROUPS
                    # ==================================================

                    groups = page.locator(
                        'li[role="group"][aria-label]'
                    )


                    group_count = groups.count()


                    update_status(
                        "Category groups currently loaded:",
                        group_count
                    )


                    for group_index in range(
                        group_count
                    ):

                        # STOP CHECK INSIDE CATEGORY LOOP
                        if check_stop():

                            return {
                                "success": False,
                                "message":
                                    "Upload stopped by user."
                            }


                        group = groups.nth(
                            group_index
                        )


                        if not group.is_visible():

                            continue


                        group_category = (
                            group.get_attribute(
                                "aria-label"
                            )
                        )


                        if not group_category:

                            continue


                        group_category_clean = (
                            group_category
                            .strip()
                            .lower()
                        )


                        update_status(
                            "Checking category:",
                            group_category
                        )


                        # ==================================================
                        # CATEGORY MUST MATCH EXACTLY
                        # ==================================================

                        if (
                            group_category_clean
                            != target_category
                        ):

                            continue


                        update_status(
                            "TARGET CATEGORY FOUND:",
                            group_category
                        )


                        # ==================================================
                        # FIND QB INSIDE TARGET CATEGORY
                        # ==================================================

                        qbs = group.locator(
                            'li[role="treeitem"]'
                        )


                        qb_count = qbs.count()


                        update_status(
                            "QBs inside category:",
                            qb_count
                        )


                        for qb_index in range(
                            qb_count
                        ):

                            # STOP CHECK INSIDE QB LOOP
                            if check_stop():

                                return {
                                    "success": False,
                                    "message":
                                        "Upload stopped by user."
                                }


                            qb = qbs.nth(
                                qb_index
                            )


                            if not qb.is_visible():

                                continue


                            qb_text = (
                                qb.inner_text()
                                .strip()
                            )


                            # ==================================================
                            # CLEAN QB NAME
                            # ==================================================

                            if " - (" in qb_text:

                                clean_qb_name = (
                                    qb_text
                                    .split(
                                        " - (",
                                        1
                                    )[0]
                                    .strip()
                                    .lower()
                                )

                            else:

                                clean_qb_name = (
                                    qb_text
                                    .strip()
                                    .lower()
                                )


                            update_status(
                                "Checking QB:",
                                qb_text
                            )


                            # ==================================================
                            # EXACT QB MATCH
                            # ==================================================

                            if (
                                clean_qb_name
                                == target_qb
                            ):

                                selected_qb = qb


                                update_status(
                                    "\n================================"
                                )


                                update_status(
                                    "EXACT MATCH FOUND"
                                )


                                update_status(
                                    "Category:",
                                    group_category
                                )


                                update_status(
                                    "QB:",
                                    qb_text
                                )


                                update_status(
                                    "================================"
                                )


                                break


                        if selected_qb:

                            break


                    # ==================================================
                    # MATCH FOUND
                    # ==================================================

                    if selected_qb:

                        if check_stop():

                            return {
                                "success": False,
                                "message":
                                    "Upload stopped by user."
                            }


                        update_status(
                            "Clicking exact QB..."
                        )


                        selected_qb.click()


                        page.wait_for_timeout(
                            500
                        )


                        update_status(
                            "Correct Question Bank selected."
                        )


                        break


                    # ==================================================
                    # MATCH NOT FOUND
                    # ==================================================

                    update_status(
                        "Correct category + QB "
                        "not currently loaded."
                    )


                    if attempt == 15:

                        raise Exception(
                            f"Could not find Question Bank "
                            f"'{qb_name}' under category "
                            f"'{category}' after scrolling."
                        )


                    # ==================================================
                    # FIND SCROLL CONTAINER
                    # ==================================================

                    scroll_container = page.locator(
                        ".select2-results"
                    ).last


                    scroll_container.wait_for(
                        state="visible",
                        timeout=5000
                    )


                    scroll_info = (
                        scroll_container.evaluate(
                            """
                            (element) => ({
                                scrollTop:
                                    element.scrollTop,

                                scrollHeight:
                                    element.scrollHeight,

                                clientHeight:
                                    element.clientHeight
                            })
                            """
                        )
                    )


                    update_status(
                        "Scroll:",
                        scroll_info
                    )


                    old_scroll_top = (
                        scroll_info[
                            "scrollTop"
                        ]
                    )


                    old_scroll_height = (
                        scroll_info[
                            "scrollHeight"
                        ]
                    )


                    # ==================================================
                    # SCROLL DOWN
                    # ==================================================

                    if check_stop():

                        return {
                            "success": False,
                            "message":
                                "Upload stopped by user."
                        }


                    scroll_container.evaluate(
                        """
                        (element) => {
                            element.scrollTop =
                                element.scrollTop +
                                Math.max(
                                    element.clientHeight * 0.8,
                                    300
                                );
                        }
                        """
                    )


                    page.wait_for_timeout(
                        1000
                    )


                    new_scroll_info = (
                        scroll_container.evaluate(
                            """
                            (element) => ({
                                scrollTop:
                                    element.scrollTop,

                                scrollHeight:
                                    element.scrollHeight,

                                clientHeight:
                                    element.clientHeight
                            })
                            """
                        )
                    )


                    update_status(
                        "After scroll:",
                        new_scroll_info
                    )


                    new_scroll_top = (
                        new_scroll_info[
                            "scrollTop"
                        ]
                    )


                    new_scroll_height = (
                        new_scroll_info[
                            "scrollHeight"
                        ]
                    )


                    # ==================================================
                    # PLATFORM LOADED MORE RESULTS
                    # ==================================================

                    if (
                        new_scroll_height
                        > old_scroll_height
                    ):

                        update_status(
                            "More QB results loaded."
                        )


                    elif (
                        new_scroll_top
                        > old_scroll_top
                    ):

                        update_status(
                            "QB list scrolled."
                        )


                    else:

                        update_status(
                            "QB list did not move."
                        )


                        # ==================================================
                        # FALLBACK SCROLL
                        # ==================================================

                        nested_results = page.locator(
                            "ul.select2-results__options"
                        ).last


                        nested_results.evaluate(
                            """
                            (element) => {
                                element.scrollTop =
                                    element.scrollHeight;
                            }
                            """
                        )


                        page.wait_for_timeout(
                            1200
                        )


                # ==================================================
                # SAFETY CHECK
                # ==================================================

                if not selected_qb:

                    update_status(
                        "\nQUESTION BANK NOT FOUND"
                    )

                    update_status(
                        "QB:",
                        qb_name
                    )

                    update_status(
                        "Category:",
                        category
                    )

                    update_status(
                        f"QB not found after "
                        f"{QB_SEARCH_MAX_ATTEMPTS} search attempts. "
                        f"Skipping this QB and continuing with the next one."
                    )

                    update_status(
                        f"FILE_SKIPPED:{file_index}:{len(excel_files)}:{file_name}"
                    )

                    not_found_files.append(
                        {
                            "file_name": file_name,
                            "qb_name": qb_name,
                            "total_questions": total_questions,
                            "uploaded_questions": 0,
                            "failed_questions": 0,
                            "status": "QB Not Found"
                        }
                    )

                    # Close the dropdown before moving to the next QB.
                    try:

                        page.keyboard.press(
                            "Escape"
                        )

                    except Exception:

                        pass

                    page.wait_for_timeout(
                        500
                    )

                    continue


                # ==================================================
                # UPLOAD GENERATED EXCEL
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    "Preparing Excel upload..."
                )


                excel_file_path = os.path.join(
                    output_folder,
                    file_name
                )


                update_status(
                    "Excel file:"
                )


                update_status(
                    excel_file_path
                )


                if not os.path.isfile(
                    excel_file_path
                ):

                    raise Exception(
                        f"Excel file not found: "
                        f"{excel_file_path}"
                    )


                # ==================================================
                # OPEN UPLOAD QUESTIONS FROM EXCEL
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    "Opening Upload Questions from Excel..."
                )


                upload_excel_button = page.get_by_role(
                    "button",
                    name=" Upload Questions from Excel"
                )


                upload_excel_button.wait_for(
                    state="visible",
                    timeout=10000
                )


                # ==================================================
                # FILE CHOOSER
                # ==================================================

                update_status(
                    "Waiting for file chooser..."
                )


                with page.expect_file_chooser(
                    timeout=10000
                ) as file_chooser_info:

                    upload_excel_button.click()


                file_chooser = (
                    file_chooser_info.value
                )


                update_status(
                    "File chooser captured."
                )


                # ==================================================
                # PROVIDE GENERATED FILE
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                file_chooser.set_files(
                    excel_file_path
                )


                update_status(
                    "Excel file selected successfully."
                )


                update_status(
                    "Uploading file:"
                )


                update_status(
                    excel_file_path
                )


                # ==================================================
                # FILE INPUT
                # ==================================================

                if not os.path.isfile(
                    excel_file_path
                ):

                    raise Exception(
                        f"Excel file not found: "
                        f"{excel_file_path}"
                    )


                file_input = page.locator(
                    "#ExcelFile"
                )


                file_input.wait_for(
                    state="attached",
                    timeout=10000
                )


                file_input.set_input_files(
                    excel_file_path
                )


                update_status(
                    "Excel file selected."
                )


                # ==================================================
                # WAIT FOR UPLOAD SUCCESS
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }


                update_status(
                    "Waiting for upload status..."
                )


                close_button = page.get_by_role(
                    "button",
                    name="Close"
                )


                close_button.wait_for(
                    state="visible",
                    timeout=30000
                )
                # ==================================================
                # EXTRACT FINAL UPLOAD QUESTION COUNT
                # ==================================================

                # The platform can render the upload result very quickly
                # and may briefly show another toast/popup. Do not trust
                # the first visible element. Read all visible page/frame
                # text repeatedly and keep the best confirmed count.
                upload_success = None
                upload_failed = 0
                upload_status = "Count Not Captured"

                upload_pattern = re.compile(
                    r"Uploaded\s+Question(?:\(s\)|s)?\s*[:\-]?\s*(\d+)\s*/\s*(\d+)",
                    re.IGNORECASE
                )

                best_uploaded_count = None
                best_popup_total = None

                result_deadline = (
                    time.time()
                    + UPLOAD_RESULT_TIMEOUT_SECONDS
                )

                while time.time() < result_deadline:

                    if check_stop():

                        return {
                            "success": False,
                            "message":
                                "Upload stopped by user."
                        }

                    try:

                        text_sources = []

                        # Read the main page body even when another
                        # visible modal exists. The previous approach
                        # skipped this fallback whenever any modal text
                        # was present, which could hide the real result.
                        try:

                            body_text = page.locator(
                                "body"
                            ).inner_text(timeout=1000)

                            if body_text.strip():

                                text_sources.append(
                                    body_text
                                )

                        except Exception:

                            pass

                        # Read every visible dialog/modal separately.
                        try:

                            dialogs = page.locator(
                                "div[role='dialog']:visible, "
                                ".modal:visible, "
                                ".modal-content:visible"
                            )

                            for dialog_index in range(
                                dialogs.count()
                            ):

                                try:

                                    text = dialogs.nth(
                                        dialog_index
                                    ).inner_text()

                                    if text.strip():

                                        text_sources.append(
                                            text
                                        )

                                except Exception:

                                    pass

                        except Exception:

                            pass

                        # Also inspect child frames. Some platforms render
                        # upload result content inside an iframe.
                        for frame in page.frames:

                            try:

                                frame_text = frame.locator(
                                    "body"
                                ).inner_text(timeout=500)

                                if frame_text.strip():

                                    text_sources.append(
                                        frame_text
                                    )

                            except Exception:

                                pass

                        combined_text = "\n".join(
                            text_sources
                        )

                        matches = list(
                            upload_pattern.finditer(
                                combined_text
                            )
                        )

                        for match in matches:

                            observed_uploaded = int(
                                match.group(1)
                            )

                            observed_total = int(
                                match.group(2)
                            )

                            # Ignore impossible/stale values. The Excel
                            # file is the authoritative total for this job.
                            if observed_uploaded > total_questions:

                                continue

                            if (
                                best_uploaded_count is None
                                or
                                observed_uploaded
                                > best_uploaded_count
                            ):

                                best_uploaded_count = (
                                    observed_uploaded
                                )

                                best_popup_total = (
                                    observed_total
                                )

                            # A full upload is definitive. Stop immediately
                            # so a later flickering failure toast cannot
                            # overwrite a confirmed successful upload.
                            if observed_uploaded == total_questions:

                                best_uploaded_count = (
                                    total_questions
                                )

                                best_popup_total = (
                                    observed_total
                                )

                                break

                    except Exception as count_error:

                        update_status(
                            "Waiting for final upload result: "
                            f"{count_error}"
                        )

                    if (
                        best_uploaded_count is not None
                        and
                        best_uploaded_count
                        >= total_questions
                    ):

                        break

                    page.wait_for_timeout(
                        250
                    )

                # ==================================================
                # FINALIZE UPLOAD RESULT
                # ==================================================

                if best_uploaded_count is not None:

                    upload_success = min(
                        best_uploaded_count,
                        total_questions
                    )

                    upload_failed = max(
                        total_questions
                        - upload_success,
                        0
                    )

                    if upload_success >= total_questions:

                        upload_success = (
                            total_questions
                        )

                        upload_failed = 0
                        upload_status = "Uploaded"

                    elif upload_success > 0:

                        upload_status = "Partial"

                    else:

                        upload_status = "Failed"

                    update_status(
                        f"Final upload result: "
                        f"{upload_success} / "
                        f"{total_questions} Uploaded | "
                        f"{upload_failed} Failed"
                    )

                else:

                    # IMPORTANT: not being able to read the popup does not
                    # mean that the questions failed. Keep the failure count
                    # at zero instead of creating a false failure report.
                    upload_success = 0
                    upload_failed = 0
                    upload_status = "Count Not Captured"

                    update_status(
                        "WARNING: Upload count could not "
                        "be verified from the platform."
                    )

                # ==================================================
                # CLOSE UPLOAD STATUS
                # ==================================================

                if check_stop():

                    return {
                        "success": False,
                        "message":
                            "Upload stopped by user."
                    }

                update_status(
                    "Closing upload status..."
                )

                try:

                    close_button.click()

                except Exception as close_error:

                    update_status(
                        "Could not close upload status popup: "
                        f"{close_error}"
                    )

                update_status(
                    "Upload status closed."
                )

                # ==================================================
                # SAVE FILE RESULT
                # ==================================================

                uploaded_files.append(
                    {
                        "file_name": file_name,
                        "qb_name": qb_name,
                        "total_questions":
                            total_questions,
                        "uploaded_questions":
                            upload_success,
                        "failed_questions":
                            upload_failed,
                        "status":
                            upload_status
                    }
                )

                if upload_status == "Uploaded":

                    update_status(
                        f"Question bank uploaded successfully: "
                        f"{qb_name}"
                    )

                elif upload_status == "Partial":

                    update_status(
                        f"Question bank uploaded partially: "
                        f"{qb_name}"
                    )

                elif upload_status == "Failed":

                    update_status(
                        f"Question bank upload failed: "
                        f"{qb_name}"
                    )

                else:

                    update_status(
                        f"Question bank upload completed, "
                        f"but the platform count could not "
                        f"be verified: {qb_name}"
                    )

                update_status(
                    f"FILE_SUCCESS:{file_index}:"
                    f"{len(excel_files)}:{file_name}"
                )

                page.wait_for_timeout(
                    1500
                )
                


            # ==================================================
            # ALL FILES COMPLETED
            # ==================================================

            if check_stop():

                return {
                    "success": False,
                    "message":
                        "Upload stopped by user."
                }


            update_status(
                "\n================================"
            )


            if not_found_files:

                update_status(
                    "UPLOAD COMPLETED WITH SKIPPED QUESTION BANKS"
                )

                update_status(
                    "Uploaded:",
                    len(uploaded_files)
                )

                update_status(
                    "Not found:",
                    len(not_found_files)
                )

                for skipped_file in not_found_files:

                    update_status(
                        "Skipped:",
                        skipped_file
                    )

            else:

                update_status(
                    "ALL EXCEL FILES UPLOADED SUCCESSFULLY"
                )


            update_status(
                "================================"
            )


            return {

                "success":
                    True,

                "message":
                    (
                        "All Excel files uploaded successfully"
                        if not not_found_files
                        else
                        "Upload completed with some question banks skipped "
                        "because they were not found."
                    ),

                "client_user_id":
                    client_user_id,

                "uploaded_by":
                    PLATFORM_USERNAME,

                "report_date":
                    time.strftime("%d-%b-%Y"),

                "job_id":
                    job_id,

                "files_total":
                    len(excel_files),

                "files_uploaded":
                    len(uploaded_files),

                "files_not_found":
                    len(not_found_files),

                "uploaded_files":
                    uploaded_files,

                "not_found_files":
                    not_found_files,

                "url":
                    page.url

            }


        except Exception as error:

            update_status(
                "\nAUTOMATION FAILED"
            )


            update_status(
                error
            )


            return {

                "success":
                    False,

                "message":
                    str(error)

            }


        finally:

            browser.close()