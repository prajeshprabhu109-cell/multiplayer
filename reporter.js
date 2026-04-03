/**
 * AEVITH FORENSIC REPORTER
 * Generates a high-level summary of blocked AI-Anomalies.
 */
const generateReport = (threatLogs) => {
    const totalScans = threatLogs.length;
    const threatsBlocked = threatLogs.filter(log => log.threats > 0).length;
    const avgConfidence = (threatLogs.reduce((acc, log) => acc + parseFloat(log.confidence), 0) / totalScans).toFixed(2);

    return {
        reportID: `AEVITH-${Math.random().toString(36).toUpperCase().slice(2, 10)}`,
        generatedAt: new Date().toLocaleString(),
        summary: {
            total_packets_analyzed: totalScans,
            deepfakes_neutralized: threatsBlocked,
            system_integrity_avg: `${(100 - avgConfidence)}%`
        },
        status: threatsBlocked > 5 ? "ELEVATED RISK" : "STABLE"
    };
};

module.exports = { generateReport };