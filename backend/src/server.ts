import path from "path";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
    addTreatmentUpdateInStore,
    approveRescheduleRequestInStore,
    completeSteppedExaminationInStore,
    completeTreatmentInStore,
    createFollowUpRequestInStore,
    createRescheduleRequestInStore,
    scheduleFollowUpRequestInStore,
    updateTreatmentPlanInStore,
    vetStore,
    type AddTreatmentUpdatePayload,
    type ApproveRescheduleRequestPayload,
    type CompleteSteppedExaminationPayload,
    type CompleteTreatmentPayload,
    type CreateFollowUpRequestPayload,
    type ScheduleFollowUpRequestPayload,
    type UpdateTreatmentPlanPayload,
} from "./vetStore.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/api", (_req, res) => {
    res.json({
        message: "Backend API is running!"
    });
});

app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        message: "Backend API is running!"
    });
});

// Veterinary Portal APIs
app.get("/api/animals", (_req, res) => {
    res.json(vetStore.animals);
});

app.get("/api/vet/observations", (_req, res) => {
    res.json(vetStore.observationReports);
});

app.patch("/api/vet/observations/:id/review", (req, res) => {
    const obs = vetStore.observationReports.find((o) => o.id === req.params.id);
    if (!obs) {
        return res.status(404).json({ error: "Observation report not found" });
    }
    obs.status = "Reviewed";
    obs.isNew = false;
    return res.json(obs);
});

app.get("/api/vet/cases", (_req, res) => {
    res.json(vetStore.medicalCases);
});

app.get("/api/vet/examinations", (_req, res) => {
    res.json(vetStore.examinations);
});

app.patch("/api/vet/examinations/:id", (req, res) => {
    const exam = vetStore.examinations.find((e) => e.id === req.params.id);
    if (!exam) {
        return res.status(404).json({ error: "Examination not found" });
    }
    const allowed = [
        "status",
        "findingStatus",
        "vitals",
        "clinicalNotes",
        "scheduledDate",
        "scheduledTime",
    ] as const;
    for (const key of allowed) {
        if (req.body && req.body[key] !== undefined) {
            (exam as unknown as Record<string, unknown>)[key] = req.body[key];
        }
    }
    return res.json(exam);
});

app.post("/api/vet/examinations/complete", (req, res) => {
    const payload = req.body as CompleteSteppedExaminationPayload | undefined;
    if (
        !payload ||
        !payload.submissionId ||
        !payload.animalId ||
        !payload.physicalFindings?.generalAppearance ||
        !payload.assessment?.overallAssessment ||
        !payload.assessment?.findingsSummary?.trim()
    ) {
        return res.status(400).json({
            ok: false,
            error: "Required examination fields (general appearance, overall assessment, and clinical findings summary) must be provided.",
        });
    }

    const result = completeSteppedExaminationInStore(payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/vet/treatments", (_req, res) => {
    res.json(vetStore.treatments);
});

app.patch("/api/vet/treatments/:id", (req, res) => {
    const payload = req.body as UpdateTreatmentPlanPayload | undefined;
    if (
        !payload ||
        !payload.medicationName?.trim() ||
        !payload.dosage?.trim() ||
        !payload.frequency?.trim() ||
        !payload.instructionsForKeeper?.trim()
    ) {
        return res.status(400).json({
            ok: false,
            error: "Medication, dosage, frequency, and keeper instructions are required.",
        });
    }
    const result = updateTreatmentPlanInStore(req.params.id, payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.post("/api/vet/treatments/:id/updates", (req, res) => {
    const payload = req.body as AddTreatmentUpdatePayload | undefined;
    if (!payload) {
        return res.status(400).json({ ok: false, error: "Invalid update payload." });
    }
    const result = addTreatmentUpdateInStore(req.params.id, payload);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/vet/treatments/:id/complete", (req, res) => {
    const payload = (req.body as CompleteTreatmentPayload | undefined) ?? {};
    const result = completeTreatmentInStore(req.params.id, payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/vet/follow-ups", (_req, res) => {
    res.json(vetStore.followUps);
});

app.patch("/api/vet/follow-ups/:id", (req, res) => {
    const fu = vetStore.followUps.find((f) => f.id === req.params.id);
    if (!fu) {
        return res.status(404).json({ error: "Follow-up not found" });
    }
    if (req.body?.dueDate !== undefined) fu.dueDate = req.body.dueDate;
    if (req.body?.dueTime !== undefined) fu.dueTime = req.body.dueTime;
    if (req.body?.status !== undefined) fu.status = req.body.status;
    if (req.body?.notes !== undefined) fu.notes = req.body.notes;
    return res.json(fu);
});

app.get("/api/vet/reschedule-requests", (_req, res) => {
    res.json(vetStore.rescheduleRequests);
});

app.post("/api/vet/examinations/:id/reschedule-request", (req, res) => {
    const body = req.body as { requestedDate?: string; requestedTime?: string; reason?: string } | undefined;
    const result = createRescheduleRequestInStore({
        targetType: "checkup",
        targetId: req.params.id,
        requestedDate: body?.requestedDate ?? "",
        requestedTime: body?.requestedTime ?? "",
        reason: body?.reason ?? "",
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/vet/follow-ups/:id/reschedule-request", (req, res) => {
    const body = req.body as { requestedDate?: string; requestedTime?: string; reason?: string } | undefined;
    const result = createRescheduleRequestInStore({
        targetType: "follow-up",
        targetId: req.params.id,
        requestedDate: body?.requestedDate ?? "",
        requestedTime: body?.requestedTime ?? "",
        reason: body?.reason ?? "",
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/reschedule-requests/:id/approve", (req, res) => {
    const payload = (req.body as ApproveRescheduleRequestPayload | undefined) ?? {};
    const result = approveRescheduleRequestInStore(req.params.id, payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/vet/follow-up-requests", (_req, res) => {
    res.json(vetStore.followUpRequests);
});

app.post("/api/vet/follow-up-requests", (req, res) => {
    const payload = req.body as CreateFollowUpRequestPayload | undefined;
    if (!payload) {
        return res.status(400).json({ ok: false, error: "Invalid follow-up request payload." });
    }
    const result = createFollowUpRequestInStore(payload);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/follow-up-requests/:id/schedule", (req, res) => {
    const payload = req.body as ScheduleFollowUpRequestPayload | undefined;
    if (!payload) {
        return res.status(400).json({ ok: false, error: "Invalid schedule payload." });
    }
    const result = scheduleFollowUpRequestInStore(req.params.id, payload);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.get("/api/vet/drafts/:draftKey", (req, res) => {
    const draft = vetStore.drafts[req.params.draftKey] ?? null;
    res.json({ draft });
});

app.put("/api/vet/drafts/:draftKey", (req, res) => {
    vetStore.drafts[req.params.draftKey] = req.body;
    res.json({ ok: true });
});

app.delete("/api/vet/drafts/:draftKey", (req, res) => {
    delete vetStore.drafts[req.params.draftKey];
    res.json({ ok: true });
});

app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
});

const frontendDistPath = path.resolve(__dirname, "../../frontend/dist");
app.use(
    express.static(frontendDistPath, {
        setHeaders: (res, filePath) => {
            if (filePath.endsWith("index.html")) {
                res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            }
        },
    })
);

app.use((_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.sendFile(path.join(frontendDistPath, "index.html"));
});

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});
