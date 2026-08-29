const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

dotenv.config({ path: path.join(__dirname, "../.env") });

console.log("====================================");
console.log("🚀 Starting DPR Intelligence Backend");
console.log("====================================");

if (process.env.GEMINI_API_KEY) {
    console.log("✅ GEMINI_API_KEY found");
    console.log("API key length:", process.env.GEMINI_API_KEY.length);
} else {
    console.log("❌ GEMINI_API_KEY is missing.");
    console.log("Check your .env file.");
}

const app = express();

app.use(cors());
app.use(express.json());


// ============================================
// DIRECTORIES
// ============================================

const uploadsDir = path.join(__dirname, "../uploads");
const dataDir = path.join(__dirname, "../data");
const historyFile = path.join(dataDir, "dprs.json");


// Create folders if they don't exist
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}


// Create history file if it doesn't exist
if (!fs.existsSync(historyFile)) {
    fs.writeFileSync(historyFile, "[]", "utf8");
}


// ============================================
// MULTER PDF UPLOAD
// ============================================

const storage = multer.diskStorage({

    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },

    filename: function (req, file, cb) {

        const uniqueName =
            Date.now() +
            "_" +
            file.originalname.replace(/\s+/g, "_");

        cb(null, uniqueName);
    }

});


const upload = multer({

    storage: storage,

    limits: {
        fileSize: 50 * 1024 * 1024
    },

    fileFilter: function (req, file, cb) {

        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed."));
        }

    }

});


// ============================================
// GEMINI
// ============================================

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});


// ============================================
// HOME ROUTE
// ============================================

app.get("/", (req, res) => {

    res.json({
        message: "DPR Intelligence Backend is running!"
    });

});


// ============================================
// ANALYZE DPR
// ============================================

app.post("/api/analyze", upload.single("dpr"), async (req, res) => {

    try {

        if (!req.file) {

            return res.status(400).json({
                success: false,
                error: "No PDF file was uploaded."
            });

        }


        console.log("");
        console.log("📄 PDF received:", req.file.originalname);


        // --------------------------------------------
        // Read PDF
        // --------------------------------------------

        const pdfBuffer = fs.readFileSync(req.file.path);

        const pdfBase64 = pdfBuffer.toString("base64");

        console.log("✅ PDF converted to Base64");


        // --------------------------------------------
        // Prompt Gemini
        // --------------------------------------------

        const prompt = `
You are VITA, an AI-powered Detailed Project Report (DPR) analysis assistant.

Analyze the uploaded DPR carefully.

Provide a structured professional analysis containing:

1. EXECUTIVE SUMMARY
2. PROJECT DETAILS
3. IMPORTANT POINTS
4. MISSING INFORMATION
5. RISK ANALYSIS
6. FINANCIAL OBSERVATIONS
7. DOCUMENT QUALITY
8. RECOMMENDATIONS
9. FINAL DECISION

For the project details, identify information such as:

- Project name
- Department
- Location
- Project objective
- Project duration
- Target beneficiaries
- Estimated project cost
- Funding source
- Implementing agency

For risk analysis identify:

- Technical risk
- Financial risk
- Implementation risk
- Environmental/social risk
- Schedule risk

Clearly mention information that is missing from the DPR.

For the final decision, use one of:

- APPROVED
- NEEDS ADDITIONAL INFORMATION
- NOT RECOMMENDED

Do not invent information.

If information is unavailable in the DPR, clearly say:
"Not mentioned in the DPR."

Make the analysis detailed but easy to understand.
`;


        console.log("🤖 Sending PDF to Gemini...");


        // --------------------------------------------
        // Gemini request
        // --------------------------------------------

        const response = await ai.models.generateContent({

            model: "gemini-3.6-flash",

            contents: [

                {
                    role: "user",

                    parts: [

                        {
                            text: prompt
                        },

                        {
                            inlineData: {
                                mimeType: "application/pdf",
                                data: pdfBase64
                            }
                        }

                    ]

                }

            ]

        });


        // --------------------------------------------
        // Get Gemini text
        // --------------------------------------------

        const analysisText = response.text;


        if (!analysisText) {

            console.log("❌ Gemini returned no text.");

            return res.status(500).json({

                success: false,
                error: "Gemini returned an empty analysis."

            });

        }


        console.log("✅ Gemini analysis completed");


        // ============================================
        // SAVE TO HISTORY
        // ============================================

        let history = [];

        try {

            const existingData =
                fs.readFileSync(historyFile, "utf8");

            history = JSON.parse(existingData);

            if (!Array.isArray(history)) {
                history = [];
            }

        } catch (error) {

            history = [];

        }


        const dprRecord = {

            id: Date.now().toString(),

            fileName: req.file.originalname,

            savedFileName: req.file.filename,

            filePath: req.file.path,

            uploadedAt: new Date().toISOString(),

            analysis: analysisText

        };


        history.unshift(dprRecord);


        fs.writeFileSync(

            historyFile,

            JSON.stringify(history, null, 2),

            "utf8"

        );


        console.log("💾 DPR saved to history");


        // ============================================
        // SEND ANALYSIS BACK TO FRONTEND
        // ============================================

        return res.json({

            success: true,

            message: "DPR analyzed successfully",

            id: dprRecord.id,

            fileName: dprRecord.fileName,

            analysis: analysisText

        });


    } catch (error) {

        console.log("❌ GEMINI ERROR");

        console.error(error);


        return res.status(500).json({

            success: false,

            error: error.message || "Failed to analyze the DPR."

        });

    }

});


// ============================================
// GET HISTORY
// ============================================

app.get("/api/history", (req, res) => {

    try {

        const data =
            fs.readFileSync(historyFile, "utf8");

        const history = JSON.parse(data);

        res.json({

            success: true,

            history: history

        });

    } catch (error) {

        console.error("❌ History error:", error);

        res.status(500).json({

            success: false,

            error: "Unable to load DPR history."

        });

    }

});


// ============================================
// GET SINGLE DPR
// ============================================

app.get("/api/history/:id", (req, res) => {

    try {

        const data =
            fs.readFileSync(historyFile, "utf8");

        const history = JSON.parse(data);


        const dpr = history.find(

            item => item.id === req.params.id

        );


        if (!dpr) {

            return res.status(404).json({

                success: false,

                error: "DPR not found."

            });

        }


        res.json({

            success: true,

            dpr: dpr

        });

    } catch (error) {

        res.status(500).json({

            success: false,

            error: "Unable to load DPR."

        });

    }

});


// ============================================
// ERROR HANDLER
// ============================================

app.use((error, req, res, next) => {

    console.error("❌ Server error:", error);

    res.status(500).json({

        success: false,

        error: error.message || "Server error."

    });

});


// ============================================
// START SERVER
// ============================================

const PORT = 5000;

app.listen(PORT, () => {

    console.log("");
    console.log("🚀 DPR Backend running at:");
    console.log(`http://localhost:${PORT}`);
    console.log("");

});