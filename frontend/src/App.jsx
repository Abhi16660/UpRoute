import {
    useEffect,
    useState
} from "react";

import axios from "axios";

import Header from "./components/Header";
import UploadBox from "./components/UploadBox";
import GenerateButton from "./components/GenerateButton";
import Login from "./components/Login";

import "./App.css";


const API = "http://127.0.0.1:5000";


const PROCESS_STAGES = [
    {
        id: 1,
        title: "Auth",
        name: "Account Authentication",
        description: "Connecting securely to platform account",
        icon: "🔐"
    },
    {
        id: 2,
        title: "Setup",
        name: "Workspace Routing",
        description: "Navigating to Question Bank upload portal",
        icon: "🗂️"
    },
    {
        id: 3,
        title: "Match",
        name: "Bank Discovery",
        description: "Matching category and target question bank",
        icon: "🎯"
    },
    {
        id: 4,
        title: "Batch",
        name: "Batch Uploading",
        description: "Uploading Excel files to platform destination",
        icon: "⚡"
    }
];


function App() {

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            const saved =
                localStorage.getItem("uproute_auth_user") ||
                sessionStorage.getItem("uproute_auth_user");
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });

    const [selectedFile, setSelectedFile] =
        useState(null);

    const [loading, setLoading] =
        useState(false);

    const [generatedFiles, setGeneratedFiles] =
        useState([]);

    const [jobId, setJobId] =
        useState(null);

    const [showUploadDetails, setShowUploadDetails] =
        useState(false);

    const [showAutomation, setShowAutomation] =
        useState(false);

    const [clientUserId, setClientUserId] =
        useState("");

    const [category, setCategory] =
        useState("");

    const [questionType, setQuestionType] =
        useState("MCQ");

    const [uploadStatus, setUploadStatus] =
        useState("Starting the upload...");

    const [uploadRunning, setUploadRunning] =
        useState(false);

    const [paused, setPaused] =
        useState(false);

    const [stopping, setStopping] =
        useState(false);

    const [cancelled, setCancelled] =
        useState(false);

    const [showCancelConfirm, setShowCancelConfirm] =
        useState(false);

    const [currentStage, setCurrentStage] =
        useState(1);

    const [currentFile, setCurrentFile] =
        useState(null);

    const [completedFileIndices, setCompletedFileIndices] =
        useState(new Set());

    const [failedFileIndices, setFailedFileIndices] =
        useState(new Set());

    /*
     * Live QB progress.
     *
     * waiting
     * uploading
     * uploaded
     * failed
     */
    const [fileProgress, setFileProgress] =
        useState([]);

    const [currentFileIndex, setCurrentFileIndex] =
        useState(-1);
    const [automationResult, setAutomationResult] =
        useState(null);    


    /* =====================================================
       CONVERT TECHNICAL STATUS INTO USER-FACING STAGE
       ===================================================== */

    const getStageFromStatus = (status) => {

        if (!status) {
            return 1;
        }

        const value =
            status.toLowerCase();


        if (
            value.includes("login") ||
            value.includes("opening platform") ||
            value.includes("email") ||
            value.includes("password") ||
            value.includes("dashboard") ||
            value.includes("switch user") ||
            value.includes("client account")
        ) {

            return 1;
        }


        if (
            value.includes("tests") ||
            value.includes("my questions") ||
            value.includes("upload questions") ||
            value.includes("question bank loading") ||
            value.includes("question bank opened")
        ) {

            return 2;
        }


        if (
            value.includes("searching qb") ||
            value.includes("searching") ||
            value.includes("scroll") ||
            value.includes("category") ||
            value.includes("qb found") ||
            value.includes("selecting qb") ||
            value.includes("question bank selected") ||
            value.includes("checking qb")
        ) {

            return 3;
        }


        if (
            value.includes("preparing excel") ||
            value.includes("excel file") ||
            value.includes("file chooser") ||
            value.includes("uploading file") ||
            value.includes("upload completed") ||
            value.includes("upload status") ||
            value.includes("file_progress") ||
            value.includes("processing file")
        ) {

            return 4;
        }


        if (
            value.includes("automation completed") ||
            value.includes("all excel files uploaded")
        ) {

            return 4;
        }


        return 2;
    };


    /* =====================================================
       USER-FRIENDLY CURRENT MESSAGE
       ===================================================== */

    const getStageMessage = (
        stage,
        status
    ) => {

        if (stage === 1) {

            return "Connecting to the client account";
        }


        if (stage === 2) {

            return "Preparing the question bank upload workspace";
        }


        if (stage === 3) {

            return category
                ? `Finding the right question bank in category "${category}"`
                : "Finding the right question bank";
        }


        if (stage === 4) {

            if (
                status &&
                status.toLowerCase().includes(
                    "completed"
                )
            ) {

                return "Uploading questions completed";
            }

            if (currentFile) {
                return `Syncing file ${currentFileIndex + 1} of ${generatedFiles.length}: ${currentFile.file_name}`;
            }


            return "Syncing questions to platform destination";
        }


        return "Processing your upload workflow";
    };


    /* =====================================================
       BUILD QUESTION BANK PROGRESS
       ===================================================== */

    const buildFileProgress = (
        files,
        currentIndex,
        state = "running",
        completedSet = completedFileIndices,
        failedSet = failedFileIndices
    ) => {

        return files.map(
            (file, index) => {

                let fileStatus =
                    "waiting";


                if (
                    state ===
                    "completed"
                ) {

                    fileStatus =
                        failedSet.has(index)
                            ? "failed"
                            : "uploaded";

                } else if (
                    state === "failed" &&
                    index === currentIndex
                ) {

                    fileStatus =
                        "failed";

                } else if (
                    failedSet.has(index)
                ) {

                    fileStatus =
                        "failed";

                } else if (
                    completedSet.has(index) ||
                    index < currentIndex
                ) {

                    fileStatus =
                        "uploaded";

                } else if (
                    index === currentIndex
                ) {

                    fileStatus =
                        "uploading";
                }


                return {

                    ...file,

                    progressStatus:
                        fileStatus

                };

            }
        );

    };


    /* =====================================================
       REACTIVELY RECOMPUTE FILE PROGRESS
       ===================================================== */

    useEffect(() => {

        if (
            !generatedFiles ||
            generatedFiles.length === 0
        ) {
            return;
        }


        if (
            uploadStatus ===
            "Automation completed successfully."
        ) {

            setFileProgress(
                generatedFiles.map((file, idx) => ({
                    ...file,
                    progressStatus:
                        failedFileIndices.has(idx)
                            ? "failed"
                            : "uploaded"
                }))
            );

            return;
        }


        if (
            uploadStatus.startsWith(
                "Automation failed:"
            )
        ) {

            setFileProgress(
                buildFileProgress(
                    generatedFiles,
                    currentFileIndex,
                    "failed",
                    completedFileIndices,
                    failedFileIndices
                )
            );

            return;
        }


        if (uploadRunning) {

            setFileProgress(
                buildFileProgress(
                    generatedFiles,
                    currentFileIndex,
                    "running",
                    completedFileIndices,
                    failedFileIndices
                )
            );

        }

    }, [
        currentFileIndex,
        completedFileIndices,
        failedFileIndices,
        generatedFiles,
        uploadRunning,
        uploadStatus
    ]);


    /* =====================================================
       STATUS POLLING
       ===================================================== */

    useEffect(() => {

        if (
            !jobId ||
            !uploadRunning
        ) {

            return;
        }


        const interval =
            setInterval(
                async () => {

                    try {

                        const response =
                            await axios.get(
                                `${API}/status/${jobId}`
                            );


                        const status =
                            response.data.status ||
                            "";
                        if (
                            response.data.automation_result
                            ) {
    
                                setAutomationResult(
                                    response.data.automation_result
                                );
    
                            }


                        setUploadStatus(
                            status
                        );


                        const stage =
                            getStageFromStatus(
                                status
                            );


                        setCurrentStage(
                            stage
                        );


                        /* =====================================
                           FILE PROGRESS RECOGNITION
                           ===================================== */

                        let matchedIdx = -1;


                        if (
                            status.includes(
                                "FILE_PROGRESS:"
                            )
                        ) {

                            const match =
                                status.match(
                                    /FILE_PROGRESS:(\d+):(\d+)/
                                );


                            if (match) {

                                matchedIdx =
                                    Number(
                                        match[1]
                                    ) - 1;

                            }

                        } else if (
                            status.includes(
                                "FILE_SUCCESS:"
                            )
                        ) {

                            const match =
                                status.match(
                                    /FILE_SUCCESS:(\d+):(\d+)/
                                );


                            if (match) {

                                const successIdx =
                                    Number(
                                        match[1]
                                    ) - 1;


                                setCompletedFileIndices(
                                    prev => {
                                        const next =
                                            new Set(prev);

                                        next.add(
                                            successIdx
                                        );

                                        return next;
                                    }
                                );

                            }

                        } else if (
                            status.includes(
                                "FILE_SKIPPED:"
                            )
                        ) {

                            const match =
                                status.match(
                                    /FILE_SKIPPED:(\d+):(\d+)/
                                );


                            if (match) {

                                const skipIdx =
                                    Number(
                                        match[1]
                                    ) - 1;


                                setFailedFileIndices(
                                    prev => {
                                        const next =
                                            new Set(prev);

                                        next.add(
                                            skipIdx
                                        );

                                        return next;
                                    }
                                );

                            }

                        }


                        /* =====================================
                           TEXTUAL FALLBACK MATCHING
                           ===================================== */

                        if (matchedIdx === -1) {

                            if (
                                status.includes(
                                    "PROCESSING FILE"
                                ) ||
                                status.includes(
                                    "Uploading question bank"
                                )
                            ) {

                                const match =
                                    status.match(
                                        /(\d+)\s+of\s+(\d+)/i
                                    );


                                if (match) {

                                    matchedIdx =
                                        Number(
                                            match[1]
                                        ) - 1;

                                }

                            }

                        }


                        if (
                            status.includes(
                                "Question bank uploaded successfully"
                            )
                        ) {

                            if (
                                currentFileIndex >= 0
                            ) {

                                setCompletedFileIndices(
                                    prev => {
                                        const next =
                                            new Set(prev);

                                        next.add(
                                            currentFileIndex
                                        );

                                        return next;
                                    }
                                );

                            }

                        }


                        if (
                            matchedIdx >= 0 &&
                            generatedFiles[matchedIdx]
                        ) {

                            setCurrentFile(
                                generatedFiles[matchedIdx]
                            );


                            setCurrentFileIndex(
                                matchedIdx
                            );

                        }


                        /* =====================================
                           PAUSED
                           ===================================== */

                        if (
                            status ===
                            "Upload paused."
                        ) {

                            setPaused(
                                true
                            );

                            setStopping(
                                false
                            );

                        }


                        /* =====================================
                           RESUMING
                           ===================================== */

                        if (
                            status ===
                            "Resuming upload..."
                        ) {

                            setPaused(
                                false
                            );

                            setStopping(
                                false
                            );

                        }


                        /* =====================================
                           COMPLETED
                           ===================================== */

                        if (
                            status ===
                            "Automation completed successfully."
                        ) {

                            setCurrentStage(
                                4
                            );


                            setCurrentFileIndex(
                                generatedFiles.length - 1
                            );


                            setUploadRunning(
                                false
                            );


                            setPaused(
                                false
                            );


                            setStopping(
                                false
                            );

                        }


                        /* =====================================
                           FAILED
                           ===================================== */

                        if (
                            status.startsWith(
                                "Automation failed:"
                            )
                        ) {

                            setUploadRunning(
                                false
                            );


                            setPaused(
                                false
                            );


                            setStopping(
                                false
                            );

                        }

                    } catch (
                        error
                    ) {

                        console.error(
                            "Status polling error:",
                            error
                        );

                    }

                },
                1000
            );


        return () => {

            clearInterval(
                interval
            );

        };

    }, [
        jobId,
        uploadRunning,
        generatedFiles,
        category,
        currentFileIndex
    ]);


    /* =====================================================
       GENERATE FILES
       ===================================================== */

    const handleGenerate =
        async () => {

            if (!selectedFile) {

                alert(
                    "Please select a file"
                );

                return;
            }


            try {

                setLoading(
                    true
                );


                setGeneratedFiles(
                    []
                );


                setJobId(
                    null
                );


                setShowUploadDetails(
                    false
                );


                setShowAutomation(
                    false
                );


                setFileProgress(
                    []
                );


                setCurrentFileIndex(
                    -1
                );


                const formData =
                    new FormData();


                formData.append(
                    "file",
                    selectedFile
                );


                const response =
                    await axios.post(
                        `${API}/upload`,
                        formData
                    );


                setGeneratedFiles(
                    response.data.files ||
                    []
                );


                setJobId(
                    response.data.job_id
                );


            } catch (
                error
            ) {

                console.error(
                    error
                );


                alert(
                    error.response?.data?.message ||
                    error.message ||
                    "Something went wrong"
                );


            } finally {

                setLoading(
                    false
                );

            }

        };


    /* =====================================================
       CONTINUE
       ===================================================== */

    const handleContinueToUpload =
        () => {

            if (
                generatedFiles.length === 0
            ) {

                alert(
                    "No generated files available."
                );

                return;
            }


            setShowUploadDetails(
                true
            );

        };


    /* =====================================================
       START UPLOAD
       ===================================================== */

    const handleStartUpload =
        async () => {

            if (
                !clientUserId.trim()
            ) {

                alert(
                    "Please enter Client/User ID"
                );

                return;
            }


            if (
                !category.trim()
            ) {

                alert(
                    "Please enter Category"
                );

                return;
            }


            if (!questionType) {

                alert(
                    "Please select Question Type"
                );

                return;
            }


            setShowAutomation(
                true
            );


            setUploadRunning(
                true
            );


            setPaused(
                false
            );


            setCancelled(
                false
            );


            setStopping(
                false
            );


            setShowCancelConfirm(
                false
            );


            setCurrentStage(
                1
            );


            setCompletedFileIndices(
                new Set()
            );


            setFailedFileIndices(
                new Set()
            );


            setCurrentFile(
                generatedFiles[0] ||
                null
            );


            setCurrentFileIndex(
                0
            );


            setFileProgress(
                buildFileProgress(
                    generatedFiles,
                    0,
                    "running"
                )
            );


            setUploadStatus(
                "Starting the upload..."
            );
            setAutomationResult(
                null
            );


            try {

                await axios.post(
                    `${API}/start-upload`,
                    {

                        job_id:
                            jobId,

                        client_user_id:
                            clientUserId,

                        category:
                            category,

                        question_type:
                            questionType

                    }
                );

            } catch (
                error
            ) {

                console.error(
                    error
                );


                setUploadRunning(
                    false
                );


                setUploadStatus(
                    `Automation failed: ${
                        error.response?.data?.details ||
                        error.response?.data?.message ||
                        error.message ||
                        "Upload failed"
                    }`
                );

            }

        };


    /* =====================================================
       CANCEL UPLOAD
       ===================================================== */

    const handleCancelUpload =
        async () => {

            if (
                !jobId ||
                stopping
            ) {

                return;
            }


            try {

                setStopping(
                    true
                );


                await axios.post(
                    `${API}/stop-upload`,
                    {
                        job_id:
                            jobId
                    }
                );


                setCancelled(
                    true
                );


                setUploadRunning(
                    false
                );


                setPaused(
                    false
                );


                setShowCancelConfirm(
                    false
                );


                setUploadStatus(
                    "Upload cancelled."
                );


            } catch (
                error
            ) {

                console.error(
                    error
                );


                alert(
                    error.response?.data?.message ||
                    "Unable to cancel upload"
                );


            } finally {

                setStopping(
                    false
                );

            }

        };


    /* =====================================================
       RESUME
       ===================================================== */

    const handleResumeUpload =
        async () => {

            if (
                !jobId ||
                stopping ||
                !paused
            ) {

                return;
            }


            try {

                setStopping(
                    true
                );


                await axios.post(
                    `${API}/resume-upload`,
                    {
                        job_id:
                            jobId
                    }
                );


                setPaused(
                    false
                );


                setCancelled(
                    false
                );


                setUploadRunning(
                    true
                );


                setUploadStatus(
                    "Resuming upload..."
                );


            } catch (
                error
            ) {

                console.error(
                    error
                );


                alert(
                    error.response?.data?.message ||
                    "Unable to resume upload"
                );


            } finally {

                setStopping(
                    false
                );

            }

        };


    /* =====================================================
       NEW UPLOAD
       ===================================================== */

    const handleNewUpload =
        () => {

            setSelectedFile(
                null
            );


            setGeneratedFiles(
                []
            );


            setJobId(
                null
            );


            setShowUploadDetails(
                false
            );


            setShowAutomation(
                false
            );


            setUploadRunning(
                false
            );


            setPaused(
                false
            );


            setCancelled(
                false
            );


            setStopping(
                false
            );


            setShowCancelConfirm(
                false
            );


            setCurrentStage(
                1
            );


            setCompletedFileIndices(
                new Set()
            );


            setFailedFileIndices(
                new Set()
            );


            setCurrentFile(
                null
            );


            setFileProgress(
                []
            );


            setCurrentFileIndex(
                -1
            );


            setUploadStatus(
                "Starting the upload..."
            );

            setAutomationResult(
                null
            );

        };


    /* =====================================================
       AUTH HANDLERS
       ===================================================== */

    const handleLoginSuccess = (userData) => {
        setCurrentUser(userData);
    };

    const handleLogout = () => {
        try {
            localStorage.removeItem("uproute_auth_user");
            sessionStorage.removeItem("uproute_auth_user");
        } catch (e) {
            console.error("Logout error:", e);
        }
        setCurrentUser(null);
        handleNewUpload();
    };


    /* =====================================================
       COPY REPORT
       ===================================================== */

    const handleCopyReport = async () => {

        if (!automationResult) {
            return;
        }

        const uploadedFiles =
            automationResult.uploaded_files || [];

        const notFoundFiles =
            automationResult.not_found_files || [];

        const date =
            new Date().toLocaleDateString(
                "en-GB"
            );

        const rows = [];

        uploadedFiles.forEach(
            file => {

                rows.push(
                    [
                        date,
                        clientUserId,
                        category,
                        file.qb_name,
                        file.total_questions,
                        file.uploaded_questions,
                        file.failed_questions,
                        file.status
                    ].join("\t")
                );

            }
        );

        notFoundFiles.forEach(
            file => {

                rows.push(
                    [
                        date,
                        clientUserId,
                        category,
                        file.qb_name,
                        file.total_questions,
                        file.uploaded_questions,
                        file.failed_questions,
                        file.status
                    ].join("\t")
                );

            }
        );

        const report =
            [
                [
                    "Date",
                    "Client/User ID",
                    "Category",
                    "QB Name",
                    "Total Questions",
                    "Uploaded",
                    "Failed",
                    "Status"
                ].join("\t"),
                ...rows
            ].join("\n");

        try {

            await navigator.clipboard.writeText(
                report
            );

            alert(
                "Report copied. You can paste it directly into Excel."
            );

        } catch (error) {

            console.error(
                "Copy report error:",
                error
            );

            alert(
                "Unable to copy the report."
            );

        }

    };


    /* =====================================================
       FINAL STATES
       ===================================================== */

    const hasSkippedFiles =
        automationResult &&
        Number(automationResult.files_not_found || 0) > 0;

    const isCompleted =
        uploadStatus ===
            "Automation completed successfully." ||
        (
            automationResult &&
            automationResult.success &&
            hasSkippedFiles
        );


    const isFailed =
        uploadStatus.startsWith(
            "Automation failed:"
        );


    /* =====================================================
       RENDER LOGIN IF NOT AUTHENTICATED
       ===================================================== */

    if (!currentUser) {
        return (
            <Login
                onLoginSuccess={handleLoginSuccess}
            />
        );
    }


    /* =====================================================
       RENDER MAIN APPLICATION
       ===================================================== */

    return (

        <div className="app-shell">

            <main className="app-container">

                <Header
                    currentUser={currentUser}
                    onLogout={handleLogout}
                />


                {/* =================================================
                   HOME
                   ================================================= */}

                {!showUploadDetails &&
                    !showAutomation && (

                    <div className="home-page">

                        <section className="hero">

                            <div className="hero-eyebrow">
                                QUESTION BANK WORKFLOW
                            </div>


                            <h1>

                                From Question File to Question Bank,

                                <span>
                                    {" "}
                                    Effortlessly.
                                </span>

                            </h1>


                            <p>

                                Upload your source file and let
                                UpRoute prepare the question banks,
                                map them to the right destination,
                                and handle the platform upload.

                            </p>

                        </section>


                        <section className="workflow-card">

                            <div className="workflow-intro">

                                <div className="workflow-number">
                                    01
                                </div>


                                <div>

                                    <h2>
                                        Add your question file
                                    </h2>


                                    <p>
                                        Start with the Excel file
                                        containing your questions.
                                    </p>

                                </div>

                            </div>


                            <UploadBox

                                selectedFile={
                                    selectedFile
                                }

                                setSelectedFile={
                                    setSelectedFile
                                }

                            />


                            <GenerateButton

                                selectedFile={
                                    selectedFile
                                }

                                loading={
                                    loading
                                }

                                onGenerate={
                                    handleGenerate
                                }

                            />


                            {generatedFiles.length > 0 && (

                                <div className="generated-area">

                                    <div className="generated-summary">

                                        <div>

                                            <span>
                                                PREPARED
                                            </span>


                                            <h3>
                                                Question banks ready
                                            </h3>

                                        </div>


                                        <strong>

                                            {
                                                generatedFiles.length
                                            }

                                            {" "}
                                            files

                                        </strong>

                                    </div>


                                    <div className="generated-list">

                                        {generatedFiles.map(
                                            (
                                                file,
                                                index
                                            ) => (

                                            <div
                                                className="generated-row"
                                                key={index}
                                            >

                                                <div className="generated-file-icon">
                                                    XLSX
                                                </div>


                                                <div>

                                                    <strong>
                                                        {
                                                            file.file_name
                                                        }
                                                    </strong>


                                                    <span>
                                                        Ready for platform upload
                                                    </span>

                                                </div>

                                            </div>

                                        ))}

                                    </div>


                                    <button

                                        className="continue-button"

                                        onClick={
                                            handleContinueToUpload
                                        }

                                    >

                                        Continue to upload

                                        <span>
                                            →
                                        </span>

                                    </button>

                                </div>

                            )}

                        </section>


                        <div className="workflow-note">

                            <div>

                                1

                                <span>
                                    Upload
                                </span>

                            </div>


                            <div>

                                2

                                <span>
                                    Prepare
                                </span>

                            </div>


                            <div>

                                3

                                <span>
                                    Upload to platform
                                </span>

                            </div>

                        </div>

                    </div>

                )}


                {/* =================================================
                   DETAILS
                   ================================================= */}

                {showUploadDetails &&
                    !showAutomation && (

                    <div className="details-page">

                        <button

                            className="back-button"

                            onClick={() =>
                                setShowUploadDetails(
                                    false
                                )
                            }

                        >

                            ← Back

                        </button>


                        <div className="details-hero">

                            <span>
                                DESTINATION
                            </span>


                            <h1>

                                Where should these
                                questions go?

                            </h1>


                            <p>

                                Give UpRoute the destination
                                details and we'll handle the
                                platform upload.

                            </p>

                        </div>


                        <div className="details-card">


                            <div className="form-field">

                                <label>
                                    Client / User ID
                                </label>


                                <input

                                    type="text"

                                    placeholder="e.g. manali@imocha"

                                    value={
                                        clientUserId
                                    }

                                    onChange={
                                        e =>
                                            setClientUserId(
                                                e.target.value
                                            )
                                    }

                                />

                            </div>


                            <div className="form-field">

                                <label>
                                    Category
                                </label>


                                <input

                                    type="text"

                                    placeholder="e.g. test_category"

                                    value={
                                        category
                                    }

                                    onChange={
                                        e =>
                                            setCategory(
                                                e.target.value
                                            )
                                    }

                                />

                            </div>


                            <div className="form-field">

                                <label>
                                    Question type
                                </label>


                                <select

                                    value={
                                        questionType
                                    }

                                    onChange={
                                        e =>
                                            setQuestionType(
                                                e.target.value
                                            )
                                    }

                                >

                                    <option value="MCQ">
                                        MCQ
                                    </option>


                                    <option value="Coding">
                                        Coding
                                    </option>

                                </select>

                            </div>


                            <button

                                className="start-upload-button"

                                onClick={
                                    handleStartUpload
                                }

                            >

                                Start platform upload

                                <span>
                                    →
                                </span>

                            </button>

                        </div>

                    </div>

                )}


                {/* =================================================
                   AUTOMATION
                   ================================================= */}

                {showAutomation && (

                    <div className="automation-page">


                        <div className="automation-top">

                            <div>

                                <span>
                                    UPROUTE IS WORKING
                                </span>


                                <h1>
                                    Upload in progress
                                </h1>

                            </div>


                            {!cancelled &&
                                !isCompleted &&
                                !isFailed && (

                                <button

                                    className="cancel-link"

                                    onClick={() =>
                                        setShowCancelConfirm(
                                            true
                                        )
                                    }

                                    disabled={
                                        stopping
                                    }

                                >

                                    Cancel upload

                                </button>

                            )}

                        </div>


                        {/* =================================================
                           FOUR STAGES
                           ================================================= */}

                        {!cancelled &&
                            !isCompleted &&
                            !isFailed && (
                            <div className="stage-card-wrapper">
                            <div className="process-pipeline-card">

                                <div className="pipeline-header">

                                    <div className="pipeline-header-title">

                                        <span className="pipeline-eyebrow">
                                            AUTOMATION WORKFLOW
                                        </span>


                                        <h2>
                                            Process Pipeline
                                        </h2>

                                    </div>


                                    <div className="pipeline-header-status">

                                        <span className="pipeline-stage-badge">
                                            Stage {currentStage} of {PROCESS_STAGES.length}
                                        </span>

                                    </div>

                                </div>


                                <div className="pipeline-stepper">

                                    <div className="pipeline-track">

                                        <div
                                            className="pipeline-fill-line"
                                            style={{
                                                width: `${
                                                    ((currentStage - 1) /
                                                        (PROCESS_STAGES.length - 1)) *
                                                    100
                                                }%`
                                            }}
                                        />

                                    </div>


                                    <div className="pipeline-steps">

                                        {PROCESS_STAGES.map((stg) => {

                                            const isDone =
                                                currentStage > stg.id;

                                            const isCurrent =
                                                currentStage === stg.id;


                                            return (

                                                <div
                                                    key={stg.id}
                                                    className={`pipeline-step-item ${
                                                        isDone
                                                            ? "step-done"
                                                            : ""
                                                    } ${
                                                        isCurrent
                                                            ? "step-active"
                                                            : ""
                                                    }`}
                                                >

                                                    <div className="step-badge">

                                                        {isDone ? (

                                                            <span className="step-check-icon">
                                                                ✓
                                                            </span>

                                                        ) : isCurrent ? (

                                                            <span className="step-active-ring">

                                                                <span className="step-icon-emoji">
                                                                    {stg.icon}
                                                                </span>

                                                            </span>

                                                        ) : (

                                                            <span className="step-num">
                                                                {stg.id}
                                                            </span>

                                                        )}

                                                    </div>


                                                    <div className="step-text">

                                                        <strong className="step-title">
                                                            {stg.name}
                                                        </strong>


                                                        <span className="step-sub">
                                                            {stg.description}
                                                        </span>

                                                    </div>

                                                </div>

                                            );

                                        })}

                                    </div>

                                </div>


                                {/* Live Action Banner */}

                                <div className="pipeline-action-bar">

                                    <div className="action-indicator-group">

                                        <span className="action-pulse-dot" />


                                        <div>

                                            <span className="action-tag">
                                                CURRENT WORKFLOW STEP
                                            </span>


                                            <strong className="action-message">

                                                {getStageMessage(
                                                    currentStage,
                                                    uploadStatus
                                                )}

                                            </strong>

                                        </div>

                                    </div>


                                    {currentStage === 4 &&
                                        generatedFiles.length > 0 && (

                                        <div className="batch-counter-badge">

                                            <span className="batch-counter-num">

                                                {
                                                    fileProgress.filter(
                                                        f =>
                                                            f.progressStatus ===
                                                            "uploaded"
                                                    ).length
                                                }

                                                /

                                                {
                                                    generatedFiles.length
                                                }

                                            </span>


                                            <span className="batch-counter-lbl">
                                                Uploaded
                                            </span>

                                        </div>

                                    )}

                                </div>

                            </div>
                        

                                {/* =================================================
                                   CURRENT FILE
                                ================================================= */}

                                {currentFile && (

                                    <div className="active-file">

                                        <div className="active-file-icon">
                                            XLSX
                                        </div>


                                        <div>

                                            <span>
                                                CURRENT FILE
                                            </span>


                                            <strong>

                                                {
                                                    currentFile.file_name
                                                }

                                            </strong>

                                        </div>

                                    </div>

                                )}


                                {/* =================================================
                                   LIVE QUESTION BANK LIST
                                ================================================= */}

                                {fileProgress.length > 0 && (

                                    <div className="qb-progress-panel">

                                        <div className="qb-progress-header">

                                            <div>

                                                <span>
                                                    QUESTION BANKS
                                                </span>


                                                <strong>
                                                    Upload progress
                                                </strong>

                                            </div>


                                            <span className="qb-progress-count">

                                                {
                                                    fileProgress.filter(
                                                        file =>
                                                            file.progressStatus ===
                                                            "uploaded"
                                                    ).length
                                                }

                                                /

                                                {
                                                    fileProgress.length
                                                }

                                            </span>

                                        </div>


                                        <div className="qb-progress-list">

                                            {fileProgress.map(
                                                (
                                                    file,
                                                    index
                                                ) => (

                                                <div

                                                    className={
                                                        `qb-progress-row qb-${file.progressStatus}`
                                                    }

                                                    key={
                                                        `${file.file_name}-${index}`
                                                    }

                                                >

                                                    <div className="qb-status-icon">


                                                        {file.progressStatus ===
                                                            "uploaded" && (
                                                            "✓"
                                                        )}


                                                        {file.progressStatus ===
                                                            "uploading" && (

                                                            <span className="qb-spinner" />

                                                        )}


                                                        {file.progressStatus ===
                                                            "failed" && (
                                                            "!"
                                                        )}


                                                        {file.progressStatus ===
                                                            "waiting" && (
                                                            index + 1
                                                        )}

                                                    </div>


                                                    <div className="qb-progress-file">

                                                        <strong>
                                                            {
                                                                file.file_name
                                                            }
                                                        </strong>


                                                        <span>


                                                            {file.progressStatus ===
                                                                "uploaded" && (
                                                                "Uploaded successfully"
                                                            )}


                                                            {file.progressStatus ===
                                                                "uploading" && (
                                                                "Uploading to the platform..."
                                                            )}


                                                            {file.progressStatus ===
                                                                "failed" && (
                                                                "Upload needs attention"
                                                            )}


                                                            {file.progressStatus ===
                                                                "waiting" && (
                                                                "Waiting"
                                                            )}

                                                        </span>

                                                    </div>

                                                </div>

                                            ))}

                                        </div>

                                    </div>

                                )}


                                {/* =================================================
                                   CONTROLS
                                ================================================= */}

                                <div className="upload-controls">

                                    {paused ? (

                                        <button

                                            className="resume-button"

                                            onClick={
                                                handleResumeUpload
                                            }

                                            disabled={
                                                stopping
                                            }

                                        >

                                            {stopping
                                                ? "Please wait..."
                                                : "Resume upload"}

                                        </button>

                                    ) : (

                                        <button

                                            className="pause-button"

                                            onClick={() =>
                                                setShowCancelConfirm(
                                                    true
                                                )
                                            }

                                            disabled={
                                                stopping
                                            }

                                        >

                                            Cancel upload

                                        </button>

                                    )}

                                </div>

                            </div>
                        )}


                        {/* =================================================
                           CANCELLED
                        ================================================= */}

                        {cancelled && (

                            <div className="result-card cancelled-card">

                                <div className="result-icon cancelled-icon">
                                    ×
                                </div>


                                <span>
                                    UPLOAD CANCELLED
                                </span>


                                <h2>
                                    The upload was cancelled.
                                </h2>


                                <p>

                                    No further files will be processed
                                    for this upload session.

                                </p>


                                <button

                                    className="new-upload-button"

                                    onClick={
                                        handleNewUpload
                                    }

                                >

                                    Start another upload

                                </button>

                            </div>

                        )}


                        {/* =================================================
                           COMPLETED
                        ================================================= */}

                        {isCompleted && (

                            <div className="result-card completed-card">

                                <div className="result-icon completed-icon">
                                    ✓
                                </div>


                                <span>
                                    UPLOAD COMPLETE
                                </span>


                                <h2>
                                    {hasSkippedFiles
                                        ? "Upload completed with some question banks skipped."
                                        : "Your question banks are uploaded."
                                    }
                                </h2>


                                <p>

                                    {hasSkippedFiles
                                        ? "UpRoute finished the platform upload, but some question banks could not be found."
                                        : "UpRoute has finished the platform upload successfully."
                                    }

                                </p>
                                {automationResult && (
                                    <div className="upload-report">

                                        <div className="upload-report-header">
                                            <strong>
                                                Upload Report
                                            </strong>

                                            <button
                                                className="copy-report-button"
                                                onClick={
                                                    handleCopyReport
                                                }
                                            >
                                                Copy Report
                                            </button>
                                        </div>

                                        <div className="upload-report-table">

                                            <div className="report-row report-header-row">

                                                <span>Date</span>
                                                <span>Client/User ID</span>
                                                <span>Category</span>
                                                <span>QB Name</span>
                                                <span>Total</span>
                                                <span>Uploaded</span>
                                                <span>Failed</span>
                                                <span>Status</span>

                                            </div>

                                            {automationResult.uploaded_files?.map(
                                                (file, index) => (

                                                    <div
                                                        className="report-row"
                                                        key={index}
                                                    >

                                                        <span>
                                                            {new Date().toLocaleDateString(
                                                                "en-GB"
                                                            )}
                                                        </span>

                                                        <span>
                                                            {clientUserId}
                                                        </span>

                                                        <span>
                                                            {category}
                                                        </span>

                                                        <span>
                                                            {file.qb_name}
                                                        </span>

                                                        <span>
                                                            {file.total_questions}
                                                        </span>

                                                        <span>
                                                            {file.uploaded_questions}
                                                        </span>

                                                        <span>
                                                            {file.failed_questions}
                                                        </span>

                                                        <span>
                                                            {file.status}
                                                        </span>

                                                    </div>

                                                )
                                            )}

                                            {automationResult.not_found_files?.map(
                                                (file, index) => (

                                                    <div
                                                        className="report-row"
                                                        key={`not-found-${index}`}
                                                    >

                                                        <span>
                                                            {new Date().toLocaleDateString(
                                                                "en-GB"
                                                            )}
                                                        </span>

                                                        <span>
                                                            {clientUserId}
                                                        </span>

                                                        <span>
                                                            {category}
                                                        </span>

                                                        <span>
                                                            {file.qb_name}
                                                        </span>

                                                        <span>
                                                            {file.total_questions}
                                                        </span>

                                                        <span>
                                                            {file.uploaded_questions}
                                                        </span>

                                                        <span>
                                                            {file.failed_questions}
                                                        </span>

                                                        <span>
                                                            {file.status}
                                                        </span>

                                                    </div>

                                                )
                                            )}

                                        </div>

                                    </div>
                                )}


                                <button

                                    className="new-upload-button"

                                    onClick={
                                        handleNewUpload
                                    }

                                >

                                    Start another upload

                                </button>

                            </div>

                        )}


                        {/* =================================================
                           FAILED
                        ================================================= */}

                        {isFailed && (

                            <div className="result-card failed-card">

                                <div className="result-icon failed-icon">
                                    !
                                </div>


                                <span>
                                    UPLOAD NEEDS ATTENTION
                                </span>


                                <h2>
                                    The upload could not be completed.
                                </h2>


                                <p>

                                    Review the platform status and
                                    start another upload when ready.

                                </p>


                                <button

                                    className="new-upload-button"

                                    onClick={
                                        handleNewUpload
                                    }

                                >

                                    Start another upload

                                </button>

                            </div>

                        )}


                        {/* =================================================
                           CANCEL CONFIRMATION
                        ================================================= */}

                        {showCancelConfirm && (

                            <div className="modal-overlay">

                                <div className="cancel-modal">


                                    <div className="modal-icon">
                                        !
                                    </div>


                                    <h2>
                                        Cancel this upload?
                                    </h2>


                                    <p>

                                        UpRoute will stop the current
                                        upload session. You can start
                                        a new upload afterward.

                                    </p>


                                    <div className="modal-actions">


                                        <button

                                            className="keep-uploading-button"

                                            onClick={() =>
                                                setShowCancelConfirm(
                                                    false
                                                )
                                            }

                                        >

                                            Keep uploading

                                        </button>


                                        <button

                                            className="confirm-cancel-button"

                                            onClick={
                                                handleCancelUpload
                                            }

                                            disabled={
                                                stopping
                                            }

                                        >

                                            {stopping
                                                ? "Cancelling..."
                                                : "Cancel upload"}

                                        </button>


                                    </div>

                                </div>

                            </div>

                        )}

                    </div>

                )}

            </main>

        </div>

    );

}


export default App;