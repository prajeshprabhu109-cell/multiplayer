const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Enterprise-Grade Identity Store
let userRegistry = {
    masterUser: null, // Stores the enrolled facial embedding
    auditLogs: []
};

// API 1: ENROLLMENT (Identity Creation)
app.post('/api/enroll', (req, res) => {
    const { embedding, name } = req.body;
    userRegistry.masterUser = {
        name,
        embedding,
        timestamp: new Date().toISOString()
    };
    console.log(`[AUTH] Master Identity Enrolled: ${name}`);
    res.json({ success: true, message: "ENROLLMENT_SUCCESS" });
});

// API 2: VERIFICATION GATEWAY (The $60k Logic)
app.post('/api/verify', (req, res) => {
    const { currentEmbedding, riskScore, bpm } = req.body;

    // Identity Matching Logic (Euclidean Distance Check)
    let isMatch = false;
    if (userRegistry.masterUser) {
        const dist = Math.sqrt(currentEmbedding.reduce((acc, val, i) =>
            acc + Math.pow(val - userRegistry.masterUser.embedding[i], 2), 0));
        isMatch = dist < 0.6; // Threshold for identity match
    }

    const decision = (parseFloat(riskScore) < 45 && isMatch) ? "AUTHORIZED" : "ACCESS_DENIED";

    const logEntry = { time: new Date(), verdict: decision, risk: riskScore };
    userRegistry.auditLogs.push(logEntry);

    res.json({
        success: true,
        access: decision,
        user: isMatch ? userRegistry.masterUser.name : "UNKNOWN_SUBJECT"
    });
});

app.listen(3000, () => console.log("AEVITH_IDENTITY_SERVER_SECURED:3000"));