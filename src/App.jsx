import React, { useState, useEffect } from "react";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {

    const [file, setFile] = useState(null);

    const [analysis, setAnalysis] = useState("");

    const [loading, setLoading] = useState(false);

    const [history, setHistory] = useState([]);

    const [showHistory, setShowHistory] = useState(false);

    const [selectedHistory, setSelectedHistory] = useState(null);


    // ============================================
    // LOAD HISTORY
    // ============================================

    const loadHistory = async () => {

        try {

            const response =
                await fetch(`${API_URL}/api/history`);

            const data = await response.json();

            if (data.success) {

                setHistory(data.history);

            }

        } catch (error) {

            console.error(
                "Unable to load history:",
                error
            );

        }

    };


    // Load history when page starts
    useEffect(() => {

        loadHistory();

    }, []);


    // ============================================
    // FILE SELECTION
    // ============================================

    const handleFileChange = (event) => {

        const selectedFile =
            event.target.files[0];

        if (!selectedFile) {
            return;
        }


        if (selectedFile.type !== "application/pdf") {

            alert("Please upload a PDF file.");

            return;

        }


        setFile(selectedFile);

        setAnalysis("");

        setSelectedHistory(null);

    };


    // ============================================
    // ANALYZE
    // ============================================

    const analyzeDPR = async () => {

        if (!file) {

            alert("Please upload a PDF first.");

            return;

        }


        setLoading(true);

        setAnalysis("");

        setSelectedHistory(null);


        const formData = new FormData();

        formData.append("dpr", file);


        try {

            console.log("📤 Sending PDF to backend...");


            const response = await fetch(

                `${API_URL}/api/analyze`,

                {

                    method: "POST",

                    body: formData

                }

            );


            console.log(
                "📥 Response status:",
                response.status
            );


            const data =
                await response.json();


            console.log(
                "📦 Backend response:",
                data
            );


            if (!response.ok) {

                throw new Error(

                    data.error ||
                    "Failed to analyze the DPR."

                );

            }


            if (data.analysis) {

                setAnalysis(data.analysis);

            } else {

                setAnalysis(

                    "The DPR was analyzed, but no analysis was returned."

                );

            }


            // Refresh history
            loadHistory();


        } catch (error) {

            console.error(
                "❌ Analysis error:",
                error
            );


            setAnalysis(

                `Unable to analyze the DPR.\n\n${error.message}`

            );

        } finally {

            setLoading(false);

        }

    };


    // ============================================
    // OPEN HISTORY ITEM
    // ============================================

    const openHistoryItem = (item) => {

        setSelectedHistory(item);

        setAnalysis(item.analysis);

        setShowHistory(false);

        setFile(null);

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    };


    // ============================================
    // FORMAT ANALYSIS
    // ============================================

    const formatAnalysis = (text) => {

        if (!text) return null;


        return text
            .split("\n")
            .map((line, index) => {

                const trimmed =
                    line.trim();


                if (!trimmed) {

                    return (
                        <div
                            key={index}
                            className="analysis-space"
                        />
                    );

                }


                // Remove ======== lines
                if (
                    /^=+$/.test(trimmed)
                ) {

                    return null;

                }


                // Main numbered headings
                if (
                    /^\d+\.\s+[A-Z]/.test(trimmed)
                ) {

                    return (

                        <h3
                            key={index}
                            className="analysis-heading"
                        >
                            {trimmed}
                        </h3>

                    );

                }


                // Bullet points
                if (
                    trimmed.startsWith("*")
                ) {

                    return (

                        <div
                            key={index}
                            className="analysis-bullet"
                        >

                            •{" "}
                            {trimmed.substring(1).trim()}

                        </div>

                    );

                }


                // Dash bullets
                if (
                    trimmed.startsWith("-")
                ) {

                    return (

                        <div
                            key={index}
                            className="analysis-bullet"
                        >

                            •{" "}
                            {trimmed.substring(1).trim()}

                        </div>

                    );

                }


                // Numbered recommendations
                if (
                    /^\d+\.\s/.test(trimmed)
                ) {

                    return (

                        <div
                            key={index}
                            className="analysis-number"
                        >

                            {trimmed}

                        </div>

                    );

                }


                return (

                    <p key={index}>
                        {trimmed}
                    </p>

                );

            });

    };


    // ============================================
    // RENDER
    // ============================================

    return (

        <div className="app">

            {/* STARS */}

            <div className="stars">

                {Array.from(
                    { length: 35 }
                ).map((_, index) => (

                    <span
                        key={index}
                        className={`star star-${index % 4}`}
                    >
                        {index % 3 === 0
                            ? "✦"
                            : index % 3 === 1
                                ? "✧"
                                : "⋆"}
                    </span>

                ))}

            </div>


            {/* HEADER */}

            <header className="header">

                <div className="logo">

                    <div className="logo-icon">
                        V
                    </div>

                    <div>

                        <h1>VITA</h1>

                        <p>
                            DPR Intelligence Assistant
                        </p>

                    </div>

                </div>


                <button
                    className="history-button"
                    onClick={() => {

                        setShowHistory(true);

                        loadHistory();

                    }}
                >

                    🕘 History

                </button>

            </header>


            {/* MAIN */}

            <main className="main">


                {/* HERO */}

                <section className="hero">

                    <div className="hero-tag">

                        ✨ AI DOCUMENT ANALYSIS

                    </div>


                    <h2>

                        Transform your DPR into

                        <span>
                            intelligent insights.
                        </span>

                    </h2>


                    <p>

                        Upload your Detailed Project Report
                        and let VITA analyze the document,
                        identify important information,
                        risks and missing details.

                    </p>

                </section>


                {/* UPLOAD CARD */}

                <section className="upload-card">

                    <div className="card-title">

                        <div className="title-icon">
                            📄
                        </div>

                        <div>

                            <h3>
                                Upload DPR
                            </h3>

                            <p>
                                Upload your Detailed
                                Project Report in PDF format
                            </p>

                        </div>

                    </div>


                    <label className="upload-area">

                        <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={handleFileChange}
                        />


                        <div className="upload-icon">
                            ↑
                        </div>


                        {file ? (

                            <>

                                <h3>
                                    {file.name}
                                </h3>

                                <p>

                                    {(
                                        file.size /
                                        1024 /
                                        1024
                                    ).toFixed(2)}
                                    {" "}MB

                                </p>

                                <small>
                                    ✓ PDF selected successfully
                                </small>

                            </>

                        ) : (

                            <>

                                <h3>
                                    Drop your PDF here
                                </h3>

                                <p>
                                    or click to browse files
                                </p>

                                <small>
                                    PDF files up to 50 MB
                                </small>

                            </>

                        )}

                    </label>


                    {/* ANALYZE BUTTON */}

                    {file && (

                        <button
                            className="analyze-button"
                            onClick={analyzeDPR}
                            disabled={loading}
                        >

                            {loading ? (

                                <>

                                    <span className="spinner">
                                    </span>

                                    Analyzing DPR...

                                </>

                            ) : (

                                <>
                                    ✨ Analyze & Summarize
                                </>

                            )}

                        </button>

                    )}

                </section>


                {/* CURRENT FILE */}

                {selectedHistory && (

                    <div className="current-file">

                        🕘 Viewing saved DPR:

                        <strong>
                            {selectedHistory.fileName}
                        </strong>

                    </div>

                )}


                {/* ANALYSIS */}

                {analysis && (

                    <section className="analysis-card">

                        <div className="analysis-header">

                            <div>

                                <span className="section-label">
                                    AI ANALYSIS
                                </span>

                                <h2>
                                    DPR Summary &
                                    Important Points
                                </h2>

                            </div>


                            <div className="ai-badge">
                                ✨ VITA AI
                            </div>

                        </div>


                        <div className="analysis-content">

                            {formatAnalysis(analysis)}

                        </div>

                    </section>

                )}

            </main>


            {/* FOOTER */}

            <footer>

                <p>
                    VITA — DPR Intelligence Assistant
                </p>

                <span>
                    AI-powered project document analysis
                </span>

            </footer>


            {/* ========================================
                HISTORY MODAL
            ======================================== */}

            {showHistory && (

                <div
                    className="history-overlay"
                    onClick={() =>
                        setShowHistory(false)
                    }
                >

                    <div
                        className="history-panel"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >

                        <div className="history-header">

                            <div>

                                <span className="section-label">
                                    SAVED DOCUMENTS
                                </span>

                                <h2>
                                    DPR History
                                </h2>

                            </div>


                            <button
                                className="close-button"
                                onClick={() =>
                                    setShowHistory(false)
                                }
                            >
                                ×
                            </button>

                        </div>


                        {history.length === 0 ? (

                            <div className="empty-history">

                                <div>
                                    📂
                                </div>

                                <h3>
                                    No DPRs yet
                                </h3>

                                <p>
                                    Upload and analyze a DPR
                                    to see it here.
                                </p>

                            </div>

                        ) : (

                            <div className="history-list">

                                {history.map((item) => (

                                    <div
                                        key={item.id}
                                        className="history-item"
                                        onClick={() =>
                                            openHistoryItem(item)
                                        }
                                    >

                                        <div className="history-file-icon">
                                            📄
                                        </div>


                                        <div className="history-info">

                                            <h3>
                                                {item.fileName}
                                            </h3>

                                            <p>

                                                {new Date(
                                                    item.uploadedAt
                                                ).toLocaleString()}

                                            </p>

                                        </div>


                                        <div className="history-arrow">
                                            →
                                        </div>

                                    </div>

                                ))}

                            </div>

                        )}

                    </div>

                </div>

            )}

        </div>

    );

}

export default App;